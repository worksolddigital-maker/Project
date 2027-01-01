---
name: motion-pro
description: Editor e motion designer nível estúdio para vídeos de produto, app, site e SaaS (promo de lançamento, demo de interface, teaser para Reels, TikTok e YouTube) e para animações de site no mesmo padrão. Cobre estrutura em batidas, câmera virtual, interface do produto em movimento, tipografia cinética com blur, transições assinatura (partículas, luz, morph), luz e acabamento, som no tempo da música, render com motion blur correto e QC de fluidez. Use em qualquer pedido de vídeo de produto, animação de interface, revelação de logo, promo curta ou hero animado de site.
---

# Motion pro: animação de produto e site nível estúdio

Objetivo: peças curtas, fluidas e caras de ver. O produto é o herói, a câmera nunca para de respirar, cada transição cai na batida e cada texto fica na tela o tempo certo para ser lido. Qualidade aqui é **controle**: poucos elementos, movimento com curva certa, acabamento limpo. Não é quantidade de efeitos.

---

## 0. DNA do estilo (medido nas referências)

Duas referências analisadas, ambas baixadas do TikTok:
- **Conceito de interface de app de música:** vertical, cerca de 11 s de peça antes da tela final.
- **Promo de marca com interface e partículas:** horizontal, cerca de 13 s.

| Traço | Referência vertical | Referência horizontal | Regra que sai disso |
|---|---|---|---|
| Cortes secos | Nenhum | Nenhum | **Um espaço contínuo.** As cenas se transformam umas nas outras: zoom, morph, varredura. |
| Quadros quase parados | 58% | 32% | Alternar **respiro** (leitura) e **gesto** (transição). A câmera vertical descansa; a horizontal deriva sempre um pouco. |
| Picos de movimento | 0,7 s e 1,8–2,2 s (painéis) | ~5,3 s e ~9,5 s (partículas) | **Uma ou duas transições grandes** por peça. O resto é suave. |
| Andamento da música | ~92 BPM | ~112 BPM | Música entre 90 e 120 BPM, com as transições nas batidas. |
| Paleta | Preto de ambiente + verde | Marrom profundo + laranja quente | Fundo escuro com **uma** cor de destaque da marca, com brilho só nela. |
| Tipografia | Frases curtas, palavra de destaque colorida | Revelação de desfocado para nítido, serifada elegante | Textos curtos, uma ideia por tela, entrada com blur. |
| Fechamento | Logo se montando + nome do produto | Logo e assinatura do estúdio | Termina em **logo + nome**, com respiro de cerca de 1 s. |

As durações, BPM e porcentagens acima foram medidos. Todos os outros números desta skill são **pontos de partida** para ajustar olhando o resultado.

**Limite:** as referências usam marcas de terceiros. Copie a técnica, nunca marca, interface, logo, frase ou trilha de outra empresa. Cada peça usa o produto, a marca e a voz do próprio cliente.

## 1. Regras de ouro

- **Mostre só o que o produto faz.** Telas, funções, números e depoimentos vêm do material do cliente. Se a tela for um conceito e não o produto real, isso fica claro para o cliente e, se for o caso, na peça.
- **Use a marca oficial.** Logo, cores e fonte dos arquivos oficiais, sem redesenhar.
- **Cuide da legibilidade primeiro.** Texto que não dá para ler no celular é texto que não existe.
- **Um elemento marcante por peça:** uma transição assinatura ou um gesto de câmera que a pessoa lembre. O resto fica quieto.
- **Prove antes de gastar.** Valide com stills e prévias em meia resolução, e só depois faça o render completo.

## 2. Estrutura em batidas

**Modelo de 12 a 15 s** (Reels, TikTok, Shorts):

| Tempo | Batida | O que acontece |
|---|---|---|
| 0–1,5 s | Gancho | Logo ou detalhe da interface surge do escuro (blur para nítido, leve empurrão de câmera). Nada de tela vazia no primeiro quadro. |
| 1,5–5 s | Demo | A interação real: digitar, clicar, um painel que abre, uma lista que se preenche. A câmera segue o foco da ação. |
| ~5 s | Transição assinatura | Partículas, varredura de luz ou morph, no tempo forte da música. |
| 5–10 s | Benefícios | 2 ou 3 frases curtas, uma por tela, cada uma com seu respiro. A interface pode continuar ao fundo, desfocada. |
| 10–12 s | Assinatura | Logo se montando + nome do produto, CTA opcional. Impacto sonoro no pouso. |
| último 1 s | Respiro | Quadro final limpo, que também serve de capa. |

**Outras durações:**
- **30 s:** duas demos e três benefícios.
- **6 s:** gancho, uma demo e logo.

**Formatos:**
- Faça a composição própria de cada formato. Não é só recortar.
- No **9:16**, textos e ação no centro, fora das faixas da interface:
  - cerca de 220 px no topo e 380 px na base (em 1080×1920);
  - cerca de 120 px à direita, onde ficam os botões do TikTok e do Reels.
