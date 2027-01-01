"""Trilha e efeitos da promo 9:16 da Work Sold, sintetizados do zero (só numpy).
100 BPM, lá menor. A grade de eventos segue promo/main.js:
  0,0 s estrela (sino) · 0,15–1,6 s anel se desenhando (brilho subindo) · 1,62 s segundo brilho
  2,0–3,0 s subida · 3,0 s mergulho no anel (whoosh + grave) e entra o pulso
  3,25 s contornos · 4,8–5,9 s ticks dos blocos · 7,2 s clique · 7,35 s rolagem · 8,1–8,6 s varredura de luz
  12,45 s a música recua · 12,6 s estrela · 12,9–13,8 s prato invertido · 13,8 s impacto do monograma
Saída: audio/promo_trilha.wav (48 kHz, estéreo, sem normalizar; o master é feito no ffmpeg)."""
import wave
import numpy as np

SR = 48000
DUR = 17.4
N = int(SR * DUR)
BEAT = 0.6
rng = np.random.default_rng(2027)
L = np.zeros(N); R = np.zeros(N)


def mf(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def tt(n):
    return np.arange(n) / SR


def add(sig, t0, gain=1.0, pan=0.0):
    i0 = int(t0 * SR)
    if i0 >= N:
        return
    gl = gain * np.cos((pan + 1) * np.pi / 4)
    gr = gain * np.sin((pan + 1) * np.pi / 4)
    if sig.ndim == 1:
        sig = sig[: N - i0]
        L[i0:i0 + len(sig)] += sig * gl
        R[i0:i0 + len(sig)] += sig * gr
    else:
        sig = sig[:, : N - i0]
        L[i0:i0 + sig.shape[1]] += sig[0] * gain
        R[i0:i0 + sig.shape[1]] += sig[1] * gain


def onepole_lp(x, fc):
    a = np.exp(-2 * np.pi * fc / SR)
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)):
        acc = (1 - a) * x[i] + a * acc
        y[i] = acc
    return y


def bandpass_sweep(x, f0, f1, q=2.5):
    """biquad passa-banda com frequência central variando de f0 a f1 (exponencial)."""
    n = len(x)
    fc = f0 * (f1 / f0) ** (np.arange(n) / max(1, n - 1))
    y = np.zeros(n); x1 = x2 = y1 = y2 = 0.0
    for i in range(n):
        w = 2 * np.pi * fc[i] / SR
        al = np.sin(w) / (2 * q); c = np.cos(w); a0 = 1 + al
        b0 = al / a0; b2 = -al / a0; a1 = -2 * c / a0; a2 = (1 - al) / a0
        yi = b0 * x[i] + b2 * x2 - a1 * y1 - a2 * y2
        x2, x1 = x1, x[i]; y2, y1 = y1, yi; y[i] = yi
    return y


def env_adsr(n, a, d, s, r):
    e = np.full(n, s)
    na, nd, nr = int(a * SR), int(d * SR), int(r * SR)
    e[:na] = np.linspace(0, 1, na, endpoint=False) if na else e[:na]
    e[na:na + nd] = np.linspace(1, s, nd, endpoint=False)[: max(0, min(nd, n - na))]
    if nr:
        e[-nr:] *= np.linspace(1, 0, nr)
    return e


# ---------- instrumentos ----------
def pad(notas, dur, gain=0.11):
    n = int(dur * SR); t = tt(n); out = np.zeros((2, n))
    for k, m in enumerate(notas):
        for det, lado in ((-0.11, 0), (0.11, 1)):
            f = mf(m) * 2 ** (det / 12)
            ph = rng.uniform(0, 2 * np.pi)
            s = sum(np.sin(2 * np.pi * f * h * t + ph * h) / h ** 1.6 for h in range(1, 6))
            out[lado] += s
    env = env_adsr(n, 0.9, 0.4, 0.85, min(1.4, dur * 0.45))
    trem = 1 + 0.06 * np.sin(2 * np.pi * 0.23 * t)
    out = out * env * trem * gain / len(notas)
    return np.vstack([onepole_lp(out[0], 2400), onepole_lp(out[1], 2400)])


