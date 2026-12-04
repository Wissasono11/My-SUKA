"""Generator dan verifikator Image-based Distorted Text CAPTCHA tanpa dependensi eksternal.

Karakter digambar dengan warna #bd9aa3, distorsi rotasi/shear/gelombang, garis pengganggu,
dan masa berlaku tunggal 180 detik.
"""
from __future__ import annotations

import base64
import hashlib
import hmac
import io
import math
import secrets
import struct
import wave
import zlib
from typing import Final

from . import store

CAPTCHA_COLOR: Final[tuple[int, int, int]] = (189, 154, 163)  # #bd9aa3
CAPTCHA_BG: Final[tuple[int, int, int]] = (251, 249, 250)
CAPTCHA_NOISE_LIGHT: Final[tuple[int, int, int]] = (218, 198, 204)
CAPTCHA_NOISE_DARK: Final[tuple[int, int, int]] = (176, 138, 148)
CAPTCHA_TTL_SECONDS: Final[int] = 180
CAPTCHA_LENGTH: Final[int] = 5
CAPTCHA_ALPHABET: Final[str] = "0123456789"
WIDTH: Final[int] = 200
HEIGHT: Final[int] = 64

# Stroke vektor ternormalisasi [0..1, 0..1] per karakter agar tetap terbaca manusia meski terdistorsi.
_GLYPHS: Final[dict[str, tuple[tuple[tuple[float, float], ...], ...]]] = {
    "0": (((0.50, 0.06), (0.22, 0.18), (0.16, 0.50), (0.22, 0.82), (0.50, 0.94), (0.78, 0.82), (0.84, 0.50), (0.78, 0.18), (0.50, 0.06)),),
    "1": (((0.28, 0.24), (0.54, 0.06), (0.54, 0.92)), ((0.24, 0.92), (0.82, 0.92))),
    "2": (((0.15, 0.25), (0.35, 0.08), (0.70, 0.08), (0.85, 0.25), (0.82, 0.45), (0.15, 0.92), (0.88, 0.92)),),
    "3": (((0.18, 0.15), (0.45, 0.06), (0.78, 0.16), (0.78, 0.38), (0.45, 0.48)), ((0.45, 0.48), (0.82, 0.58), (0.82, 0.82), (0.48, 0.94), (0.16, 0.84))),
    "4": (((0.72, 0.94), (0.72, 0.06), (0.14, 0.66), (0.88, 0.66)),),
    "5": (((0.82, 0.08), (0.22, 0.08), (0.18, 0.44), (0.66, 0.42), (0.85, 0.60), (0.80, 0.84), (0.48, 0.94), (0.18, 0.84)),),
    "6": (((0.76, 0.12), (0.44, 0.06), (0.18, 0.30), (0.16, 0.72), (0.36, 0.94), (0.70, 0.92), (0.84, 0.70), (0.70, 0.50), (0.20, 0.52)),),
    "7": (((0.15, 0.08), (0.86, 0.08), (0.38, 0.94)),),
    "8": (((0.50, 0.46), (0.20, 0.32), (0.22, 0.12), (0.50, 0.06), (0.78, 0.12), (0.80, 0.32), (0.50, 0.46), (0.16, 0.62), (0.18, 0.86), (0.50, 0.94), (0.82, 0.86), (0.84, 0.62), (0.50, 0.46)),),
    "9": (((0.80, 0.46), (0.30, 0.48), (0.16, 0.28), (0.32, 0.08), (0.68, 0.08), (0.84, 0.28), (0.82, 0.72), (0.56, 0.94), (0.22, 0.86)),),
    "A": (((0.12, 0.94), (0.50, 0.06), (0.88, 0.94)), ((0.26, 0.64), (0.74, 0.64))),
    "B": (((0.18, 0.94), (0.18, 0.06), (0.66, 0.06), (0.82, 0.22), (0.66, 0.46), (0.18, 0.46)), ((0.66, 0.46), (0.86, 0.64), (0.84, 0.84), (0.66, 0.94), (0.18, 0.94))),
    "C": (((0.84, 0.22), (0.64, 0.06), (0.34, 0.08), (0.16, 0.32), (0.16, 0.68), (0.34, 0.92), (0.64, 0.94), (0.84, 0.78)),),
    "D": (((0.18, 0.94), (0.18, 0.06), (0.60, 0.06), (0.84, 0.28), (0.84, 0.72), (0.60, 0.94), (0.18, 0.94)),),
    "E": (((0.82, 0.08), (0.20, 0.08), (0.20, 0.92), (0.84, 0.92)), ((0.20, 0.48), (0.68, 0.48))),
    "F": (((0.82, 0.08), (0.20, 0.08), (0.20, 0.94)), ((0.20, 0.48), (0.68, 0.48))),
    "G": (((0.82, 0.22), (0.62, 0.06), (0.32, 0.08), (0.16, 0.34), (0.16, 0.70), (0.36, 0.94), (0.72, 0.92), (0.84, 0.66), (0.84, 0.52), (0.54, 0.52)),),
    "H": (((0.18, 0.06), (0.18, 0.94)), ((0.82, 0.06), (0.82, 0.94)), ((0.18, 0.48), (0.82, 0.48))),
    "J": (((0.76, 0.08), (0.76, 0.72), (0.58, 0.94), (0.30, 0.92), (0.16, 0.74)),),
    "K": (((0.18, 0.06), (0.18, 0.94)), ((0.82, 0.06), (0.20, 0.52), (0.84, 0.94))),
    "L": (((0.20, 0.06), (0.20, 0.92), (0.84, 0.92)),),
    "M": (((0.12, 0.94), (0.16, 0.08), (0.50, 0.58), (0.84, 0.08), (0.88, 0.94)),),
    "N": (((0.18, 0.94), (0.18, 0.08), (0.82, 0.92), (0.82, 0.06)),),
    "P": (((0.18, 0.94), (0.18, 0.06), (0.68, 0.06), (0.84, 0.24), (0.82, 0.42), (0.66, 0.54), (0.18, 0.54)),),
    "Q": (((0.50, 0.06), (0.20, 0.22), (0.16, 0.62), (0.34, 0.90), (0.66, 0.90), (0.84, 0.62), (0.80, 0.22), (0.50, 0.06)), ((0.58, 0.66), (0.88, 0.96))),
    "R": (((0.18, 0.94), (0.18, 0.06), (0.68, 0.06), (0.84, 0.22), (0.68, 0.48), (0.18, 0.48)), ((0.52, 0.48), (0.84, 0.94))),
    "S": (((0.80, 0.18), (0.58, 0.06), (0.28, 0.10), (0.18, 0.28), (0.32, 0.44), (0.68, 0.54), (0.84, 0.72), (0.72, 0.90), (0.40, 0.94), (0.16, 0.82)),),
    "T": (((0.12, 0.08), (0.88, 0.08)), ((0.50, 0.08), (0.50, 0.94))),
    "U": (((0.18, 0.06), (0.18, 0.72), (0.34, 0.92), (0.66, 0.92), (0.82, 0.72), (0.82, 0.06)),),
    "V": (((0.14, 0.06), (0.50, 0.94), (0.86, 0.06)),),
    "W": (((0.10, 0.06), (0.28, 0.94), (0.50, 0.36), (0.72, 0.94), (0.90, 0.06)),),
    "X": (((0.16, 0.06), (0.84, 0.94)), ((0.84, 0.06), (0.16, 0.94))),
    "Y": (((0.16, 0.06), (0.50, 0.50), (0.84, 0.06)), ((0.50, 0.50), (0.50, 0.94))),
    "Z": (((0.16, 0.08), (0.84, 0.08), (0.16, 0.92), (0.86, 0.92)),),
}