- No **16:9**, use a largura para a câmera lateral e para as camadas em paralaxe.

## 3. Câmera virtual

- **A câmera está sempre viva:**
  - nos respiros, deriva lenta de 2 a 5% de escala ou alguns graus de giro ao longo do plano;
  - nunca congelada por completo, a não ser no quadro final.
- **Perfil de velocidade:** acelera para dentro da transição e desacelera ao chegar no respiro. Movimento linear só em deriva contínua de fundo.
- **Curvas:**

  | Movimento | Curva | Duração |
  |---|---|---|
  | Chegada (desacelera) | `cubic-bezier(0.16, 1, 0.3, 1)` | 700–1200 ms |
  | Saída para transição (acelera) | `cubic-bezier(0.7, 0, 0.84, 0)` | 300–500 ms |
  | Ida e volta | `cubic-bezier(0.83, 0, 0.17, 1)` | — |

- **Profundidade:**
  - interface em perspectiva (rotação de 8 a 20° em X ou Y);
  - camadas em Z diferentes para paralaxe;
  - desfoque nas camadas de trás (4 a 10 px) para isolar o foco.
- **Empurre para o detalhe** quando a ação acontece: o clique, o campo digitado, o número que muda. Depois recue para o contexto.

## 4. Interface do produto em movimento

- **Nitidez:** reconstrua a tela em HTML/CSS ou vetor sempre que possível. É mais nítido que uma captura ampliada e permite animar cada peça. Se usar captura, que seja em resolução alta e na proporção certa.
- **Digitação:**
  - 18 a 25 caracteres por segundo, com pequena variação, pausa antes da palavra importante e cursor piscando no fim;
  - o texto digitado é do caso de uso real do cliente.
- **Cursor:**
  - caminho em curva (Bézier), com aceleração e frenagem, parando um instante antes do clique;
  - o clique tem escala de 0,96 por 80 ms, um retorno em mola e um brilho curto no botão.
- **Painéis e listas:**
  - abrem com mola (leve passada e volta);
  - os itens entram escalonados, com 40 a 70 ms entre eles;
  - nada aparece "de estalo".
- **Destaque:** um elemento em foco por vez. O resto recua (menos opacidade, desfoque ou escala 0,98).
- **Vidro e brilho:** só onde a marca pede, com brilho na cor de destaque e bloom só nos realces.

## 5. Tipografia cinética

- **Entrada padrão (desfocado para nítido):**
  - blur de 12 para 0 px;
  - opacidade de 0 para 1;
  - deslocamento vertical de 8 para 0 px;
  - espaçamento entre letras fechando levemente;
  - 500 a 800 ms, curva de chegada.
- **Palavra a palavra:** 60 a 90 ms entre palavras. Por letra só em títulos muito curtos.
- **Tempo de leitura:** pelo menos (palavras ÷ 3) + 0,5 s, contado depois que a última palavra termina de entrar.
- **Saída:** mais rápida que a entrada (cerca de 60%), com blur subindo e leve deslocamento.
- **Palavra de destaque:** em vídeo é um recurso válido, uma palavra na cor da marca. Use em no máximo uma frase por peça, não em todas.
- **Tamanho mínimo:**
  - em 1080 px de largura, título de pelo menos 64 px e apoio de pelo menos 40 px;
  - confira numa miniatura de 360 px de largura, o tamanho real no celular.
- **Fonte:** uma ou duas famílias, escolhidas pelo caráter da marca, como a serifada elegante ou a sans geométrica das referências.

## 6. Transições assinatura (escolha uma, no máximo duas)

| Transição | Como fazer | Quando |
|---|---|---|
| **Dissolução por partículas ou fumaça** | Máscara de ruído animada (shader com ruído fractal sobre um limiar que avança), borda brilhante na cor de destaque, partículas saindo da borda | Virada de ato: da demo para o resultado |
| **Varredura de luz** | Faixa de brilho que cruza a tela e revela a cena seguinte por trás | Troca limpa e rápida |
| **Morph ou elemento compartilhado** | O mesmo objeto (logo, botão, cartão) muda de forma e posição e vira a próxima cena | Ligar duas ideias sem corte |
| **Zoom com desfoque** | A câmera mergulha num elemento, o desfoque cresce no meio do caminho e a próxima cena nasce dele | Entrar num detalhe |
| **Corte por forma** | Uma forma igual em duas cenas (círculo → logo) | Ritmo sem efeito pesado |

- **Duração:** 300 a 600 ms. O ponto mais intenso cai **na batida**.
- **Som:** sempre acompanhada de riser antes e impacto ou whoosh no ponto.

## 7. Luz, cor e acabamento

- **Base:**
  - fundo escuro com gradiente radial suave ou um ambiente desfocado;
  - vinheta leve;
  - uma cor de destaque da marca e neutros. Nada de arco-íris.