def pluck(m, gain=0.16, dec=0.9):
    n = int(1.6 * SR); t = tt(n); f = mf(m)
    s = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t) + 0.12 * np.sin(2 * np.pi * 3 * f * t)
    e = np.exp(-t / (dec * 0.35)) * np.minimum(1, t / 0.004)
    return s * e * gain


def sino(m, gain=0.18, dec=2.2):
    n = int(3.2 * SR); t = tt(n); f = mf(m); s = np.zeros(n)
    for razao, amp, dd in ((1, 1, 1), (2.756, 0.45, 0.6), (5.404, 0.22, 0.35), (8.93, 0.1, 0.2)):
        s += amp * np.sin(2 * np.pi * f * razao * t) * np.exp(-t / (dec * dd))
    return s * np.minimum(1, t / 0.002) * gain


def kick(gain=0.55):
    n = int(0.5 * SR); t = tt(n)
    f = 48 + 90 * np.exp(-t / 0.045)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t / 0.18) * gain


def hat(gain=0.05):
    n = int(0.09 * SR); t = tt(n)
    x = rng.normal(0, 1, n); x = np.diff(np.concatenate([[0], x]))
    return x * np.exp(-t / 0.018) * gain


def whoosh(dur, f0, f1, gain=0.35, q=1.8):
    n = int(dur * SR); t = tt(n)
    x = rng.normal(0, 1, n)
    y = bandpass_sweep(x, f0, f1, q)
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2.2
    return y * e * gain


def tick(f, gain=0.05, dec=0.014):
    n = int(0.08 * SR); t = tt(n)
    tom = np.sin(2 * np.pi * f * t) * np.exp(-t / dec)
    ruido = np.diff(np.concatenate([[0], rng.normal(0, 1, n)])) * np.exp(-t / 0.004) * 0.25
    return (tom + ruido) * gain


def riser(dur, gain=0.25):
    n = int(dur * SR); t = tt(n); p = t / dur
    ruido = bandpass_sweep(rng.normal(0, 1, n), 400, 6000, 1.2) * p ** 2.5
    tom = np.sin(2 * np.pi * np.cumsum(220 * 2 ** (p * 2)) / SR) * 0.15 * p ** 3
    return (ruido + tom) * gain


def impacto(gain=0.9):
    n = int(2.6 * SR); t = tt(n)
    f = 38 + 60 * np.exp(-t / 0.08)
    boom = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.9)
    golpe = onepole_lp(rng.normal(0, 1, n), 900) * np.exp(-t / 0.06) * 0.9
    return (boom + golpe) * gain


def prato_invertido(dur, gain=0.22):
    n = int(dur * SR); t = tt(n)
    x = np.diff(np.concatenate([[0], rng.normal(0, 1, n)]))
    return x * (t / dur) ** 3 * gain


# ---------- harmonia ----------
AM9 = [57, 60, 64, 67, 71]; FMAJ9 = [53, 57, 60, 64, 67]; DM9 = [50, 53, 57, 60, 64]
EM7 = [52, 55, 59, 62, 66]; FMAJ7 = [53, 57, 60, 64, 69]; E7SUS = [52, 57, 59, 62]
FIM = [45, 57, 60, 64, 71]
progressao = [(3.0, FMAJ9, 41), (4.8, AM9, 45), (6.6, DM9, 38), (8.4, EM7, 40), (10.2, FMAJ7, 41), (12.0, E7SUS, 40)]

# abertura: pad suspenso
add(pad(AM9, 3.6, 0.10), 0.0)
add(sino(88, 0.16), 0.0, pan=0.35)                 # estrela
add(sino(95, 0.06, 1.2), 0.02, pan=0.5)
for k, m in enumerate([76, 79, 83, 86, 88, 91]):    # brilho subindo com o anel
    add(sino(m, 0.045, 0.9), 0.15 + k * 0.24, pan=-0.5 + k * 0.2)
