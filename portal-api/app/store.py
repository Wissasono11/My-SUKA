"""Penyimpanan jangka pendek: kode otorisasi sekali pakai dan sesi aktif.

Dua backend dengan antarmuka sama:
- Memori (default; satu proses): sesi dan kode hilang saat restart, jadi pengguna cukup login ulang.
- Redis (`REDIS_URL`): dipakai bersama oleh beberapa worker/replika dan bertahan saat portal-api restart.

Model sesi adalah ALLOWLIST: sebuah `sid` sah hanya bila terdaftar (dibuat saat login), belum melewati batas mutlak,
dan belum melewati batas tak-aktif (idle). Pencabutan = menghapus `sid`.
"""
import copy
import hmac
import json
import logging
import secrets
import threading
import time
from typing import Any

from .config import get_settings

log = logging.getLogger("mysuka.store")
MAX_ENTRIES = 20_000


class StoreUnavailable(RuntimeError):
    """Penyimpanan tidak dapat dijangkau. Pemanggil harus gagal tertutup (503 / sesi dianggap tidak sah)."""


def _now() -> float:
    return time.time()


def _new_entry(user: dict[str, Any], abs_exp: float, idle_ttl: int, now: float) -> dict[str, Any]:
    return {
        "user_id": user["id"],
        "user": user,
        "abs_exp": float(abs_exp),
        "idle_exp": min(float(abs_exp), now + idle_ttl),
        "services": [],
    }


def _expired_result(sid: str, entry: dict[str, Any]) -> dict[str, Any]:
    return {
        "expired": True,
        "sid": sid,
        "user": entry["user"],
        "services": list(entry.get("services", [])),
    }


def _active_result(entry: dict[str, Any]) -> dict[str, Any]:
    return {
        "expired": False,
        "user": entry["user"],
        "abs_exp": entry["abs_exp"],
        "idle_exp": entry["idle_exp"],
        "services": list(entry.get("services", [])),
    }


# --------------------------------------------------------------------------- memori
class MemoryBackend:
    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._codes: dict[str, tuple[float, dict[str, Any]]] = {}
        self._sessions: dict[str, dict[str, Any]] = {}

    @staticmethod
    def _prune(table: dict, now: float, expiry_of) -> None:
        for k in [k for k, v in table.items() if expiry_of(v) <= now]:
            del table[k]
        while len(table) >= MAX_ENTRIES:
            del table[next(iter(table))]

    def issue_code(self, code: str, payload: dict[str, Any], ttl: int, ns: str = "code") -> None:
        now = _now()
        with self._lock:
            if len(self._codes) >= MAX_ENTRIES:
                self._prune(self._codes, now, lambda v: v[0])
            self._codes[f"{ns}:{code}"] = (now + ttl, payload)

    def consume_code(self, code: str, ns: str = "code") -> dict[str, Any] | None:
        with self._lock:
            entry = self._codes.pop(f"{ns}:{code}", None)
        return entry[1] if entry is not None and entry[0] > _now() else None

    def peek_code(self, code: str, ns: str = "code") -> dict[str, Any] | None:
        now = _now()
        with self._lock:
            entry = self._codes.get(f"{ns}:{code}")
            if entry is None:
                return None
            if entry[0] <= now:
                del self._codes[f"{ns}:{code}"]
                return None
            return entry[1]

    def start_session(self, sid: str, user: dict[str, Any], abs_exp: float, idle_ttl: int) -> None:
        now = _now()
        with self._lock:
            if len(self._sessions) >= MAX_ENTRIES:
                self._prune(self._sessions, now, lambda v: min(v["abs_exp"], v["idle_exp"]))
            self._sessions[sid] = _new_entry(user, abs_exp, idle_ttl, now)

    def get_session_state(self, sid: str, idle_ttl: int, slide: bool = False) -> dict[str, Any] | None:
        now = _now()
        with self._lock:
            entry = self._sessions.get(sid)
            if entry is None:
                return None
            if entry["abs_exp"] <= now or entry["idle_exp"] <= now:
                del self._sessions[sid]
                return _expired_result(sid, entry)
            if slide:
                entry["idle_exp"] = min(entry["abs_exp"], now + idle_ttl)
            return copy.deepcopy(_active_result(entry))

    def record_session_service(self, sid: str, service_id: str) -> None:
        with self._lock:
            entry = self._sessions.get(sid)
            if entry is not None and service_id not in entry["services"]:
                entry["services"].append(service_id)

    def revoke_session(self, sid: str) -> dict[str, Any] | None:
        with self._lock:
            return self._sessions.pop(sid, None)

    def clear(self) -> None:
        with self._lock:
            self._codes.clear()
            self._sessions.clear()


