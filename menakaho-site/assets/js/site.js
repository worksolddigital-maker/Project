// Vinícola Mena Kaho: cabeçalho, menu, movimento na rolagem e cópia do cupom.
// O conteúdo aparece mesmo sem este arquivo: os estados ocultos só valem com a classe "js".
(() => {
  const raiz = document.documentElement;
  raiz.classList.add('js');
  const temIO = 'IntersectionObserver' in window;
  const reduz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Cabeçalho sólido e barra de agendamento depois da abertura
  const topo = document.querySelector('[data-topo]');
  const hero = document.querySelector('[data-hero]');
  const barra = document.querySelector('[data-barra-whats]');
  const menu = document.getElementById('menu');
  if (hero && temIO) {
    new IntersectionObserver(([e]) => {
      const passou = !e.isIntersecting;
      if (topo) {
        topo.classList.toggle('is-solido', passou);
        if (!passou) topo.classList.remove('is-oculto');
      }
      if (barra) barra.classList.toggle('is-visivel', passou);
    }, { rootMargin: '-80px 0px 0px 0px' }).observe(hero);
  } else if (topo) {
    topo.classList.add('is-solido');
  }

  // O cabeçalho sai ao descer e volta ao subir. Nunca some com o foco dentro dele,
  // com o menu aberto ou logo depois de um clique num link interno.
  if (topo) {
    let ultimoY = window.scrollY;
    let agendado = false;
    let trava = 0;
    document.addEventListener('click', (e) => {
      if (e.target.closest && e.target.closest('a[href^="#"]')) trava = performance.now() + 1400;
    });
    topo.addEventListener('focusin', () => topo.classList.remove('is-oculto'));
    window.addEventListener('scroll', () => {
      if (agendado) return;
      agendado = true;
      requestAnimationFrame(() => {
        agendado = false;
        const y = window.scrollY;
        const d = y - ultimoY;
        if (Math.abs(d) < 8) return;
        ultimoY = y;
        const ocultar = d > 0 && topo.classList.contains('is-solido') && performance.now() > trava
          && !topo.contains(document.activeElement) && !(menu && menu.open);
        topo.classList.toggle('is-oculto', ocultar);
      });
    }, { passive: true });
  }

  // Índice de cada item, usado nas cascatas do CSS (var(--i))
  const indexar = (itens, max = 8) => itens.forEach((el, i) => el.style.setProperty('--i', Math.min(i, max)));
  document.querySelectorAll('.carta__lista').forEach((l) => indexar([...l.children], 5));
  document.querySelectorAll('[data-prateleira]').forEach((l) => indexar([...l.children]));
  document.querySelectorAll('[data-escalonar]').forEach((l) => {
    indexar([...(l.matches('table') ? l.querySelectorAll('tr') : l.children)]);
  });
  if (menu) indexar([...menu.querySelectorAll('nav a')]);

  // Títulos das seções: cada palavra vira um pedaço animado. Leitores de tela recebem o
  // texto inteiro pelo aria-label, e as palavras soltas ficam escondidas deles.
  const titulos = [];
  if (temIO && !reduz) {
    document.querySelectorAll('main h2').forEach((h) => {
      if (h.children.length) return;
      const texto = h.textContent.trim().replace(/\s+/g, ' ');
      const palavras = texto.split(' ');
      const passo = palavras.length > 1 ? Math.min(70, 620 / (palavras.length - 1)) : 0;
      const casca = document.createElement('span');
      casca.setAttribute('aria-hidden', 'true');
      palavras.forEach((p, i) => {
        const s = document.createElement('span');
        s.className = 'p';
        s.textContent = p;
        s.style.setProperty('--d', Math.round(i * passo) + 'ms');
        casca.appendChild(s);
        if (i < palavras.length - 1) casca.appendChild(document.createTextNode(' '));
      });
      h.setAttribute('aria-label', texto);
      h.textContent = '';
      h.appendChild(casca);
      h.classList.add('titulo-anim');
      titulos.push(h);
    });
  }

  // Textos que seguem os títulos
  const surgir = document.querySelectorAll([
    '.sec-cabeca > p', '.sec-cabeca > .acoes', '.carta__grupo', '.carta__rodape',
    '.historia__nome > p', '.casarao__texto > p', '.casarao__texto > .btn',
    '.hospedaria__texto > p', '.hospedaria__texto > .acoes', '.loja > *',
    '.clube__lead', '.clube__preco', '.clube__texto > .btn',
    '.visite__endereco', '.visite__horario', '.visite .acoes',
  ].join(','));
  surgir.forEach((el) => el.setAttribute('data-surgir', ''));
  document.querySelectorAll('.loja > :nth-child(2)').forEach((el) => el.style.setProperty('--d', '360ms'));

  // Revelações na rolagem
  const alvos = document.querySelectorAll('[data-revelar], [data-prateleira], [data-surgir], [data-escalonar], [data-cortina]');
  const todos = [...alvos, ...titulos];
  if (temIO && !reduz) {
    const io = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.01 });
    todos.forEach((el) => io.observe(el));
  } else {
    todos.forEach((el) => el.classList.add('is-in'));
  }

  // Menu no celular (dialog nativo: foco preso, Esc fecha). Fecha com uma saída curta.
  const abrir = document.querySelector('[data-abrir-menu]');
  if (menu && abrir && typeof menu.showModal === 'function') {
    abrir.setAttribute('aria-expanded', 'false');
    const fechar = () => {
      if (!menu.open) return;
      if (reduz || menu.classList.contains('is-fechando')) { menu.close(); return; }
      menu.classList.add('is-fechando');
      const fim = (e) => {
        if (e && e.target !== menu) return;
        menu.removeEventListener('animationend', fim);
        clearTimeout(reserva);
        if (menu.open) menu.close();
      };
      const reserva = setTimeout(fim, 400);
      menu.addEventListener('animationend', fim);
    };
    abrir.addEventListener('click', () => {
      menu.showModal();
      abrir.setAttribute('aria-expanded', 'true');
    });
    menu.querySelector('[data-fechar-menu]').addEventListener('click', fechar);
    menu.addEventListener('cancel', (e) => { e.preventDefault(); fechar(); });
    menu.addEventListener('close', () => {
      menu.classList.remove('is-fechando');
      abrir.setAttribute('aria-expanded', 'false');
      abrir.focus({ preventScroll: true });
    });
    // Links internos fecham na hora, para a página rolar até a seção.
    menu.querySelectorAll('nav a').forEach((a) => a.addEventListener('click', () => menu.close()));
  } else if (abrir) {
    raiz.classList.add('sem-dialog');
    abrir.hidden = true;
  }

  // Copiar cupom
  document.querySelectorAll('[data-copiar]').forEach((btn) => {
    if (!navigator.clipboard || !window.isSecureContext) return;
    btn.hidden = false;
    const cupom = btn.closest('.cupom');
    const aviso = cupom && cupom.querySelector('.cupom__aviso');
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copiar);
        if (aviso) aviso.textContent = 'Cupom copiado.';
        if (cupom) cupom.classList.add('is-copiado');
      } catch (err) {
        if (aviso) aviso.textContent = 'Não foi possível copiar. O cupom é ' + btn.dataset.copiar + '.';
      }
    });
  });
})();
