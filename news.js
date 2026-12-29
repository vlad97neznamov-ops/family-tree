// Что нового в моей ветви: кого добавили, что узнали, какие фото, документы и воспоминания появились у родни вошедшего человека.
// Берём из истории правок (Code.gs, action history: последние 200 правок) и из дат добавления в самих записях.
// Ветвь — то же правило, что у напоминаний: kinIds в push.js. Что уже прочитано, помнит устройство.
(() => {
  const FT = window.FT;
  const { state, $, el, P, shortName, fullName, years, relWord, kinWord, placesText, isDoc, purl, avOf, avCircle, photoThumb, plural, setFocus, lsGet, lsSet } = FT;
  const KEY = "ft-news", DAY = 864e5, KEEP = 30 * DAY, FIRST = 14 * DAY; // показываем месяц; при первом входе новым считаем две недели
  const COLS = ["people", "photos", "stories"], PICS = 8;
  const code = () => SheetDB.auth.code;
  const read = (k) => { try { return JSON.parse(lsGet(k) || "null") || {}; } catch (e) { return {}; } };
  let rows = [], ready = false, off = false, at = 0, was = null;
  let base = 0, baseMe = "", drawn = ""; // base — до какого времени было прочитано, когда открыли страницу
  const wide = new Set(); // полоски фото, раскрытые целиком

  // ---------- связь ----------
  // Сервер отдаёт только последние правки, поэтому виденное раньше храним на устройстве: длинный список чужих правок его не вытеснит.
  const cut = (o) => o && Object.fromEntries(Object.entries(o).map(([k, v]) => [k, String(v ?? "").slice(0, 600)]));
  const slim = (h) => ({ id: h.id, at: h.at, by: h.by, batch: h.batch, collection: h.collection, docId: h.docId, action: h.action, before: cut(h.before), after: cut(h.after), undone: h.undone });
  const store = (o) => lsSet(KEY, JSON.stringify({ ...read(KEY), ...o }));
  async function load() {
    const mine = code(); if (!mine) return;
    at = Date.now();
    try {
      const got = (await SheetDB.call({ action: "history" })).history || []; if (mine !== code()) return;
      const m = new Map(rows.map((h) => [h.id, h])); for (const h of got) if (COLS.includes(h.collection)) m.set(h.id, slim(h));
      rows = [...m.values()].filter((h) => Date.now() - Date.parse(h.at) < KEEP).sort((a, b) => (a.at < b.at ? -1 : 1)).slice(-600);
      ready = true; off = false; store({ code: mine, rows });
    } catch (e) { if (mine !== code()) return; off = true; }
    home(); if (state.view === "news") draw();
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && code() && Date.now() - at > 5 * 60e3) load(); });

  // ---------- новости ----------
  const list = (v) => { if (Array.isArray(v)) return v; try { const a = JSON.parse(v || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
  const dayOf = (t) => { const d = new Date(t); return d.getFullYear() * 1e4 + d.getMonth() * 100 + d.getDate(); };
  const undoRow = (h) => /^u[0-9a-f-]{12}$/.test(h.batch || ""); // сама отмена — не новость
  const short = (s) => (s.length > 220 ? s.slice(0, 219).trimEnd() + "…" : s);
  const names = (ids) => ids.map(P).filter(Boolean).map(fullName).join(", ");

  // Что узнали о человеке: только то, что добавилось или уточнилось. Стёртое и служебное новостью не считаем.
  function facts(p, ch) {
    const out = [], put = (label, text) => out.push([label, text]);
    const simple = (f, first, again) => { const c = ch.get(f); if (c && c.to && c.to !== "?") put(c.from && c.from !== "?" ? again : first, c.to); };
    if (["firstName", "middleName", "lastName"].some((f) => ch.has(f) && ch.get(f).to)) put("Имя записано полнее", fullName(p));
    simple("maidenName", "Узнали девичью фамилию", "Уточнили девичью фамилию");
    simple("birthDate", "Узнали дату рождения", "Уточнили дату рождения");
    simple("birthPlace", "Узнали место рождения", "Уточнили место рождения");
    const d = ch.get("deathDate"); if (d && d.to) { if (d.to === "?") put("Отмечено, что " + relWord(p, "его", "её", "человека") + " уже нет в живых", ""); else put(d.from && d.from !== "?" ? "Уточнили дату смерти" : "Узнали дату смерти", d.to); }
    simple("deathPlace", "Узнали место смерти", "Уточнили место смерти");
    for (const [f, w] of [["fatherId", "Отец"], ["motherId", "Мать"]]) { const c = ch.get(f); if (c && P(c.to)) put(w, fullName(P(c.to))); }
    for (const [f, w] of [["spouseIds", relWord(p, "Жена", "Муж", "Супруг(а)")], ["siblingIds", "Братья и сёстры"]]) { const c = ch.get(f); if (!c) continue; const old = list(c.from), add = names(list(c.to).filter((x) => !old.includes(x))); if (add) put(w, add); }
    const pl = ch.get("places"); if (pl && pl.to && p.places) put("Где " + relWord(p, "жил", "жила", "жил(а)"), short(placesText(p)));
    const b = ch.get("burialPlace") || ch.get("burialPlot") || ch.get("burialNote") || ch.get("burialGeo"); if (b && b.to) put("Где " + relWord(p, "похоронен", "похоронена", "похоронен(а)"), [p.burialPlace, p.burialPlot].filter(Boolean).join(", ") || "отмечено на карте");
    const n = ch.get("notes"); if (n && n.to) { const more = n.from && n.to.startsWith(n.from) ? n.to.slice(n.from.length).trim() : n.to; if (more) put(n.from ? "Дополнен рассказ" : "Появился рассказ", short(more)); }
    const s = ch.get("socials"); if (s && s.to) put(s.from ? "Обновлены контакты" : "Появились контакты", "");
    return out;
  }

  // Одна новость — одна запись за один день, сколько бы раз её в этот день ни правили.
  function build() {
    const me = state.me && P(state.me), kin = me && FT.kinIds && FT.kinIds(me.id); if (!kin) return [];
    const from = Date.now() - KEEP, m = new Map(), made = new Set();
    const item = (c, id, t) => { const k = c + "/" + id + "/" + dayOf(t); if (!m.has(k)) m.set(k, { key: k, c, id, t: 0, alien: 0, fresh: false, ch: new Map() }); return m.get(k); };
    const touch = (it, t, by) => { it.t = Math.max(it.t, t); if (state.admin || by !== state.myName) it.alien = Math.max(it.alien, t); }; // свои правки человеку не новость; под кодом Влада древо пополняют и помощники
    for (const h of rows) {
      const t = Date.parse(h.at); if (!(t >= from) || h.undone && h.undone !== "too_big" || undoRow(h) || h.action === "delete") continue;
      const it = item(h.collection, h.docId, t);
      if (h.action === "create") { it.fresh = true; made.add(h.collection + "/" + h.docId); }
      else for (const [f, v] of Object.entries(h.after || {})) { const c = it.ch.get(f); it.ch.set(f, { from: c ? c.from : (h.before || {})[f] || "", to: v }); }
      touch(it, t, h.by);
    }
    // Добавленное раньше, чем достаёт история: дата добавления есть в самой записи
    for (const c of COLS) for (const d of state[c].values()) { const t = Date.parse(d.createdAt || ""); if (t >= from && t < Date.now() + DAY && !made.has(c + "/" + d.id)) { const it = item(c, d.id, t); it.fresh = true; touch(it, t, d.createdBy); } }
    const out = [];
    for (const it of m.values()) {
      const d = it.doc = state[it.c].get(it.id); if (!d) continue; // с тех пор удалили
      for (const [f, c] of it.ch) if (c.from === c.to) it.ch.delete(f);
      if (it.c === "people") {
        if (!kin.has(it.id)) continue;
        it.facts = it.fresh ? [] : facts(d, it.ch); if (!it.fresh && !it.facts.length) continue;
        it.kind = it.fresh ? "new" : "facts";
      } else if (it.c === "stories") {
        if (!it.fresh || !kin.has(d.personId)) continue; it.kind = "story";
      } else {
        const who = list(d.people).filter((x) => kin.has(x)); if (!who.length || !purl(d)) continue;
        const ppl = it.ch.get("people"), tagged = !!ppl && list(ppl.to).some((x) => kin.has(x) && !list(ppl.from).includes(x));
        const signed = ["title", "year", "place", "note"].some((f) => it.ch.has(f) && it.ch.get(f).to);
        if (!it.fresh && !tagged && !signed) continue;
        it.kind = (isDoc(d) ? "doc" : "pic") + (it.fresh ? "" : "2"); // документы с фотографиями не смешиваем
      }
      out.push(it);
    }
    return out.sort((a, b) => b.t - a.t);
  }
  const freshTasks = (since) => (FT.myTasks ? FT.myTasks() : []).filter((t) => Date.parse(t.created || "") > since);
  const seenAt = () => { const s = read(KEY).seen; return (s && s[state.me]) || Date.now() - FIRST; };

  // ---------- блок на главной ----------
  const N = { new: ["новый человек", "новых человека", "новых людей"], pic: ["новое фото", "новых фото", "новых фото"], doc: ["новый документ", "новых документа", "новых документов"], story: ["воспоминание", "воспоминания", "воспоминаний"], facts: ["уточнение о родных", "уточнения о родных", "уточнений о родных"], pic2: ["подпись к фото", "подписи к фото", "подписей к фото"], doc2: ["подпись к документу", "подписи к документам", "подписей к документам"], task: ["задача для вас", "задачи для вас", "задач для вас"] };
  function home() {
    const box = $("home-news"); if (!box) return;
    if (!code() || !ready || !state.people.size || !P(state.me) || state.view === "news") { box.hidden = true; return; }
    const since = seenAt(), n = {}; for (const it of build()) if (it.alien > since) n[it.kind] = (n[it.kind] || 0) + 1;
    const tk = freshTasks(since).length; if (tk) n.task = tk;
    const parts = Object.keys(N).filter((k) => n[k]).map((k) => n[k] + " " + plural(n[k], ...N[k]));
    box.hidden = !parts.length; if (box.hidden) return;
    const s = parts.slice(0, 3).join(", ") + (parts.length > 3 ? " и другое" : "");
    box.replaceChildren(el("div", {}, el("span", { class: "lbl", text: "Что нового в вашей ветви" }), el("b", { text: s })),
      el("div", { class: "links" }, el("button", { type: "button", class: "primary", onclick: open }, "Посмотреть")));
  }

  // ---------- страница ----------
  function open() {
    if (!code()) return FT.askLogin(open);
    base = 0; drawn = ""; wide.clear(); state.view = "news"; FT.render();
    $("main").scrollIntoView({ behavior: "smooth", block: "start" });
    if (Date.now() - at > 60e3) load();
  }
  let root = null;
  FT.views.news = () => draw();
  const go = (id) => { state.view = "oak"; FT.showSide(); setFocus(id); };
  const dayName = (t) => { const n = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / DAY), d = new Date(t).toLocaleDateString("ru-RU", { day: "numeric", month: "long" }); return n === 0 ? "Сегодня, " + d : n === 1 ? "Вчера, " + d : d; };
  const mark = (on) => (on ? el("span", { class: "nw-new", text: "новое" }) : null);
  const kinOf = (id) => { if (id === state.me) return "это вы"; const k = kinWord(state.me, id); return k ? k.word : ""; };

  function personRow(it, on) {
    const p = it.doc, yrs = years(p), pic = avOf(p);
    return el("article", { class: "nw-row" }, pic ? avCircle(p, "nw-av") : null,
      el("div", { class: "nw-txt" }, el("div", { class: "nw-h" }, el("button", { type: "button", class: "ck-nm", onclick: () => go(p.id) }, fullName(p) || "Без имени"), mark(on)),
        el("span", { class: "meta", text: [yrs, kinOf(p.id)].filter(Boolean).join(" · ") }),
        it.fresh ? el("p", { text: p.autoDad ? "Новый человек в древе. Имя взято из отчества детей." : "Новый человек в древе." }) : null,
        ...it.facts.map(([a, b]) => el("p", {}, a + (b ? ": " : "."), b ? el("b", { text: b }) : null))));
  }
  function storyRow(it, on) {
    const s = it.doc, p = P(s.personId);
    return el("article", { class: "nw-row" }, el("div", { class: "nw-txt" },
      el("div", { class: "nw-h" }, el("button", { type: "button", class: "ck-nm", onclick: () => go(p.id) }, "Воспоминание: " + fullName(p)), mark(on)),
      el("span", { class: "meta", text: [s.teller && "Рассказывает " + s.teller, s.question].filter(Boolean).join(" · ") }), s.text ? el("p", { text: short(s.text) }) : null, s.audioId ? FT.storyPlayer(s.audioId, s.dur) : null));
  }
  function strip(title, items, key) {
    if (!items.length) return null;
    const all = items.map((it) => it.doc), shown = wide.has(key) ? all : all.slice(0, PICS), on = items.some((it) => it.alien > base);
    return el("section", { class: "nw-pics" }, el("div", { class: "nw-h" }, el("b", { text: title + (all.length > 1 ? " · " + all.length : "") }), mark(on)),
      el("div", { class: "nw-grid" }, ...shown.map((ph) => photoThumb(ph, null, all))),
      all.length > shown.length ? el("button", { type: "button", class: "chip", onclick: () => { wide.add(key); drawn = ""; draw(); } }, "Показать ещё " + (all.length - shown.length)) : null);
  }

  function draw() {
    if (state.view !== "news") return;
    const me = P(state.me), items = code() && ready && me ? build() : [];
    if (me && ready && (!base || baseMe !== me.id)) { base = seenAt(); baseMe = me.id; }
    const tasks = base ? freshTasks(base) : [];
    // древо само обновляется раз в полминуты: если ничего не изменилось, страницу под читателем не перестраиваем
    const sig = JSON.stringify([code(), ready, off, state.me, base, tasks.map((t) => t.id), items.map((it) => [it.key, it.t, it.kind, it.facts, it.c === "photos" && [it.doc.title, it.doc.year]]), wide.size]);
    if (sig === drawn && root && root.parentNode === $("main")) return;
    drawn = sig;
    root = el("div", { class: "tk nw" }, el("div", { class: "tree-head" }, el("h2", { text: "Что нового в вашей ветви" })));
    if (!code()) root.append(el("p", { text: "Чтобы показать новости именно вашей родни, войдите по личной ссылке или коду." }), el("button", { type: "button", class: "primary", onclick: () => FT.askLogin(open) }, "Ввести код"));
    else if (!me) root.append(el("p", { text: "Отметьте себя в древе, и сайт покажет новости вашей родни." }), el("button", { type: "button", class: "primary", onclick: FT.openMe }, "Найти себя"));
    else if (!ready) root.append(el("p", { class: "meta", text: off ? "Не удалось загрузить новости. Проверьте интернет." : "Загружаю…" }), off ? el("button", { type: "button", onclick: load }, "Ещё раз") : "");
    else {
      root.append(el("p", { class: "hint tk-intro", text: "Здесь то, что за последний месяц появилось о ваших родных: кровных родственниках по всем линиям, их мужьях и жёнах" + (FT.spousesOf(me).length ? ", и о родне " + relWord(me, "вашей жены", "вашего мужа", "вашего супруга") : "") + "." }));
      if (tasks.length) root.append(el("div", { class: "nw-task" }, el("div", {}, el("b", { text: tasks.length + " " + plural(tasks.length, "новая задача", "новые задачи", "новых задач") + " для вас" }), ...tasks.slice(0, 3).map((t) => el("p", { text: t.title }))), el("button", { type: "button", class: "primary", onclick: () => $("btn-tasks").click() }, "Открыть задачи")));
      if (!items.length) root.append(el("p", { text: "За последний месяц новостей не было." }));
      const days = new Map(); for (const it of items) { const k = dayOf(it.t); if (!days.has(k)) days.set(k, []); days.get(k).push(it); }
      for (const [k, l] of days) {
        const of = (kind) => l.filter((it) => it.kind === kind), on = (it) => it.alien > base;
        root.append(el("section", { class: "nw-day" }, el("h3", { class: "ck-h", text: dayName(l[0].t) }),
          ...of("new").map((it) => personRow(it, on(it))), ...of("facts").map((it) => personRow(it, on(it))), ...of("story").map((it) => storyRow(it, on(it))),
          strip("Новые фото", of("pic"), k + "pic"), strip("Подписаны фото", of("pic2"), k + "pic2"), strip("Новые документы", of("doc"), k + "doc"), strip("Подписаны документы", of("doc2"), k + "doc2")));
      }
      // прочитано до самой свежей показанной новости: часы телефона могут врать, поэтому берём время из записей
      const top = Math.max(seenAt(), ...items.map((it) => it.t), ...tasks.map((t) => Date.parse(t.created)));
      store({ seen: { ...read(KEY).seen, [state.me]: top } });
    }
    $("main").replaceChildren(root);
  }

  // ---------- на сайте ----------
  $("btn-news").addEventListener("click", open);
  const route = () => { if (location.hash !== "#news") return; try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {} open(); };
  window.addEventListener("hashchange", route);
  const prev = FT.onRender;
  FT.onRender = () => {
    if (prev) prev();
    if (code() !== was) { // вошли, вышли или сменили код
      const old = was; was = code(); rows = []; ready = off = false; base = 0; drawn = "";
      if (old && !was) store({ code: "", rows: [] });
      if (was) { const o = read(KEY); if (o.code === was) { rows = o.rows || []; ready = true; } load(); }
    }
    home();
  };
  FT.onTasks = home;
  if (state.loaded) FT.render(); else FT.onRender();
  route();
})();