def _rand_float(lo: float, hi: float) -> float:
    return lo + (hi - lo) * (secrets.randbelow(10_000) / 10_000.0)


def _blend_pixel(buf: bytearray, x: int, y: int, color: tuple[int, int, int], alpha: float) -> None:
    if not (0 <= x < WIDTH and 0 <= y < HEIGHT) or alpha <= 0.0:
        return
    a = min(1.0, alpha)
    idx = (y * WIDTH + x) * 3
    inv = 1.0 - a
    buf[idx] = int(buf[idx] * inv + color[0] * a)
    buf[idx + 1] = int(buf[idx + 1] * inv + color[1] * a)
    buf[idx + 2] = int(buf[idx + 2] * inv + color[2] * a)


def _draw_segment(
    buf: bytearray,
    x0: float,
    y0: float,
    x1: float,
    y1: float,
    color: tuple[int, int, int],
    radius: float,
    strength: float = 1.0,
) -> None:
    min_x = max(0, int(math.floor(min(x0, x1) - radius - 1)))
    max_x = min(WIDTH - 1, int(math.ceil(max(x0, x1) + radius + 1)))
    min_y = max(0, int(math.floor(min(y0, y1) - radius - 1)))
    max_y = min(HEIGHT - 1, int(math.ceil(max(y0, y1) + radius + 1)))
    dx, dy = x1 - x0, y1 - y0
    seg_len_sq = dx * dx + dy * dy
    for py in range(min_y, max_y + 1):
        for px in range(min_x, max_x + 1):
            if seg_len_sq == 0.0:
                dist = math.hypot(px - x0, py - y0)
            else:
                t = max(0.0, min(1.0, ((px - x0) * dx + (py - y0) * dy) / seg_len_sq))
                dist = math.hypot(px - (x0 + t * dx), py - (y0 + t * dy))
            if dist <= radius + 0.8:
                alpha = min(1.0, max(0.0, radius + 0.8 - dist)) * strength
                _blend_pixel(buf, px, py, color, alpha)


