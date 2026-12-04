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
import random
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
    "a": (730.0, 1180.0, 2500.0),
    "e": (510.0, 1860.0, 2540.0),
    "i": (290.0, 2240.0, 2960.0),
    "o": (490.0, 860.0, 2440.0),
    "u": (320.0, 880.0, 2280.0),
    "@": (490.0, 1460.0, 2480.0),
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
}

# (kind, dur_s, f1, f2, f3, voice_amp, noise_freq, noise_bw, noise_amp)
_CONSONANT_SPECS: Final[dict[str, tuple[str, float, float, float, float, float, float, float, float]]] = {
    "b": ("stop_voiced", 0.055, 220.0, 820.0, 2200.0, 0.32, 700.0, 450.0, 0.14),
    "d": ("stop_voiced", 0.055, 240.0, 1650.0, 2600.0, 0.32, 2200.0, 900.0, 0.18),
    "g": ("stop_voiced", 0.060, 230.0, 1450.0, 2200.0, 0.30, 1500.0, 750.0, 0.16),
    "j": ("affricate",   0.075, 260.0, 1950.0, 2700.0, 0.28, 3100.0, 1100.0, 0.34),
    "p": ("stop_unvoiced", 0.068, 300.0, 850.0, 2200.0, 0.0, 900.0, 600.0, 0.24),
    "t": ("stop_unvoiced", 0.070, 320.0, 1700.0, 2650.0, 0.0, 3200.0, 1200.0, 0.32),
    "s": ("fricative",   0.105, 340.0, 1650.0, 2700.0, 0.0, 5200.0, 1500.0, 0.42),
    "h": ("aspirate",    0.070, 480.0, 1350.0, 2450.0, 0.0, 1400.0, 1100.0, 0.28),
    "m": ("sonorant",    0.075, 270.0, 1020.0, 2250.0, 0.58, 0.0, 0.0, 0.0),
    "n": ("sonorant",    0.072, 280.0, 1450.0, 2450.0, 0.58, 0.0, 0.0, 0.0),
    "l": ("sonorant",    0.070, 350.0, 1080.0, 2720.0, 0.72, 0.0, 0.0, 0.0),
}


def _allpole_coeffs(freq: float, bw: float) -> tuple[float, float, float]:
    r = math.exp(-math.pi * bw / _SAMPLE_RATE)
    a1 = -2.0 * r * math.cos(math.tau * freq / _SAMPLE_RATE)
    a2 = r * r
    return (1.0 + a1 + a2), a1, a2


def _bandpass_coeffs(freq: float, bw: float) -> tuple[float, float, float]:
    r = math.exp(-math.pi * bw / _SAMPLE_RATE)
    a1 = -2.0 * r * math.cos(math.tau * freq / _SAMPLE_RATE)
    a2 = r * r
    return (1.0 - r), a1, a2


def _glottal_derivative(phase: float) -> float:
    """Turunan pulsa glotal Rosenberg yang halus untuk spektrum vokal alami."""
    tp, tn = 0.42, 0.16
    if phase < tp:
        return 0.5 * math.pi / tp * math.sin(math.pi * phase / tp)
    if phase < tp + tn:
        return -0.5 * math.pi / tn * math.sin(math.pi * (phase - tp) / tn)
    return 0.0


def _phoneme_targets(ph: str, next_vowel: tuple[float, float, float]) -> dict[str, float | str]:
    if ph in _VOWELS:
        f1, f2, f3 = _VOWELS[ph]
        return {
            "kind": "vowel",
            "dur": 0.145,
            "f1": f1, "f2": f2, "f3": f3,
            "voice": 1.0,
            "n_freq": next_vowel[0], "n_bw": 900.0, "n_amp": 0.035,
        }
    kind, dur, f1, f2, f3, voice, n_freq, n_bw, n_amp = _CONSONANT_SPECS[ph]
    if kind == "aspirate":
        f1, f2, f3 = next_vowel
    return {
        "kind": kind,
        "dur": dur,
        "f1": f1, "f2": f2, "f3": f3,
        "voice": voice,
        "n_freq": n_freq, "n_bw": n_bw, "n_amp": n_amp,
    }