- **Brilho:** bloom com limiar alto, só em realces, logo e cor de destaque. Nunca uma névoa geral que lava o contraste.
- **Grão:** fino (2 a 4%) contra banding no gradiente escuro. Teste a compressão, porque grão demais vira ruído no app.
- **Consistência:** a mesma direção de luz e a mesma temperatura de cor do começo ao fim.
- **Evite:** aberração cromática forte, lens flare genérico, efeito de brilho em tudo.

## 8. Som

- **Música:** 90 a 120 BPM, original ou licenciada. Monte uma grade de batidas e encaixe nela transições, entradas de texto e o pouso do logo.
- **Efeitos:**
  - whoosh nos movimentos grandes de câmera;
  - ticks e cliques discretos na interface e na digitação;
  - riser de cerca de 1 s antes da transição assinatura;
  - impacto grave no logo.
- **Com locução:** a música abaixa sob a voz (ducking) e a fala fica na frente.
- **Master:**
  - −14 LUFS integrado;
  - pico de no máximo −1,5 dBTP antes do encode, porque o AAC sobe o pico;
  - sincronia de no máximo 1 quadro.

## 9. Produção neste ambiente

**Ferramentas disponíveis e testadas no projeto `worksold-video`:**
- Three.js e HTML/CSS renderizados quadro a quadro no Chromium headless, com toda animação em função do tempo `t` (render determinístico);
- FFmpeg para o encode;
- numpy para áudio. O scipy não vem instalado neste container, e o `tools/audio.py` do projeto depende dele, então instalar exige OK do usuário.

**Como renderizar a animação:**
- **Cenas 3D:** `window.renderFrame(t)`, como em `worksold-video/tools/render.js`.
- **Timelines CSS/WAAPI:** pausar e posicionar com `document.getAnimations().forEach(a => { a.pause(); a.currentTime = t*1000 })`.
- **GSAP:** `timeline.pause().seek(t)`.
- **Nunca** grave a tela em tempo real: o render por quadro é o que garante a fluidez.

**Motion blur correto:**
- Renderize subquadros (8 por quadro final, obturador de 180°) e tire a média.
- Ou entregue a 60 fps sem mistura.
- **Não** misture só 2 quadros (`tmix=frames=2`): isso gera imagem dupla em movimento rápido, defeito já encontrado no QC deste projeto.

**Iteração econômica:**
1. Stills nos tempos-chave.
2. Prévia em meia resolução (540×960 ou 960×540).
3. Render final completo.

Peça aprovação entre as etapas quando o trabalho for grande.

**Animação em site:** os mesmos princípios valem para um hero animado (interface em perspectiva, câmera ligada à rolagem, texto com blur). As regras de desempenho e acessibilidade da web estão na skill `sites-pro`, seção 5: só `transform`/`opacity`, movimento reduzido e nada de sequestro de rolagem.

**Equipe:**
- `roteirista`: frases e locução;
- `motion-3d`: cena e câmera;
- `sound-designer`: trilha, efeitos e mix;
- `editor-formatos`: encode e versões;
- `revisor-qc` e `guardiao-marca`: antes de entregar.

## 10. QC de fluidez (antes de entregar)

- **Tremulação:** série de brilho médio por quadro. Um salto isolado de 1 a 3 quadros é defeito (ex.: reflexo que pisca).
- **Trancos:** diferença entre quadros vizinhos. Picos fora das transições planejadas indicam salto de animação ou quadro repetido.
- **Imagem dupla:** abra quadros no meio dos movimentos mais rápidos e procure texto ou borda duplicada.
- **Respiros:** cada frase fica legível pelo tempo mínimo da seção 5.
- **Áreas seguras:** no 9:16, nada importante nas faixas do topo, da base e da direita.
- **Miniatura:** o quadro reduzido a 360 px de largura ainda se lê.
- **Folha de contato:** a cada 0,5 s em peças curtas, mais quadro a quadro nas transições. Abra as imagens e olhe.
- **Som:** −14 LUFS, pico de no máximo −1 dBTP no arquivo final e impactos no quadro do evento.
- **Marca:** logo, cores e nomes corretos, e nenhuma função ou dado inventado.
- **Honestidade:** relate o que foi medido e o que foi visto. Áudio é medido, não ouvido.

## 11. Entrega

| Versão | Especificação |
|---|---|
| 9:16 | 1080×1920, 30 fps (ou 60 sem mistura) |
| 16:9 | 1920×1080 |
| Comum a todas | H.264 yuv420p BT.709, AAC 48 kHz, −14 LUFS |

- **Capa:** o quadro final limpo, com logo e nome.
- **Nomes de arquivo claros e versionados:** `cliente_produto_9x16_v1.mp4`.
- **Resumo curto:**
  - conceito;
  - música (e a licença dela);
  - especificações;
  - o que foi verificado e o que depende de revisão humana.