def _encode_png(rgb: bytes) -> bytes:
    row_stride = WIDTH * 3
    raw = bytearray()
    for y in range(HEIGHT):
        raw.append(0)
        start = y * row_stride
        raw.extend(rgb[start : start + row_stride])

    def chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", WIDTH, HEIGHT, 8, 2, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(bytes(raw), level=6)) + chunk(b"IEND", b"")


def render_captcha_png(text: str) -> bytes:
    """Render gambar PNG terdistorsi dengan karakter berwarna #bd9aa3."""
    buf = bytearray(CAPTCHA_BG * (WIDTH * HEIGHT))

    # Garis pengganggu melengkung di belakang karakter
    for _ in range(4):
        y_base = _rand_float(10.0, HEIGHT - 10.0)
        amp = _rand_float(3.0, 9.0)
        freq = _rand_float(0.03, 0.07)
        phase = _rand_float(0.0, math.tau)
        prev_x, prev_y = 0.0, y_base + amp * math.sin(phase)
        for step in range(8, WIDTH + 1, 8):
            nx = float(step)
            ny = y_base + amp * math.sin(nx * freq + phase)
            _draw_segment(buf, prev_x, prev_y, nx, ny, CAPTCHA_NOISE_LIGHT, 0.9, strength=0.75)
            prev_x, prev_y = nx, ny

    # Karakter terdistorsi (rotasi, shear, skala, dan gelombang sinusoidal)
    margin_x = 18.0
    slot_w = (WIDTH - 2 * margin_x) / len(text)
    wave_amp_x = _rand_float(1.6, 2.8)
    wave_amp_y = _rand_float(1.8, 3.0)
    wave_phase = _rand_float(0.0, math.tau)

    for idx, ch in enumerate(text):
        strokes = _GLYPHS[ch]
        cx = margin_x + (idx + 0.5) * slot_w + _rand_float(-3.0, 3.0)
        cy = HEIGHT * 0.5 + _rand_float(-4.5, 4.5)
        char_w = slot_w * _rand_float(0.68, 0.80)
        char_h = HEIGHT * _rand_float(0.48, 0.58)
        angle = _rand_float(-0.34, 0.34)
        shear = _rand_float(-0.22, 0.22)
        cos_a, sin_a = math.cos(angle), math.sin(angle)

        def transform(pt: tuple[float, float]) -> tuple[float, float]:
            lx = (pt[0] - 0.5) * char_w
            ly = (pt[1] - 0.5) * char_h
            sx = lx + shear * ly
            rx = sx * cos_a - ly * sin_a + cx
            ry = sx * sin_a + ly * cos_a + cy
            wx = rx + wave_amp_x * math.sin(ry * 0.14 + wave_phase)
            wy = ry + wave_amp_y * math.sin(rx * 0.09 + wave_phase)
            return wx, wy

        for poly in strokes:
            pts = [transform(p) for p in poly]
            for a, b in zip(pts, pts[1:]):
                _draw_segment(buf, a[0], a[1], b[0], b[1], CAPTCHA_COLOR, 2.05, strength=0.95)

    # Noise titik halus di atas gambar
    for _ in range(110):
        px = secrets.randbelow(WIDTH)
        py = secrets.randbelow(HEIGHT)
        noise_color = CAPTCHA_NOISE_DARK if secrets.randbelow(3) == 0 else CAPTCHA_NOISE_LIGHT
        _blend_pixel(buf, px, py, noise_color, 0.55)

    return _encode_png(bytes(buf))