def _synth_word(phonemes: tuple[str, ...], base_f0: float, end_fall: bool, rng: random.Random) -> list[float]:
    # Cari vokal referensi ke depan untuk koartikulasi h dan konsonan awal
    next_vowels: list[tuple[float, float, float]] = []
    cur_v = _VOWELS["@"]
    for ph in reversed(phonemes):
        if ph in _VOWELS:
            cur_v = _VOWELS[ph]
        next_vowels.append(cur_v)
    next_vowels.reverse()

    specs = [_phoneme_targets(ph, nv) for ph, nv in zip(phonemes, next_vowels)]
    total_dur = sum(float(sp["dur"]) for sp in specs)
    total_samples = max(1, int(_SAMPLE_RATE * total_dur))

    # Bangun segmen sampel dengan koartikulasi antar-fonem dan filter kaskade F1-F4
    out: list[float] = []
    phase = 0.0
    prev_noise_in = 0.0
    z1 = [0.0, 0.0]
    z2 = [0.0, 0.0]
    z3 = [0.0, 0.0]
    z4 = [0.0, 0.0]
    nb = [0.0, 0.0]
    b4, a41, a42 = _allpole_coeffs(3450.0, 260.0)

    global_idx = 0
    for idx, sp in enumerate(specs):
        dur = float(sp["dur"])
        n = max(1, int(_SAMPLE_RATE * dur))
        kind = str(sp["kind"])
        prev_sp = specs[idx - 1] if idx > 0 else sp
        next_sp = specs[idx + 1] if idx + 1 < len(specs) else sp

        f1_c, f2_c, f3_c = float(sp["f1"]), float(sp["f2"]), float(sp["f3"])
        f1_p, f2_p, f3_p = float(prev_sp["f1"]), float(prev_sp["f2"]), float(prev_sp["f3"])
        f1_n, f2_n, f3_n = float(next_sp["f1"]), float(next_sp["f2"]), float(next_sp["f3"])
        voice_amp = float(sp["voice"])
        n_freq, n_bw, n_amp = float(sp["n_freq"]), float(sp["n_bw"]), float(sp["n_amp"])
        if n_amp > 0.0 and n_freq > 0.0:
            nb0, na1, na2 = _bandpass_coeffs(n_freq, max(120.0, n_bw))
        else:
            nb0, na1, na2 = 0.0, 0.0, 0.0

        # Refresh koefisien resonator tiap 32 sampel (2 ms) agar koartikulasi mulus & ringan
        b1 = a11 = a12 = b2 = a21 = a22 = b3 = a31 = a32 = 0.0
        for i in range(n):
            u = i / n
            word_u = global_idx / total_samples
            global_idx += 1

            # Intonasi alami: naik ringan di awal, turun halus di akhir kata
            pitch_contour = 1.04 - (0.14 if end_fall else 0.08) * word_u
            vibrato = 1.0 + 0.005 * math.sin(math.tau * 4.8 * (global_idx / _SAMPLE_RATE))
            f0 = base_f0 * pitch_contour * vibrato
            phase = (phase + f0 / _SAMPLE_RATE) % 1.0

            # Amplop alami per jenis fonem (closure -> burst -> transisi halus)
            if kind == "stop_unvoiced":
                if u < 0.52:
                    v_env, fr_env = 0.0, 0.0
                elif u < 0.68:
                    v_env, fr_env = 0.0, math.sin(math.pi * (u - 0.52) / 0.16)
                else:
                    v_env, fr_env = 0.12 * ((u - 0.68) / 0.32), 0.38 * (1.0 - (u - 0.68) / 0.32)
            elif kind == "stop_voiced":
                if u < 0.45:
                    v_env, fr_env = 0.55 * math.sin(math.pi * u / 0.9), 0.0
                elif u < 0.65:
                    v_env, fr_env = 0.7, math.sin(math.pi * (u - 0.45) / 0.20)
                else:
                    v_env, fr_env = 0.85, 0.12 * (1.0 - (u - 0.65) / 0.35)
            elif kind == "affricate":
                if u < 0.35:
                    v_env, fr_env = (0.45 if voice_amp > 0 else 0.0), 0.0
                else:
                    v_env, fr_env = (0.75 if voice_amp > 0 else 0.0), math.sin(math.pi * (u - 0.35) / 0.65)
            elif kind in ("fricative", "aspirate"):
                v_env = math.sin(math.pi * u) ** 0.7
                fr_env = math.sin(math.pi * u) ** 0.55
            else:
                # Vokal & sonorant: attack/release lembut agar tidak ada klik sambungan
                edge = min(1.0, i / (0.014 * _SAMPLE_RATE), (n - i) / (0.014 * _SAMPLE_RATE))
                v_env = max(0.15, edge)
                fr_env = v_env

            # Kontur akhir kata turun lembut
            if idx == len(specs) - 1 and u > 0.72:
                tail = max(0.0, 1.0 - (u - 0.72) / 0.28)
                v_env *= tail
                fr_env *= tail

            if i % 32 == 0:
                if u < 0.25:
                    w = 0.5 + 2.0 * u
                    f1 = f1_p + (f1_c - f1_p) * w
                    f2 = f2_p + (f2_c - f2_p) * w
                    f3 = f3_p + (f3_c - f3_p) * w
                elif u > 0.75:
                    w = (u - 0.75) * 2.0
                    f1 = f1_c + (f1_n - f1_c) * w
                    f2 = f2_c + (f2_n - f2_c) * w
                    f3 = f3_c + (f3_n - f3_c) * w
                else:
                    f1, f2, f3 = f1_c, f2_c, f3_c
                b1, a11, a12 = _allpole_coeffs(f1, 68.0 if kind == "vowel" else 95.0)
                b2, a21, a22 = _allpole_coeffs(f2, 95.0 if kind == "vowel" else 140.0)
                b3, a31, a32 = _allpole_coeffs(f3, 140.0)

            glot = _glottal_derivative(phase) * voice_amp * v_env
            white = rng.uniform(-1.0, 1.0)
            # Aspirasi & frikatif lewat resonator pita sempit (tanpa nada siul sinus)
            if nb0 > 0.0:
                fric_bp = nb0 * (white - prev_noise_in) - na1 * nb[0] - na2 * nb[1]
                prev_noise_in = white
                nb[1], nb[0] = nb[0], fric_bp
            else:
                fric_bp = 0.0

            tract_in = glot + (white * 0.025 * v_env if kind == "vowel" else 0.0)
            y4 = b4 * tract_in - a41 * z4[0] - a42 * z4[1]
            z4[1], z4[0] = z4[0], y4
            y3 = b3 * y4 - a31 * z3[0] - a32 * z3[1]
            z3[1], z3[0] = z3[0], y3
            y2 = b2 * y3 - a21 * z2[0] - a22 * z2[1]
            z2[1], z2[0] = z2[0], y2
            y1 = b1 * y2 - a11 * z1[0] - a12 * z1[1]
            z1[1], z1[0] = z1[0], y1

            sample = y1 * 0.055 + fric_bp * 2.2 * n_amp * fr_env
            out.append(sample)

    return out


def render_captcha_wav(text: str) -> bytes:
    """Render audio WAV 16 kHz mono berisi ejaan karakter CAPTCHA dengan sintesis vokal alami."""
    rng = random.Random(secrets.randbits(64))
    chars = [ch for ch in text.upper() if ch in _PHONEME_WORD]
    base_f0 = _rand_float(168.0, 186.0)
    raw_samples: list[float] = [0.0] * int(_SAMPLE_RATE * 0.14)
    for idx, ch in enumerate(chars):
        raw_samples.extend(_synth_word(_PHONEME_WORD[ch], base_f0, end_fall=(idx == len(chars) - 1), rng=rng))
        raw_samples.extend([0.0] * int(_SAMPLE_RATE * 0.22))

    peak = max((abs(s) for s in raw_samples), default=1.0) or 1.0
    gain = 0.72 / peak
    pcm = bytearray()
    for s in raw_samples:
        noise = rng.uniform(-0.0025, 0.0025)
        val = math.tanh((s * gain + noise) * 1.15)
        pcm.extend(struct.pack("<h", int(max(-1.0, min(1.0, val)) * 32767)))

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
