---
name: sites-pro
description: Skill única para sites e desenvolvimento web. Cobre economia de tokens, criação de sites profissionais do briefing à entrega, direção de arte, copy, animação com qualidade e desempenho, código (HTML/CSS/JS, Next.js, Tailwind), SEO, acessibilidade, formulários e WhatsApp, web apps e áreas com login, testes com Playwright e publicação. Use em qualquer pedido de site, landing page, portfólio, página institucional, loja ou catálogo, redesign, animação de site, correção de bug, auditoria ou diagnóstico de site.
---

# Sites pro: criação, animação e desenvolvimento web

Objetivo: sites com padrão de estúdio digital. Cada um tem identidade própria, carrega rápido, anima com fluidez e leva o visitante a uma ação clara (WhatsApp, orçamento, compra, agendamento). O resultado comercial vem antes do efeito. Um site bonito que não deixa claro o que a empresa faz e como contratar falhou.

Baseada nas skills `sites-profissionais` e `apps-profissionais` (com as referências de engenharia, produto e marketing) e na `frontend-design` (Anthropic, Apache 2.0), condensadas num arquivo só.

---

## 0. Economia de tokens (vale do início ao fim da tarefa)

O maior desperdício é refazer. Um plano curto antes de codar custa menos que duas versões.

**Leitura**
- Procure antes de abrir: Grep e Glob para achar o trecho, depois Read só nas linhas necessárias (`offset`, `limit`).
- Não releia um arquivo que você acabou de editar ou ler.
- Nunca abra lockfiles, `node_modules`, `.next`, `dist`, arquivos minificados ou SVGs grandes sem motivo.
- Busca ampla em muitos arquivos vai para o agente `Explore`, que devolve só a conclusão.

**Comandos**
- Saída curta: `| tail -20`, `-q`, `--silent`, `--reporter=dot`, `--loglevel=error`.
- Instale com `npm ci --no-audit --no-fund --loglevel=error`.
- Log completo de build ou teste só quando falhar, e mesmo assim filtrado (`grep -iE "error|fail" | head -40`).
- Chamadas independentes vão juntas, na mesma rodada.

**Edição**
- Edit com o menor trecho único possível. Write só para arquivo novo ou reescrita total.
- Não cole na resposta o código que já está no arquivo: cite `caminho:linha`.

**Imagens**
- Capturas para conferência própria em `deviceScaleFactor: 1`, só nas larguras que importam.
- Use 2 apenas em imagem que a pessoa vai ver.
- O que dá para checar por script (rolagem lateral, erros de console, `alt` faltando, links) se checa por script. A imagem fica para o julgamento visual.

**Agentes e ferramentas**
- Delegue só tarefa grande e separável, com brief autocontido e limite de tamanho no relatório.
- Não carregue esquemas de ferramentas ou MCPs que não vai usar.

**Respostas**
- Curtas e diretas, sem repetir o pedido nem narrar cada ferramenta.
- Use tabela ou lista quando couber.
- Não reabra decisão já tomada pela pessoa.

**Sessão longa**
- Ao trocar de assunto, sugira `/compact` (resume a conversa) ou `/clear` (começa do zero).

---

## 1. Briefing

Use o que já existe na conversa, nos arquivos e no site ou perfil atual do cliente. Você precisa saber:

- o que a empresa vende, para quem e onde;
- a ação principal do visitante;
- os materiais reais: logo, fotos, cores, textos, depoimentos, contatos;
- as páginas obrigatórias, o prazo e a hospedagem ou domínio.

Pergunte só o que muda o projeto, numa rodada curta. Se faltar pouco, comece e declare o que supôs.

**Não invente dados.** Depoimentos, números, anos de mercado, prêmios, preços, endereço, CNPJ e clientes só entram se foram fornecidos. No lugar, coloque um marcador visível `[CONFIRMAR: ...]` e liste todos os marcadores na entrega. Dado de demonstração precisa parecer demonstração.

## 2. Formato

| Tipo | Quando usar | Estrutura de partida |
|---|---|---|
| Landing page | Uma oferta, uma ação, tráfego de anúncio | Promessa, prova, como funciona, oferta, dúvidas, ação |
| Institucional | Apresentar a empresa e gerar contato | Início, serviços, sobre, trabalhos, contato |
| Portfólio | O trabalho é o argumento | Trabalhos primeiro, processo, sobre, contato |
| Loja ou catálogo | Vender ou mostrar produtos | Busca e categorias, produto, carrinho ou pedido por WhatsApp |
| Web app ou painel | Tarefa recorrente com login | Fluxo principal de ponta a ponta primeiro (seção 7) |
| Redesign | Já existe um site | Diagnóstico, o que manter, nova versão |

