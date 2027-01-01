// Vinícola Mena Kaho: cabeçalho, menu, revelações na rolagem e cópia do cupom.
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
  if (hero && temIO) {
    new IntersectionObserver(([e]) => {
      const passou = !e.isIntersecting;
      if (topo) topo.classList.toggle('is-solido', passou);
      if (barra) barra.classList.toggle('is-visivel', passou);
    }, { rootMargin: '-80px 0px 0px 0px' }).observe(hero);
  } else if (topo) {
    topo.classList.add('is-solido');
  }

  // Menu no celular (dialog nativo: foco preso, Esc fecha)
  const menu = document.getElementById('menu');
  const abrir = document.querySelector('[data-abrir-menu]');
  if (menu && abrir && typeof menu.showModal === 'function') {
    abrir.setAttribute('aria-expanded', 'false');
    abrir.addEventListener('click', () => {
      menu.showModal();
      abrir.setAttribute('aria-expanded', 'true');
    });
    menu.querySelector('[data-fechar-menu]').addEventListener('click', () => menu.close());
    menu.addEventListener('close', () => {
      abrir.setAttribute('aria-expanded', 'false');
      abrir.focus({ preventScroll: true });
    });
    menu.querySelectorAll('nav a').forEach((a) => a.addEventListener('click', () => menu.close()));
  } else if (abrir) {
    raiz.classList.add('sem-dialog');
    abrir.hidden = true;
  }

  // Revelações: itens da carta, linha do tempo e prateleira de garrafas
  const alvos = document.querySelectorAll('[data-revelar], [data-prateleira]');
  if (temIO && !reduz) {
    const io = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.01 });
    alvos.forEach((el) => io.observe(el));
  } else {
    alvos.forEach((el) => el.classList.add('is-in'));
  }

  // Copiar cupom
  document.querySelectorAll('[data-copiar]').forEach((btn) => {
    if (!navigator.clipboard || !window.isSecureContext) return;
    btn.hidden = false;
    const aviso = btn.closest('.cupom') && btn.closest('.cupom').querySelector('.cupom__aviso');
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copiar);
        if (aviso) aviso.textContent = 'Cupom copiado.';
      } catch (err) {
        if (aviso) aviso.textContent = 'Não foi possível copiar. O cupom é ' + btn.dataset.copiar + '.';
      }
    });
  });
})();