def _hash_answer(captcha_id: str, answer: str) -> str:
    return hashlib.sha256(f"{captcha_id}:{answer.strip().upper()}".encode()).hexdigest()


_SAMPLE_RATE: Final[int] = 16000
_VOWELS: Final[dict[str, tuple[float, float, float]]] = {
    "a": (730.0, 1090.0, 2440.0),
    "e": (530.0, 1840.0, 2480.0),
    "i": (270.0, 2290.0, 3010.0),
    "o": (570.0, 840.0, 2410.0),
    "u": (300.0, 870.0, 2240.0),
    "@": (500.0, 1500.0, 2500.0),
}
_PHONEME_WORD: Final[dict[str, tuple[str, ...]]] = {
    "0": ("n", "o", "l"),
    "1": ("s", "a", "t", "u"),
    "2": ("d", "u", "a"),
    "3": ("t", "i", "g", "a"),
    "4": ("@", "m", "p", "a", "t"),
    "5": ("l", "i", "m", "a"),
    "6": ("@", "n", "a", "m"),
    "7": ("t", "u", "j", "u", "h"),
    "8": ("d", "@", "l", "a", "p", "a", "n"),
    "9": ("s", "@", "m", "b", "i", "l", "a", "n"),
    "A": ("a",), "B": ("b", "e"), "C": ("c", "e"), "D": ("d", "e"),
    "E": ("e",), "F": ("e", "f"), "G": ("g", "e"), "H": ("h", "a"),
    "J": ("j", "e"), "K": ("k", "a"), "L": ("e", "l"), "M": ("e", "m"),
    "N": ("e", "n"), "P": ("p", "e"), "Q": ("k", "i"), "R": ("e", "r"),
    "S": ("e", "s"), "T": ("t", "e"), "U": ("u",), "V": ("v", "e"),
    "W": ("w", "e"), "X": ("e", "k", "s"), "Y": ("y", "e"), "Z": ("z", "e", "t"),
}
_CONSONANT_STYLE: Final[dict[str, tuple[float, float, float, float]]] = {
    # (dur_s, voiced_ratio, noise_freq_hz, noise_amp)
    "b": (0.055, 0.55, 450.0, 0.16), "d": (0.055, 0.55, 1800.0, 0.18), "g": (0.060, 0.50, 1200.0, 0.16),
    "p": (0.060, 0.0, 600.0, 0.24), "t": (0.060, 0.0, 2600.0, 0.26), "k": (0.065, 0.0, 1500.0, 0.24),
    "c": (0.070, 0.15, 2900.0, 0.28), "j": (0.070, 0.55, 2400.0, 0.22),
    "f": (0.095, 0.0, 3400.0, 0.22), "s": (0.110, 0.0, 4400.0, 0.30), "z": (0.100, 0.50, 3800.0, 0.22),
    "h": (0.075, 0.0, 1400.0, 0.22),
    "m": (0.080, 1.0, 280.0, 0.03), "n": (0.080, 1.0, 320.0, 0.03),
    "l": (0.075, 1.0, 420.0, 0.04), "r": (0.080, 1.0, 480.0, 0.07),
    "w": (0.075, 1.0, 350.0, 0.04), "y": (0.075, 1.0, 500.0, 0.04),
}