- Corte a seção que não tem conteúdo real para sustentá-la.
- Em redesign, preserve as URLs indexadas ou planeje redirecionamentos 301.

## 3. Direção criativa

Trabalhe em duas passadas: **plano → confronto com o briefing → código.**

**Plano (poucas linhas):**
1. **Conceito:** uma frase que só serve para este cliente.
2. **Cores:** 4 a 6 hex com função (fundo, texto, destaque, apoio), partindo do logo.
3. **Tipografia:** uma ou duas famílias escolhidas pelo caráter da marca, com escala definida. Linhas com menos de 80 caracteres.
4. **Layout:** lógica do grid em uma frase e um wireframe ASCII do topo. Diga o alinhamento.
5. **Elemento marcante:** um só. O resto fica quieto para ele aparecer.

**Confronto:** se alguma escolha serviria para qualquer concorrente, refaça e diga o que mudou. Tire as escolhas do universo do cliente: materiais, lugar, ferramentas, vocabulário do setor. O briefing do cliente sempre vence, inclusive quando pede um dos visuais abaixo.

**Sinais de site genérico de IA** (evite, salvo pedido):
- gradiente roxo e azul, vidro fosco em tudo, neon sem motivo;
- fundo creme com serifada e terracota, ou quase preto com um único verde ácido;
- fileiras de cards iguais (ícone, título, duas linhas), mesmo raio e mesma sombra em tudo;
- rótulo minúsculo em caixa alta acima de cada título, numeração 01/02/03 em algo que não é sequência;
- uma palavra do título em outra cor ou itálico;
- "→" em todo botão, emoji como ícone, textos unidos por pontos no meio ("A · B · C");
- a mesma animação de subir e aparecer em todas as seções;
- frases vazias: "soluções inovadoras", "eleve seu negócio", "transforme sua experiência".

**Marca e imagens**
- Logo, fotos e produtos exatamente como fornecidos: sem redesenhar, recolorir nem distorcer.
- Foto real vale mais que banco de imagens. Se faltar, deixe o espaço preparado e diga qual foto falta, com enquadramento e proporção.
- Imagem de IA só para clima e textura, nunca apresentada como produto, equipe ou obra real.

## 4. Copy

- O topo responde em 5 segundos: o que é, para quem e o que fazer agora.
- Faça três títulos com ângulos diferentes (resultado, problema, diferencial concreto) e escolha o mais específico.
- Ordene a página pelas dúvidas de quem lê: o que é, serve para mim, posso confiar, como funciona ou quanto custa, o que faço agora.
- O botão diz o que acontece ("Pedir orçamento no WhatsApp"). Uma ação principal por página, repetida nos pontos de decisão.
- Trate objeções reais: preço, prazo, garantia, área atendida, pagamento.
- PT-BR natural, frases curtas. Corte adjetivo sem prova. Nada de urgência ou escassez falsa.
- Erros explicam como corrigir. Tela vazia convida a agir.

## 5. Animação com qualidade

**Propósito**
A animação guia o olhar, responde a uma ação ou cria o momento marcante. Planeje uma sequência de entrada bem feita e uma ou duas interações especiais, não animação em tudo.

**Fluidez (60 fps: cerca de 16 ms por quadro)**
- Anime só `transform` e `opacity`. `filter` com moderação.
- Nunca anime `width`, `height`, `top`, `left`, `margin` nem sombras pesadas. `backdrop-filter` grande também trava celular comum.
- `will-change` só durante a animação, removido depois. Nunca em massa.
- Sem eventos de scroll pesados:
  - `IntersectionObserver` para revelar elementos;
  - listeners `{ passive: true }`;
  - leituras e escritas de layout separadas, dentro de `requestAnimationFrame`.
- Animações ligadas à rolagem: CSS `animation-timeline: view()` ou `scroll()` dentro de `@supports`, com fallback estático.
- Transição entre páginas: View Transitions API com fallback.

**Tempo e curva**

| Elemento | Duração |
|---|---|
| Interface (hover, foco, toggle) | 150–250 ms |
| Elementos maiores, modais | 300–500 ms |
| Cena de abertura | até cerca de 900 ms |

- A saída é uns 25% mais rápida que a entrada.
- Stagger de 40–80 ms entre itens, com no máximo uns 6 itens escalonados.
- Curvas:
  - entrada com desaceleração: `cubic-bezier(0.22, 1, 0.36, 1)`;
  - saída com aceleração: `cubic-bezier(0.55, 0, 1, 0.45)`;
  - `linear` só em loops e barras de progresso;
  - molas (spring) para arrastar e soltar.

