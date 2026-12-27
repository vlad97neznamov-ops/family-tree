// Переписка родных: личные сообщения и группы, как в мессенджере. Нужен личный код, как для правки древа.
// Сервер (Code.gs, action chat) отдаёт только те переписки, где человек участвует. Постоянной связи с ним нет,
// поэтому новое спрашиваем сами: раз в 3 секунды, пока окно открыто, и раз в минуту, пока закрыто.
(() => {
  const FT = window.FT;
  const { state, $, el, P, shortName, avCircle, kinWord, lsGet, lsSet, plural, MONTHS } = FT;
  const KEY = "ft-chat", PUSH_KEY = "ft-chat-push", KEEP = 40;
  const api = (op, o = {}) => SheetDB.call({ action: "chat", op, ...o });
  const code = () => SheetDB.auth.code;
  const newId = () => "m" + Date.now().toString(36) + [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(36).padStart(2, "0")).join("");
  const touch = matchMedia("(pointer: coarse)").matches;
  const narrow = () => matchMedia("(max-width: 760px)").matches;

  // ---------- данные ----------
  const blank = () => ({ code: code(), me: "", rev: 0, people: [], chats: [], msgs: {} });
  let C = blank(), outbox = [], drafts = {}, whole = new Set(), off = "", synced = false;
  function load() {
    C = blank(); outbox = []; drafts = {}; whole = new Set(); off = ""; synced = false;
    try { const o = JSON.parse(lsGet(KEY) || "null"); if (o && o.code === code() && code()) C = { ...C, ...o }; else lsSet(KEY, null); } catch (e) {}
  }
  function save() {
    if (!code()) return;
    const msgs = {}; for (const [k, l] of Object.entries(C.msgs)) msgs[k] = l.slice(-KEEP);
    lsSet(KEY, JSON.stringify({ ...C, msgs }));
  }
  const who = (uid) => C.people.find((p) => p.uid === uid);
  const personOf = (uid) => { const w = who(uid); return w && w.personId ? P(w.personId) : null; };
  const nameOf = (uid, fallback) => { const p = personOf(uid), w = who(uid); return p ? shortName(p) : (w && w.name) || fallback || "Родственник"; };
  const first = (uid, fallback) => { const p = personOf(uid); return (p && p.firstName) || nameOf(uid, fallback); };
  const dmId = (uid) => "d_" + [C.me, uid].sort().join("_");
  const other = (c) => c.members.find((u) => u !== C.me) || c.to || "";
  const titleOf = (c) => (c.type === "group" ? c.title : nameOf(other(c)));
  // личная переписка появляется в таблице с первым сообщением, до этого она есть только здесь
  const chatOf = (id) => C.chats.find((c) => c.id === id) || (() => { const p = C.people.find((x) => x.uid !== C.me && dmId(x.uid) === id); return p ? { id, type: "dm", members: [C.me, p.uid], reads: {}, isNew: true } : null; })();
  const msgsOf = (id) => C.msgs[id] || [];
  const unread = (c) => { const r = c.reads[C.me] || 0; return msgsOf(c.id).filter((m) => m.n > r && m.uid !== C.me && !m.deleted).length; };
  const total = () => C.chats.reduce((s, c) => s + unread(c), 0);
  function put(list) {
    for (const m of list) {
      const l = C.msgs[m.chat] = C.msgs[m.chat] || [], i = l.findIndex((x) => x.id === m.id);
      if (i >= 0) l[i] = m; else l.push(m);
      outbox = outbox.filter((x) => x.id !== m.id);
    }
    for (const l of Object.values(C.msgs)) l.sort((a, b) => a.n - b.n);
  }

  // ---------- связь ----------
  let timer = null, running = null, lastAct = Date.now();
  async function sync(people) {
    if (!code()) return;
    if (running) { await running; if (!people) return; }
    const mine = code();
    running = (async () => {
      const j = await api("sync", { since: C.rev, people: !!people });
      if (mine !== code()) return;
      off = ""; synced = true;
      if (j.same) return;
      C.rev = Math.max(C.rev, j.rev); C.me = j.me; C.people = j.people; C.chats = j.chats;
      const live = new Set(j.chats.map((c) => c.id));
      for (const id of Object.keys(C.msgs)) if (!live.has(id)) delete C.msgs[id];
      put(j.msgs); save(); lastAct = Date.now();
    })();
    try { await running; } catch (e) {
      off = e.code === "no_access" ? "access" : e.code === "unknown_action" ? "server" : "net";
    } finally { running = null; }
    draw();
    if (off === "access" && isOpen()) { close(); FT.lostAccess(); }
  }
  function plan() {
    clearTimeout(timer);
    if (!code() || off === "server" || off === "access") return;
    const idle = Date.now() - lastAct;
    const ms = !isOpen() ? 60000 : off === "net" ? 10000 : idle < 3 * 60e3 ? 3000 : idle < 15 * 60e3 ? 10000 : 30000;
    timer = setTimeout(async () => { if (!document.hidden) await sync(); plan(); }, ms);
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && code()) { lastAct = Date.now(); sync().then(plan); } });

  // ---------- окно ----------
  let dlg = null, cur = "", box = {}, sel = "", replyTo = null, photo = null, sig = "";
  const isOpen = () => !!dlg && dlg.open;
  const btnIcon = (label, text, on, cls) => el("button", { type: "button", class: "ch-ic " + (cls || ""), "aria-label": label, title: label, onclick: on }, text);

  function build() {
    if (dlg) return;
    box.list = el("div", { class: "ch-list" });
    box.left = el("section", { class: "ch-left" },
      el("header", { class: "ch-head" }, el("h2", { text: "Сообщения" }), btnIcon("Закрыть", "✕", close)),
      el("div", { class: "ch-new" }, el("button", { type: "button", class: "primary", onclick: pickPerson }, "✎ Написать"), el("button", { type: "button", onclick: () => groupForm(null) }, "+ Группа")),
      box.list);
    box.right = el("section", { class: "ch-right" });
    box.note = el("div", { class: "ch-note", role: "status" });
    dlg = el("dialog", { id: "chatdlg", "aria-label": "Сообщения" }, box.note, el("div", { class: "ch-in" }, box.left, box.right));
    dlg.addEventListener("cancel", (e) => { e.preventDefault(); back(); });
    dlg.addEventListener("close", () => { plan(); if (state.loaded) FT.render(); });
    document.body.append(dlg);
    // клавиатура телефона: окно занимает только видимую часть экрана
    const vv = window.visualViewport;
    const fit = () => { if (!isOpen() || !vv) return; dlg.style.height = narrow() ? vv.height + "px" : ""; dlg.style.top = narrow() ? vv.offsetTop + "px" : ""; };
    if (vv) { vv.addEventListener("resize", () => { fit(); if (box.msgs && box.stick) box.msgs.scrollTop = 1e9; }); vv.addEventListener("scroll", fit); }
    box.fit = fit;
  }
  // кнопка «Назад» телефона: из переписки — к списку, из списка — на сайт
  const mark = () => { try { history.pushState({ chat: 1 }, ""); } catch (e) {} };
  window.addEventListener("popstate", () => { if (!isOpen()) return; if (cur && narrow()) { mark(); show(""); } else dlg.close(); });
  function close() { if (!isOpen()) return; dlg.close(); if (history.state && history.state.chat) history.back(); }
  function back() { if (cur && narrow()) show(""); else close(); }

  function open(id) {
    if (!code()) return guest(id);
    build();
    if (C.code !== code()) load();
    if (!isOpen()) { mark(); dlg.showModal(); box.fit(); }
    lastAct = Date.now(); off = off === "net" ? "" : off;
    show(id && chatOf(id) ? id : "");
    sync(true).then(() => { if (id && !cur && chatOf(id)) show(id); plan(); });
  }
  function guest(id) {
    const d = el("dialog", { class: "small" }, el("form", { method: "dialog", class: "stack" }, el("h2", { text: "Сообщения родных" }),
      el("p", { class: "hint", text: "Здесь родственники пишут друг другу лично и в группах. Чтобы посторонние не могли войти, нужен личный код. Если его нет, попросите у Влада ссылку для входа." }),
      el("div", { class: "formfoot" }, el("span"), el("div", { class: "actions" }, el("button", { type: "submit" }, "Закрыть"),
        el("button", { type: "button", class: "primary", onclick: () => { d.close(); FT.askLogin(() => open(id)); } }, "Ввести код")))));
    d.addEventListener("close", () => d.remove());
    document.body.append(d); d.showModal();
  }

  const face = (uid, cls) => { const p = personOf(uid), a = p && avCircle(p, "ch-av " + (cls || "")); return a || el("span", { class: "ch-av ch-let " + (cls || ""), style: "--h:" + [...uid].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 360, 7), "aria-hidden": "true", text: nameOf(uid).slice(0, 1).toUpperCase() }); };
  const faceOf = (c) => (c.type === "group" ? el("span", { class: "ch-av ch-grp", "aria-hidden": "true", text: "👥" }) : face(other(c)));
  const hhmm = (n) => new Date(n).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
  const dayKey = (n) => new Date(n).toDateString();
  function dayName(n) {
    const d = new Date(n), now = new Date(), y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    return dayKey(n) === now.toDateString() ? "Сегодня" : dayKey(n) === y.toDateString() ? "Вчера" : d.getDate() + " " + MONTHS[d.getMonth()] + (d.getFullYear() !== now.getFullYear() ? " " + d.getFullYear() : "");
  }
  const when = (n) => (dayKey(n) === new Date().toDateString() ? hhmm(n) : new Date(n).toLocaleDateString("ru-RU", { day: "numeric", month: "short" }));
  // в служебных строках вместо имён стоят номера {u…}: каждый видит имена из древа, а не «Мама» или «Бабушка»
  const sys = (t) => t.replace(/\{(u\w+)\}/g, (x, u) => (u === C.me ? "вы" : who(u) ? nameOf(u) : "бывший участник"));
  const brief = (m) => (m.deleted ? "Сообщение удалено" : m.kind ? sys(m.text) : (m.photo || m.file ? "📷 " : "") + (m.text || "Фото"));
  const all = (id) => [...msgsOf(id), ...outbox.filter((m) => m.chat === id)];

  function draw() {
    const n = code() ? total() : 0;
    for (const b of document.querySelectorAll(".chat-badge")) { b.textContent = n > 99 ? "99+" : n; b.hidden = !n; b.setAttribute("aria-label", "непрочитанных: " + n); }
    try { if (n) navigator.setAppBadge(n).catch(() => {}); else navigator.clearAppBadge().catch(() => {}); } catch (e) {}
    if (!isOpen()) return;
    box.note.textContent = off === "net" ? "Нет связи. Новые сообщения появятся, когда она вернётся." : off === "server" ? "Сообщения заработают, когда обновится сервер сайта." : "";
    drawList();
    if (cur && !chatOf(cur)) { if (synced) show(""); } else if (cur) drawMsgs();
  }

  function drawList() {
    const last = (c) => { const l = all(c.id); return l[l.length - 1]; };
    const list = [...C.chats, ...[...new Set(outbox.map((m) => m.chat))].filter((id) => !C.chats.some((c) => c.id === id)).map(chatOf).filter(Boolean)]
      .map((c) => ({ c, m: last(c) })).sort((a, b) => ((b.m && b.m.n) || 0) - ((a.m && a.m.n) || 0));
    box.list.replaceChildren(...list.map(({ c, m }) => {
      const k = unread(c);
      return el("button", { type: "button", class: "ch-row" + (c.id === cur ? " on" : ""), onclick: () => show(c.id) }, faceOf(c),
        el("span", { class: "ch-rt" }, el("b", { text: titleOf(c) }), el("span", { class: "ch-last", text: m ? (m.kind || m.deleted ? "" : m.uid === C.me ? "Вы: " : c.type === "group" ? first(m.uid, m.name) + ": " : "") + brief(m) : "" })),
        el("span", { class: "ch-rs" }, m ? el("time", { text: when(m.n) }) : null, k ? el("i", { class: "ch-n", "aria-label": "непрочитанных: " + k, text: k }) : null));
    }), ...(list.length ? [] : [el("p", { class: "ch-empty", text: synced || C.rev ? "Пока тихо. Нажмите «Написать» и выберите, кому." : off ? "" : "Загружаю…" })]),
      el("p", { class: "ch-priv" }, "🔒 Переписку видят только её участники. Хранится она на Google Диске Влада, поэтому технически открыть её там может и он."));
  }

  // ---------- одна переписка ----------
  function show(id) {
    if (cur && box.text) drafts[cur] = box.text.value;
    if (id !== cur) { replyTo = null; setPhoto(null); }
    cur = id; sel = ""; sig = ""; box.msgs = box.text = null;
    dlg.classList.toggle("in-chat", !!id);
    drawList();
    if (!id) { box.right.replaceChildren(el("p", { class: "ch-pick", text: "Выберите переписку слева или напишите кому-нибудь из родных." })); return; }
    const c = chatOf(id), uid = c.type === "dm" ? other(c) : "", w = uid && who(uid);
    const kin = w && w.personId && state.me && P(state.me) && P(w.personId) ? kinWord(state.me, w.personId) : null;
    box.sub = el("small");
    box.kin = kin && kin.word ? kin.word : "";
    box.msgs = el("div", { class: "ch-msgs", tabindex: "0", role: "log", "aria-label": "Сообщения" });
    box.stick = true;
    box.msgs.addEventListener("scroll", () => { box.stick = box.msgs.scrollHeight - box.msgs.scrollTop - box.msgs.clientHeight < 60; });
    box.quote = el("div", { class: "ch-quote", hidden: true });
    box.pic = el("div", { class: "ch-pic", hidden: true });
    box.text = el("textarea", { rows: "1", placeholder: "Сообщение", "aria-label": "Сообщение", maxlength: "4000" });
    box.text.value = drafts[id] || "";
    const grow = () => { const t = box.text; t.style.height = "auto"; t.style.height = Math.min(t.scrollHeight + 2, 160) + "px"; };
    box.grow = grow;
    box.text.addEventListener("input", () => { grow(); lastAct = Date.now(); });
    box.text.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing && !touch) { e.preventDefault(); send(); } });
    const file = el("input", { type: "file", accept: "image/*", hidden: true, onchange: () => { if (file.files[0]) setPhoto(file.files[0]); file.value = ""; } });
    box.err = el("div", { class: "ch-err", role: "alert" });
    box.right.replaceChildren(
      el("header", { class: "ch-head" }, btnIcon("К списку переписок", "‹", () => show(""), "ch-back"), faceOf(c),
        el("button", { type: "button", class: "ch-title", onclick: () => (c.type === "group" ? groupForm(id) : w && w.personId && P(w.personId) ? (dlg.close(), FT.showSide(), FT.setFocus(w.personId)) : null) }, el("b", { text: titleOf(c) }), box.sub),
        bell(), btnIcon("Закрыть", "✕", close)),
      box.msgs, box.err, box.quote, box.pic,
      el("form", { class: "ch-form", onsubmit: (e) => { e.preventDefault(); send(); } }, file, btnIcon("Прикрепить фото", "📷", () => file.click()), box.text,
        el("button", { type: "submit", class: "ch-ic ch-send", "aria-label": "Отправить", title: "Отправить" }, "➤")));
    drawMsgs(); grow(); drawQuote(); drawPic();
    if (!touch) box.text.focus();
  }

  // ссылки в тексте нажимаются; остальное остаётся текстом
  function rich(text) {
    const out = []; let at = 0;
    for (const m of text.matchAll(/https?:\/\/[^\s<>"«»]+/g)) {
      const u = m[0].replace(/[.,!?;:)]+$/, "");
      out.push(text.slice(at, m.index), el("a", { href: u, target: "_blank", rel: "noopener noreferrer", text: u })); at = m.index + u.length;
    }
    out.push(text.slice(at)); return out;
  }
  const pic = (id, big) => "https://drive.google.com/thumbnail?id=" + encodeURIComponent(id) + "&sz=w" + (big ? 1600 : 800);

  function drawMsgs() {
    const c = chatOf(cur); if (!c || !box.msgs) return;
    box.sub.textContent = c.type === "group" ? c.members.length + " " + plural(c.members.length, "участник", "участника", "участников") + " · " + c.members.map((u) => (u === C.me ? "вы" : first(u))).join(", ") : box.kin;
    const list = all(cur);
    const s = JSON.stringify([list, c.reads, sel, whole.has(cur), C.people.length, state.people.size]);
    if (s !== sig) {
      sig = s;
      const stick = box.stick, top = box.msgs.scrollTop, h = box.msgs.scrollHeight, byId = new Map(list.map((m) => [m.id, m]));
      const kids = [];
      if (msgsOf(cur).length >= KEEP && !whole.has(cur)) kids.push(el("button", { type: "button", class: "ch-more", onclick: older }, "Показать более ранние"));
      if (!list.length) kids.push(el("p", { class: "ch-empty", text: "Напишите первое сообщение." }));
      let prev = null, day = "";
      const lastMine = [...msgsOf(cur)].reverse().find((m) => m.uid === C.me && !m.kind && !m.deleted);
      for (const m of list) {
        if (day !== dayKey(m.n)) { day = dayKey(m.n); kids.push(el("div", { class: "ch-day", text: dayName(m.n) })); prev = null; }
        if (m.kind) { kids.push(el("div", { class: "ch-sys", text: sys(m.text) })); prev = null; continue; }
        kids.push(bubble(m, c, byId, !prev || prev.uid !== m.uid));
        if (lastMine && m.id === lastMine.id) {
          const seen = c.members.filter((u) => u !== C.me && (c.reads[u] || 0) >= m.n);
          if (seen.length) kids.push(el("div", { class: "ch-seen", text: c.type === "dm" ? "Прочитано" : "Прочитали: " + (seen.length === c.members.length - 1 ? "все" : seen.map((u) => first(u)).join(", ")) }));
        }
        prev = m;
      }
      box.msgs.replaceChildren(...kids);
      if (box.older) { box.msgs.scrollTop = top + box.msgs.scrollHeight - h; box.older = false; } else box.msgs.scrollTop = stick ? 1e9 : top;
    }
    const l = msgsOf(cur), n = l.length ? l[l.length - 1].n : 0;
    if (!document.hidden && unread(c) && n) { c.reads[C.me] = n; save(); drawList(); draw(); api("read", { chat: cur, n }).catch(() => {}); }
  }

  function bubble(m, c, byId, head) {
    const mine = m.uid === C.me, wrap = el("div", { class: "ch-m" + (mine ? " mine" : "") + (head ? " head" : "") + (m.state ? " " + m.state : "") });
    const b = el("div", { class: "ch-b" + (m.deleted ? " gone" : ""), onclick: (e) => { if (m.deleted || m.state || e.target.closest("a, .ch-photo") || String(getSelection())) return; sel = sel === m.id ? "" : m.id; drawMsgs(); } });
    if (!mine && c.type === "group" && head) b.append(el("span", { class: "ch-from", text: nameOf(m.uid, m.name) }));
    if (m.reply && !m.deleted) { const r = byId.get(m.reply); b.append(el("span", { class: "ch-re" }, el("b", { text: r ? (r.uid === C.me ? "Вы" : first(r.uid, r.name)) : "Ответ" }), el("span", { text: r ? brief(r) : "на более раннее сообщение" }))); }
    if (m.photo || m.file) {
      const im = el("img", { src: m.file || pic(m.photo), alt: "Фото", referrerpolicy: "no-referrer", style: m.w && m.h ? "aspect-ratio:" + m.w + "/" + m.h : "" });
      b.append(m.file ? el("span", { class: "ch-photo" }, im) : el("a", { class: "ch-photo", href: pic(m.photo, true), target: "_blank", rel: "noopener noreferrer" }, im));
    }
    b.append(el("span", { class: "ch-t" }, ...(m.deleted ? ["Сообщение удалено"] : rich(m.text || ""))), el("time", { text: m.state === "wait" ? "отправляется…" : hhmm(m.n) }));
    wrap.append(!mine && c.type === "group" ? (head ? face(m.uid, "s") : el("span", { class: "ch-gap" })) : "", b);
    if (m.state === "fail") wrap.append(el("div", { class: "ch-act" }, el("span", { text: m.why || "Не отправлено." }), el("button", { type: "button", class: "chip", onclick: () => push(m) }, "Повторить"),
      el("button", { type: "button", class: "chip", onclick: () => { outbox = outbox.filter((x) => x !== m); draw(); } }, "Убрать")));
    if (sel === m.id && !m.state) {
      const del = mine ? el("button", { type: "button", class: "chip", onclick: async () => {
        if (!del.dataset.sure) { del.dataset.sure = "1"; del.textContent = "Удалить у всех?"; return; }
        del.disabled = true;
        try { const j = await api("del", { id: m.id }); sel = ""; put([j.msg]); save(); draw(); } catch (e) { del.disabled = false; box.err.textContent = "Не удалось удалить. Проверьте интернет."; }
      } }, "Удалить") : null;
      wrap.append(el("div", { class: "ch-act" }, el("button", { type: "button", class: "chip", onclick: () => { replyTo = m; sel = ""; drawQuote(); drawMsgs(); box.text.focus(); } }, "Ответить"),
        m.text ? el("button", { type: "button", class: "chip", onclick: async (e) => { e.target.textContent = (await FT.copyText(m.text)) ? "Скопировано ✓" : "Не вышло"; } }, "Скопировать") : null, del));
    }
    return wrap;
  }
  async function older() {
    const id = cur, l = msgsOf(id); if (!l.length) return;
    try { const j = await api("older", { chat: id, before: l[0].n }); if (!j.more) whole.add(id); put(j.msgs); box.older = true; if (cur === id) drawMsgs(); }
    catch (e) { box.err.textContent = "Не удалось загрузить. Проверьте интернет."; }
  }

  // ---------- отправка ----------
  function drawQuote() {
    box.quote.hidden = !replyTo;
    if (replyTo) box.quote.replaceChildren(el("span", {}, el("b", { text: replyTo.uid === C.me ? "Вы" : first(replyTo.uid, replyTo.name) }), el("span", { text: brief(replyTo) })), btnIcon("Не отвечать на это сообщение", "✕", () => { replyTo = null; drawQuote(); }));
  }
  async function setPhoto(f) {
    photo = null;
    if (!f) { if (box.pic) drawPic(); return; }
    box.err.textContent = "";
    const id = cur, blob = await FT.shrinkImage(f);
    if (cur !== id) return;
    const size = blob && await createImageBitmap(blob).catch(() => null);
    if (!size) { box.err.textContent = "Этот снимок браузер открыть не смог. Попробуйте JPEG."; return; }
    photo = { blob, url: URL.createObjectURL(blob), w: size.width, h: size.height };
    drawPic();
  }
  function drawPic() {
    box.pic.hidden = !photo;
    if (photo) box.pic.replaceChildren(el("img", { src: photo.url, alt: "Выбранное фото" }), btnIcon("Убрать фото", "✕", () => setPhoto(null)));
  }
  function send() {
    const text = box.text.value.trim(); if (!text && !photo) return;
    const m = { id: newId(), chat: cur, n: Date.now(), uid: C.me, text, reply: replyTo ? replyTo.id : "", state: "wait" };
    if (photo) { m.file = photo.url; m.w = photo.w; m.h = photo.h; Object.defineProperty(m, "blob", { value: photo.blob }); }
    // часы телефона могут отставать: своё новое сообщение всё равно последнее
    const l = msgsOf(cur); if (l.length) m.n = Math.max(m.n, l[l.length - 1].n + 1);
    outbox.push(m);
    box.text.value = ""; drafts[cur] = ""; replyTo = null; photo = null; box.err.textContent = ""; box.stick = true; box.grow(); drawQuote(); drawPic();
    push(m);
    if (!touch) box.text.focus();
  }
  // Сообщения уходят строго по очереди. Повтор безопасен: сервер узнаёт сообщение по номеру и не запишет его дважды.
  let queue = Promise.resolve();
  const WHY = { too_many: "Слишком много сообщений подряд, подождите минуту.", no_chat: "Вы больше не в этой группе.", no_person: "У этого родственника больше нет входа на сайт.", no_access: "Код больше не действует." };
  function push(m) {
    m.state = "wait"; lastAct = Date.now(); draw();
    const mine = code();
    queue = queue.then(async () => {
      if (mine !== code()) return;
      const c = chatOf(m.chat);
      try {
        const j = await api("send", { id: m.id, text: m.text, reply: m.reply, ...(c && c.isNew ? { to: other(c) } : { chat: m.chat }), ...(m.blob ? { photo: { base64: await FT.blobB64(m.blob), w: m.w, h: m.h } } : {}) });
        put([j.msg]); if (off === "net") off = "";
        if (!C.chats.some((x) => x.id === j.chat) && c) C.chats.push({ id: j.chat, type: c.type, title: c.title, members: c.members, reads: {}, by: C.me });
        save();
      } catch (e) { m.state = "fail"; m.why = WHY[e.code] || "Не отправлено, проверьте интернет."; }
      draw();
    });
  }

  // ---------- кому написать, группы ----------
  function sheet(title, body, foot) {
    const d = el("dialog", { class: "small ch-sheet" }, el("form", { method: "dialog", class: "stack" }, el("h2", { text: title }), body, el("div", { class: "formfoot" }, foot.err || el("span"), el("div", { class: "actions" }, el("button", { type: "submit" }, "Закрыть"), foot.ok || null))));
    d.addEventListener("close", () => d.remove());
    document.body.append(d); d.showModal(); return d;
  }
  const others = () => C.people.filter((p) => p.uid !== C.me).sort((a, b) => nameOf(a.uid).localeCompare(nameOf(b.uid), "ru"));
  const kinOf = (p) => { if (p.uid === C.me) return "это вы"; const k = p.personId && state.me && P(state.me) && P(p.personId) ? kinWord(state.me, p.personId) : null; return (k && k.word) || ""; };
  const label = (p) => el("span", { class: "ch-rt" }, el("b", { text: nameOf(p.uid) }), kinOf(p) ? el("span", { class: "ch-last", text: kinOf(p) }) : null);
  const missing = () => el("p", { class: "hint" }, "Здесь только те, у кого есть личный вход на сайт. ", state.admin ? "Чтобы добавить остальных, нажмите «Вы: " + state.myName + "» вверху сайта и «Пригласить родственника»." : "Чтобы добавить остальных, попросите Влада прислать им ссылку.");
  function pickPerson() {
    const d = sheet("Кому написать", el("div", { class: "ch-people" }, ...others().map((p) => el("button", { type: "button", class: "ch-row", onclick: () => { d.close(); show(dmId(p.uid)); } }, face(p.uid), label(p))), missing()), {});
  }
  function groupForm(id) {
    const c = id && chatOf(id), own = !c || c.by === C.me, on = new Set(c ? c.members : []);
    const name = el("input", { type: "text", maxlength: "60", placeholder: "Например, «Юбилей бабушки»", value: c ? c.title : "" });
    const err = el("span", { class: "formerr", role: "alert" });
    const run = async (btn, fn) => { btn.disabled = true; err.textContent = ""; try { await fn(); } catch (e) { btn.disabled = false; err.textContent = e.code === "no_title" ? "Дайте группе название." : e.code === "no_members" ? "Отметьте хотя бы одного человека." : "Не получилось. Проверьте интернет."; } };
    const ok = el("button", { type: "button", class: "primary", onclick: () => run(ok, async () => {
      if (!name.value.trim()) throw { code: "no_title" }; if (![...on].some((u) => u !== C.me)) throw { code: "no_members" };
      const j = await api("group", { chat: id || "", title: name.value, members: [...on] }); d.close(); await sync(true); show(j.chat);
    }) }, c ? "Сохранить" : "Создать");
    const leave = c ? el("button", { type: "button", class: "danger", onclick: () => {
      if (!leave.dataset.sure) { leave.dataset.sure = "1"; leave.classList.add("confirm"); leave.textContent = "Точно выйти? Переписка у вас исчезнет"; return; }
      run(leave, async () => { await api("leave", { chat: id }); d.close(); show(""); await sync(true); });
    } }, "Выйти из группы") : null;
    const people = own ? others() : C.people.filter((p) => on.has(p.uid));
    const d = sheet(c ? "Группа" : "Новая группа", el("div", { class: "ch-people" }, own ? el("label", {}, "Название", name) : el("b", { text: c.title }),
      ...people.map((p) => el(own ? "label" : "div", { class: "ch-row" }, face(p.uid), label(p), own ? el("input", { type: "checkbox", checked: on.has(p.uid), onchange: (e) => { if (e.target.checked) on.add(p.uid); else on.delete(p.uid); } }) : null)),
      own ? el("p", { class: "hint", text: "Новые участники увидят сообщения с той минуты, когда вы их добавите." }) : el("p", { class: "hint", text: "Состав и название меняет " + nameOf(c.by) + "." }),
      own ? missing() : null, leave), { err, ok: own ? ok : null });
  }

  // ---------- уведомления ----------
  // прежние настройки напоминаний не трогаем; если их не было, напоминания заодно не включаем
  const prefs = () => { let o = {}; try { o = JSON.parse(lsGet("ft-push") || "{}"); } catch (e) {} return o.synced ? { personId: o.personId, scope: o.scope, dates: o.dates, question: o.question } : { personId: state.me || "", scope: state.me ? "kin" : "all", dates: false, question: false }; };
  function bell() {
    const on = () => lsGet(PUSH_KEY) === C.me && !!C.me;
    const b = btnIcon("", "", async () => {
      const px = FT.pushApi;
      if (!px.supported() || (FT.isIOS && !FT.standalone())) return FT.openPush(); // там написано, что сделать на этом телефоне
      b.disabled = true; box.err.textContent = "";
      try {
        if (on()) { const s = await px.currentSub(); if (s) await api("push", { endpoint: s.endpoint, on: false }); lsSet(PUSH_KEY, null); }
        else {
          let s = Notification.permission === "granted" ? await px.currentSub() : null;
          if (!s) { await px.enable(prefs()); s = await px.currentSub(); }
          await api("push", { endpoint: s.endpoint }).catch(async (e) => { // сервер забыл это устройство — подписываем заново
            if (e.code !== "not_subscribed") throw e;
            await px.enable(prefs()); await api("push", { endpoint: s.endpoint });
          });
          lsSet(PUSH_KEY, C.me); lsSet(PUSH_KEY + "-t", String(Date.now()));
        }
      } catch (e) { box.err.textContent = e.message === "denied" ? "Уведомления для сайта запрещены в настройках телефона или браузера." : "Не получилось включить уведомления. Проверьте интернет."; }
      b.disabled = false; paint();
    });
    const paint = () => { const t = on() ? "Уведомления о сообщениях включены на этом устройстве. Выключить" : "Присылать уведомления о сообщениях на это устройство"; b.textContent = on() ? "🔔" : "🔕"; b.title = t; b.setAttribute("aria-label", t); b.setAttribute("aria-pressed", String(on())); };
    paint(); return b;
  }
  // адрес уведомлений у телефона иногда меняется: раз в сутки повторяем его серверу
  async function rebell() {
    if (lsGet(PUSH_KEY) !== C.me || !C.me || Date.now() - (+lsGet(PUSH_KEY + "-t") || 0) < 864e5) return;
    try { const s = await FT.pushApi.currentSub(); if (!s) return lsSet(PUSH_KEY, null); await api("push", { endpoint: s.endpoint }); lsSet(PUSH_KEY + "-t", String(Date.now())); } catch (e) { if (e.code === "not_subscribed") lsSet(PUSH_KEY, null); }
  }
  // вышли на этом устройстве: переписку отсюда стираем и уведомления о ней больше не присылаем
  async function forget() {
    const had = lsGet(PUSH_KEY); lsSet(PUSH_KEY, null); lsSet(KEY, null); load(); draw(); clearTimeout(timer);
    if (had) try { const s = await FT.pushApi.currentSub(); if (s) await SheetDB.call({ action: "push", op: "chatoff", endpoint: s.endpoint }); } catch (e) {}
  }
  $("btn-logout").addEventListener("click", forget);

  // ---------- на сайте ----------
  for (const id of ["btn-chat", "btn-chat2"]) $(id).addEventListener("click", () => open());
  const extras = FT.sideExtras;
  FT.sideExtras = (p) => {
    const w = code() && C.me && C.people.find((x) => x.personId === p.id && x.uid !== C.me);
    return [w ? el("div", { class: "links" }, el("button", { type: "button", class: "chip", onclick: () => open(dmId(w.uid)) }, "💬 Написать")) : null, ...(extras ? extras(p) : [])];
  };
  const route = () => {
    const m = location.hash.match(/^#chat(?:=([\w-]+))?$/); if (!m) return;
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    open(m[1] || "");
  };
  window.addEventListener("hashchange", route);
  FT.openChat = open;
  // вошли по коду или сменили его — подхватываем
  let seen = null;
  const watch = () => { if (code() === seen) return; const was = seen; seen = code(); if (was && !seen) return void forget(); load(); draw(); if (seen) sync().then(() => { plan(); rebell(); }); };
  FT.onRender = watch;
  watch(); route();
})();
