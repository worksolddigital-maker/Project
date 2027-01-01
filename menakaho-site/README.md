# Site da Vinícola Mena Kaho

Página única, em HTML, CSS e JavaScript sem framework, para a Vinícola Mena Kaho (Linha Eulália, Bento Gonçalves, RS). Substitui o site atual feito no Wix. A ação principal é agendar a visita pelo WhatsApp.

**Conceito:** o próprio nome. "Mena" significa condutor e "Kaho", ramo de videira. Um ramo dourado conduz a linha do tempo da família, do século XV em Maróstica até 2020. As cores saíram do material da vinícola:

| Cor | Hex | Origem |
|---|---|---|
| Basalto | `#1c1a17` | Pedra da Casa de Pedra |
| Rótulo | `#f5f2ec` | Papel dos rótulos Di Dio |
| Ouro | `#d6b469` | Medido no logotipo dourado oficial |
| Vinho | `#8e2433` | Carmim dos nomes das uvas nos rótulos |
| Veneziana | `#2d4a3e` | Janelas verdes do casarão |

**Tipografia:** Cormorant Garamond, que lembra a gravura clássica dos rótulos, e Jost, próxima das versaletes espaçadas de "VINÍCOLA" no logo. As duas são auto-hospedadas e estão sob a licença SIL OFL 1.1 (ver `assets/fonts/`).

## Como abrir no computador

```bash
cd menakaho-site
python3 -m http.server 8080
# abra http://localhost:8080
```

## Estrutura

```
index.html          página inteira, com SEO e JSON-LD (Winery)
404.html            página de erro
robots.txt, sitemap.xml
assets/css/site.css cores, tipos e espaços em variáveis no topo (:root)
assets/js/site.js   cabeçalho, menu do celular, revelações e botão de copiar o cupom
assets/img/         fotos em WebP em 2 ou 3 larguras, garrafas recortadas, logo, favicon, imagem de compartilhamento
assets/fonts/       fontes .woff2 e licenças
tools/verificar.js  testes com Playwright
```

## Onde trocar conteúdo

- **Textos, valores e links:** direto no `index.html`. Cada seção começa com um `<section id="...">`: `experiencias`, `historia`, `eventos`, `hospedaria`, `vinhos`, `clube`, `visite` e `duvidas`.
- **Valores das experiências:** na "Carta de experiências", elemento `item__preco` de cada item.
- **Links de WhatsApp:** seguem o formato `https://wa.me/55DDDNUMERO?text=` com a mensagem codificada. Agendamentos usam (54) 98163-0134 e o comercial usa (54) 98131-0097.
- **Fotos:** gere as mesmas larguras do `srcset` (ex.: `fachada-640.webp`, `-1024`, `-1600`) e mantenha `width`, `height` e `alt`.

## Testes

```bash
node tools/verificar.js            # capturas vão para tools/capturas/ (ignorada pelo git)
```

Com Playwright e Chromium instalados, o script confere:
- rolagem lateral em 360, 768 e 1440 px;
- erros de console e de rede;
- imagens quebradas ou sem `alt`;
- um único `h1` e âncoras internas;
- `rel=noopener` nos links externos;
- alvos de toque;
- menu do celular (foco e tecla Esc);
- movimento reduzido e o site sem JavaScript;
- CLS e tarefas longas com CPU 4x mais lenta;
- a página 404.

## Publicação

**Prévia no ar:** https://vinicola-menakaho.vercel.app. É o projeto `vinicola-menakaho` na Vercel, publicado a partir deste repositório com a pasta raiz `menakaho-site`.

- O `vercel.json` envia `X-Robots-Tag: noindex`, para a prévia ficar fora do Google enquanto houver itens a confirmar. Remova esse cabeçalho quando o site for para o domínio da vinícola.
- As tags `og:url` e `og:image` apontam para a prévia, para que o link mostre a imagem ao ser compartilhado no WhatsApp.
- O `.vercelignore` tira `tools/` e o README da publicação.

Antes de apontar o domínio:

1. **Loja virtual:** a loja fica no Wix, em `menakaho.com.br/loja-virtual-1`. Se o domínio principal sair do Wix, esse link para de funcionar. Mantenha a loja num subdomínio (ex.: `loja.menakaho.com.br`) e atualize os links, ou migre a loja.
2. **Redirecionamentos 301** das páginas antigas do Wix para as âncoras novas:

   | Página antiga | Destino novo |
   |---|---|
   | `/historia` | `/#historia` |
   | `/enoturismo` | `/#experiencias` |
   | `/hospedaria-casa-de-pedra` | `/#hospedaria` |
   | `/casarao-1920` | `/#eventos` |
   | `/evento-enogastronomicos` | `/#eventos` |
   | `/clubedevinhosmk` | `/#clube` |
   | páginas de linhas de vinho | `/#vinhos` |

3. **Domínio:** a canônica, o JSON-LD, o `robots.txt` e o `sitemap.xml` já usam `https://www.menakaho.com.br/`. Ao mudar o domínio, troque também as tags `og:` (hoje na prévia) e remova o `noindex` do `vercel.json`.
4. **Perfil da Empresa no Google:** confira se nome, endereço e telefone são idênticos aos do site.

## O que falta confirmar com a vinícola

| Item | Situação |
|---|---|
| Dias e horários de visitação | **Marcador visível no site** (`[CONFIRMAR: ...]` em "Como chegar") |
| Autorização de uso das fotos e do logotipo | Vieram do site atual e do Linktree da vinícola |
| Valores das 7 experiências | Copiados do site atual em jan/2027; o site avisa para confirmar ao agendar |
| Preço do clube (R$ 279,90/mês) e benefícios | Copiados da página do clube |
| Cupom PRIMEIRACOMPRA10 | Publicado no Linktree; confirmar se continua válido |
| Agenda de eventos | O PDF do Linktree está vencido (set–dez, com valores antigos) e ficou fora do site. Os eventos apontam para a Wine Locals, que mostra as datas atuais, e para o WhatsApp |
| Cave Lúcia Catarina | Confirmar onde fica. O site não afirma que as degustações de barrica acontecem no subsolo do casarão |
| Tombamento do casarão | O site diz só "tombado como patrimônio histórico", porque as páginas atuais citam o município e a colonização italiana |
| Agendamento obrigatório | Incluído no marcador de horários |
| Bloqueio de idade na entrada | Não incluído. O rodapé traz o aviso legal de bebida alcoólica |

## Fontes dos dados

Todos os textos foram conferidos contra o site atual (`menakaho.com.br`: história, enoturismo, hospedaria, Casarão 1920, clube, eventos, linha Di Dio, rodapé), o Linktree oficial (`linktr.ee/menakaho`), a agenda em PDF publicada lá e a página da vinícola na Wine Locals. O Instagram não abriu sem login, então nada dele foi usado.