**Coreografia**
- Um elemento lidera e os outros seguem.
- Direção de movimento coerente na página inteira.
- Cada seção importante ganha um tratamento próprio, ou nenhum.

**Interação**
- Resposta visual ao toque em menos de 100 ms, com estado pressionado.
- Hover só em `@media (hover: hover) and (pointer: fine)`.

**Acessibilidade**
- `prefers-reduced-motion: reduce`: remova deslocamentos, parallax e zoom, e mantenha só fades curtos.
- Nada pisca mais de 3 vezes por segundo.
- Não sequestre a rolagem.
- Movimento automático com mais de 5 s precisa de botão de pausa.

**Robustez**
- O conteúdo aparece mesmo se o JS falhar. O estado oculto inicial é aplicado pelo script (ex.: classe `js` no `<html>`), nunca no CSS base.
- Animação não pode causar CLS: reserve o espaço.
- Espere `document.fonts.ready` antes de animar texto.
- Pause o que sai da tela.

**Ferramentas, da mais leve para a mais pesada**
1. CSS.
2. `IntersectionObserver` e Web Animations API.
3. Motion (antigo Framer Motion), em React.
4. GSAP com ScrollTrigger, só quando a linha do tempo justificar o peso.

Suavização de rolagem (tipo Lenis) só a pedido, e desligada com movimento reduzido.

**3D e canvas (Three.js, React Three Fiber)**
- Só com propósito. Carregue sob demanda (dynamic import) e mantenha uma imagem estática de fallback.
- DPR limitado a 2 (1,5 no celular) e render pausado fora da tela.
- Teste em celular médio.

**Como verificar** (Playwright já instalado: `require('playwright')`)
- **Movimento reduzido:** `page.emulateMedia({ reducedMotion: 'reduce' })` e confira que tudo continua visível.
- **Quadros-chave:** `document.getAnimations().forEach(a => { a.pause(); a.currentTime = t })` e capture início, meio e fim.
- **Celular lento:** CDP `Emulation.setCPUThrottlingRate` com `rate: 4`. Meça long tasks (`PerformanceObserver` `longtask`) e CLS (`layout-shift`) durante a rolagem.
- Relate os números medidos. Se não mediu, diga que não mediu.

## 6. Construção

**Tecnologia: a mais simples que atende**
- Landing ou poucas páginas: HTML, CSS e JS sem framework.
- Várias páginas, conteúdo que muda ou loja: Next.js (App Router) + TypeScript + Tailwind.
- Projeto existente: siga a estrutura, as bibliotecas e os padrões dele. Reescrever só com motivo e com o OK da pessoa.
- Antes de usar uma biblioteca, confira a documentação da versão instalada.

**Código**
- HTML semântico: um `h1`, títulos em ordem, `header`, `nav`, `main`, `section`, `footer`. Use nativo antes de ARIA (`button`, `dialog`, `details`).
- Tokens de design em variáveis CSS: cor, tipografia, espaço, raio, sombra, movimento.
- Cuidado com especificidade: classes que se anulam geram espaçamento errado entre seções.
- Mobile first. `clamp()` na tipografia. Nenhuma rolagem lateral a partir de 320 px.
- Componentes com estados: normal, hover, foco, pressionado, desativado, carregando, erro, vazio.
- Nenhuma chave secreta no código do navegador. Variáveis de ambiente documentadas, sem os valores.

**Formulários e contato**
- WhatsApp: `https://wa.me/55DDDNUMERO?text=` com a mensagem codificada (`encodeURIComponent`).
- Só os campos necessários (nome e WhatsApp bastam na maioria dos orçamentos), com `label` visível, erro que explica e confirmação de envio.
- Todo formulário precisa de destino real. Se não houver, diga na entrega e não simule o envio.
- Validação também no servidor, limite de envio e proteção contra spam.
- LGPD: aviso de privacidade ao coletar dados. Cookies de análise ou anúncio pedem consentimento.

## 7. Web apps, painéis e áreas com login

- **Partida:** Next.js + TypeScript + Tailwind. Supabase para banco, login e arquivos. Vercel para hospedagem (Railway para serviço sempre ligado).
- **Organização por funcionalidade:** tela, regra de negócio e acesso a dados separados. Tipos gerados do banco. Migrações versionadas, nunca mudança manual em produção.
- **Primeiro uma fatia completa:** login, uma tela, dado salvo de verdade, publicado em prévia. Depois amplie.
- **Supabase:** RLS em toda tabela exposta, testado com outro usuário.
- **Pagamento:** preço calculado no servidor. Pedido pago só após webhook com assinatura verificada. Teste aprovado, recusado, abandonado e reembolso. No Brasil, confirme Pix, boleto e parcelamento com o cliente.
- **IA no site:** responde só com o conteúdo aprovado, avisa que é IA, tem limite de gasto e caminho para falar com uma pessoa.

