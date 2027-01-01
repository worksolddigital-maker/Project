"""Separa a logo oficial 2027 (arte clara sobre preto) em camadas com transparência,
no tamanho original de 1254 px, para animar cada parte sem redesenhar nada.
Camadas: anel, letras (monograma), estrela, nome (WORK SOLD), linhas e texto da assinatura."""
import json
import numpy as np
from PIL import Image

SRC = 'assets/src/ws-logo-oficial-2027.jpg'
OUT = 'promo/img/'
a = np.asarray(Image.open(SRC).convert('RGB')).astype(float)
H, W, _ = a.shape
src = np.clip(a - 5, 0, None)
alpha = np.clip(src.max(2) / 232.0, 0, 1)
alpha[alpha < 0.025] = 0
rgb = np.clip(src / np.maximum(alpha, 1e-3)[..., None], 0, 255)

yy, xx = np.mgrid[0:H, 0:W]
CX, CY, R = 649.0, 497.5, 236.1
d = np.hypot(xx - CX, yy - CY)
estrela = (xx >= 852) & (xx <= 924) & (yy >= 450) & (yy <= 533)
banda_mono = yy < 760
anel = banda_mono & (np.abs(d - R) < 7) & ~estrela
letras = banda_mono & ~anel & ~estrela
nome = (yy >= 790) & (yy <= 885)
assin = (yy >= 895) & (yy <= 950)
cols = np.where((alpha[895:950] > 0.1).any(0))[0]
# separa as linhas da assinatura do texto pelo maior vão horizontal de cada lado
gaps = [(cols[i], cols[i + 1]) for i in range(len(cols) - 1) if cols[i + 1] - cols[i] > 20]
esq_fim, txt_ini = gaps[0]
txt_fim, dir_ini = gaps[-1]
linha_esq = assin & (xx <= esq_fim)
linha_dir = assin & (xx >= dir_ini)
texto = assin & (xx > esq_fim) & (xx < dir_ini)

def salva(nome_arq, m):
    out = np.zeros((H, W, 4), np.uint8)
    out[..., :3] = rgb.astype(np.uint8)
    out[..., 3] = (alpha * m * 255).astype(np.uint8)
    Image.fromarray(out, 'RGBA').save(OUT + nome_arq + '.png', optimize=True)

for n, m in [('anel', anel), ('letras', letras), ('estrela', estrela), ('nome', nome),
             ('linha-esq', linha_esq), ('linha-dir', linha_dir), ('assinatura', texto)]:
    salva(n, m)
json.dump({'tamanho': W, 'anel': {'cx': CX, 'cy': CY, 'r': R}, 'estrela': [888, 491],
           'linha_esq': [int(cols[0]), int(esq_fim)], 'linha_dir': [int(dir_ini), int(cols[-1])],
           'texto': [int(txt_ini), int(txt_fim)]}, open(OUT + 'logo2027.json', 'w'), indent=1)
print('ok', esq_fim, txt_ini, txt_fim, dir_ini)
