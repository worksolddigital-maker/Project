/* JC English Journey — movimento cinematográfico, interações, teste, formulário e conteúdo do Supabase. */
{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const C = window.CONTENT || {}, D = window.JCData;
  const track = (n, p) => D && D.track(n, p);

  /* ---------- toast ---------- */
  const toastEl = $("#toast");
  let toastT;
  const toast = (m) => { toastEl.textContent = m; toastEl.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove("show"), 3400); };
  window.JCToast = toast;

  /* ---------- títulos palavra por palavra ---------- */
  const splitEl = (el) => {
    let i = 0;
    const wrap = (t) => t.split(/(\s+)/).map((p) => (/^\s+$/.test(p) ? " " : p ? `<span class="w"><span class="wi" style="--i:${i++}">${esc(p)}</span></span>` : "")).join("");
    el.innerHTML = [...el.childNodes].map((n) => {
      if (n.nodeType === 3) return wrap(n.textContent);
      if (n.nodeName === "BR") return "<br>";
      const tag = n.nodeName.toLowerCase();
      return `<${tag}>${wrap(n.textContent)}</${tag}>`;
    }).join("");
  };
  $$("[data-split]").forEach(splitEl);

  /* ---------- revelações ---------- */
  const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { rootMargin: "0px 0px -8% 0px", threshold: 0.14 }) : null;
  const observe = (scope) => $$("[data-reveal],[data-split],.final", scope).forEach((el) => {
    if (el.closest(".hero")) return;
    io ? io.observe(el) : el.classList.add("in");
  });
  observe(document);
  // cortinas de imagem: o recorte esconde o próprio elemento do observador, então observa-se o pai
  const wipeIo = io ? new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { $$("[data-wipe]", e.target).forEach((w) => w.classList.add("in")); wipeIo.unobserve(e.target); }
  }), { threshold: 0.2 }) : null;
  new Set($$("[data-wipe]").map((w) => w.parentElement)).forEach((p) => (wipeIo ? wipeIo.observe(p) : $$("[data-wipe]", p).forEach((w) => w.classList.add("in"))));

  // abertura: barras de cinema abrem (CSS) e o texto do hero entra em seguida
  const fontsReady = document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1400))]) : Promise.resolve();
  // espera a abertura 3D (quando ela roda) e então revela o texto do hero
  Promise.all([fontsReady, window.__jcEntry || Promise.resolve(false)]).then(([, played]) => requestAnimationFrame(() => {
    const introDelay = reduce ? 0 : played ? 0.2 : 0.35;
    $$(".hero [data-reveal], .hero [data-split]").forEach((el, k) => {
      el.style.setProperty("--d", (introDelay + k * 0.12).toFixed(2) + "s");
      el.classList.add("in");
    });
  }));

  /* ---------- palavra que gira ---------- */
  const rot = $("#rot");
  if (rot && C.rotator && !reduce) {
    let k = 0;
    fontsReady.then(() => { rot.style.width = rot.querySelector(".rot-w").getBoundingClientRect().width + "px"; });
    setInterval(() => {
      if (document.hidden) return;
      const cur = rot.querySelector(".rot-w:not(.out)");
      k = (k + 1) % C.rotator.length;
      const nx = document.createElement("span");
      nx.className = "rot-w pre"; nx.textContent = C.rotator[k];
      rot.appendChild(nx);
      rot.style.width = nx.getBoundingClientRect().width + "px";
      requestAnimationFrame(() => requestAnimationFrame(() => { cur && cur.classList.add("out"); nx.classList.remove("pre"); }));
      setTimeout(() => cur && cur.remove(), 900);
    }, 2600);
  }

  /* ---------- contadores ---------- */
  $$("[data-count]").forEach((el) => {
    const to = +el.dataset.count, pre = el.dataset.pre || "";
    if (reduce || !io) return;
    el.textContent = pre + "0";
    const ob = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      ob.disconnect();
      setTimeout(() => {
        const t0 = performance.now(), dur = 1500 + Math.min(1000, to);
        const step = (t) => { const p = clamp((t - t0) / dur); el.textContent = pre + Math.round(to * (1 - Math.pow(1 - p, 4))).toLocaleString("pt-BR"); if (p < 1) requestAnimationFrame(step); };
        requestAnimationFrame(step);
      }, 1500);
    }, { threshold: 0.6 });
    ob.observe(el);
  });

  /* ---------- navegação ---------- */
  const nav = $("#nav"), burger = $("#burger"), links = $("#links");
  const setMenu = (open) => { nav.classList.toggle("open", open); burger.setAttribute("aria-expanded", String(open)); burger.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu"); root.style.overflow = open ? "hidden" : ""; };
  burger.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
  links.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });
  const navMap = $$(".links a[href^='#']:not(.links-cta)").map((a) => ({ a, sec: $(a.getAttribute("href")) })).filter((x) => x.sec);

  /* ---------- desafio (cena fixa) ---------- */
  const pain = $("#desafio"), painA = $("#painA"), painB = $("#painB"), pains = $$("#pains li"), painNum = $("#painNum"), painBar = $("#painBar");
  const stm = $("#statement"), resolve = $("#resolve");
  const words = stm.textContent.trim().split(/\s+/);
  stm.innerHTML = words.map((w, i) => `<span class="sw${i >= words.length - 1 ? " hl" : ""}">${esc(w)}</span>`).join(" ");
  const sws = $$(".sw", stm);

  /* ---------- roteiro: trilho horizontal fixo ---------- */
  const trackWrap = $("#trackWrap"), trackEl = $("#track"), fb = $("#flightbar"), prev = $("#railPrev"), next = $("#railNext");
  const pinMQ = matchMedia("(min-width: 900px) and (min-height: 560px)");
  let pinOn = false, trackMax = 0;
  function setupTrack() {
    pinOn = pinMQ.matches && !reduce;
    root.classList.toggle("no-pin", !pinOn);
    trackEl.style.transform = "";
    if (pinOn) {
      const last = trackEl.lastElementChild, pad = parseFloat(getComputedStyle(trackEl).paddingLeft) || 20;
      trackMax = Math.max(0, last.offsetLeft + last.offsetWidth + pad - trackEl.clientWidth);
      trackWrap.style.height = innerHeight + trackMax + "px";
    } else { trackWrap.style.height = ""; trackMax = 0; }
    req();
  }
  const cardStep = () => { const c = trackEl.querySelector(".mod"); return c ? c.getBoundingClientRect().width + 20 : 320; };
  const railMove = (dir) => {
    if (pinOn) {
      const total = trackWrap.offsetHeight - innerHeight;
      scrollBy({ top: dir * cardStep() * (total / Math.max(1, trackMax)), behavior: reduce ? "auto" : "smooth" });
    } else trackEl.scrollBy({ left: dir * cardStep(), behavior: reduce ? "auto" : "smooth" });
  };
  prev.addEventListener("click", () => railMove(-1));
  next.addEventListener("click", () => railMove(1));
  trackEl.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") { e.preventDefault(); railMove(1); } if (e.key === "ArrowLeft") { e.preventDefault(); railMove(-1); } });
  trackEl.addEventListener("scroll", () => { if (!pinOn) req(); }, { passive: true });

  /* ---------- quadro a quadro (rolagem) ---------- */
  const fig = $(".hero-fig"), mock = $("#mock"), reelRow = $("#reels");
  const depth = { 25: false, 50: false, 75: false, 100: false };
  let ticking = false;
  function frame() {
    ticking = false;
    const vh = innerHeight, y = scrollY;

    // desafio
    const pr = pain.getBoundingClientRect();
    const p = clamp(-pr.top / Math.max(1, pain.offsetHeight - vh));
    painBar.parentElement.style.setProperty("--p", p.toFixed(4));
    let on = 0;
    pains.forEach((li, i) => { const v = p > 0.03 + i * 0.11; li.classList.toggle("on", v); if (v) on = i + 1; });
    painNum.textContent = String(Math.max(1, on));
    const b = p > 0.52;
    painA.classList.toggle("out", b); painB.classList.toggle("on", b);
    const lit = Math.floor(clamp((p - 0.54) / 0.2) * (sws.length + 0.001));
    sws.forEach((w, i) => w.classList.toggle("lit", i < lit));
    resolve.classList.toggle("on", p > 0.78);

    // trilho
    let fp;
    if (pinOn) {
      const r = trackWrap.getBoundingClientRect();
      fp = clamp(-r.top / Math.max(1, trackWrap.offsetHeight - vh));
      trackEl.style.transform = `translate3d(${(-fp * trackMax).toFixed(1)}px,0,0)`;
      prev.disabled = fp < 0.01; next.disabled = fp > 0.99;
    } else {
      const max = trackEl.scrollWidth - trackEl.clientWidth;
      fp = max > 0 ? trackEl.scrollLeft / max : 0;
      prev.disabled = trackEl.scrollLeft < 4; next.disabled = trackEl.scrollLeft > max - 4;
    }
    fb.style.setProperty("--fp", fp.toFixed(4));

    // mockup endireita ao entrar
    if (mock) { const r = mock.getBoundingClientRect(); mock.style.setProperty("--mp", clamp((r.top - vh * 0.2) / (vh * 0.65)).toFixed(3)); }

    // reels: colunas alternadas flutuam em sentidos opostos (só em telas largas)
    if (reelRow && !reduce && innerWidth > 900) {
      const r = reelRow.getBoundingClientRect();
      if (r.bottom > -100 && r.top < vh + 100) {
        const rp = clamp((vh - r.top) / (vh + r.height)) - 0.5;
        reelRow.querySelectorAll(".reel-a").forEach((a, i) => a.style.setProperty("--py", (rp * (i % 2 ? -46 : 46)).toFixed(1) + "px"));
      }
    }

    // hero: janela acompanha o ponteiro e desce devagar
    if (fig && y < vh * 1.2 && !reduce) fig.style.transform = `translate3d(0,${(y * 0.08).toFixed(1)}px,0) rotateY(${(ptr.x * 5).toFixed(2)}deg) rotateX(${(-ptr.y * 4).toFixed(2)}deg)`;

    // nav
    nav.classList.toggle("solid", y > 30);
    let act = null;
    for (const m of navMap) { const r = m.sec.getBoundingClientRect(); if (r.top < vh * 0.45 && r.bottom > vh * 0.45) act = m.a; }
    navMap.forEach((m) => m.a.classList.toggle("act", m.a === act));

    // profundidade de leitura
    const pct = ((y + vh) / Math.max(1, document.documentElement.scrollHeight)) * 100;
    for (const k of [25, 50, 75, 100]) if (!depth[k] && pct >= k - (k === 100 ? 2 : 0)) { depth[k] = true; track("scroll_depth", { pct: k }); }
  }
  const ptr = { x: 0, y: 0 };
  const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  addEventListener("scroll", req, { passive: true });
  addEventListener("resize", () => { clearTimeout(window.__rt); window.__rt = setTimeout(setupTrack, 150); });
  if (fig) fig.style.transformStyle = "preserve-3d";
  addEventListener("pointermove", (e) => { if (!fine) return; ptr.x = (e.clientX / innerWidth) * 2 - 1; ptr.y = (e.clientY / innerHeight) * 2 - 1; req(); }, { passive: true });
  fontsReady.then(setupTrack);
  setupTrack();

  /* ---------- cartões que viram ---------- */
  $$(".flip").forEach((b) => b.addEventListener("click", () => b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") === "true" ? "false" : "true")));

  /* ---------- teste rápido ---------- */
  const quiz = $("#quiz"), Q = C.quiz || [];
  let qi = 0, score = 0, answers = [];
  const dots = () => `<div class="q-dots">${Q.map((q, i) => `<i class="${i < answers.length ? (answers[i] === q.c ? "ok" : "no") : i === qi ? "cur" : ""}"></i>`).join("")}</div>`;
  const renderQ = () => {
    const q = Q[qi];
    quiz.innerHTML = `<div class="q-top">${dots()}<span class="q-count">${qi + 1} de ${Q.length}</span></div><p class="q-q">${esc(q.q)}</p>
      <div class="q-opts">${q.a.map((a, i) => `<button type="button" class="q-opt" data-i="${i}"><span class="k">${"ABC"[i]}</span><span>${esc(a)}</span></button>`).join("")}</div>
      <p class="q-tip"></p><div class="q-foot"></div>`;
  };
  const answer = (i) => {
    const q = Q[qi];
    answers.push(i); if (i === q.c) score++;
    $$(".q-opt", quiz).forEach((b, k) => { b.disabled = true; if (k === q.c) b.classList.add("ok"); else if (k === i) b.classList.add("no"); });
    $(".q-tip", quiz).textContent = (i === q.c ? "Isso mesmo! " : "Quase! ") + q.tip;
    $(".q-dots", quiz).outerHTML = dots();
    $(".q-foot", quiz).innerHTML = `<button type="button" class="btn btn-red btn-sm" data-q="next">${qi < Q.length - 1 ? "Próxima pergunta" : "Ver meu resultado"}</button>`;
    $("[data-q=next]", quiz).focus({ preventScroll: true });
  };
  let lastScore = null;
  const result = async () => {
    const r = [...(C.quizResults || [])].reverse().find((x) => score >= x.min) || { title: "", text: "" };
    lastScore = score;
    quiz.innerHTML = `<div class="q-res"><p class="q-badge">Resultado do seu check-in</p><p class="q-score">${score}<small> / ${Q.length}</small></p><h3>${esc(r.title)}</h3><p>${esc(r.text)}</p>
      <div class="row"><a class="btn btn-red" href="#investimento" data-track="quiz-result-cta">Quero o curso completo</a><button type="button" class="btn btn-ghost" data-q="restart">Refazer o teste</button></div><p class="q-saved"></p></div>`;
    const res = await D.add("quiz", { score, total: Q.length, level: r.title, answers });
    const el = $(".q-saved", quiz);
    if (el && res.ok) el.textContent = "Resultado anônimo registrado.";
  };
  quiz.addEventListener("click", (e) => {
    const b = e.target.closest(".q-opt");
    if (b && !b.disabled) return answer(+b.dataset.i);
    if (e.target.closest("#quizStart,[data-q=restart]")) { qi = 0; score = 0; answers = []; renderQ(); track("quiz_start"); $(".q-opt", quiz).focus({ preventScroll: true }); return; }
    if (e.target.closest("[data-q=next]")) { qi++; if (qi < Q.length) { renderQ(); $(".q-opt", quiz).focus({ preventScroll: true }); } else result(); }
  });

  /* ---------- formulário ---------- */
  const form = $("#lead"), st = $("#leadStatus"), btn = $("#leadBtn"), wa = $("#f-wa");
  const errText = (code) => {
    const c = String(code || "");
    if (c.includes("whatsapp")) return "Confira o número de WhatsApp, com DDD.";
    if (c.includes("email")) return "Confira o e-mail digitado.";
    if (c.includes("name")) return "Escreva seu nome para continuarmos.";
    if (c.includes("consent")) return "Marque a autorização de contato para enviar.";
    if (c.includes("rate_limited")) return "Recebemos muitas tentativas. Aguarde alguns minutos e tente de novo.";
    return "Não foi possível enviar agora. Tente de novo em instantes ou chame no Instagram @teachercrisactivities.";
  };
  wa.addEventListener("input", () => {
    const d = wa.value.replace(/\D/g, "").slice(0, 11);
    let v = d;
    if (d.length > 2) v = `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length > 6) v = `(${d.slice(0, 2)}) ${d.slice(2, d.length > 10 ? 7 : 6)}-${d.slice(d.length > 10 ? 7 : 6)}`;
    wa.value = v;
  });
  let started = false;
  form.addEventListener("focusin", () => { if (!started) { started = true; track("form_start"); } });
  form.addEventListener("input", (e) => { if (e.target.getAttribute("aria-invalid")) e.target.removeAttribute("aria-invalid"); });
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = $("#f-name").value.trim(), digits = wa.value.replace(/\D/g, ""), email = $("#f-email").value.trim();
    const bad = [];
    if (name.length < 2) bad.push($("#f-name"));
    if (digits.length < 10) bad.push(wa);
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) bad.push($("#f-email"));
    $$("[aria-invalid]", form).forEach((x) => x.removeAttribute("aria-invalid"));
    bad.forEach((x) => x.setAttribute("aria-invalid", "true"));
    if (!$("#f-ok").checked) bad.push($("#f-ok"));
    if (bad.length) { st.className = "f-status err"; st.textContent = !$("#f-ok").checked && bad.length === 1 ? errText("consent") : "Confira os campos destacados."; bad[0].focus(); return; }
    btn.disabled = true; btn.textContent = "Enviando…";
    const res = await D.add("leads", {
      name, whatsapp: digits, email: email || null,
      destination: $("#f-dest").value.trim() || null,
      level: (form.querySelector("input[name=level]:checked") || {}).value || null,
      message: $("#f-msg").value.trim() || null,
      consent: true, quiz_score: lastScore
    });
    btn.disabled = false; btn.textContent = "Enviar meu contato";
    if (res.ok) { st.className = "f-status ok"; st.textContent = "Recebido! A equipe da Teacher Cris vai falar com você em breve."; form.reset(); toast("Contato enviado com sucesso"); }
    else { st.className = "f-status err"; st.textContent = errText(res.error); }
  });

  /* ---------- analytics: seções, cliques, FAQ ---------- */
  track("page_view", { title: document.title });
  if (io) {
    const seen = new Set();
    const so = new IntersectionObserver((es) => es.forEach((e) => {
      const id = e.target.dataset.sec;
      if (e.isIntersecting && !seen.has(id)) { seen.add(id); track("section_view", { id }); }
    }), { threshold: 0.35 });
    $$("[data-sec]").forEach((s) => so.observe(s));
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a,button");
    if (!a) return;
    if (a.hasAttribute("data-checkout") || /pay\.kiwify/.test(a.getAttribute("href") || "")) track("checkout_click", { id: a.dataset.track || "link" });
    else if (a.dataset.track) track("cta_click", { id: a.dataset.track });
    if (a.hasAttribute("data-ig")) track("instagram_click");
  });
  $$("#qa details").forEach((d, i) => d.addEventListener("toggle", () => { if (d.open) track("faq_open", { i }); }));

  /* ---------- reels: vídeo mudo em loop nos cards; clique abre o vídeo com som ---------- */
  const reelBox = $("#reelBox"), reelFrame = $("#reelFrame"), reelOpen = $("#reelOpen");
  const codeOk = (c) => /^[A-Za-z0-9_-]{5,40}$/.test(c || "");
  const vidSrc = (p) => (typeof p === "string" && (/^assets\/[\w.-]+\.(mp4|webm)$/.test(p) || /^https:\/\/[^\s"'<>]+$/.test(p)) ? p : "");
  const saveData = !!(navigator.connection && navigator.connection.saveData);
  const autoLoop = !reduce && !saveData;
  let reelBack = null;

  // cards: o vídeo só baixa perto da tela, toca quando está visível e pausa fora dela
  const liveIo = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => {
    const v = e.target.querySelector(".reel-vid"); if (!v) return;
    if (e.isIntersecting && e.intersectionRatio >= 0.35 && reelBox.hidden && !document.hidden) {
      if (!v.src) v.src = v.dataset.src;
      const pr = v.play(); if (pr && pr.catch) pr.catch(() => {});
    } else v.pause();
  }), { threshold: [0, 0.35, 0.7] }) : null;
  function setupReelVideos() {
    $$(".reel-a[data-video]").forEach((a) => {
      const src = vidSrc(a.dataset.video), media = a.querySelector(".reel-media");
      if (!src || !media || media.querySelector(".reel-vid")) return;
      const img = media.querySelector("img");
      const v = document.createElement("video");
      v.className = "reel-vid"; v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true;
      v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("aria-hidden", "true");
      v.preload = "none"; v.disablePictureInPicture = true; v.dataset.src = src;
      if (img) v.poster = img.currentSrc || img.src;
      v.addEventListener("playing", () => a.classList.add("is-live"));
      v.addEventListener("error", () => { a.classList.remove("is-live"); v.remove(); });
      media.insertBefore(v, media.querySelector(".reel-play"));
      media.insertAdjacentHTML("beforeend", '<span class="reel-mute" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="m16 9.5 5 5m0-5-5 5"/></svg></span>');
      if (autoLoop && liveIo) liveIo.observe(a);
    });
  }
  const pauseLoops = () => $$(".reel-vid").forEach((v) => v.pause());
  const resumeLoops = () => { if (!liveIo) return; $$(".reel-a[data-video]").forEach((a) => { liveIo.unobserve(a); if (autoLoop) liveIo.observe(a); }); };
  document.addEventListener("visibilitychange", () => (document.hidden ? pauseLoops() : resumeLoops()));

  function closeReel() {
    if (reelBox.hidden) return;
    reelBox.hidden = true; reelFrame.innerHTML = ""; reelFrame.classList.remove("own"); root.style.overflow = "";
    if (reelBack) reelBack.focus({ preventScroll: true });
    resumeLoops();
  }
  function openReel(code, title, from, full) {
    reelBack = from;
    pauseLoops();
    reelOpen.href = `https://www.instagram.com/reel/${code}/`;
    if (full) {
      // vídeo próprio: abre a partir de um clique, então pode tocar com som
      reelFrame.classList.add("own");
      reelFrame.innerHTML = `<video src="${esc(full)}" controls autoplay playsinline preload="auto" aria-label="${esc(title || "Reel da Teacher Cris")}"${from && from.querySelector("img") ? ` poster="${esc(from.querySelector("img").getAttribute("src"))}"` : ""}></video>`;
      const v = reelFrame.querySelector("video"); v.muted = (window.SITE_CONFIG || {}).reelSound === false; const pr = v.play(); if (pr && pr.catch) pr.catch(() => { v.muted = true; v.play().catch(() => {}); });
    } else {
      reelFrame.innerHTML = `<iframe src="https://www.instagram.com/reel/${code}/embed/" title="${esc(title || "Reel da Teacher Cris")}" allow="autoplay; encrypted-media; picture-in-picture; clipboard-write; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    }
    reelBox.hidden = false; root.style.overflow = "hidden";
    $("#reelClose").focus({ preventScroll: true });
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-reel]");
    if (!a) return;
    const code = a.dataset.reel;
    if (!codeOk(code)) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey) { track("reel_open", { code, mode: "link" }); return; }
    const full = vidSrc(a.dataset.full);
    // com vídeo próprio abre aqui mesmo; sem ele, o player do Instagram abre onde o Instagram carrega (site publicado)
    const mode = full ? "video" : (!D || D.isOnline() !== false) ? "embed" : "link";
    track("reel_open", { code, mode });
    if (mode === "link") return;
    e.preventDefault();
    openReel(code, (a.getAttribute("aria-label") || "").replace(/^Assistir ao reel:\s*/, ""), a, full);
  });
  $("#reelClose").addEventListener("click", closeReel);
  reelBox.addEventListener("click", (e) => { if (e.target === reelBox) closeReel(); });
  addEventListener("keydown", (e) => {
    if (reelBox.hidden) return;
    if (e.key === "Escape") { e.stopPropagation(); closeReel(); }
    if (e.key === "Tab") { // mantém o foco dentro da janela
      const f = $$("a[href],button,iframe,video", reelBox), first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }, true);
  const reelTile = (r, i) => {
    const kind = r.kind === "historia" ? "Story em inglês" : "Dica rápida", pic = imgSrc(r.poster_path);
    const loop = vidSrc(r.video_path), full = vidSrc(r.full_video_path);
    return `<li class="reel in" data-reveal style="--d:${(i * 0.08).toFixed(2)}s"><a class="reel-a${pic || loop ? "" : " no-poster"}" href="https://www.instagram.com/reel/${r.code}/" target="_blank" rel="noopener" data-reel="${r.code}"${loop ? ` data-video="${esc(loop)}"` : ""}${full ? ` data-full="${esc(full)}"` : ""} aria-label="Assistir ao reel: ${esc(r.title)}"><span class="reel-media">${pic ? `<img src="${esc(pic)}" alt="" width="480" height="690" loading="lazy">` : loop ? "" : `<span class="reel-t">${esc(r.title)}</span>`}<span class="reel-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8.5 5.8v12.4L18.6 12z"/></svg></span></span><span class="reel-cap">${kind}</span></a></li>`;
  };
  setupReelVideos();

  /* ---------- conteúdo vindo do Supabase ---------- */
  const imgSrc = (p) => (typeof p === "string" && (/^assets\/[\w.-]+$/.test(p) || /^https:\/\//.test(p)) ? p : "");
  function applyContent(d) {
    const s = d.s || {};
    const pr = s.price && typeof s.price === "object" ? s.price : null;
    if (pr) $$("[data-p]").forEach((el) => { const v = pr[el.dataset.p]; if (v != null) el.textContent = String(v); });
    if (typeof s.checkout_url === "string" && /^https:\/\//.test(s.checkout_url)) $$("[data-checkout]").forEach((a) => (a.href = s.checkout_url));
    if (s.guarantee_days) $$("[data-guarantee]").forEach((el) => (el.textContent = String(s.guarantee_days)));
    const waNum = typeof s.whatsapp === "string" ? s.whatsapp.replace(/\D/g, "") : "";
    if (waNum.length >= 10) {
      const full = waNum.length <= 11 ? "55" + waNum : waNum;
      const link = $("#waLink"); link.href = "https://wa.me/" + full; link.textContent = s.whatsapp;
      $("#waLine").hidden = false; $("#waLine").classList.add("in");
    }
    if (typeof s.announcement === "string" && s.announcement.trim()) { $("#announceText").textContent = s.announcement.trim(); $("#announce").hidden = false; }
    if (Array.isArray(d.modules) && d.modules.length) {
      const end = trackEl.querySelector(".mod-end");
      trackEl.innerHTML = d.modules.map((m) => `<article class="mod">${imgSrc(m.image_path) ? `<img class="mod-img" src="${esc(imgSrc(m.image_path))}" alt="" loading="lazy" width="300" height="300">` : ""}<span class="mod-n">${esc(m.label)}</span><h3>${esc(m.title)}</h3>${m.title_en ? `<p class="mod-en">${esc(m.title_en)}</p>` : ""}<p class="mod-d">${esc(m.description)}</p></article>`).join("");
      if (end) trackEl.appendChild(end);
    }
    if (Array.isArray(d.lessons) && d.lessons.length) $("#stops").innerHTML = d.lessons.map((l) => `<li><b>${esc(l.title)}</b><span>${esc(l.subtitle)}</span></li>`).join("");
    if (Array.isArray(d.faqs) && d.faqs.length) {
      $("#qa").innerHTML = d.faqs.map((f) => `<details><summary>${esc(f.question)}</summary><div><p>${esc(f.answer)}</p></div></details>`).join("");
      $$("#qa details").forEach((x, i) => x.addEventListener("toggle", () => { if (x.open) track("faq_open", { i }); }));
    }
    if (Array.isArray(d.quotes) && d.quotes.length) {
      $("#quotes").innerHTML = d.quotes.map((t, i) => `<figure class="q in${i === 1 ? " q-big" : ""}" data-reveal><blockquote>${esc(t.quote)}</blockquote><figcaption><span class="q-av" aria-hidden="true">${esc((t.author_label || "A").trim().charAt(0))}</span>${esc(t.author_label)}</figcaption></figure>`).join("");
    }
    const reelsOk = Array.isArray(d.reels) ? d.reels.filter((r) => r && codeOk(r.code) && r.title) : [];
    if (reelsOk.length) { const list = reelsOk.slice(0, 5); $$(".reel-a", reelRow).forEach((x) => liveIo && liveIo.unobserve(x)); reelRow.innerHTML = list.map(reelTile).join(""); reelRow.style.setProperty("--n", String(list.length)); setupReelVideos(); }
    if (typeof s.ig_followers === "string" && s.ig_followers.trim()) $$("[data-s='ig_followers']").forEach((el) => (el.textContent = s.ig_followers.trim().slice(0, 40)));
    setupTrack();
    req();
  }
  if (D) D.loadContent().then((d) => d && applyContent(d));

  /* ---------- miscelânea ---------- */
  const yr = $("#yr"); if (yr) yr.textContent = String(new Date().getFullYear());
}