def _synth_phoneme(ph: str, f0: float) -> list[float]:
    if ph in _VOWELS:
        f1, f2, f3 = _VOWELS[ph]
        n = int(_SAMPLE_RATE * 0.145)
        out: list[float] = []
        for i in range(n):
            t = i / _SAMPLE_RATE
            env = math.sin(math.pi * i / n) ** 0.45
            pitch = f0 * (1.0 - 0.06 * (i / n))
            s = (
                0.55 * math.sin(math.tau * f1 * t) * (0.6 + 0.4 * math.sin(math.tau * pitch * t))
                + 0.30 * math.sin(math.tau * f2 * t) * (0.5 + 0.5 * math.sin(math.tau * pitch * t))
                + 0.15 * math.sin(math.tau * f3 * t)
                + 0.45 * math.sin(math.tau * pitch * t)
            )
            out.append(s * env * 0.55)
        return out

    dur, voiced, freq, n_amp = _CONSONANT_STYLE[ph]
    n = int(_SAMPLE_RATE * dur)
    out = []
    for i in range(n):
        t = i / _SAMPLE_RATE
        env = math.sin(math.pi * i / n) ** 0.6
        rand_u = (secrets.randbelow(2000) - 1000) / 1000.0
        tone = math.sin(math.tau * f0 * t) * voiced
        frication = (0.6 * math.sin(math.tau * freq * t) + 0.4 * rand_u) * n_amp
        out.append((tone * 0.35 + frication) * env)
    return out


def render_captcha_wav(text: str) -> bytes:
    """Render audio WAV 16 kHz mono berisi ejaan karakter CAPTCHA dengan variasi pitch dan noise latar."""
    samples: list[float] = [0.0] * int(_SAMPLE_RATE * 0.15)
    for ch in text.upper():
        phonemes = _PHONEME_WORD.get(ch, ())
        f0 = _rand_float(138.0, 166.0)
        for ph in phonemes:
            samples.extend(_synth_phoneme(ph, f0))
        samples.extend([0.0] * int(_SAMPLE_RATE * 0.24))

    pcm = bytearray()
    for s in samples:
        noise = ((secrets.randbelow(200) - 100) / 100.0) * 0.012
        val = max(-1.0, min(1.0, s + noise))
        pcm.extend(struct.pack("<h", int(val * 32767)))

    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(_SAMPLE_RATE)
        wf.writeframes(bytes(pcm))
    return buf.getvalue()


def create_captcha(ttl: int = CAPTCHA_TTL_SECONDS) -> dict[str, object]:
    """Terbitkan tantangan CAPTCHA baru berumur 180 detik; kode disimpan aman di server untuk verifikasi & audio."""
    code = "".join(secrets.choice(CAPTCHA_ALPHABET) for _ in range(CAPTCHA_LENGTH))
    captcha_id = secrets.token_urlsafe(24)
    store.issue_captcha(captcha_id, {"hash": _hash_answer(captcha_id, code), "code": code}, ttl)
    png_b64 = base64.b64encode(render_captcha_png(code)).decode("ascii")
    return {
        "captcha_id": captcha_id,
        "image": f"data:image/png;base64,{png_b64}",
        "expires_in": ttl,
    }


def get_captcha_audio(captcha_id: str) -> bytes | None:
    """Bangkitkan audio WAV untuk captcha_id yang masih aktif tanpa menghanguskannya."""
    if not captcha_id:
        return None
    entry = store.peek_captcha(captcha_id)
    if not entry or not isinstance(entry.get("code"), str):
        return None
    return render_captcha_wav(entry["code"])


def verify_captcha(captcha_id: str, answer: str) -> bool:
    """Validasi dan langsung hanguskan tantangan CAPTCHA (sekali pakai, waktu-konstan)."""
    if not captcha_id or not answer:
        return False
    entry = store.consume_captcha(captcha_id)
    if not entry or not isinstance(entry.get("hash"), str):
        return False
    expected = entry["hash"]
    actual = _hash_answer(captcha_id, answer)
    return hmac.compare_digest(actual.encode(), expected.encode())