## 8. SEO

- `title` único (serviço + cidade em negócio local), até cerca de 60 caracteres.
- `meta description` até cerca de 155 caracteres.
- Open Graph com imagem de 1200×630 (o link circula no WhatsApp).
- `lang="pt-BR"`, canônica, favicon, `sitemap.xml`, `robots.txt`.
- JSON-LD do tipo certo (`LocalBusiness`, `Service`, `Product`), só com dados confirmados e visíveis na página.
- Negócio local: nome, endereço e telefone idênticos aos do Perfil da Empresa no Google.
- Uma página por intenção de busca, conteúdo a até 3 cliques e links internos descritivos.
- Respostas diretas a perguntas reais, o que ajuda também nas buscas com IA.
- Não prometa posição no Google.

## 9. Desempenho e acessibilidade

**Metas**
- LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1.
- Contraste de 4,5:1 (texto grande 3:1).
- Área de toque de cerca de 44 px.

**Ordem de ataque**
1. **Imagens:** WebP ou AVIF, com `width` e `height`, `srcset` e `loading="lazy"` fora da primeira tela. A imagem principal sem lazy e com `fetchpriority="high"`.
2. **Fontes:** no máximo 2 famílias, só os pesos usados, `font-display: swap`, pré-carregando a principal.
3. **Scripts de terceiros.**
4. **JS não usado:** componentes pesados via dynamic import.
5. **Cache.**
6. **Servidor.**

Meça antes e depois.

**Vídeo de fundo:** curto, mudo, comprimido e com `poster`.

**Acessibilidade**
- Teclado do começo ao fim, com foco visível e zoom de 200%.
- Menu móvel: o foco entra ao abrir, volta ao botão ao fechar e a tecla Esc fecha.
- `alt` descritivo, e `alt=""` nas imagens decorativas.

## 10. Testes e revisão (antes de dizer que está pronto)

Abra o site e olhe. Use Playwright com o Chromium já instalado:

- **Capturas:** 360, 768 e 1440 px, em escala 1 para a sua conferência. Corrija o que encontrar.
- **Checagens por script:**
  - rolagem lateral (`scrollWidth > innerWidth`);
  - erros de console;
  - links e botões com destino válido;
  - imagens sem `alt`;
  - um único `h1`.
- **Caminho que gera dinheiro:** abrir, navegar, clicar no WhatsApp ou enviar o contato.
- **Lighthouse ou axe:** só se o projeto já tiver. Instalar exige OK. Não cite nota de Lighthouse sem ter rodado.

**Checklist**
- [ ] Em 5 s fica claro o que é, para quem e o que fazer.
- [ ] Sem o logo, ainda pareceria deste cliente.
- [ ] Links, menu, formulário e WhatsApp funcionam.
- [ ] Nada cortado ou sobreposto, nem rolagem lateral no celular.
- [ ] Console sem erros.
- [ ] Animações fluidas, com movimento reduzido respeitado e sem CLS.
- [ ] Logo e fotos intactos. Nenhum dado inventado, e marcadores `[CONFIRMAR]` listados.
- [ ] Título, descrição, Open Graph e JSON-LD preenchidos.
- [ ] Um enfeite que não faz falta foi removido.

Relate só o que foi realmente testado.

## 11. Publicação e entrega

- Publicar (Vercel, Netlify, domínio do cliente) só quando a pessoa pedir.
- Antes de publicar, confira:
  - links, formulários e redirecionamentos;
  - página 404 e metadados;
  - medição (eventos de WhatsApp, formulário, telefone) e consentimento;
  - plano de volta à versão anterior.
- README curto: como rodar, onde trocar textos e imagens, como publicar, quais variáveis de ambiente existem.
- Resumo final em poucas linhas: conceito, o que foi testado, o que falta confirmar e próximo passo.
- Em ajustes, mude só o que foi pedido e preserve o resto.

## 12. Só diagnóstico

Se o pedido for avaliar um site existente, analise:
- clareza da oferta e conversão;
- visual e celular;
- animação;
- SEO, desempenho e acessibilidade.

Entregue os problemas em ordem de impacto no negócio, cada um com evidência e correção. Separe o que se resolve rápido do que exige projeto.
