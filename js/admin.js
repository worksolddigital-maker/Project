/* Painel da equipe — Supabase (login, funil, CRM de leads) ou banco do Claude no preview. */
{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const C = window.SITE_CONFIG || {}, D = window.JCData, toast = (m) => window.JCToast && window.JCToast(m);
  const adm = $("#admin"), body = $("#admBody"), src = $("#admSrc"), root = document.documentElement;
  const fmtDate = (s) => { const d = new Date(s); return isNaN(d) ? "" : d.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" }); };
  const levels = { zero: "Do zero", basico: "Sei o básico", intermediario: "Intermediário" };
  const statuses = [["novo", "Novo"], ["em_contato", "Em contato"], ["matriculado", "Matriculado"], ["descartado", "Descartado"]];
  const waLink = (v) => { const d = String(v || "").replace(/\D/g, ""); return d ? "https://wa.me/" + (d.length <= 11 ? "55" + d : d) : ""; };
  const csvCopy = async (header, rows) => {
    const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = [header.map(q).join(";"), ...rows.map((r) => r.map(q).join(";"))].join("\n");
    try { await navigator.clipboard.writeText(csv); toast(`${rows.length} linha(s) copiadas — cole no Excel ou Google Sheets`); }
    catch (e) { toast("Não foi possível copiar neste navegador"); }
  };

  function open() { adm.hidden = false; root.style.overflow = "hidden"; $("#adminClose").focus(); start(); }
  function close() { if (adm.hidden) return; adm.hidden = true; root.style.overflow = ""; }
  $$(".admin-link").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); open(); }));
  $("#adminClose").addEventListener("click", close);
  adm.addEventListener("click", (e) => { if (e.target === adm) close(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  if (location.hash === "#admin") setTimeout(open, 300);
  addEventListener("hashchange", () => { if (location.hash === "#admin") open(); });

  async function start() {
    body.innerHTML = '<p class="admin-msg">Carregando…</p>';
    let ok = D && D.SB && D.isOnline() === true;
    if (D && D.SB && D.isOnline() === null) { try { await D.select("site_settings", "select=key&limit=1"); ok = true; } catch (e) { ok = false; } }
    if (ok) { src.textContent = "Supabase"; try { await sbStart(); return; } catch (e) { /* cai para o preview */ } }
    src.textContent = "Preview";
    claudeStart();
  }

  /* =================== SUPABASE =================== */
  let client = null, days = 30, leads = [], search = "";
  const loadSdk = () => new Promise((res, rej) => {
    if (window.supabase && window.supabase.createClient) return res();
    const s = document.createElement("script"); s.src = C.supabase.sdk; s.onload = res; s.onerror = rej; document.head.appendChild(s);
  });
  async function sbStart() {
    if (!client) { await loadSdk(); client = window.supabase.createClient(C.supabase.url, C.supabase.anonKey, { auth: { persistSession: true, storageKey: "jc-admin-auth" } }); }
    const { data } = await client.auth.getSession();
    if (!data.session) return renderLogin();
    const { data: team, error } = await client.rpc("is_team");
    if (error) throw error;
    if (!team) return renderNotTeam(data.session.user.email);
    return renderDash();
  }
  function renderLogin(msg) {
    body.innerHTML = `<form class="adm-login" id="admLogin" novalidate>
      <p>Entre com o e-mail liberado para a equipe.</p>
      <label class="f"><span>E-mail</span><input id="admEmail" type="email" autocomplete="username" required></label>
      <label class="f"><span>Senha</span><input id="admPass" type="password" autocomplete="current-password" required minlength="8"></label>
      <div class="adm-row"><button class="btn btn-red" type="submit">Entrar</button><button class="btn btn-ghost" type="button" id="admSignup">Criar acesso</button></div>
      <p class="f-status ${msg && msg.ok ? "ok" : "err"}" id="admMsg">${msg ? esc(msg.text) : ""}</p></form>`;
    const f = $("#admLogin"), m = $("#admMsg");
    const creds = () => ({ email: $("#admEmail").value.trim().toLowerCase(), password: $("#admPass").value });
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const c = creds(); if (!c.email || c.password.length < 8) { m.textContent = "Preencha e-mail e senha (mínimo 8 caracteres)."; return; }
      m.className = "f-status"; m.textContent = "Entrando…";
      const { error } = await client.auth.signInWithPassword(c);
      if (error) { m.className = "f-status err"; m.textContent = /confirm/i.test(error.message) ? "Confirme seu e-mail pelo link que enviamos e tente de novo." : "E-mail ou senha incorretos."; return; }
      sbStart().catch(() => renderLogin({ text: "Não foi possível abrir o painel agora." }));
    });
    $("#admSignup").addEventListener("click", async () => {
      const c = creds(); if (!c.email || c.password.length < 8) { m.textContent = "Para criar o acesso, digite e-mail e uma senha de 8+ caracteres."; return; }
      const { error } = await client.auth.signUp(c);
      m.className = error ? "f-status err" : "f-status ok";
      m.textContent = error ? "Não foi possível criar o acesso: " + error.message : "Enviamos um link de confirmação para o seu e-mail. Depois de confirmar, entre aqui — o acesso abre se o e-mail estiver liberado na equipe.";
    });
  }
  function renderNotTeam(email) {
    body.innerHTML = `<div class="adm-login"><p>Você entrou como <b>${esc(email)}</b>, mas esse e-mail ainda não está liberado na equipe.</p><p>Peça para incluí-lo na tabela <b>team_members</b> do Supabase.</p><div class="adm-row"><button class="btn btn-ghost" id="admOut" type="button">Sair</button></div></div>`;
    $("#admOut").addEventListener("click", async () => { await client.auth.signOut(); renderLogin(); });
  }
  async function renderDash() {
    body.innerHTML = '<p class="admin-msg">Carregando dados…</p>';
    const [dash, rows] = await Promise.all([
      client.rpc("admin_dashboard", { p_days: days }),
      client.from("leads").select("id,created_at,name,whatsapp,email,destination,level,message,status,notes,submissions,quiz_score,utm").order("created_at", { ascending: false }).limit(1000)
    ]);
    if (dash.error || rows.error) { body.innerHTML = '<p class="admin-msg">Não foi possível carregar agora. Tente de novo.</p>'; return; }
    leads = rows.data || [];
    const d = dash.data || {};
    const conv = d.visits ? ((d.leads_new / d.visits) * 100).toFixed(1).replace(".", ",") + "%" : "—";
    const daily = d.daily || [], mx = Math.max(1, ...daily.map((x) => x.visits || 0));
    const list = (o) => Object.entries(o || {}).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<li><span>${esc(k)}</span><b>${esc(v)}</b></li>`).join("") || "<li><span>Sem dados ainda</span></li>";
    const st = d.leads_by_status || {};
    body.innerHTML = `
      <div class="adm-tools"><select id="admDays" aria-label="Período">${[7, 30, 90].map((n) => `<option value="${n}"${n === days ? " selected" : ""}>Últimos ${n} dias</option>`).join("")}</select>
        <button class="btn btn-sm btn-ghost" id="admReload" type="button">Atualizar</button><button class="btn btn-sm btn-ghost" id="admOut" type="button">Sair</button></div>
      <div class="kpis">
        <div class="kpi"><b>${esc(d.visits ?? 0)}</b><span>visitas únicas</span></div>
        <div class="kpi"><b>${esc(d.cta_clicks ?? 0)}</b><span>cliques em botões</span></div>
        <div class="kpi"><b>${esc(d.checkout_clicks ?? 0)}</b><span>cliques no checkout</span></div>
        <div class="kpi"><b>${esc(d.quiz_done ?? 0)}</b><span>testes feitos · média ${esc(String(d.quiz_avg ?? "—").replace(".", ","))}</span></div>
        <div class="kpi"><b>${esc(d.leads_new ?? 0)}</b><span>novos contatos · ${esc(conv)} das visitas</span></div>
        <div class="kpi"><b>${esc(d.reel_opens ?? 0)}</b><span>reels assistidos no site</span></div>
      </div>
      <div class="adm-grid2">
        <div class="adm-card"><h3>Visitas e contatos por dia</h3><p class="adm-legend"><b style="background:#141B5C"></b>visitas<b style="background:#E2232B"></b>contatos</p>
          <div class="bars">${daily.map((x) => `<i style="height:${((x.visits || 0) / mx) * 100}%" title="${esc(x.day)}: ${esc(x.visits)} visitas"></i>${x.leads ? `<i class="l" style="height:${Math.min(100, (x.leads / mx) * 100 + 4)}%" title="${esc(x.day)}: ${esc(x.leads)} contatos"></i>` : ""}`).join("")}</div></div>
        <div class="adm-card"><h3>De onde vêm as visitas</h3><ul class="adm-list">${list(d.sources)}</ul></div>
        <div class="adm-card"><h3>Seções mais vistas (pessoas)</h3><ul class="adm-list">${list(d.sections)}</ul></div>
        <div class="adm-card"><h3>Contatos por status</h3><ul class="adm-list">${statuses.map(([k, v]) => `<li><span>${v}</span><b>${esc(st[k] || 0)}</b></li>`).join("")}</ul></div>
      </div>
      <div class="adm-tools"><input id="admSearch" type="search" placeholder="Buscar nome, WhatsApp, destino…" aria-label="Buscar contatos" value="${esc(search)}"><button class="btn btn-sm btn-ghost" id="admCsv" type="button">Copiar CSV</button></div>
      <div class="adm-scroll" id="admLeads"></div>
      <div class="adm-card adm-reels"><h3>Reels no site</h3><p class="adm-legend">Os 5 primeiros marcados como “no site” aparecem na seção do Instagram, nesta ordem. O vídeo do card toca sem som e em loop (curto, até ~3 MB); o completo abre com som ao clicar.</p>
        <div class="adm-scroll" id="admReels"><p class="admin-msg">Carregando…</p></div>
        <form class="adm-tools" id="admReelAdd" novalidate><input id="admReelUrl" placeholder="Link do reel (instagram.com/reel/…)" aria-label="Link do reel" required>
          <input id="admReelTitle" placeholder="Título" aria-label="Título do reel" maxlength="120" required>
          <select id="admReelKind" aria-label="Tipo"><option value="dica">Dica rápida</option><option value="historia">Story em inglês</option></select>
          <button class="btn btn-sm btn-red" type="submit">Adicionar</button></form></div>`;
    renderLeads();
    reelStats = d.reels_top || {};
    renderReels();
    $("#admDays").addEventListener("change", (e) => { days = +e.target.value; renderDash(); });
    $("#admReload").addEventListener("click", renderDash);
    $("#admOut").addEventListener("click", async () => { await client.auth.signOut(); renderLogin(); });
    $("#admSearch").addEventListener("input", (e) => { search = e.target.value; renderLeads(); });
    $("#admCsv").addEventListener("click", () => csvCopy(["Data", "Nome", "WhatsApp", "E-mail", "Destino", "Nível", "Mensagem", "Status", "Notas", "Envios", "Teste", "Origem"],
      leads.map((r) => [fmtDate(r.created_at), r.name, r.whatsapp, r.email, r.destination, levels[r.level] || r.level, r.message, r.status, r.notes, r.submissions, r.quiz_score, r.utm && r.utm.utm_source])));
  }
  function renderLeads() {
    const box = $("#admLeads"); if (!box) return;
    const s = search.trim().toLowerCase();
    const list = s ? leads.filter((r) => [r.name, r.whatsapp, r.email, r.destination, r.message, r.notes].join(" ").toLowerCase().includes(s)) : leads;
    if (!list.length) { box.innerHTML = `<p class="admin-msg">${leads.length ? "Nada encontrado." : "Nenhum contato ainda."}</p>`; return; }
    box.innerHTML = `<table class="adm-table"><thead><tr><th>Data</th><th>Nome</th><th>WhatsApp</th><th>Destino</th><th>Nível</th><th>Mensagem</th><th>Status</th><th>Notas</th></tr></thead><tbody>${list.map((r) => `
      <tr data-id="${esc(r.id)}"><td data-l="Data">${esc(fmtDate(r.created_at))}${r.submissions > 1 ? ` · ${esc(r.submissions)}x` : ""}</td><td data-l="Nome">${esc(r.name)}${r.email ? `<br><small>${esc(r.email)}</small>` : ""}</td>
      <td data-l="WhatsApp"><a href="${esc(waLink(r.whatsapp))}" target="_blank" rel="noopener">${esc(r.whatsapp)}</a></td><td data-l="Destino">${esc(r.destination)}</td>
      <td data-l="Nível">${esc(levels[r.level] || r.level || "")}${r.quiz_score != null ? ` · teste ${esc(r.quiz_score)}/5` : ""}</td><td data-l="Mensagem" class="msg">${esc(r.message)}</td>
      <td data-l="Status"><select data-act="status" aria-label="Status">${statuses.map(([k, v]) => `<option value="${k}"${r.status === k ? " selected" : ""}>${v}</option>`).join("")}</select></td>
      <td data-l="Notas"><input data-act="notes" value="${esc(r.notes || "")}" placeholder="Anotar…" aria-label="Notas" maxlength="4000" style="min-height:36px;border-radius:10px;border:0;background:#F5F6FA;padding:0 10px;width:100%;min-width:140px"></td></tr>`).join("")}</tbody></table>`;
    box.querySelectorAll("[data-act]").forEach((el) => el.addEventListener("change", async () => {
      const id = el.closest("tr").dataset.id, field = el.dataset.act, value = el.value;
      const { error } = await client.from("leads").update({ [field]: value || null }).eq("id", id);
      if (error) { toast("Não foi possível salvar"); return; }
      const row = leads.find((x) => x.id === id); if (row) row[field] = value;
      toast(field === "status" ? "Status atualizado" : "Nota salva");
    }));
  }

  /* ---------- reels exibidos no site ---------- */
  let reels = [], reelStats = {};
  const reelCode = (v) => { const m = String(v || "").trim().match(/(?:instagram\.com\/(?:[\w.]+\/)?(?:reels?|p)\/)?([A-Za-z0-9_-]{5,40})\/?(?:[?#].*)?$/); return m ? m[1] : ""; };
  const kinds = [["dica", "Dica rápida"], ["historia", "Story em inglês"]];
  async function renderReels() {
    const box = $("#admReels"); if (!box) return;
    const { data, error } = await client.from("reels").select("id,position,code,title,kind,poster_path,video_path,full_video_path,published").order("position").order("id");
    if (error) { box.innerHTML = '<p class="admin-msg">Não foi possível carregar os reels.</p>'; return; }
    reels = data || [];
    if (!reels.length) { box.innerHTML = '<p class="admin-msg">Nenhum reel cadastrado.</p>'; return; }
    box.innerHTML = `<table class="adm-table"><thead><tr><th>Ordem</th><th>Reel</th><th>Título</th><th>Tipo</th><th>Capa</th><th>Vídeo do card</th><th>Vídeo completo</th><th>No site</th><th>Aberturas</th></tr></thead><tbody>${reels.map((r) => `
      <tr data-id="${esc(r.id)}"><td data-l="Ordem"><input data-r="position" type="number" min="0" max="999" value="${esc(r.position)}" aria-label="Ordem" class="adm-in adm-num"></td>
      <td data-l="Reel"><a href="https://www.instagram.com/reel/${esc(r.code)}/" target="_blank" rel="noopener">${esc(r.code)}</a></td>
      <td data-l="Título"><input data-r="title" value="${esc(r.title)}" maxlength="120" aria-label="Título" class="adm-in"></td>
      <td data-l="Tipo"><select data-r="kind" aria-label="Tipo">${kinds.map(([k, v]) => `<option value="${k}"${r.kind === k ? " selected" : ""}>${v}</option>`).join("")}</select></td>
      <td data-l="Capa"><label class="btn btn-sm btn-ghost adm-file">${r.poster_path ? "Trocar" : "Enviar"}<input data-r="poster" type="file" accept="image/webp,image/jpeg,image/png" hidden></label></td>
      <td data-l="Vídeo do card"><label class="btn btn-sm btn-ghost adm-file">${r.video_path ? "Trocar" : "Enviar"}<input data-r="video_path" type="file" accept="video/mp4,video/webm" hidden></label>${r.video_path ? ' <button class="adm-clear" type="button" data-clear="video_path" aria-label="Remover vídeo do card">×</button>' : ""}</td>
      <td data-l="Vídeo completo"><label class="btn btn-sm btn-ghost adm-file">${r.full_video_path ? "Trocar" : "Enviar"}<input data-r="full_video_path" type="file" accept="video/mp4,video/webm" hidden></label>${r.full_video_path ? ' <button class="adm-clear" type="button" data-clear="full_video_path" aria-label="Remover vídeo completo">×</button>' : ""}</td>
      <td data-l="No site"><input data-r="published" type="checkbox"${r.published ? " checked" : ""} aria-label="Mostrar no site"></td>
      <td data-l="Aberturas">${esc(reelStats[r.code] || 0)}</td></tr>`).join("")}</tbody></table>`;
    box.querySelectorAll("[data-r]").forEach((el) => el.addEventListener("change", async () => {
      const id = +el.closest("tr").dataset.id, f = el.dataset.r, row = reels.find((x) => x.id === id);
      let patch;
      if (f === "poster" || f === "video_path" || f === "full_video_path") {
        const file = el.files && el.files[0]; if (!file) return;
        const isVid = f !== "poster", max = isVid ? 20 : 3;
        if (file.size > max * 1024 * 1024) { toast(isVid ? "Use um vídeo de até 20 MB (o do card idealmente com menos de 3 MB)" : "Use uma imagem de até 3 MB"); return; }
        const ext = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "video/mp4": "mp4", "video/webm": "webm" }[file.type];
        if (!ext || (isVid !== file.type.startsWith("video/"))) { toast("Formato não aceito"); return; }
        const path = `reels/${row.code}-${f === "poster" ? "capa" : f === "video_path" ? "card" : "completo"}-${Date.now()}.${ext}`;
        toast("Enviando…");
        const up = await client.storage.from("site-media").upload(path, file, { contentType: file.type, upsert: false });
        if (up.error) { toast("Não foi possível enviar o arquivo"); return; }
        patch = { [f === "poster" ? "poster_path" : f]: client.storage.from("site-media").getPublicUrl(path).data.publicUrl };
      } else if (f === "published") patch = { published: el.checked };
      else if (f === "position") patch = { position: Math.max(0, Math.min(999, parseInt(el.value, 10) || 0)) };
      else if (f === "title") { const t = el.value.trim(); if (t.length < 2) { toast("Título muito curto"); el.value = row.title; return; } patch = { title: t }; }
      else patch = { [f]: el.value };
      patch.updated_at = new Date().toISOString();
      const { error: e2 } = await client.from("reels").update(patch).eq("id", id);
      if (e2) { toast("Não foi possível salvar"); return; }
      Object.assign(row, patch);
      toast(f === "poster" ? "Capa atualizada" : f.endsWith("video_path") ? "Vídeo atualizado" : "Reel atualizado");
      if (f === "position" || el.type === "file") renderReels();
    }));
  }
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-clear]"); if (!b || !$("#admReels") || !$("#admReels").contains(b)) return;
    const id = +b.closest("tr").dataset.id, f = b.dataset.clear;
    const { error } = await client.from("reels").update({ [f]: null, updated_at: new Date().toISOString() }).eq("id", id);
    if (error) { toast("Não foi possível remover"); return; }
    toast("Vídeo removido do site"); renderReels();
  });
  document.addEventListener("submit", async (e) => {
    if (e.target.id !== "admReelAdd") return;
    e.preventDefault();
    const code = reelCode($("#admReelUrl").value), title = $("#admReelTitle").value.trim();
    if (!code) { toast("Cole o link de um reel do Instagram"); return; }
    if (title.length < 2) { toast("Dê um título ao reel"); return; }
    const position = reels.reduce((m, r) => Math.max(m, r.position || 0), 0) + 1;
    const { error } = await client.from("reels").insert({ code, title, kind: $("#admReelKind").value, position });
    if (error) { toast(/duplicate|unique/i.test(error.message) ? "Esse reel já está na lista" : "Não foi possível adicionar"); return; }
    e.target.reset(); toast("Reel adicionado — envie uma capa para ele"); renderReels();
  });

  /* =================== PREVIEW (banco do Claude) =================== */
  let tab = "leads";
  const cache = {};
  async function claudeStart() {
    body.innerHTML = `<div class="adm-tools"><select id="admTab" aria-label="Dados"><option value="leads">Contatos</option><option value="quiz">Teste rápido</option></select>
      <button class="btn btn-sm btn-ghost" id="admReload" type="button">Atualizar</button><button class="btn btn-sm btn-ghost" id="admCsv" type="button">Copiar CSV</button></div>
      <p class="adm-legend">Nesta visualização os dados ficam no banco do Claude; no site publicado, ficam no Supabase.</p><div class="adm-scroll" id="admRows"><p class="admin-msg">Carregando…</p></div>`;
    $("#admTab").value = tab;
    $("#admTab").addEventListener("change", (e) => { tab = e.target.value; loadRows(); });
    $("#admReload").addEventListener("click", () => { delete cache[tab]; loadRows(); });
    $("#admCsv").addEventListener("click", () => {
      const rows = cache[tab] || [];
      if (tab === "leads") csvCopy(["Data", "Nome", "WhatsApp", "E-mail", "Destino", "Nível", "Mensagem"], rows.map((r) => [fmtDate(r.created_at), r.name, r.whatsapp, r.email, r.destination, levels[r.level] || r.level, r.message]));
      else csvCopy(["Data", "Pontos", "Total", "Resultado"], rows.map((r) => [fmtDate(r.created_at), r.score, r.total, r.level]));
    });
    loadRows();
  }
  async function loadRows() {
    const box = $("#admRows"); box.innerHTML = '<p class="admin-msg">Carregando…</p>';
    const r = cache[tab] ? { ok: true, rows: cache[tab] } : await D.claudeList(tab);
    if (!r.ok) { box.innerHTML = `<p class="admin-msg">${r.reason === "nodb" ? "O banco não está disponível nesta visualização." : "Não foi possível carregar agora."}</p>`; return; }
    cache[tab] = r.rows;
    if (!r.rows.length) { box.innerHTML = '<p class="admin-msg">Nenhum registro visível. Apenas a dona do site e os Editores veem os registros.</p>'; return; }
    box.innerHTML = tab === "leads"
      ? `<table class="adm-table"><thead><tr><th>Data</th><th>Nome</th><th>WhatsApp</th><th>Destino</th><th>Nível</th><th>Mensagem</th></tr></thead><tbody>${r.rows.map((x) => `<tr><td data-l="Data">${esc(fmtDate(x.created_at))}</td><td data-l="Nome">${esc(x.name)}</td><td data-l="WhatsApp"><a href="${esc(waLink(x.whatsapp))}" target="_blank" rel="noopener">${esc(x.whatsapp)}</a></td><td data-l="Destino">${esc(x.destination)}</td><td data-l="Nível">${esc(levels[x.level] || x.level || "")}</td><td data-l="Mensagem" class="msg">${esc(x.message)}</td></tr>`).join("")}</tbody></table>`
      : `<table class="adm-table"><thead><tr><th>Data</th><th>Pontos</th><th>Resultado</th><th>Tentativas</th></tr></thead><tbody>${r.rows.map((x) => `<tr><td data-l="Data">${esc(fmtDate(x.created_at))}</td><td data-l="Pontos">${esc(x.score)} / ${esc(x.total)}</td><td data-l="Resultado">${esc(x.level)}</td><td data-l="Tentativas">${esc(x.count || 1)}</td></tr>`).join("")}</tbody></table>`;
  }
}