# --------------------------------------------------------------------------- Redis
class RedisBackend:
    def __init__(self, client) -> None:
        self.r = client

    def _guard(self, fn):
        import redis

        try:
            return fn()
        except redis.RedisError as exc:
            log.error("redis gagal: %s", type(exc).__name__)
            raise StoreUnavailable(type(exc).__name__) from exc

    def issue_code(self, code: str, payload: dict[str, Any], ttl: int, ns: str = "code") -> None:
        self._guard(lambda: self.r.set(f"{ns}:{code}", json.dumps(payload), ex=ttl, nx=True))

    def consume_code(self, code: str, ns: str = "code") -> dict[str, Any] | None:
        raw = self._guard(lambda: self.r.getdel(f"{ns}:{code}"))
        return json.loads(raw) if raw else None

    def peek_code(self, code: str, ns: str = "code") -> dict[str, Any] | None:
        raw = self._guard(lambda: self.r.get(f"{ns}:{code}"))
        return json.loads(raw) if raw else None

    def start_session(self, sid: str, user: dict[str, Any], abs_exp: float, idle_ttl: int) -> None:
        now = _now()
        entry = _new_entry(user, abs_exp, idle_ttl, now)
        ttl = max(1, int(min(entry["abs_exp"], entry["idle_exp"]) - now))
        self._guard(lambda: self.r.set(f"sess:{sid}", json.dumps(entry), ex=ttl))

    def get_session_state(self, sid: str, idle_ttl: int, slide: bool = False) -> dict[str, Any] | None:
        raw = self._guard(lambda: self.r.get(f"sess:{sid}"))
        if raw is None:
            return None
        entry = json.loads(raw)
        now = _now()
        if entry["abs_exp"] <= now or entry["idle_exp"] <= now:
            self._guard(lambda: self.r.delete(f"sess:{sid}"))
            return _expired_result(sid, entry)
        if slide:
            entry["idle_exp"] = min(entry["abs_exp"], now + idle_ttl)
            ttl = max(1, int(entry["idle_exp"] - now))
            self._guard(lambda: self.r.set(f"sess:{sid}", json.dumps(entry), ex=ttl))
        return _active_result(entry)

    def record_session_service(self, sid: str, service_id: str) -> None:
        raw = self._guard(lambda: self.r.get(f"sess:{sid}"))
        if raw is None:
            return
        entry = json.loads(raw)
        if service_id in entry.get("services", []):
            return
        entry.setdefault("services", []).append(service_id)
        remaining = int(min(entry["abs_exp"], entry["idle_exp"]) - _now())
        if remaining > 0:
            self._guard(lambda: self.r.set(f"sess:{sid}", json.dumps(entry), ex=remaining))

    def revoke_session(self, sid: str) -> dict[str, Any] | None:
        raw = self._guard(lambda: self.r.getdel(f"sess:{sid}"))
        return json.loads(raw) if raw else None

    def clear(self) -> None:
        self._guard(lambda: self.r.flushdb())


# --------------------------------------------------------------------------- pemilihan backend
_memory = MemoryBackend()
_redis_cache: dict[str, RedisBackend] = {}


def redis_client():
    """Klien Redis bersama (juga dipakai rate limit), atau None bila REDIS_URL kosong."""
    backend = _backend()
    return backend.r if isinstance(backend, RedisBackend) else None


def _backend():
    url = get_settings().redis_url
    if not url:
        return _memory
    be = _redis_cache.get(url)
    if be is None:
        import redis

        be = RedisBackend(redis.Redis.from_url(url, socket_timeout=0.5, socket_connect_timeout=0.5, decode_responses=True))
        _redis_cache[url] = be
    return be


def use_client(url: str, client) -> None:
    """Untuk pengujian: pakai klien (mis. fakeredis) sebagai backend `url`."""
    _redis_cache[url] = RedisBackend(client)


def ping() -> None:
    """Gagal cepat saat start bila REDIS_URL diisi tetapi tidak dapat dijangkau."""
    be = _backend()
    if isinstance(be, RedisBackend):
        be._guard(lambda: be.r.ping())


# --------------------------------------------------------------------------- API publik
def issue_code(payload: dict[str, Any], ttl: int) -> str:
    code = secrets.token_urlsafe(32)
    _backend().issue_code(code, payload, ttl)
    return code


def consume_code(code: str) -> dict[str, Any] | None:
    """Atomik dan sekali pakai: kode langsung dihapus, berhasil atau tidak. Penyimpanan rusak => None (tolak)."""
    try:
        return _backend().consume_code(code)
    except StoreUnavailable:
        return None


def issue_captcha(captcha_id: str, payload: dict[str, Any], ttl: int) -> None:
    _backend().issue_code(captcha_id, payload, ttl, ns="cap")


def consume_captcha(captcha_id: str) -> dict[str, Any] | None:
    try:
        return _backend().consume_code(captcha_id, ns="cap")
    except StoreUnavailable:
        return None


def peek_captcha(captcha_id: str) -> dict[str, Any] | None:
    try:
        return _backend().peek_code(captcha_id, ns="cap")
    except StoreUnavailable:
        return None


def start_session(sid: str, user: dict[str, Any], abs_exp: float) -> None:
    _backend().start_session(sid, user, abs_exp, get_settings().session_idle_ttl)


def get_session_state(sid: str, *, slide: bool = False) -> dict[str, Any] | None:
    try:
        return _backend().get_session_state(sid, get_settings().session_idle_ttl, slide=slide)
    except StoreUnavailable:
        return None


def record_session_service(sid: str, service_id: str) -> None:
    try:
        _backend().record_session_service(sid, service_id)
    except StoreUnavailable:
        log.warning("gagal mencatat layanan pada sesi")


def touch_session(sid: str) -> bool:
    """True bila sesi sah; sekaligus memperpanjang batas idle."""
    st = get_session_state(sid, slide=True)
    return bool(st and not st["expired"])


def session_alive(sid: str) -> bool:
    """Seperti touch_session tetapi tanpa memperpanjang idle."""
    st = get_session_state(sid, slide=False)
    return bool(st and not st["expired"])


def revoke_session(sid: str, expires_at: float | None = None) -> dict[str, Any] | None:
    try:
        return _backend().revoke_session(sid)
    except StoreUnavailable:
        log.error("pencabutan sesi gagal: penyimpanan tidak tersedia")
        raise


def constant_time_equals(a: str, b: str) -> bool:
    return hmac.compare_digest(a.encode(), b.encode())


def reset() -> None:
    """Untuk pengujian: kosongkan memori dan lupakan backend Redis yang di-cache."""
    _memory.clear()
    for be in _redis_cache.values():
        try:
            be.clear()
        except StoreUnavailable:
            pass
    _redis_cache.clear()
