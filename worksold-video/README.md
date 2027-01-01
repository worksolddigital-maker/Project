# Work Sold — vídeo publicitário 3D

## Promo 9:16 com a identidade 2027 (`promo/`)

Peça de 17,4 s para Reels, Stories e TikTok, só sobre a Work Sold: nenhum site ou marca de cliente aparece.
Preto com metal champanhe, tipografia serifada com entrada desfocada e trilha original a 100 BPM.

| Tempo | Batida | O que acontece |
|---|---|---|
| 0–3,0 s | Gancho | Estrela da logo, o anel se desenha a partir dela, o monograma WS surge do desfoque e recebe um brilho |
| 3,0 s | Transição | A câmera mergulha no anel e a cena seguinte nasce dentro do círculo |
| 3,0–8,4 s | Demo | "Sites profissionais, sob medida." Um site em linhas se monta num celular: Estratégia (planta), Inovação (blocos), Tecnologia (clique e rolagem) |
| 8,4 s | Transição | Varredura de luz |
| 8,4–12,6 s | Benefício | "Transforme sua presença digital em resultados." com brilho em "resultados" |
| 12,6–17,4 s | Assinatura | A logo completa se monta (impacto em 13,8 s), "Fale com a gente" e @worksold, quadro final limpo |

- **Logo:** camadas separadas por `tools/logo2027_camadas.py` a partir de `assets/src/ws-logo-oficial-2027.jpg` (arquivo oficial), sem redesenho. A recomposição reproduz o original com erro médio de 0,9/255.
- **Celular:** ilustração genérica em barras e blocos (`promo/main.js`, `BLOCOS`), sem texto nem marca, para mostrar o serviço sem usar trabalho de cliente.
- **Textos:** frases oficiais da Work Sold (slogan do banner e roteiro aprovado do filme anterior).
- **Fontes:** Cormorant Garamond e Jost (SIL OFL 1.1, licenças em `promo/fonts/`).
- **Trilha e efeitos:** sintetizados do zero em `tools/promo_audio.py` (só numpy), sem material de terceiros.

Reproduzir:

```bash
python3 tools/logo2027_camadas.py                             # camadas da logo em promo/img/
python3 tools/promo_audio.py                                  # audio/promo_trilha.wav
node tools/render_promo.js stills out/stills/promo 3 7.2 13.8 # conferência
node tools/render_promo.js final out/frames_promo 30 8        # 8 subquadros por quadro (obturador de 180°)
# master: ganho linear e limitador com sobreamostragem (−14 LUFS, pico real abaixo de −1,5 dBTP)
ffmpeg -i audio/promo_trilha.wav -af "volume=7.2dB,aresample=192000,alimiter=limit=0.78:attack=1:release=80:level=disabled,aresample=48000" -c:a pcm_s24le audio/promo_master.wav
# encode: H.264 yuv420p BT.709 + AAC 48 kHz
(cd out/frames_promo && ls seg_*.mkv | sed "s/^/file '/; s/$/'/" > lista.txt)
ffmpeg -f concat -safe 0 -i out/frames_promo/lista.txt -i audio/promo_master.wav -map 0:v -map 1:a \
  -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset slow -crf 16 -profile:v high \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 192k -ar 48000 \
  -movflags +faststart out/worksold_promo_9x16_v1.mp4
```

## Filme de 43 s (identidade anterior)

Filme de 43 s em duas versões — 16:9 (1920×1080) e 9:16 para Reels (1080×1920) — com narração em português, cenas 3D em tempo real e os sites do portfólio
(Lucindo Café e Doceria, Sensuale Cosméticos, ProGym Fitness) exibidos em celulares 3D.

## Entregas (`out/`)

| Arquivo | Uso |
|---|---|
| `worksold_comercial_16x9_30fps.mp4` | Versão principal (YouTube, site, WhatsApp, LinkedIn). H.264 + AAC, −14 LUFS, com motion blur. |
| `worksold_comercial_16x9_60fps.mp4` | Mesma edição em 60 fps (movimento mais fluido em telas que suportam). |
| `worksold_thumbnail.jpg` | Capa/miniatura 16:9 (quadro do encerramento). |
| `worksold_reels_9x16_30fps.mp4` | Versão vertical para Reels/Stories/TikTok, com layout próprio (textos nas áreas seguras). |
| `worksold_reels_capa.jpg` | Capa da versão vertical. |

## Roteiro e estrutura

| Tempo | Cena | Locução |
|---|---|---|
| 0–6 s | Barra de busca 3D de vidro digitando "seu negócio" | "Seu cliente está procurando por você na internet... O que ele encontra?" |
| 6–11 s | Foto oficial da marca + título do banner | "Na Work Sold, a gente transforma a sua presença digital em resultados." |
| 11–16 s | Três celulares 3D sobem do chão refletivo | "Criamos sites profissionais, sob medida, com um design que valoriza a sua marca." |
| 16–24 s | Portfólio: Lucindo → Sensuale → ProGym (câmera em travelling) | "Como a Lucindo, Café e Doceria... a Sensuale Cosméticos... e a ProGym Fitness." |
| 24–28 s | Os 5 celulares em arco | "Projetos pensados para cada tela, e para o seu público." |
| 28–34 s | Ladrilhos de vidro com ícones dos valores | "Inovação. Resultados. Confiança. Parceria." |
| 34–43 s | Logo 3D extrudado (impacto) + encerramento com CTA | "Work Sold. Estratégia, inovação e tecnologia para o seu negócio crescer. Fale com a gente." |

## Como foi feito

- **3D**: Three.js (`scene/`), renderizado quadro a quadro no Chromium headless (`tools/render.js`).
  Toda animação é função do tempo, então o render é determinístico. A versão 9:16 usa a mesma cena
  com câmera, deslocamento de lente e disposição próprios (`scene/index.html?fmt=v`, `FMT=v` no render).
- **Logo 3D**: as letras W e S foram vetorizadas do arquivo oficial do logo (`tools/vectorize_logo.py`, potrace)
  e extrudadas — não é um redesenho.
- **Sites**: capturas enviadas pelo cliente, recortadas para a tela dos celulares (`tools/prep_images.py`).
- **Locução**: ElevenLabs, voz "Gabriel — Friendly Brazilian Ad Voice", modelo eleven_v4 (`audio/vo_raw.mp3`).
  A fala foi cortada nas pausas e reposicionada para respirar com as cenas (`tools/audio.py`, lista `SEGS`).
- **Trilha e efeitos**: compostos e sintetizados do zero em Python (`tools/audio.py`), sem samples de terceiros.
- **Mix**: ducking da trilha sob a voz, EQ/compressão na voz, master em −14 LUFS / −1 dBTP (`tools/mix.sh`).

## Reproduzir

```bash
npm install                                   # three, fontes Poppins, ícones Lucide
python3 tools/prep_images.py && python3 tools/vectorize_logo.py
NODE_PATH=$(npm root -g) node tools/render.js frames 60 0 2580 out/frames60
NODE_PATH=$(npm root -g) FMT=v node tools/render.js frames 60 0 2580 out/frames60v
python3 tools/audio.py && tools/mix.sh
tools/encode.sh 16x9 out/frames60 && tools/encode.sh 9x16 out/frames60v
```

## Licenças

- Fonte Poppins (SIL OFL), ícones Lucide (ISC), Three.js (MIT).
- Música e efeitos: originais, gerados neste projeto.
- Logo, foto e capturas de sites: materiais fornecidos pela Work Sold.
