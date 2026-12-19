/*
 * Camada de dados — JC English Journey
 * ------------------------------------------------------------
 * Supabase (produção): conteúdo editável, leads, teste rápido e analytics próprio.
 *   - Leitura pública: site_settings, modules, lessons, faqs, testimonials
 *   - Escrita só por funções: submit_lead, submit_quiz, track (validam e limitam)
 * Banco do Claude (preview no claude.ai, onde o navegador bloqueia outros domínios)
 * Fila local (último recurso; reenviada na próxima visita)
 */
{
  const C = window.SITE_CONFIG || {};
  const SB = C.supabase && C.supabase.url && C.supabase.anonKey ? C.supabase : null;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------- contexto da visita ---------- */
  const rid = () => (crypto.randomUUID ? crypto.randomUUID().replace(/-/g, "") : Math.random().toString(36).slice(2) + Date.now().toString(36));
  const sid = (() => {
    try {
      let s = sessionStorage.getItem("jc_sid");
      if (!s) { s = "s_" + rid().slice(0, 30); sessionStorage.setItem("jc_sid", s); }
      return s;
    } catch (e) { return "s_" + rid().slice(0, 30); }
  })();
  const utm = (() => {
    const q = new URLSearchParams(location.search), o = {};
    ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"].forEach((k) => { const v = q.get(k); if (v) o[k] = v.slice(0, 100); });
    try {
      if (Object.keys(o).length) sessionStorage.setItem("jc_utm", JSON.stringify(o));
      else return JSON.parse(sessionStorage.getItem("jc_utm") || "null");
    } catch (e) {}
    return Object.keys(o).length ? o : null;
  })();
  const device = () => (innerWidth < 768 ? "mobile" : innerWidth < 1024 ? "tablet" : "desktop");
  const ctx = () => ({ session_id: sid, utm, referrer: document.referrer || null, page: location.pathname });

  /* ---------- Supabase via REST ---------- */
  let online = SB ? null : false; // null = ainda não testado
  async function sbFetch(path, opts = {}) {
    if (!SB || online === false) throw new Error("offline");
    const ctrl = new AbortController(), t = setTimeout(() => ctrl.abort(), 9000);
    try {
      const r = await fetch(SB.url + path, Object.assign({}, opts, {
        signal: ctrl.signal,
        headers: Object.assign({ apikey: SB.anonKey, Authorization: "Bearer " + SB.anonKey, "Content-Type": "application/json" }, opts.headers || {})
      }));
      online = true;
      return r;
    } catch (e) {
      if (e.name !== "AbortError") online = false;
      throw e;
    } finally { clearTimeout(t); }
  }
  async function rpc(fn, args) {
    const r = await sbFetch("/rest/v1/rpc/" + fn, { method: "POST", body: JSON.stringify(args) });
    const txt = await r.text();
    let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) {}
    if (!r.ok) {
      const err = new Error((j && j.message) || "http " + r.status);
      err.status = r.status; err.code = (j && j.message) || "";
      throw err;
    }
    return j;
  }
  async function select(table, query) {
    const r = await sbFetch(`/rest/v1/${table}?${query}`, { method: "GET" });
    if (!r.ok) throw new Error("http " + r.status);
    return r.json();
  }

  /* ---------- conteúdo editável ---------- */
  async function loadContent() {
    if (!SB) return null;
    try {
      const [settings, modules, lessons, faqs, quotes, reels] = await Promise.all([
        select("site_settings", "select=key,value"),
        select("modules", "select=label,title,title_en,description,image_path&published=eq.true&order=position"),
        select("lessons", "select=title,subtitle&published=eq.true&order=position"),
        select("faqs", "select=question,answer&published=eq.true&order=position"),
        select("testimonials", "select=quote,author_label&published=eq.true&order=position"),
        select("reels", "select=code,title,kind,poster_path,video_path,full_video_path&published=eq.true&order=position&limit=8").catch(() => [])
      ]);
      return { s: Object.fromEntries(settings.map((r) => [r.key, r.value])), modules, lessons, faqs, quotes, reels };
    } catch (e) { return null; }
  }

  /* ---------- analytics próprio (lotes de até 25 eventos) ---------- */
  const q = [];
  let timer = null;
  function track(name, props, path) {
    if (!SB || online === false) return;
    q.push({ name, path: (path || location.pathname).slice(0, 300), props: props || {} });
    if (q.length >= 20) flush(); else if (!timer) timer = setTimeout(flush, 3500);
  }
  function flush(beacon) {
    clearTimeout(timer); timer = null;
    if (!q.length || !SB || online === false) return;
    const body = JSON.stringify({ p: { session_id: sid, device: device(), referrer: document.referrer || null, utm, events: q.splice(0, 25) } });
    if (beacon) {
      try { fetch(SB.url + "/rest/v1/rpc/track", { method: "POST", keepalive: true, headers: { apikey: SB.anonKey, Authorization: "Bearer " + SB.anonKey, "Content-Type": "application/json" }, body }).catch(() => {}); } catch (e) {}
      return;
    }
    sbFetch("/rest/v1/rpc/track", { method: "POST", body }).catch(() => {});
  }
  addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(true); });
  addEventListener("pagehide", () => flush(true));

  /* ---------- banco do Claude (preview) ---------- */
  let dbP = null, userP = null;
  const claudeUse = (name) => (async () => {
    try {
      if (!window.claude || typeof window.claude.use !== "function") return null;
      return await Promise.race([window.claude.use(name), wait(15000).then(() => null)]);
    } catch (e) { return null; }
  })();
  const claudeDb = () => dbP || (dbP = claudeUse("db"));
  const claudeUid = () => userP || (userP = claudeUse("user").then((u) => (u && typeof u.id === "function" ? u.id() : null)).catch(() => null));
  async function toClaude(col, rec) {
    const db = await claudeDb();
    if (!db) throw new Error("no-db");
    const id = await claudeUid();
    if (!id) throw new Error("no-user");
    const ref = db.collection(col).doc(id);
    let prev = null;
    try { const s = await ref.get(); prev = s.exists ? s.data() : null; } catch (e) {}
    const entries = (prev && Array.isArray(prev.entries) ? prev.entries : []).concat([rec]).slice(-10);
    const body = Object.assign({}, rec, { entries, count: ((prev && prev.count) || 0) + 1 });
    try { await ref.set(body); }
    catch (e) { if (e && e.code === "unavailable") { await wait(600 + Math.random() * 600); await ref.set(body); } else throw e; }
  }
  async function claudeList(col) {
    const db = await claudeDb();
    if (!db) return { ok: false, reason: "nodb", rows: [] };
    try {
      const snap = await Promise.race([db.collection(col).orderBy("created_at", "desc").limit(1000).get(), wait(12000).then(() => { throw { code: "timeout" }; })]);
      return { ok: true, rows: snap.docs.map((d) => Object.assign({ id: d.id }, d.data())) };
    } catch (e) { return { ok: false, reason: (e && e.code) || "error", rows: [] }; }
  }

  /* ---------- fila local ---------- */
  function queue(col, rec) {
    try {
      const k = "jc_queue_" + col, a = JSON.parse(localStorage.getItem(k) || "[]");
      a.push(rec); localStorage.setItem(k, JSON.stringify(a.slice(-20)));
      return true;
    } catch (e) { return false; }
  }

  /* ---------- gravação: Supabase → Claude → fila ---------- */
  async function add(col, data) {
    const fn = col === "leads" ? "submit_lead" : "submit_quiz";
    const rec = Object.assign({}, data, ctx(), { created_at: new Date().toISOString() });
    if (SB && online !== false) {
      try { await rpc(fn, { p: rec }); return { ok: true, via: "supabase" }; }
      catch (e) { if (e.status && e.status >= 400 && e.status < 500) return { ok: false, error: String(e.code || "invalid") }; }
    }
    try { await toClaude(col, rec); return { ok: true, via: "claude" }; } catch (e) {}
    return { ok: false, queued: queue(col, rec) };
  }
  async function flushQueue() {
    for (const col of ["leads", "quiz"]) {
      let a; try { a = JSON.parse(localStorage.getItem("jc_queue_" + col) || "[]"); } catch (e) { continue; }
      if (!a.length) continue;
      const left = [];
      for (const rec of a) {
        try {
          if (SB && online !== false) await rpc(col === "leads" ? "submit_lead" : "submit_quiz", { p: rec });
          else await toClaude(col, rec);
        } catch (e) { if (!(e.status >= 400 && e.status < 500)) left.push(rec); }
      }
      try { localStorage.setItem("jc_queue_" + col, JSON.stringify(left)); } catch (e) {}
    }
  }
  setTimeout(() => flushQueue().catch(() => {}), 5000);

  window.JCData = { SB, sid, ctx, track, flush, rpc, select, loadContent, add, claudeList, isOnline: () => online };
}
