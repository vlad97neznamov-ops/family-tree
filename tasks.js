// Личные задачи: что может сделать именно этот родственник, чтобы нашлись новые предки. Нужен личный код.
// Часть задач пишет хозяин сайта (они лежат на сервере, Code.gs, action tasks, и видны только тому, кому даны, и админу).
// Остальные сайт составляет сам: смотрит, чего не хватает у ближайших предков вошедшего человека.
(() => {
  const FT = window.FT;
  const { state, $, el, P, shortName, fullName, year, parentsOf, childrenOf, spousesOf, siblingsOf, relWord, kinWord, ancestry, purl, pickOne, plural, setFocus, lsGet, lsSet } = FT;
  const KEY = "ft-tasks", AUTO = 3;
  const code = () => SheetDB.auth.code;
  const api = (op, o = {}) => SheetDB.call({ action: "tasks", op, ...o });
  const tasksN = (n) => n + " " + plural(n, "задача", "задачи", "задач");
  const blank = () => ({ code: code(), me: "", admin: false, tasks: [], people: [] });
  let T = blank(), ready = false, off = "", at = 0, seen = null;
  let form = null; // открытый ответ: { id, node, busy }. Узел живёт отдельно, чтобы обновление данных не стёрло набранное
  let all = false; // админ смотрит задачи всех родных
  let more = AUTO;

  // ---------- связь ----------
  const save = () => { if (code()) lsSet(KEY, JSON.stringify(T)); };
  function put(t) { const i = T.tasks.findIndex((x) => x.id === t.id); if (i >= 0) T.tasks[i] = t; else T.tasks.push(t); save(); }
  async function load() {
    const mine = code(); if (!mine) return;
    at = Date.now();
    try {
      const j = await api("list"); if (mine !== code()) return;
      T = { code: mine, me: j.me, admin: !!j.admin, tasks: j.tasks || [], people: j.people || [] };
      ready = true; off = ""; save();
    } catch (e) { if (mine !== code()) return; off = e.code === "unknown_action" ? "server" : e.code === "no_access" ? "access" : "net"; }
    home(); if (state.view === "tasks") draw();
    if (FT.onTasks) FT.onTasks(); // новые задачи видны и в новостях (news.js)
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && code() && Date.now() - at > 5 * 60e3) load(); });

  // ---------- задачи, которые составляет сам сайт ----------
  // Только прямые предки до прабабушек и прадедушек (и предки мужа или жены): дальше родные обычно уже не помнят.
  // Незнамов и Незнамова — одна фамилия; если у жены записана другая, она, скорее всего, и есть девичья
  const sameName = (a, b) => { const k = (x) => String(x || "").toLowerCase().replace(/(ая|ый|ой|ий|а)$/, ""); return !k(a) || !k(b) || k(a) === k(b); };
  function autoTasks() {
    const me = state.me && P(state.me); if (!me) return [];
    const Y = FT.lifeYears(), born = (p) => (Y.get(p.id) || {}).b || 0, line = new Map([...ancestry(me.id).dist].filter(([, d]) => d <= 3));
    for (const s of spousesOf(me)) for (const [id, d] of ancestry(s.id).dist) if (d <= 2 && !line.has(id)) line.set(id, d + 1);
    const known = new Set(mine().flatMap((t) => String(t.covers || "").split(" "))), out = [];
    for (const [id, d] of line) {
      const p = P(id), self = id === me.id, y = born(p); if (y && y < 1890) continue;
      const nm = self ? "Вы" : fullName(p) || "Без имени", k = !self && kinWord(me.id, id), kin = k ? "Вам приходится: " + k.word + ". " : "";
      const add = (key, n, title, why, fill) => { if (!known.has(id + ":" + key)) out.push({ auto: true, id: "a:" + id + ":" + key, key: id + ":" + key, title, why: kin + why, persons: id, w: d * 10 + n, fill }); };
      const edit = () => FT.openForm(id), kid = childrenOf(id)[0];
      if (!self && (!p.firstName || /неизвест/i.test(p.firstName))) { // человек есть, имени нет: сначала узнаём имя
        if (kid) add("name", 0, fullName(kid) + ": как звали " + relWord(p, "отца", "маму", "родителя") + "?", "Подойдёт даже одно имя. С девичьей фамилией откроется новая ветвь.", edit);
        continue;
      }
      const f = P(p.fatherId), m = P(p.motherId), parent = (g) => () => FT.openForm(null, { childId: id, gender: g });
      if (!f && !m) add("parents", 0, self ? "Как звали ваших родителей?" : nm + ": как звали родителей?", "Это следующее поколение древа. Подойдёт всё, что помните: имя, отчество, фамилия, откуда родом.", parent(""));
      else if (!m) add("mother", 1, self ? "Как звали вашу маму?" : nm + ": как звали маму?", "По имени и девичьей фамилии откроется новая ветвь.", parent("f"));
      else if (!f) add("father", 1, self ? "Как звали вашего отца?" : nm + ": как звали отца?", "По имени и фамилии откроется новая ветвь.", parent("m"));
      if (p.gender === "f" && !p.maidenName && spousesOf(p).some((s) => sameName(s.lastName, p.lastName))) add("maiden", 2, self ? "Какая у вас девичья фамилия?" : nm + ": какая девичья фамилия?", "Без неё нельзя искать родителей в архивах.", edit);
      if (!year(p.birthDate) || !p.birthPlace) add("birth", FT.isGone(p) ? 3 : 33 /* о живых можно спросить и позже */, self ? "Когда и где вы родились?" : nm + ": когда и где " + relWord(p, "родился", "родилась", "родился(ась)") + "?", "Архивы ищут по месту и году рождения. Можно примерно: «около 1930, село под Воронежем».", edit);
      if (d && !siblingsOf(p).length) add("sibs", 5, nm + ": были ли братья и сёстры?", "Через них находятся родственники, о которых в семье не знают.", null);
    }
    return out.sort((a, b) => a.w - b.w);
  }

  const mine = () => T.tasks.filter((t) => t.uid === T.me);
  const isOpen = (t) => !t.status;
  const given = () => mine().filter((t) => isOpen(t) && !String(t.id).startsWith("a_")).sort((a, b) => (+a.ord || 0) - (+b.ord || 0));
  FT.myTasks = given;
  const fresh = () => (T.admin ? T.tasks.filter((t) => t.status && !t.seen && t.uid !== T.me) : []);
  const whoIs = (uid) => T.people.find((x) => x.uid === uid) || { uid, name: "Родственник", personId: "" };

  // ---------- блок на главной ----------
  function home() {
    const box = $("home-tasks"); if (!box) return;
    const on = !!code() && ready && off !== "server" && state.people.size;
    if (!on) { box.hidden = true; return; }
    const g = given(), auto = autoTasks().slice(0, AUTO), n = g.length + auto.length, first = g[0] || auto[0], nw = fresh().length;
    box.hidden = !n && !nw; if (box.hidden) return;
    box.replaceChildren(
      el("div", {}, el("span", { class: "lbl", text: n ? "Ваши задачи · " + n : "Задачи родных" }), el("b", { text: first ? first.title : "Родные ответили" }),
        nw ? el("span", { class: "tk-new", text: "Новых ответов от родных: " + nw }) : null),
      el("div", { class: "links" }, el("button", { type: "button", class: "primary", onclick: () => open(false) }, n > 1 ? "Открыть все" : "Открыть"),
        T.admin ? el("button", { type: "button", onclick: () => open(true) }, "Задачи родных") : null));
  }

  // ---------- страница ----------
  function open(everyone) {
    if (!code()) return FT.askLogin(() => open(everyone));
    all = !!everyone; state.view = "tasks"; FT.render();
    $("main").scrollIntoView({ behavior: "smooth", block: "start" });
    load();
  }
  let root = null;
  FT.views.tasks = () => { // данные древа обновились; пока человек пишет ответ, страницу под ним не перестраиваем
    if (root && root.parentNode === $("main") && form && root.contains(form.node)) return;
    draw();
  };
  function draw() {
    if (state.view !== "tasks") return;
    root = el("div", { class: "tk" });
    const tab = (v, t) => el("button", { type: "button", "aria-pressed": String(all === v), onclick: () => { all = v; draw(); } }, t);
    root.append(el("div", { class: "tree-head" }, el("h2", { text: all && T.admin ? "Задачи родных" : "Ваши задачи" }),
      T.admin ? el("div", { class: "tabs map-tabs" }, tab(false, "Мои"), tab(true, "Всех родных" + (fresh().length ? " · " + fresh().length : ""))) : null));
    if (!code()) root.append(el("p", { text: "Задачи у каждого свои, поэтому сначала войдите по личной ссылке или коду." }), el("button", { type: "button", class: "primary", onclick: () => FT.askLogin(() => open(false)) }, "Ввести код"));
    else if (off === "server") root.append(el("p", { class: "meta", text: "Задачи заработают, когда обновится сервер сайта." }));
    else if (off && !ready) root.append(el("p", { class: "meta", text: "Не удалось загрузить задачи. Проверьте интернет." }), el("button", { type: "button", onclick: load }, "Ещё раз"));
    else if (!ready) root.append(el("p", { class: "meta", text: "Загружаю…" }));
    else if (all && T.admin) drawAll(); else drawMine();
    $("main").replaceChildren(root);
  }

  function drawMine() {
    const g = given(), auto = autoTasks(), done = mine().filter((t) => t.status).sort((a, b) => String(b.at).localeCompare(String(a.at)));
    root.append(el("p", { class: "hint tk-intro", text: "Эти задачи подобраны именно для вас. Каждый ответ помогает найти новых предков. Делать всё сразу не нужно, а «не знаю» тоже полезный ответ. Ваши ответы видите только вы и Влад." }));
    if (g.length) root.append(...g.map((t) => card(t)));
    if (auto.length) root.append(el("h3", { class: "ck-h", text: g.length ? "Чего ещё не хватает в вашей ветви" : "Чего не хватает в вашей ветви" }), ...auto.slice(0, more).map((t) => card(t)),
      auto.length > more ? el("button", { type: "button", class: "chip", onclick: () => { more += 5; draw(); } }, "Показать ещё") : "");
    if (!state.me || !P(state.me)) root.append(el("p", { text: "Отметьте себя в древе, и сайт сам подскажет, чего не хватает у ваших предков." }), el("button", { type: "button", onclick: FT.openMe }, "Найти себя"));
    else if (!g.length && !auto.length) root.append(el("p", { text: "Сейчас задач нет. Спасибо!" }));
    if (done.length) root.append(el("details", { class: "ck-gap", open: !!(form && done.some((t) => t.id === form.id)) }, el("summary", {}, "Готово", el("span", { class: "meta", text: tasksN(done.length) })), ...done.map((t) => card(t))));
  }

  const people = (t) => String(t.persons || "").split(" ").map(P).filter(Boolean);
  const chips = (t) => people(t).map((p) => el("button", { type: "button", class: "chip", onclick: () => { FT.showSide(); setFocus(p.id); } }, shortName(p)));
  // адреса сайтов в шагах делаем ссылками
  const linked = (s) => s.split(/(https?:\/\/[^\s]+[^\s.,;)])/).map((x, i) => (i % 2 ? el("a", { href: x, target: "_blank", rel: "noopener", text: x.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "") }) : document.createTextNode(x)));
  const when = (s) => { const d = new Date(s); return isNaN(d) ? "" : d.toLocaleDateString("ru-RU", { day: "numeric", month: "long" }); };
  function answerOf(t) {
    const files = String(t.files || "").split(" ").filter(Boolean);
    return el("div", { class: "tk-ans" }, el("span", { class: "meta", text: (t.status === "unknown" ? "Ответ: не знаю" : t.answer || files.length || t.audioId ? "Ответ" : "Сделано") + (t.at ? ", " + when(t.at) : "") }),
      t.answer ? el("p", { text: t.answer }) : null, t.audioId ? FT.storyPlayer(t.audioId, t.dur) : null,
      files.length ? el("div", { class: "tk-pics" }, ...files.map((id) => el("a", { href: purl({ driveId: id }, true), target: "_blank", rel: "noopener" }, el("img", { src: purl({ driveId: id }), alt: "Фото к ответу", loading: "lazy" })))) : null);
  }
  function card(t) {
    const steps = String(t.steps || "").split("\n").map((s) => s.trim()).filter(Boolean), on = form && form.id === t.id;
    return el("article", { class: "tk-card" }, el("h4", { text: t.title }), t.why ? el("p", { class: "tk-why" }, ...linked(t.why)) : null,
      steps.length ? el("ol", {}, ...steps.map((s) => el("li", {}, ...linked(s)))) : null,
      t.status ? answerOf(t) : null,
      on ? form.node : el("div", { class: "links tk-act" },
        el("button", { type: "button", class: t.status ? "" : "primary", onclick: () => start(t) }, t.status ? "Дополнить ответ" : "Ответить"),
        t.auto && t.fill ? el("button", { type: "button", onclick: t.fill }, "Вписать в древо") : null, ...chips(t)));
  }

  // ---------- ответ ----------
  const errText = (e) => (e && e.code === "too_big" ? "Фото слишком большое." : e && e.code === "unknown_action" ? "Сервер ещё не обновлён." : "Не получилось отправить. Проверьте интернет и нажмите ещё раз, ответ не пропал.");
  async function send(t, o) {
    const j = await api("answer", { ...(t.auto ? { key: t.key, title: t.title } : { id: t.id }), status: "done", answer: t.answer, files: t.files, audioId: t.audioId, audioMime: t.audioMime, dur: t.dur, ...o });
    put(j.task); return j.task;
  }
  function stopRec() { if (form && form.rec && form.rec.busy && form.rec.stop) form.rec.stop(); }
  function start(t) {
    if (form && form.busy) return;
    stopRec();
    const text = el("textarea", { rows: 4, maxlength: 6000, "aria-label": "Ответ", placeholder: "Напишите, что знаете. Можно коротко." }), recBox = el("div"), pics = el("div", { class: "tk-pics" }), err = el("p", { class: "formerr", role: "alert" });
    text.value = t.answer || "";
    let files = String(t.files || "").split(" ").filter(Boolean), shots = [];
    const input = el("input", { type: "file", accept: "image/*", multiple: true, hidden: true });
    const drawPics = () => pics.replaceChildren(...files.map((id) => pic(purl({ driveId: id }), () => { files = files.filter((x) => x !== id); })), ...shots.map((s) => pic(s.url, () => { URL.revokeObjectURL(s.url); shots = shots.filter((x) => x !== s); })));
    const pic = (src, drop) => el("span", {}, el("img", { src, alt: "" }), el("button", { type: "button", "aria-label": "Убрать фото", onclick: () => { drop(); drawPics(); } }, "✕"));
    input.addEventListener("change", () => { for (const f of input.files) if (files.length + shots.length < 10) shots.push({ f, url: URL.createObjectURL(f) }); input.value = ""; drawPics(); });
    const me = form = { id: t.id, busy: false, rec: null, node: null };
    const btn = (label, cls, on) => el("button", { type: "button", class: cls, onclick: on }, label);
    const go = async (status) => {
      if (me.busy) return;
      if (me.rec.busy) { me.rec.stop(); await new Promise((r) => setTimeout(r, 500)); }
      const answer = text.value.trim();
      if (status === "done" && t.auto && !answer && !shots.length && !files.length && !me.rec.blob) { err.textContent = "Напишите пару слов, запишите голос или приложите фото."; return; }
      me.busy = true; me.node.inert = true; err.textContent = "Отправляю…";
      try {
        const o = { status, answer };
        // что уже загрузилось, второй раз не отправляем, даже если связь оборвалась на середине
        while (shots.length) { const r = await state.assets.upload(shots[0].f); files.push(r.id); URL.revokeObjectURL(shots[0].url); shots.shift(); drawPics(); }
        o.files = files.join(" ");
        if (me.rec.blob) {
          if (!me.audio) me.audio = (await SheetDB.call({ action: "uploadAudio", base64: await FT.blobB64(me.rec.blob), mime: me.rec.blob.type, name: "voice-task" })).fileId;
          Object.assign(o, { audioId: me.audio, audioMime: me.rec.blob.type, dur: String(me.rec.dur || "") });
        }
        await send(t, o);
        if (form === me) form = null;
        FT.setStatus(status === "unknown" ? "Записано. Это тоже помогает." : status ? "Спасибо! Ответ сохранён." : "Задача снова открыта."); home(); draw();
      } catch (e) { me.busy = false; me.node.inert = false; if (FT.noAccess(e)) return FT.lostAccess(); err.textContent = errText(e); }
    };
    me.node = el("div", { class: "tk-form" }, text, recBox, pics, input,
      el("div", { class: "links" }, btn("📷 Приложить фото", "chip", () => input.click())), err,
      el("div", { class: "links tk-act" }, btn(t.auto ? "Отправить" : "Готово", "primary", () => go("done")), btn("Не знаю", "", () => go("unknown")),
        t.status && !String(t.id).startsWith("a_") ? btn("Вернуть в список", "", () => go("")) : null, btn("Отмена", "", () => { if (me.busy) return; stopRec(); form = null; draw(); })));
    me.rec = FT.recorder(recBox, text);
    new MutationObserver(() => { me.audio = ""; }).observe(recBox, { childList: true, subtree: true }); // записали заново
    drawPics(); draw();
    if (!matchMedia("(pointer: coarse)").matches) text.focus();
  }

  // ---------- все родные (только админ) ----------
  function drawAll() {
    const nw = fresh();
    root.append(el("p", { class: "hint tk-intro", text: "Каждый родственник видит только свои задачи. Кроме них сайт сам подсказывает каждому, чего не хватает у его предков." }),
      el("div", { class: "links" }, el("button", { type: "button", class: "primary", onclick: () => edit(null) }, "+ Дать задачу")));
    if (nw.length) root.append(el("h3", { class: "ck-h", text: "Новые ответы · " + nw.length }), ...nw.map((t) => row(t, true)),
      el("button", { type: "button", class: "chip", onclick: async (e) => { e.currentTarget.disabled = true; try { await api("seen", { ids: nw.map((t) => t.id) }); nw.forEach((t) => { t.seen = "1"; }); save(); home(); } catch (x) { if (FT.noAccess(x)) return FT.lostAccess(); FT.setStatus("Не удалось сохранить. Проверьте интернет.", true); } draw(); } }, "Всё прочитано"));
    for (const w of T.people) {
      const l = T.tasks.filter((t) => t.uid === w.uid), op = l.filter(isOpen).sort((a, b) => (+a.ord || 0) - (+b.ord || 0)), dn = l.filter((t) => t.status);
      root.append(el("details", { class: "ck-gap" }, el("summary", {}, w.name, el("span", { class: "meta", text: l.length ? "открыто " + op.length + ", готово " + dn.length : "задач нет" })),
        ...[...op, ...dn].map((t) => row(t)), el("button", { type: "button", class: "chip", onclick: () => edit(null, w.uid) }, "+ Дать задачу")));
    }
  }
  function row(t, name) {
    let ask = false;
    const del = el("button", { type: "button", class: "chip danger" }, "Удалить");
    del.addEventListener("click", async () => {
      if (!ask) { ask = true; del.textContent = "Точно удалить?"; return; }
      del.disabled = true;
      try { await api("del", { id: t.id }); T.tasks = T.tasks.filter((x) => x !== t); save(); home(); draw(); } catch (e) { if (FT.noAccess(e)) return FT.lostAccess(); del.disabled = false; FT.setStatus("Не удалось удалить. Проверьте интернет.", true); }
    });
    return el("article", { class: "tk-card" }, name ? el("span", { class: "lbl", text: whoIs(t.uid).name }) : null, el("h4", { text: t.title }), t.status ? answerOf(t) : null,
      el("div", { class: "links tk-act" }, ...chips(t), String(t.id).startsWith("a_") ? null : el("button", { type: "button", class: "chip", onclick: () => edit(t) }, "Изменить"), del));
  }
  function edit(t, uid) {
    const who = el("select", {}, el("option", { value: "", text: "Выберите" }), ...T.people.map((w) => el("option", { value: w.uid, text: w.name + (P(w.personId) ? " (" + shortName(P(w.personId)) + ")" : "") })));
    who.value = t ? t.uid : uid || "";
    const title = el("input", { maxlength: 300, value: t ? t.title : "", placeholder: "Например: как звали сестру дедушки?" }), why = el("textarea", { rows: 2, maxlength: 2000, text: t ? t.why : "" }), steps = el("textarea", { rows: 4, maxlength: 4000, text: t ? t.steps : "" });
    const box = el("div"), pk = pickOne(box, { value: t ? String(t.persons).split(" ")[0] : "", placeholder: "Имя или фамилия" }), err = el("span", { class: "formerr", role: "alert" }), ok = el("button", { type: "submit", class: "primary" }, "Сохранить");
    const d = el("dialog", { class: "wide" }, el("form", { method: "dialog", class: "stack" }, el("h2", { text: t ? "Изменить задачу" : "Дать задачу" }),
      el("label", {}, "Кому", who), el("label", {}, "Что сделать или о чём вспомнить", title), el("label", {}, "Зачем это нужно (не обязательно)", why), el("label", {}, "Шаги, каждый с новой строки (не обязательно)", steps), el("label", {}, "О ком в древе (не обязательно)"), box,
      el("div", { class: "formfoot" }, err, el("div", { class: "actions" }, el("button", { type: "button", onclick: () => d.close() }, "Отмена"), ok))));
    d.querySelector("form").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!who.value) { err.textContent = "Выберите, кому дать задачу."; return; }
      if (!title.value.trim()) { err.textContent = "Напишите, что нужно сделать."; return; }
      ok.disabled = true; err.textContent = "Сохраняю…";
      const old = t ? String(t.persons).split(" ") : [], persons = pk.value === old[0] ? old : [pk.value];
      try { put((await api("save", { task: { id: t ? t.id : "", uid: who.value, title: title.value, why: why.value, steps: steps.value, persons: persons.join(" "), covers: t ? t.covers : "" } })).task); d.close(); home(); draw(); }
      catch (x) { ok.disabled = false; if (FT.noAccess(x)) { d.close(); return FT.lostAccess(); } err.textContent = "Не удалось сохранить. Проверьте интернет."; }
    });
    d.addEventListener("close", () => d.remove());
    document.body.append(d); d.showModal();
  }

  // ---------- на сайте ----------
  $("btn-tasks").addEventListener("click", () => open(false));
  const route = () => { if (location.hash !== "#tasks") return; try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {} open(false); };
  window.addEventListener("hashchange", route);
  const prev = FT.onRender;
  FT.onRender = () => {
    if (prev) prev();
    if (code() !== seen) { // вошли, вышли или сменили код
      const was = seen; seen = code(); stopRec(); form = null; all = false; more = AUTO; ready = false; off = ""; T = blank();
      if (was && !seen) lsSet(KEY, null);
      if (seen) { try { const o = JSON.parse(lsGet(KEY) || "null"); if (o && o.code === seen) { T = o; ready = true; } } catch (e) {} load(); }
    }
    home();
  };
  if (state.loaded) FT.render(); else FT.onRender();
  route();
})();