add(sino(93, 0.08, 1.4), 1.62, pan=0.2)
add(riser(1.0, 0.22), 2.0)
add(whoosh(0.9, 300, 4200, 0.5), 2.55, pan=-0.1)     # mergulho (pico perto de 3,0 s)
add(impacto(0.45), 3.0)

# pulso e harmonia do portfólio à frase
for t0, acorde, baixo in progressao:
    dur = 1.8 if t0 < 12.0 else 0.62
    add(pad(acorde, dur + 0.9, 0.09), t0)
    for b in range(int(round(dur / BEAT))):
        tb = t0 + b * BEAT
        if tb >= 12.45:
            break
        add(kick(0.5 if b == 0 else 0.38), tb)
        add(hat(0.05), tb + BEAT / 2, pan=0.3)
        add(pluck(baixo, 0.22, 1.1), tb)
        sup = [m + 12 for m in acorde[1:]]
        for c in range(2):
            m = sup[(b * 2 + c) % len(sup)]
            add(pluck(m, 0.07, 0.8), tb + c * BEAT / 2, pan=(-0.45 if c == 0 else 0.45))
# site sendo construído: traço fino dos contornos, ticks dos blocos, clique e rolagem
add(whoosh(1.4, 2500, 7000, 0.05, 3.0), 3.25, pan=0.2)
for k in range(8):                                   # um tick a cada 3 blocos (4,8 s + i·0,05 s)
    add(tick(2200 + 180 * (k % 4), 0.05), 4.8 + k * 0.15, pan=-0.4 + 0.11 * k)
add(tick(1500, 0.11, 0.010), 7.2, pan=-0.15)          # clique (aperta)
add(tick(1900, 0.07, 0.008), 7.28, pan=-0.15)         # clique (solta)
add(whoosh(0.8, 500, 1800, 0.13), 7.35, pan=0.1)     # rolagem
add(whoosh(0.65, 1500, 9000, 0.3, 2.2), 8.08, pan=0.0)   # varredura de luz
add(sino(86, 0.07, 1.6), 8.4, pan=-0.2)

# assinatura
add(sino(88, 0.15), 12.6, pan=0.35)
add(prato_invertido(0.9, 0.2), 12.9)
add(riser(1.2, 0.14), 12.6)
add(impacto(0.95), 13.8)
add(pad(FIM, 3.7, 0.12), 13.8)
add(sino(81, 0.09, 2.4), 13.8, pan=-0.3)
add(sino(88, 0.07, 2.4), 13.82, pan=0.3)
for k, m in enumerate([69, 72, 76, 79]):
    add(pluck(m, 0.06, 1.4), 14.3 + k * 0.3, pan=-0.3 + k * 0.2)

# reverberação (IR sintética, estéreo descorrelacionado) e mistura
ir_n = int(2.4 * SR); ti = tt(ir_n)
irL = rng.normal(0, 1, ir_n) * np.exp(-ti / 0.55); irR = rng.normal(0, 1, ir_n) * np.exp(-ti / 0.55)
irL[: int(0.012 * SR)] = 0; irR[: int(0.017 * SR)] = 0
irL /= np.sqrt((irL ** 2).sum()); irR /= np.sqrt((irR ** 2).sum())


def conv(x, h):
    m = len(x) + len(h) - 1; nfft = 1 << (m - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(x, nfft) * np.fft.rfft(h, nfft), nfft)[: len(x)]


wetL, wetR = conv(L, irL), conv(R, irR)
mixL = L + 0.32 * wetL; mixR = R + 0.32 * wetR
fade = np.ones(N); nf = int(0.9 * SR); fade[-nf:] = np.linspace(1, 0, nf) ** 1.5
mix = np.vstack([mixL, mixR]) * fade
mix /= np.abs(mix).max() / 0.7
pcm = (mix.T * 32767).astype(np.int16)
with wave.open('audio/promo_trilha.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print('audio/promo_trilha.wav', DUR, 's')
