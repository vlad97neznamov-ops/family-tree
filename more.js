// Дополнительные возможности древа: веер предков, карта семьи, проверка, поиск в архивах,
// вопрос недели, история правок и семейная книга. Общие функции берутся из index.html через window.FT.
(() => {
  const FT = window.FT;
  const { state, $, el, sv, P, shortName, fullName, year, years, byBirth, parseGeo, fmtGeo, mapUrl, placesOf, placeYears, placesText, parentsOf, childrenOf, spousesOf, siblingsOf, relWord,
    purl, photosOf, avOf, avCircle, setFocus, setStatus, plural, SITE, lsGet, lsSet } = FT;
  const enc = encodeURIComponent;
  const newId = (k) => k + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const people = () => [...state.people.values()];
  const peopleN = (n) => n + " " + plural(n, "человек", "человека", "человек");
  const go = (view) => { state.view = view; FT.render(); $("main").scrollIntoView({ behavior: "smooth", block: "start" }); };
  const dialog = (id, title, cls) => {
    let d = $(id);
    if (!d) {
      d = el("dialog", { id, class: cls || "wide" }, el("form", { method: "dialog", class: "stack" },
        el("h2", { text: title }), el("div", { class: "dlg-body" }),
        el("div", { class: "formfoot" }, el("span", { class: "formerr", role: "alert" }), el("div", { class: "actions" }, el("button", { type: "submit" }, "Закрыть")))));
      document.body.append(d);
    }
    d.querySelector(".formerr").textContent = "";
    return { d, body: d.querySelector(".dlg-body"), err: (t) => { d.querySelector(".formerr").textContent = t || ""; } };
  };

  // ---------- даты ----------
  // «10.03.1967», «1967», «около 1967», «1905/1906», «дек. 1941» → точность и границы в годах
  function when(s) {
    s = String(s || "").trim(); if (!s || s === "?") return null;
    const full = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
    if (full) {
      const d = new Date(+full[3], +full[2] - 1, +full[1]);
      if (d.getMonth() !== +full[2] - 1 || d.getDate() !== +full[1]) return { bad: true };
      return { day: d, from: +full[3], to: +full[3] };
    }
    const ys = (s.match(/\d{4}/g) || []).map(Number); if (!ys.length) return { bad: true };
    const pad = /около|ок\.|прим|~|\?/i.test(s) ? 5 : 0;
    return { from: Math.min(...ys) - pad, to: Math.max(...ys) + pad };
  }
  const { bornGuess, isGone, likelyGone } = FT, isLiving = (p) => !isGone(p);

  // =====================================================================
  // ---------- веер предков ----------
  // =====================================================================
  const FAN_COL = ["#4f7fc4", "#5f9a6b", "#c98a3c", "#c46b88"];
  let fanGens = +lsGet("ft-fan") || 4;
  const fanSpan = 220; // градусов
  function fanSVG(rootId, gens, opt = {}) {
    const ring = [84, 78, 78, 84, 104, 104, 104], R = [ring[0]];
    for (let i = 1; i <= gens; i++) R.push(R[i - 1] + ring[i]);
    const max = R[gens] + 6, low = Math.max(ring[0], R[gens] * Math.sin(((fanSpan - 180) / 2) * Math.PI / 180)) + 10;
    const uid = "fan" + Math.random().toString(36).slice(2, 7);
    const svg = sv("svg", { viewBox: `${-max} ${-max} ${2 * max} ${max + low}`, class: "fan", role: "img", "aria-label": "Веер предков: " + shortName(P(rootId)) });
    const defs = sv("defs"); svg.append(defs);
    const pt = (r, a) => { const t = (a - 90) * Math.PI / 180; return [r * Math.cos(t), r * Math.sin(t)]; };
    const f = (n) => n.toFixed(2);
    const arc = (r, a, b) => { const [x0, y0] = pt(r, a), [x1, y1] = pt(r, b); return `M${f(x0)} ${f(y0)} A${f(r)} ${f(r)} 0 ${Math.abs(b - a) > 180 ? 1 : 0} ${b > a ? 1 : 0} ${f(x1)} ${f(y1)}`; };
    const cut = (t, w, size) => { const n = Math.max(2, Math.floor(w / (size * .56))); return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t; };
    let tn = 0;
    const seg = (id, childId, g, i) => {
      const n = 2 ** g, step = fanSpan / n, a0 = -fanSpan / 2 + i * step, a1 = a0 + step, r0 = R[g - 1], r1 = R[g], p = P(id), mid = (a0 + a1) / 2;
      const child = P(childId), male = i % 2 === 0;
      const [x1, y1] = pt(r0, a1), col = FAN_COL[Math.floor(i / (n / Math.min(n, 4))) * (g === 1 ? 2 : 1)];
      const d = arc(r1, a0, a1) + ` L${f(x1)} ${f(y1)} ` + arc(r0, a1, a0).replace("M", "L") + "Z";
      const known = !!p, could = !known && !!child && !opt.print;
      const word = male ? "отец" : "мать";
      const gEl = sv("g", known || could ? { class: "fan-s " + (known ? "on" : "add"), ...(opt.print ? {} : { tabindex: 0, role: "button" }), "aria-label": known ? fullName(p) : "Добавить: " + word + " — " + shortName(child) } : { class: "fan-s off" });
      gEl.append(sv("path", { d, fill: known ? col : "#fff", "fill-opacity": known ? [0, .34, .28, .22, .17, .13, .1][g] : 1, stroke: known ? "#fff" : "#d6d6dc", "stroke-width": known ? 2 : 1, "stroke-dasharray": known ? null : "3 4" }));
      if (known) gEl.append(sv("title", {}, document.createTextNode([fullName(p), years(p)].filter(Boolean).join(", "))));
      const first = p ? [p.firstName, g <= 3 && step > 26 ? p.middleName : ""].filter(Boolean).join(" ") || "Без имени" : "";
      const lines = p ? [[first, "nm"], [p.lastName || p.maidenName || "", "nm"], [years(p), "yr"]] : could && g <= 4 ? [["+ " + word, "ad"]] : could ? [["+", "ad"]] : [];
      const txt = lines.filter((l) => l[0]);
      if (g <= 3) { // вдоль дуги
        const size = [0, 15, 13.5, 11.5][g], lh = size * 1.25, top = (r0 + r1) / 2 + (txt.length - 1) * lh / 2;
        txt.forEach(([t, c], k) => {
          const r = top - k * lh - size * .35, pid = uid + tn++;
          defs.append(sv("path", { id: pid, d: arc(r, a0 + 1, a1 - 1) }));
          const w = r * (step - 2) * Math.PI / 180;
          const te = sv("text", { class: "fan-t " + c, "font-size": c === "yr" ? size * .85 : size, "text-anchor": "middle" });
          te.append(sv("textPath", { href: "#" + pid, startOffset: "50%" }, document.createTextNode(cut(t, w - 6, size)))); gEl.append(te);
        });
      } else { // вдоль луча
        const wide = (r0 + r1) / 2 * step * Math.PI / 180, size = Math.min(12, wide / (g === 4 ? 4.4 : 2.7)), lh = size * 1.2;
        const show = txt.slice(0, Math.max(1, Math.floor(wide / lh))), [cx, cy] = pt((r0 + r1) / 2, mid), rot = mid < 0 ? mid + 90 : mid - 90;
        show.forEach(([t, c], k) => gEl.append(sv("text", { class: "fan-t " + c, "font-size": c === "yr" ? size * .88 : size, "text-anchor": "middle", transform: `translate(${f(cx)} ${f(cy)}) rotate(${f(rot)}) translate(0 ${f((k - (show.length - 1) / 2) * lh + size * .35)})` }, document.createTextNode(cut(t, r1 - r0 - 8, size)))));
      }
      if (!opt.print && (known || could)) {
        const act = () => known ? setFocus(id) : FT.openForm(null, { childId, gender: male ? "m" : "f", lastName: male && child.gender === "m" ? child.lastName || "" : "" });
        gEl.addEventListener("click", act); gEl.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(); } });
      }
      svg.append(gEl);
    };
    let row = [rootId], found = 0, slots = 0;
    for (let g = 1; g <= gens; g++) {
      const next = [];
      row.forEach((id, i) => { const p = P(id); [p && p.fatherId, p && p.motherId].forEach((x, k) => { const ok = x && P(x) ? x : null; next.push(ok); slots++; if (ok) found++; seg(ok, id && P(id) ? id : null, g, i * 2 + k); }); });
      row = next;
    }
    const me = P(rootId), v = avOf(me), cr = ring[0] - 8;
    svg.append(sv("circle", { r: cr, fill: "#fff", stroke: "#e3e3e8", "stroke-width": 1.5 }));
    if (v) {
      defs.append(sv("clipPath", { id: uid + "c" }, sv("circle", { cx: 0, cy: -22, r: 32 })));
      const box = { x: -32, y: -54, w: 64, h: 64 };
      let im = { x: box.x, y: box.y, width: box.w, height: box.h, preserveAspectRatio: "xMidYMid slice" };
      if (v.a) { const q = FT.avGeom(v); im = { x: box.x + q.L * box.w, y: box.y + q.T * box.h, width: q.W * box.w, height: q.H * box.h, preserveAspectRatio: "none" }; }
      svg.append(sv("image", { href: purl(v.ph), "clip-path": `url(#${uid}c)`, ...im }));
    }
    const t = (y, s, c, size) => s && svg.append(sv("text", { y, class: "fan-t " + c, "font-size": size, "text-anchor": "middle" }, document.createTextNode(cut(s, 2 * cr - 18, size))));
    t(v ? 28 : -6, me.firstName || "Без имени", "nm", 15); t(v ? 45 : 13, me.lastName, "nm", 13); t(v ? 60 : 32, years(me), "yr", 11);
    svg._found = found; svg._slots = slots;
    return svg;
  }
  FT.views.fan = () => {
    const f = P(state.focus), svg = fanSVG(f.id, fanGens);
    const sel = el("select", { "aria-label": "Сколько поколений" }, [3, 4, 5, 6].map((n) => el("option", { value: n, text: n })));
    sel.value = String(fanGens); sel.addEventListener("change", () => { fanGens = +sel.value; lsSet("ft-fan", sel.value); FT.render(); });
    const me = state.me && P(state.me) && state.me !== f.id ? el("button", { type: "button", class: "chip", onclick: () => setFocus(state.me) }, "Мой веер") : null;
    const was = document.querySelector("#main .fan-wrap"), at = was && was.dataset.id === f.id ? was.scrollLeft : null, wrap = el("div", { class: "fan-wrap", "data-id": f.id }, svg);
    $("main").replaceChildren(
      el("div", { class: "tree-head" }, el("h2", { text: "Предки: " + shortName(f) }), el("div", { class: "toolbar" }, me, el("label", { class: "inline-sel" }, "Поколений", sel))),
      wrap,
      el("p", { class: "meta fan-note", text: `Известно предков: ${svg._found} из ${svg._slots}. Нажмите на человека, чтобы увидеть его веер, или на пустое место, чтобы добавить предка.` }));
    wrap.scrollLeft = at ?? (wrap.scrollWidth - wrap.clientWidth) / 2; // на телефоне начинаем с середины
  };

  // =====================================================================
  // ---------- карта семьи ----------
  // =====================================================================
  const placeKey = (s) => String(s || "").toLowerCase().replace(/ё/g, "е").replace(/[.,;]+/g, " ").replace(/\s+/g, " ").trim();
  const KINDS = [["birthPlace", "birthGeo", "родился", "родилась", "рождение", "birthDate"], ["deathPlace", "deathGeo", "умер", "умерла", "смерть", "deathDate"], ["burialPlace", "burialGeo", "похоронен", "похоронена", "захоронение", null]];
  function placeEvents() {
    const known = new Map(), ev = [], lost = new Map();
    for (const p of people()) {
      for (const [pl, geo] of KINDS) { const g = parseGeo(p[geo]); if (g && p[pl] && pl !== "burialPlace") known.set(placeKey(p[pl]), g); }
      // нынешний дом другим людям не подставляем: там может быть точный адрес
      for (const x of placesOf(p)) { const g = parseGeo(x.g), k = placeKey(x.n); if (g && k && !x.now && !known.has(k)) known.set(k, g); }
    }
    const miss = (name, use) => { const k = placeKey(name); if (!lost.has(k)) lost.set(k, { name, uses: [] }); lost.get(k).uses.push(use); };
    for (const p of people()) {
      for (const [pl, geo, m, f, word, date] of KINDS) {
        const name = String(p[pl] || "").trim(), g = parseGeo(p[geo]) || (name && known.get(placeKey(name)));
        if (g) ev.push({ p, g, name: name || "Место без названия", kind: pl, geo, verb: relWord(p, m, f, m + "(а)"), y: date ? year(p[date]) : "" });
        else if (name) miss(name, { id: p.id, geo });
      }
      for (const x of placesOf(p)) {
        const g = parseGeo(x.g) || known.get(placeKey(x.n)), ys = placeYears(x);
        if (g) ev.push({ p, g, name: x.n || "Место без названия", kind: "lived", now: x.now, y: year(x.f) || year(x.t), f: +year(x.f) || 0, t: +year(x.t) || 0,
          text: x.now ? "живёт" + (x.f ? " с " + x.f : " сейчас") : relWord(p, "жил", "жила", "жил(а)") + (ys ? (x.f && x.t ? ", " + ys : " " + ys) : "") });
        else if (x.n) miss(x.n, { id: p.id, geo: "places", key: placeKey(x.n) });
      }
    }
    return { ev, lost: [...lost.values()] };
  }
  // Где человек был в выбранном году. Берём только записанное: место жизни действует до следующего места, до смерти
  // или до последней известной даты; место рождения — до следующего места, но не дольше детства.
  const CHILDHOOD = 16;
  function atYear(ev, Y) {
    const by = new Map(), out = [], cur = new Date().getFullYear();
    for (const e of ev) if (e.kind !== "burialPlace" && (e.y || e.now)) { if (!by.has(e.p.id)) by.set(e.p.id, []); by.get(e.p.id).push(e); }
    for (const [id, all] of by) {
      const p = P(id), born = +year(p.birthDate) || 0, died = +year(p.deathDate) || 0, gone = isGone(p);
      if (died && Y > died) continue;
      const death = all.find((e) => e.kind === "deathPlace"), start = (e) => (e.kind === "lived" ? e.f || (e.now ? cur : e.t) : +e.y);
      if (death && +death.y === Y) out.push(death);
      const list = all.filter((e) => e !== death).sort((a, b) => start(a) - start(b) || (a.kind === "lived") - (b.kind === "lived"));
      const last = gone ? died || Math.max(...list.map((e) => Math.max(start(e), e.t || 0)), ...childrenOf(id).map((c) => +year(c.birthDate) || 0)) : cur;
      const here = list.filter((e, i) => {
        const s = start(e), next = list.slice(i + 1).map(start).find((x) => x > s);
        let end = e.t || (e.now ? cur : next ? next - 1 : last);
        if (e.kind === "birthPlace") end = Math.max(s, Math.min(end, born + CHILDHOOD, next ? next - 1 : 9999));
        return s <= Y && Y <= end;
      });
      out.push(...(here.some((e) => e.kind === "lived") ? here.filter((e) => e.kind === "lived") : here));
    }
    return out;
  }
  let M = null, mapMode = "all", mapYear = 0, leafletP = null;
  const loadLeaflet = () => leafletP || (leafletP = new Promise((ok, bad) => {
    document.head.append(el("link", { rel: "stylesheet", href: "vendor/leaflet/leaflet.css" }));
    const s = el("script", { src: "vendor/leaflet/leaflet.js" }); s.onload = ok; s.onerror = () => { leafletP = null; s.remove(); bad(); }; document.head.append(s);
  }));
  const lineOf = (id) => new Set([...FT.ancestry(id).dist.keys()]);
  FT.views.map = () => {
    const main = $("main"), f = P(state.focus), { ev, lost } = placeEvents();
    const seg = (k, t, who) => el("button", { type: "button", "aria-pressed": String(mapMode === k), onclick: () => { mapMode = k; if (M) M.sig = ""; FT.render(); } }, t, who ? el("span", { class: "who", text: who }) : null);
    if (!M) M = { box: el("div", { class: "fmap" }), sig: "" };
    const head = el("div", { class: "tree-head" }, el("h2", { text: mapMode === "all" ? "Карта семьи" : (mapMode === "path" ? "Путь: " : "Предки: ") + shortName(f) }), el("div", { class: "tabs map-tabs" }, seg("all", "Вся семья"), seg("line", "Предки", shortName(f)), seg("path", "Путь", shortName(f))));
    const cur = new Date().getFullYear(), ys = ev.flatMap((e) => [+e.y, e.t]).filter(Boolean), y0 = Math.min(cur - 1, ...ys);
    const yrs = yearBar(y0, cur);
    const foot = el("div", { class: "map-foot" },
      el("p", { class: "meta", text: ev.length ? mapMode === "path" ? "Весь путь человека: где родился, где жил, где умер и похоронен. Стрелки идут по порядку лет." : "Нажмите на кружок, чтобы увидеть, кто там родился или жил. Линии ведут от места рождения родителей к месту рождения детей." + (ev.some((e) => e.now) ? " Оранжевые кружки: там родные живут сейчас." : "") : "На карте пока нет ни одной точки." }),
      state.canWrite ? el("button", { type: "button", onclick: () => { FT.openForm(f.id); FT.openLived(); } }, "Указать, где " + relWord(f, "жил ", "жила ", "жил(а) ") + shortName(f)) : null,
      state.canWrite ? null : el("p", { class: "meta", text: "Места живых родственников видны после входа по коду." }),
      lost.length && state.canWrite ? el("button", { type: "button", class: "primary", onclick: () => openPlaces() }, "Найти на карте ещё " + lost.length + " " + plural(lost.length, "место", "места", "мест")) : null,
      lost.length && !state.canWrite ? el("p", { class: "meta", text: "Без точки на карте: " + lost.map((x) => x.name).join("; ") }) : null);
    if (M.box.parentNode === main) { M.head.replaceWith(head); M.yrs.replaceWith(yrs); M.foot.replaceWith(foot); } else main.replaceChildren(head, yrs, M.box, foot);
    M.head = head; M.yrs = yrs; M.foot = foot;
    loadLeaflet().then(() => { if (state.view === "map") drawMap(ev, f); }, () => { M.box.replaceChildren(el("p", { class: "meta", style: "padding:24px", text: "Карта не загрузилась. Проверьте интернет и откройте вкладку ещё раз." })); });
  };
  // Полоса лет: «Все годы» или один год, который можно двигать.
  function yearBar(y0, cur) {
    const hint = el("span", { class: "meta" }), out = el("b"), r = el("input", { type: "range", min: y0, max: cur, step: 1, "aria-label": "Год на карте" });
    const all = el("button", { type: "button", class: "chip", onclick: () => { mapYear = 0; show(); redraw(); } }, "Все годы");
    if (mapYear) mapYear = Math.max(y0, Math.min(cur, mapYear)); r.value = mapYear || cur;
    const show = () => { out.textContent = mapYear ? mapYear + " год" : "Все годы"; all.hidden = !mapYear; if (!mapYear) hint.textContent = "Двигайте ползунок, чтобы увидеть, кто где жил в каком году."; };
    const redraw = () => { if (M.map && state.view === "map") drawMap(placeEvents().ev, P(state.focus)); };
    r.addEventListener("input", () => { mapYear = +r.value; show(); redraw(); });
    const bar = el("div", { class: "map-years" }, el("div", { class: "my-top" }, out, all), r, hint);
    bar.count = (n) => { if (mapYear) hint.textContent = n ? "На карте " + peopleN(n) + ". Видны только те, у кого место записано с годом." : "За этот год мест пока не записано."; };
    show(); return bar;
  }
  FT.showPath = (id) => { mapMode = "path"; mapYear = 0; state.focus = id; if (M) M.sig = ""; go("map"); };
  function drawMap(ev, f) {
    const L = window.L;
    if (!M.map) {
      // просто колёсико прокручивает страницу, с Ctrl/⌘ или щипком на трекпаде — приближает карту
      M.box.addEventListener("wheel", (e) => { if (!e.ctrlKey && !e.metaKey) e.stopImmediatePropagation(); }, { capture: true, passive: true });
      M.map = L.map(M.box, { scrollWheelZoom: true, worldCopyJump: true, minZoom: 2 }).setView([50, 50], 4);
      M.map.attributionControl.setPrefix(false);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' }).addTo(M.map);
      M.layer = L.layerGroup().addTo(M.map);
    }
    M.map.invalidateSize();
    const only = mapMode === "line" ? lineOf(f.id) : null;
    const all = mapMode === "path" ? ev.filter((e) => e.p.id === f.id) : only ? ev.filter((e) => only.has(e.p.id)) : ev;
    const list = mapYear ? atYear(all, mapYear) : all;
    M.yrs.count(new Set(list.map((e) => e.p.id)).size);
    const sig = JSON.stringify([mapMode, mapYear, mapMode !== "all" && f.id, list.map((e) => [e.p.id, e.kind, e.g, e.y, e.text, e.now, e.name, shortName(e.p)])]);
    if (sig === M.sig) return;
    // пока двигают ползунок, карта стоит на месте: меняются только кружки
    const frame = JSON.stringify([mapMode, mapMode !== "all" && f.id]), stay = mapYear && M.frame === frame; M.frame = frame;
    M.sig = sig; M.draw = () => drawSpots(L, list);
    M.map.off("zoomend"); // первый показ рисуем один раз, уже в нужном масштабе
    if (all.length && !stay) M.map.fitBounds(all.map((e) => e.g), { padding: [60, 60], maxZoom: 9, animate: false });
    M.map.on("zoomend", () => M.draw());
    M.draw();
  }
  function drawSpots(L, list) {
    M.map.closePopup(); M.layer.clearLayers();
    // точки, которые на экране налезают друг на друга, собираем в один кружок; при приближении он распадается
    const spots = [], px = (g) => M.map.project(g);
    for (const e of list) { const q = px(e.g); let s = spots.find((x) => px(x.g).distanceTo(q) < 46); if (!s) spots.push(s = { g: e.g, ev: [], names: new Map() }); s.ev.push(e); s.names.set(e.name, (s.names.get(e.name) || 0) + 1); }
    const spotOf = (e) => spots.find((s) => s.ev.includes(e));
    const births = new Map(list.filter((e) => e.kind === "birthPlace").map((e) => [e.p.id, e])), lines = new Map();
    const link = (a, b, who) => { if (a === b) return; const k = spots.indexOf(a) + ">" + spots.indexOf(b); if (!lines.has(k)) lines.set(k, { a: a.g, b: b.g, who: [] }); lines.get(k).who.push(who); };
    if (mapMode === "path" && !mapYear) {
      const rank = { birthPlace: 0, lived: 1, deathPlace: 2, burialPlace: 3 }, way = list.slice().sort((a, b) => rank[a.kind] - rank[b.kind]);
      for (let i = 1; i < way.length; i++) link(spotOf(way[i - 1]), spotOf(way[i]), way[i - 1].name.split(",")[0] + " → " + way[i].name.split(",")[0]);
    } else if (!mapYear) for (const [id, e] of births) for (const par of parentsOf(P(id))) {
      const q = births.get(par.id); if (!q) continue;
      link(spotOf(q), spotOf(e), shortName(par) + " → " + shortName(P(id)));
    }
    for (const { a, b, who } of lines.values()) {
      const dx = b[1] - a[1], dy = b[0] - a[0], pts = [];
      for (let i = 0; i <= 24; i++) { const t = i / 24, h = 4 * t * (1 - t) * .14; pts.push([a[0] + dy * t + dx * h, a[1] + dx * t - dy * h]); }
      L.polyline(pts, { color: "#2f6f4e", weight: 2 + Math.min(4, who.length), opacity: .55 }).bindTooltip(who.slice(0, 6).join("<br>").replace(/[&"]/g, ""), { sticky: true }).addTo(M.layer);
      const [m0, m1] = [pts[13], pts[15]], ang = Math.atan2(-(m1[0] - m0[0]) * 1.5, m1[1] - m0[1]) * 180 / Math.PI;
      L.marker(pts[14], { interactive: false, icon: L.divIcon({ className: "map-arr", html: `<i style="transform:rotate(${ang.toFixed(0)}deg)">➤</i>`, iconSize: [16, 16] }) }).addTo(M.layer);
    }
    for (const s of spots) {
      const n = new Set(s.ev.map((e) => e.p.id)).size, top = [...s.names].sort((x, y) => y[1] - x[1])[0][0], many = new Set(s.ev.map((e) => fmtGeo(e.g))).size > 1, title = top + (many ? " и рядом" : ""), size = 30 + Math.min(22, n * 3);
      const rows = s.ev.slice().sort((x, y) => (x.y || "9999").localeCompare(y.y || "9999"));
      const pop = el("div", { class: "map-pop" }, el("b", { text: title }),
        many ? el("button", { type: "button", class: "map-in", onclick: () => M.map.fitBounds(s.ev.map((e) => e.g), { padding: [70, 70], maxZoom: 13 }) }, "Приблизить") : null, ...rows.map((e) => el("button", { type: "button", onclick: () => { M.map.closePopup(); setFocus(e.p.id); } },
        el("span", { text: shortName(e.p) }), el("small", { text: (e.text || e.verb + (e.y ? " в " + e.y : "")) + (many ? ", " + e.name.split(",")[0] : "") }))),
        many ? null : el("a", { href: mapUrl(s.g), target: "_blank", rel: "noopener", text: "Открыть в Яндекс Картах" }));
      L.marker(s.g, { title, alt: title, riseOnHover: true, icon: L.divIcon({ className: "map-pin" + (s.ev.some((e) => e.now) ? " now" : ""), html: `<span>${n}</span>`, iconSize: [size, size] }) }).bindPopup(pop, { maxHeight: 280, minWidth: 210 }).addTo(M.layer);
      const tip = L.tooltip({ permanent: true, direction: "bottom", offset: [0, size / 2], className: "map-name", interactive: false }).setLatLng(s.g).setContent(el("span", { text: title.split(",")[0].slice(0, 30) + (many && title.includes(",") ? " и рядом" : "") }));
      if (spots.length <= 25) tip.addTo(M.layer);
    }
  }
  // Поиск точек для мест без координат. Предлагаем вариант, человек подтверждает.
  async function openPlaces() {
    if (!state.canWrite) return FT.askLogin(() => openPlaces());
    const { lost } = placeEvents(), D = dialog("placesdlg", "Места на карте");
    const rows = lost.map((x) => {
      const cb = el("input", { type: "checkbox", disabled: true }), out = el("span", { class: "meta", text: "ищу…" });
      const q = el("input", { value: x.name, "aria-label": "Что искать" }), again = el("button", { type: "button", class: "chip" }, "Искать"), link = el("a", { class: "chip", target: "_blank", rel: "noopener", hidden: true }, "Проверить");
      const r = { x, cb, g: null };
      r.find = async () => {
        out.textContent = "ищу…"; cb.checked = false; cb.disabled = true; link.hidden = true; r.g = parseGeo(q.value);
        try {
          if (!r.g) {
            const j = await (await fetch("https://nominatim.openstreetmap.org/search?format=json&limit=1&accept-language=ru&q=" + enc(q.value.trim()))).json();
            if (!j.length) { out.textContent = "Не нашлось. Попробуйте короче: село и область. Или вставьте координаты с Яндекс Карт."; return; }
            r.g = [+j[0].lat, +j[0].lon]; out.textContent = j[0].display_name;
          } else out.textContent = "Координаты: " + fmtGeo(r.g);
          cb.disabled = false; link.hidden = false; link.href = mapUrl(r.g);
        } catch (e) { out.textContent = "Поиск сейчас недоступен. Можно вставить координаты с Яндекс Карт."; }
      };
      again.addEventListener("click", r.find);
      q.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); r.find(); } });
      r.node = el("div", { class: "pl-row" }, el("label", { class: "pl-cb" }, cb, el("b", { text: x.name }), el("span", { class: "meta", text: x.uses.length + " " + plural(x.uses.length, "запись", "записи", "записей") })),
        el("div", { class: "pl-q" }, q, again, link), out);
      return r;
    });
    const save = el("button", { type: "button", class: "primary" }, "Сохранить отмеченные");
    save.addEventListener("click", async () => {
      const on = rows.filter((r) => r.cb.checked && r.g); if (!on.length) return D.err("Отметьте места, которые найдены верно.");
      save.disabled = true; D.err("Сохраняю…");
      const by = new Map();
      for (const r of on) for (const u of r.x.uses) {
        const was = by.get(u.id) || {};
        if (u.geo === "places") {
          let a; try { a = JSON.parse(was.places || P(u.id).places); } catch (e) { continue; }
          was.places = JSON.stringify(a.map((x) => (!parseGeo(x.g) && placeKey(x.n) === u.key ? { ...x, g: fmtGeo(r.g) } : x)));
        } else was[u.geo] = fmtGeo(r.g);
        by.set(u.id, was);
      }
      try {
        await SheetDB.together(async () => { for (const [id, patch] of by) await state.db.collection("people").doc(id).update(patch); });
        D.d.close(); FT.render(); setStatus("Места добавлены на карту: " + on.length + ".");
      } catch (e) { save.disabled = false; if (FT.noAccess(e)) return FT.lostAccess(); D.err("Не удалось сохранить. Проверьте интернет."); }
    });
    D.body.replaceChildren(el("p", { class: "hint", text: "Сайт ищет каждое место по названию. Одинаковых сёл много, поэтому проверьте область и отметьте только верные." }), ...rows.map((r) => r.node), save);
    D.d.showModal();
    for (const r of rows) { if (!D.d.open) break; await r.find(); await new Promise((ok) => setTimeout(ok, 1100)); } // не чаще раза в секунду — правило сервиса поиска
  }

  // =====================================================================
  // ---------- проверка древа ----------
  // =====================================================================
  function checkTree() {
    const out = [], now = new Date().getFullYear(), all = people();
    const add = (key, ids, text) => { const p = P(ids[0]); if (!String(p.checkOk || "").split(" ").includes(key)) out.push({ key, ids, text }); };
    const seen = new Set();
    for (const p of all) {
      const b = when(p.birthDate), d = when(p.deathDate), nm = shortName(p), B = b && !b.bad ? b : null, D = d && !d.bad ? d : null;
      if (b && b.bad) add("bd", [p.id], `Дата рождения записана непонятно: «${p.birthDate}».`);
      if (d && d.bad && FT.deathText(p) !== "дата неизвестна") add("dd", [p.id], `Дата смерти записана непонятно: «${p.deathDate}».`);
      if (B && (B.day ? B.day > new Date() : B.from > now)) add("bf", [p.id], "Дата рождения ещё не наступила.");
      if (D && (D.day ? D.day > new Date() : D.from > now)) add("df", [p.id], "Дата смерти ещё не наступила.");
      if (B && D && (B.day && D.day ? D.day < B.day : D.to < B.from)) add("bd>dd", [p.id], `Дата смерти (${p.deathDate}) раньше даты рождения (${p.birthDate}).`);
      if (B && D && D.from - B.to > 105) add("long", [p.id], `Получается, что возраст больше ${D.from - B.to - 1} лет. Проверьте даты.`);
      if (FT.ancestry(p.id).dist.size && parentsOf(p).some((x) => FT.ancestry(x.id).dist.has(p.id))) add("loop", [p.id], "Записан предком самого себя: проверьте родителей.");
      if (p.fatherId && p.fatherId === p.motherId) add("same", [p.id], "Отцом и матерью записан один и тот же человек.");
      for (const [par, isM, k] of [[P(p.fatherId), false, "f"], [P(p.motherId), true, "m"]]) {
        if (!par) continue;
        if (par.gender === (isM ? "m" : "f")) add("sex" + k, [p.id, par.id], `${isM ? "Матерью" : "Отцом"} записан человек с другим полом: ${shortName(par)}.`);
        const pb = when(par.birthDate), pd = when(par.deathDate);
        if (B && pb && !pb.bad) {
          const lo = B.from - pb.to, hi = B.to - pb.from;
          if (hi <= 0) add("old" + k, [p.id, par.id], `${nm} по датам не младше своего родителя (${shortName(par)}).`);
          else if (hi < 14) add("yng" + k, [p.id, par.id], `Родитель ${shortName(par)} старше только на ${hi} ${plural(hi, "год", "года", "лет")}.`);
          else if (lo > (isM ? 52 : 75)) add("gap" + k, [p.id, par.id], `Родитель ${shortName(par)} старше на ${lo} ${plural(lo, "год", "года", "лет")}. Возможно, пропущено поколение.`);
        }
        if (B && pd && !pd.bad) {
          if (isM ? (B.day && pd.day ? B.day > pd.day : B.from > pd.to) : (B.day && pd.day ? B.day - pd.day > 300 * 864e5 : B.from > pd.to + 1)) add("post" + k, [p.id, par.id], `По датам ребёнок родился после смерти родителя (${shortName(par)}).`);
        }
      }
      if (p.motherId && B && B.day) for (const s of all) {
        if (s.id <= p.id || s.motherId !== p.motherId) continue; const sb = when(s.birthDate); if (!sb || !sb.day) continue;
        const days = Math.abs(sb.day - B.day) / 864e5; if (days > 2 && days < 240) add("sib" + s.id, [p.id, s.id], `Между рождением детей одной матери всего ${Math.round(days / 30)} мес.: ${nm} и ${shortName(s)}.`);
      }
      for (const s of spousesOf(p)) { const k = [p.id, s.id].sort().join("|"); if (seen.has(k)) continue; seen.add(k); const sb = when(s.birthDate); if (B && sb && !sb.bad && Math.max(B.from - sb.to, sb.from - B.to) > 35) add("pair" + s.id, [p.id, s.id], `Большая разница в возрасте у супругов: ${nm} и ${shortName(s)}.`); }
      if (p.firstName && p.lastName) for (const s of all) {
        if (s.id <= p.id || fullName(s).toLowerCase() !== fullName(p).toLowerCase()) continue;
        const a = year(p.birthDate), c = year(s.birthDate); if (!a || !c || a === c) add("dup" + s.id, [p.id, s.id], `Возможно, один человек записан дважды: ${fullName(p)}.`);
      }
      if (!parentsOf(p).length && !childrenOf(p.id).length && !spousesOf(p).length && !siblingsOf(p).length && all.length > 1) add("alone", [p.id], "Не связан(а) ни с кем в древе.");
      if (B) for (const ph of state.photos.values()) { const y = +year(ph.year); if (y && !FT.isDoc(ph) && (ph.people || []).includes(p.id) && y < B.from) { add("ph" + ph.id, [p.id], `На фото ${y} года, хотя по дате рождения ещё не родился(ась).`); } }
    }
    const G = [["birth", "Нет даты рождения", (p) => !year(p.birthDate)], ["place", "Нет места рождения", (p) => !p.birthPlace && !p.private], ["mid", "Нет отчества", (p) => !p.middleName], ["last", "Нет фамилии", (p) => !p.lastName],
      ["sex", "Не указан пол", (p) => !p.gender], ["photo", "Нет фотографии", (p) => !avOf(p)], ["par", "Неизвестны оба родителя", (p) => !parentsOf(p).length],
      ["maid", "Нет девичьей фамилии", (p) => p.gender === "f" && spousesOf(p).length && !p.maidenName]];
    // отцы, заведённые по отчеству, в счёт не идут: о них пока известно только имя
    const real = all.filter((p) => !p.autoDad), gaps = G.map(([k, title, fn]) => ({ k, title, list: real.filter(fn).sort(byBirth) }));
    const main = gaps.filter((g) => ["birth", "place", "mid", "last", "photo"].includes(g.k)), miss = main.reduce((s, g) => s + g.list.length, 0);
    return { bad: out, gaps, pct: Math.round(100 * (1 - miss / (Math.max(1, real.length) * main.length))) };
  }
  FT.checkTree = checkTree;
  const openGaps = new Set();
  // Кого уже нет: у кого не указана дата смерти, тот показан живым. Старшие — первыми.
  let goneAll = false;
  function goneBlock() {
    const Y = FT.lifeYears(), born = (p) => (Y.get(p.id) || {}).b || 9999, all = people().sort((a, b) => born(a) - born(b));
    const open = all.filter(isLiving), auto = all.filter(likelyGone), done = all.filter((p) => FT.deathText(p) === "дата неизвестна"), show = goneAll ? open : open.slice(0, 12);
    const row = (p, gone, old) => el("div", { class: "ck-gone" },
      el("div", {}, el("button", { type: "button", class: "ck-nm", onclick: () => setFocus(p.id) }, fullName(p)),
        el("div", { class: "meta", text: born(p) === 9999 ? "год рождения неизвестен" : (year(p.birthDate) ? "" : "примерно ") + born(p) + " г. р." })),
      el("button", { type: "button", class: "chip", onclick: (e) => (old ? FT.markAlive(p.id, true, e.currentTarget) : FT.markGone(p.id, gone, e.currentTarget)) }, old ? relWord(p, "Жив", "Жива", "Жив(а)") : gone ? "Уже нет в живых" : "Снять отметку"));
    const d = el("details", { class: "ck-gap", open: openGaps.has("gone") }, el("summary", {}, "Кого уже нет в живых?", el("span", { class: "meta", text: "отметить без даты смерти" })),
      el("p", { class: "hint", text: "У этих людей не указана дата смерти. Если человека уже нет, нажмите «Уже нет в живых»: дату знать не нужно, её можно вписать позже." }),
      ...show.map((p) => row(p, true)),
      open.length > show.length ? el("button", { type: "button", class: "chip", onclick: () => { goneAll = true; FT.render(); } }, "Показать всех · " + open.length) : null,
      auto.length ? el("h4", { text: "Вероятно, уже нет: больше 100 лет" }) : null,
      auto.length ? el("p", { class: "hint", text: "Сайт отметил их сам по году рождения, а если он не указан, то по возрасту детей. Если человек жив, нажмите «Жив» или «Жива»." }) : null,
      ...auto.map((p) => row(p, true, true)),
      done.length ? el("h4", { text: "Отмечены, дата неизвестна" }) : null, ...done.map((p) => row(p, false)));
    d.addEventListener("toggle", () => { if (d.open) openGaps.add("gone"); else openGaps.delete("gone"); });
    return d;
  }
  // У кого есть отчество, но нет отца: добавить всех одним нажатием.
  function dadsBlock() {
    const list = state.canWrite ? FT.dadless() : []; if (!list.length) return null;
    const b = el("button", { type: "button", class: "primary" }, "Добавить отцов");
    b.addEventListener("click", async () => {
      b.disabled = true;
      try {
        const made = await SheetDB.together(() => FT.addDads(list.map((p) => p.id), (i, n) => { b.textContent = "Добавляю: " + i + " из " + n; }));
        setStatus("Готово. Добавлено отцов: " + made.length + ". Отменить можно в «Истории правок»."); FT.render();
      } catch (e) { if (FT.noAccess(e)) return FT.lostAccess(); setStatus("Не всё сохранилось. Проверьте интернет и нажмите ещё раз.", true); FT.render(); }
    });
    return el("details", { class: "ck-gap", id: "ck-dads", open: true }, el("summary", {}, "Отец известен только по отчеству", el("span", { class: "meta", text: peopleN(list.length) })),
      el("p", { class: "hint", text: "Древо само заведёт отца с именем из отчества. Фамилия подставится, если она точно от отца." }),
      el("ul", { class: "ck-dads" }, ...list.map((p) => { const pl = FT.dadPlan(p); return el("li", {}, fullName(p) + " → " + fullName(pl.link || pl.doc)); })), b);
  }
  FT.views.check = () => {
    const { bad, gaps, pct } = checkTree();
    const person = (id) => el("button", { type: "button", class: "chip", onclick: () => setFocus(id) }, shortName(P(id)));
    const okBtn = (w) => {
      const b = el("button", { type: "button", class: "chip" }, "Всё верно");
      b.addEventListener("click", async () => {
        if (!state.canWrite) return FT.askLogin(null);
        b.disabled = true; const p = P(w.ids[0]);
        try { await state.db.collection("people").doc(p.id).update({ checkOk: [p.checkOk, w.key].filter(Boolean).join(" ") }); FT.render(); } catch (e) { b.disabled = false; if (FT.noAccess(e)) return FT.lostAccess(); setStatus("Не удалось сохранить.", true); }
      });
      return b;
    };
    $("main").replaceChildren(
      el("div", { class: "tree-head" }, el("h2", { text: "Проверка древа" }), el("button", { type: "button", class: "chip", onclick: () => go("oak") }, "Вернуться к древу")),
      el("div", { class: "ck-top" }, el("b", { text: pct + "%" }), el("div", {}, el("div", { class: "ck-bar" }, el("i", { style: "width:" + pct + "%" })), el("span", { class: "meta", text: "столько основных сведений уже собрано: имя, дата и место рождения, фото" }))),
      ...[dadsBlock()].filter(Boolean),
      goneBlock(),
      el("h3", { class: "ck-h", text: bad.length ? "Стоит проверить · " + bad.length : "Ошибок в датах и родстве не нашлось" }),
      ...bad.map((w) => el("div", { class: "ck-row" }, el("div", {}, el("b", { text: fullName(P(w.ids[0])) }), el("p", { text: w.text })), el("div", { class: "links" }, ...w.ids.map(person), el("button", { type: "button", class: "chip", onclick: () => FT.openForm(w.ids[0]) }, "Исправить"), okBtn(w)))),
      el("h3", { class: "ck-h", text: "Чего не хватает" }),
      ...gaps.filter((g) => g.list.length).map((g) => {
        const d = el("details", { class: "ck-gap", open: openGaps.has(g.k) }, el("summary", {}, g.title, el("span", { class: "meta", text: peopleN(g.list.length) })), el("div", { class: "links" }, ...g.list.map((p) => person(p.id))));
        d.addEventListener("toggle", () => { if (d.open) openGaps.add(g.k); else openGaps.delete(g.k); });
        return d;
      }));
  };
  $("btn-check").addEventListener("click", () => go("check"));

  // =====================================================================
  // ---------- поиск в архивах ----------
  // =====================================================================
  function archiveLinks(p) {
    if (isLiving(p)) return null; // только для ушедших: имена живых в чужие поисковики не подставляем
    const y = +year(p.birthDate) || null, last = p.maidenName && p.maidenName !== p.lastName ? p.maidenName : p.lastName, full = [p.lastName, p.firstName, p.middleName].filter(Boolean).join(" ");
    if (!p.lastName && !last) return null;
    const q = new URLSearchParams(); if (p.firstName) q.set("q.givenName", p.firstName); q.set("q.surname", last || p.lastName); if (y) { q.set("q.birthLikeDate.from", y - 2); q.set("q.birthLikeDate.to", y + 2); }
    const ya = (t) => "https://yandex.ru/search/?text=" + enc(t), a = (t, href, hint) => el("a", { class: "chip", href, target: "_blank", rel: "noopener", title: hint }, t);
    const guess = bornGuess(p.id), died = +year(p.deathDate) || null, war = (!guess || (guess >= 1880 && guess <= 1928)) && !(died && died < 1941);
    const note = el("p", { class: "hint", style: "margin:0" });
    // «Память народа» и «Мемориал» не принимают имя в ссылке, поэтому копируем его и открываем сайт
    const copyTo = (t, href) => el("a", { class: "chip", href, target: "_blank", rel: "noopener", onclick: async () => { note.textContent = (await FT.copyText(full)) ? "Имя «" + full + "» скопировано: вставьте его в поиск на открывшемся сайте." : "Введите в поиске: " + full; } }, t);
    return el("details", { class: "rel arch" }, el("summary", {}, "Искать в архивах"), el("div", { class: "relbody" }, el("div", { class: "links" },
      a("FamilySearch", "https://www.familysearch.org/en/search/record/results?" + q, "Метрические книги и переписи. Нужна бесплатная регистрация."),
      war ? copyTo("Память народа", "https://pamyat-naroda.ru/heroes/") : null, war ? copyTo("ОБД «Мемориал»", "https://obd-memorial.ru/html/") : null,
      a("Яндекс", ya('"' + full + '"' + (y ? " " + y : "")), "Точное совпадение имени"), a("Форум ВГД", ya("site:forum.vgd.ru " + (last || p.lastName) + " " + (p.birthPlace || "")), "Обсуждения фамилии и села на генеалогическом форуме"),
      p.birthPlace ? a("История места", ya(p.birthPlace + " история метрические книги архив"), "Где могут храниться метрические книги") : null), note));
  }

  // =====================================================================
  // ---------- вопрос недели ----------
  // =====================================================================
  // Тот же список, в том же порядке, есть на сервере (Code.gs, QUESTIONS_): меняйте оба.
  const QUESTIONS = [
    "Какое ваше самое раннее воспоминание?", "Как вы познакомились со своим мужем или женой?", "Каким был дом, где прошло ваше детство?", "Что вы помните о своих бабушках и дедушках?",
    "Как звали ваших родителей и чем они занимались?", "Какие праздники отмечали в вашей семье и как?", "Что готовили в вашем доме, когда ждали гостей?", "Кем вы мечтали стать в детстве?",
    "Что вы помните о школе и первом учителе?", "Какие игры были у детей в вашем дворе или селе?", "Как прошла ваша свадьба?", "Какой была ваша первая работа?",
    "Что рассказывали в семье о войне?", "Откуда родом ваша семья и почему переезжала?", "Какой совет родителей вы запомнили на всю жизнь?", "Кто был вашим лучшим другом в детстве?",
    "Как выбирали имена детям в вашей семье?", "Каким был самый счастливый день вашей жизни?", "Какие песни пели в вашей семье?", "Что вы помните о рождении своих детей?",
    "Какая вещь хранится в семье дольше всего и откуда она?", "Как вы проводили лето в детстве?", "Кто в семье был самым весёлым? Расскажите случай.", "Чем вы гордитесь больше всего?",
    "Какими были ваши братья и сёстры в детстве?", "Как семья жила в самые трудные годы?", "Какой подарок запомнился вам на всю жизнь?", "Где вы служили или учились и что запомнили?",
    "Какие домашние животные у вас были?", "Какое путешествие вы вспоминаете чаще всего?", "Что вы помните о своей первой любви?", "Какие семейные рецепты нельзя забыть?",
    "Как в вашем селе или городе встречали Новый год?", "Кто из родных повлиял на вас больше всего?", "Какие приметы и обычаи были в вашей семье?", "Как вы впервые увидели телевизор, телефон или море?",
    "За что вас ругали в детстве?", "Что вы помните о соседях?", "Каким был ваш отец?", "Какой была ваша мама?",
    "Какая фотография вам особенно дорога и что на ней?", "Чему вас научила работа?", "Какие книги и фильмы вы любили в молодости?", "Какое решение изменило вашу жизнь?",
    "Что вы хотели бы спросить у своих бабушек и дедушек?", "Как одевались в вашей молодости?", "Как в семье мирились после ссор?", "Что было самым вкусным в детстве?",
    "Какая семейная история передаётся из уст в уста?", "Что изменилось в вашем родном месте с тех пор?", "Что для вас значит семья?", "Что вы хотите пожелать внукам и правнукам?"];
  const weekN = () => Math.floor((Date.now() - Date.UTC(2026, 0, 5)) / 6048e5);
  const answered = (id) => { const s = new Set(); for (const x of state.stories.values()) if (x.personId === id && x.question) s.add(x.question); for (const it of state.inbox.values()) { let f = {}; try { f = JSON.parse(it.form); } catch (e) {} if (f.kind === "question" && f.relTo === id) s.add(f.question); } return s; };
  function weekQuestion(id) { const w = weekN(), done = id ? answered(id) : new Set(); for (let i = 0; i < QUESTIONS.length; i++) { const k = (w + i) % QUESTIONS.length; if (!done.has(QUESTIONS[k])) return k; } return w % QUESTIONS.length; }
  const b64u = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const unb64u = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)));
  const qUrl = (q, id) => SITE + "#q=" + (typeof q === "number" ? q : "~" + b64u(q)) + (id ? "." + enc(id) : "");
  FT.renderQuestion = () => {
    const box = $("home-q"), me = state.me && P(state.me) ? state.me : null; if (!state.people.size) { box.hidden = true; return; }
    const k = weekQuestion(me); box.hidden = false;
    box.replaceChildren(el("div", {}, el("span", { class: "lbl", text: "Вопрос недели" }), el("b", { text: QUESTIONS[k] })),
      el("div", { class: "links" }, el("button", { type: "button", class: "primary", onclick: () => { location.hash = qUrl(k, me).split("#")[1]; } }, "🎙 Ответить"), el("button", { type: "button", onclick: () => openAsk(me) }, "Спросить родных")));
  };
  function openAsk(me) {
    const D = dialog("askdlg", "Спросить родных"); let who = "", q = weekQuestion(null);
    const pickBox = el("div"), text = el("textarea", { rows: 2, "aria-label": "Вопрос", maxlength: 300 }), share = el("div");
    text.value = QUESTIONS[q];
    const draw = () => {
      const t = text.value.trim(), k = QUESTIONS.indexOf(t), p = P(who); if (!t) return share.replaceChildren();
      const url = qUrl(k >= 0 ? k : t, who);
      share.replaceChildren(el("div", { class: "copybox", text: url }), FT.shareRow("Здравствуйте" + (p && p.firstName ? ", " + p.firstName + (p.middleName ? " " + p.middleName : "") : "") + "! Вопрос для нашего семейного древа: " + t + " Откройте ссылку и ответьте голосом или напишите, код не нужен:", url));
    };
    FT.pickOne(pickBox, { placeholder: "Кого спрашиваем? Имя или фамилия", onPick: (id) => { who = id; if (id && QUESTIONS.includes(text.value.trim())) text.value = QUESTIONS[q = weekQuestion(id)]; draw(); } });
    text.addEventListener("input", draw);
    const next = el("button", { type: "button", class: "chip", onclick: () => { const done = who ? answered(who) : new Set(); for (let i = 1; i <= QUESTIONS.length; i++) { const k = (q + i) % QUESTIONS.length; if (!done.has(QUESTIONS[k])) { q = k; break; } } text.value = QUESTIONS[q]; draw(); } }, "Другой вопрос");
    D.body.replaceChildren(el("p", { class: "hint", text: "Выберите родственника и отправьте ссылку. Человек нажмёт красную кнопку и расскажет голосом. Ответ придёт в «Анкеты», а оттуда попадёт в карточку одной кнопкой." }),
      pickBox, el("label", {}, "Вопрос (можно написать свой)", text), el("div", { class: "links" }, next), share);
    draw();
    if (state.admin) weeklyTg(D.body);
    D.d.showModal();
  }
  async function weeklyTg(body) {
    let st; try { st = await SheetDB.call({ action: "tg" }); } catch (e) { return; }
    if (st.weekly === undefined || !(st.chats || []).some((c) => c.on)) return;
    const cb = el("input", { type: "checkbox", checked: !!st.weekly });
    cb.addEventListener("change", async () => { try { await SheetDB.call({ action: "tg", op: "weekly", on: cb.checked }); } catch (e) { cb.checked = !cb.checked; } });
    body.append(el("label", { class: "pl-cb" }, cb, "Каждый понедельник присылать новый вопрос в семейный чат Telegram"));
  }
  // страница ответа: один вопрос, одна кнопка
  function showQuestion(raw) {
    let [q, id = ""] = raw.split("."); try { id = decodeURIComponent(id); q = q[0] === "~" ? unb64u(q.slice(1)).slice(0, 300) : QUESTIONS[+q]; } catch (e) { q = ""; }
    if (!q) return FT.closeAnketa();
    document.body.classList.add("anketa-mode"); const box = $("anketa"); box.hidden = false;
    const recBox = el("div", { class: "q-rec" }), text = el("textarea", { rows: 4, placeholder: "Или напишите здесь", "aria-label": "Ответ текстом" }), nameIn = el("input", { autocomplete: "name", placeholder: "Например: Татьяна Николаевна" });
    const nameRow = el("label", {}, "Кто рассказывает", nameIn), hi = el("p", { class: "lead" }), err = el("p", { class: "formerr", role: "alert" });
    const send = el("button", { type: "button", class: "primary a-send" }, "Отправить ответ");
    const greet = () => { const p = P(id); nameRow.hidden = !!p; hi.textContent = p ? [p.firstName, p.middleName].filter(Boolean).join(" ") + ", расскажите, пожалуйста:" : "Расскажите, пожалуйста:"; };
    FT.onPeople = greet; greet();
    box.replaceChildren(el("div", {}, el("button", { type: "button", class: "chip", onclick: () => { if (rec.busy) rec.stop(); FT.closeAnketa(); } }, "← Открыть древо")), hi, el("h1", { class: "q-big", text: q }),
      el("p", { class: "hint", text: "Нажмите красную кнопку и рассказывайте, как в обычном разговоре. Потом нажмите «Остановить» и «Отправить ответ»." }), recBox, text, nameRow, err, send);
    const rec = FT.recorder(recBox, text, SheetDB.auth.code ? "code" : "guest");
    send.addEventListener("click", async () => {
      if (rec.busy) { rec.stop(); await new Promise((r) => setTimeout(r, 500)); }
      const p = P(id), teller = p ? fullName(p) : nameIn.value.trim(), t = text.value.trim();
      if (!t && !rec.blob) { err.textContent = "Запишите голос или напишите пару слов."; return; }
      if (!teller) { err.textContent = "Напишите, как вас зовут."; nameIn.focus(); return; }
      if (!t && !rec.sendBlob()) { err.textContent = "Напишите рассказ текстом или отметьте «Оставить аудиозапись на сайте», иначе он не сохранится."; return; }
      if (rec.needCheck(send, err)) return;
      send.disabled = true; err.textContent = "Отправляю…";
      try {
        const blob = rec.sendBlob(), b64 = blob ? await FT.blobB64(blob) : "", mime = blob ? blob.type : "", dur = String(rec.dur || "");
        if (state.canWrite && p) { // вошёл по коду — сразу в карточку
          const audioId = b64 ? (await SheetDB.call({ action: "uploadAudio", base64: b64, mime, name: "voice-" + p.id })).fileId : "";
          await state.db.collection("stories").doc(newId("s")).set({ personId: p.id, question: q, text: t, audioId, mime, dur: b64 ? dur : "", ...(b64 ? { voice: rec.voice(), voiceMine: "1" } : {}), teller, createdAt: new Date().toISOString(), createdBy: state.myName });
        } else await SheetDB.anketa({ form: { kind: "question", question: q, firstName: teller, filledBy: teller, relTo: p ? p.id : "", relToName: p ? fullName(p) : "", memories: t, audioDur: b64 ? dur : "" }, photos: [], audio: b64 ? { base64: b64, mime } : null, voice: b64 ? rec.voice() : "" });
        FT.onPeople = null;
        const nx = p ? (() => { const i = QUESTIONS.indexOf(q), d = answered(p.id).add(q); for (let k = 1; k < QUESTIONS.length; k++) { const j = (Math.max(0, i) + k) % QUESTIONS.length; if (!d.has(QUESTIONS[j])) return j; } return -1; })() : -1;
        box.replaceChildren(el("div", { class: "a-done" }, el("div", { class: "big", text: "🌳" }), el("h1", { text: "Спасибо!" }), el("p", { class: "lead", text: "Ваш рассказ останется в семье." }),
          el("div", { class: "actions", style: "justify-content:center" }, nx >= 0 ? el("button", { type: "button", class: "primary", onclick: () => { location.hash = qUrl(nx, id).split("#")[1]; } }, "Ещё один вопрос") : null, el("button", { type: "button", onclick: FT.closeAnketa }, "Открыть древо"))));
        window.scrollTo(0, 0);
      } catch (e) { send.disabled = false; err.textContent = e && e.code === "too_many" ? "Сейчас слишком много ответов. Попробуйте через час, не закрывая страницу." : "Не получилось отправить. Проверьте интернет и нажмите ещё раз, запись не пропала."; }
    });
    window.scrollTo(0, 0);
  }
  // ответ на вопрос в списке анкет
  FT.inboxQuestion = (it, f, st) => {
    const box = el("div", { class: "ib-item" + (st !== "new" ? " done" : "") }, el("h3", { text: f.firstName }), el("span", { class: "meta", text: "Ответ на вопрос · " + new Date(it.createdAt).toLocaleDateString("ru-RU") + (st === "done" ? " · добавлено" : st === "rejected" ? " · отклонено" : "") }), el("b", { text: f.question }));
    if (st !== "new") return box;
    if (f.memories) box.append(el("p", { style: "margin:0;white-space:pre-wrap", text: f.memories }));
    if (it.audioId || it.voiceHidden) box.append(FT.storyPlayerOr(it, f));
    let to = P(f.relTo) ? f.relTo : ""; const err = el("span", { class: "formerr" }), pb = el("div"), add = el("button", { type: "button", class: "primary", disabled: !to }, "Добавить в воспоминания"), rej = el("button", { type: "button", class: "danger" }, "Отклонить");
    FT.pickOne(pb, { value: to, placeholder: "В чью карточку добавить?", onPick: (id) => { to = id; add.disabled = !id; } });
    const run = async (fn) => { add.disabled = rej.disabled = true; try { await SheetDB.together(fn); FT.renderInbox(); FT.renderInboxBtn(); } catch (e) { add.disabled = !to; rej.disabled = false; if (FT.noAccess(e)) return FT.lostAccess(); err.textContent = "Не получилось. Проверьте интернет."; } };
    add.addEventListener("click", () => run(async () => {
      await state.db.collection("stories").doc(newId("s")).set({ personId: to, question: f.question, text: f.memories || "", audioId: it.audioId || "", mime: it.audioMime || "", dur: f.audioDur || "", ...FT.voiceFrom(it), teller: f.firstName, createdAt: it.createdAt, createdBy: state.myName });
      await state.db.collection("inbox").doc(it.id).update({ status: "done", personId: to });
    }));
    let ask = false; rej.addEventListener("click", () => { if (!ask) { ask = true; rej.textContent = "Точно отклонить?"; return; } run(() => state.db.collection("inbox").doc(it.id).update({ status: "rejected" })); });
    box.append(pb, el("div", { class: "actions" }, add, rej), err);
    return box;
  };

  // =====================================================================
  // ---------- история правок ----------
  // =====================================================================
  const FIELD = { firstName: "имя", lastName: "фамилия", middleName: "отчество", maidenName: "девичья фамилия", gender: "пол", birthDate: "дата рождения", birthPlace: "место рождения", deathDate: "дата смерти", deathPlace: "место смерти", notes: "заметки",
    fatherId: "отец", motherId: "мать", spouseIds: "супруги", siblingIds: "братья и сёстры", birthGeo: "точка рождения на карте", deathGeo: "точка смерти на карте", places: "где жил(а)", burialPlace: "кладбище", burialPlot: "место на кладбище", burialGeo: "координаты могилы", burialNote: "как найти могилу",
    socials: "контакты", avPhoto: "главное фото", kind: "фото или документ", checkOk: "отметка «всё верно»", autoDad: "добавлен по отчеству", noDad: "не добавлять отца по отчеству", title: "подпись", year: "год", place: "место", note: "заметка", people: "кто на фото", guessPeople: "кто на фото под вопросом", text: "текст", teller: "рассказчик", personId: "человек", question: "вопрос", voice: "голос" };
  const nameOf = (id, extra) => { const p = P(id) || extra.get(id); return p ? shortName(p) : "удалённый человек"; };
  function showVal(f, v, extra) {
    if (v == null || v === "" || v === "[]") return "пусто";
    if (["fatherId", "motherId", "personId"].includes(f)) return nameOf(v, extra);
    if (["spouseIds", "siblingIds", "people", "guessPeople"].includes(f)) { try { return JSON.parse(v).map((x) => nameOf(x, extra)).join(", ") || "пусто"; } catch (e) { return v; } }
    if (f === "gender") return v === "m" ? "мужской" : v === "f" ? "женский" : v;
    if (f === "places") return placesText({ places: v }) || "пусто";
    if (f === "avPhoto") return "другое фото";
    if (f === "voice") return v === "all" ? "слышат родные" : "слышит только автор";
    if (f === "kind") return v === "doc" ? "документ" : "фотография";
    return v.length > 90 ? v.slice(0, 89) + "…" : v;
  }
  async function openHistory(docId) {
    if (!state.canWrite) return FT.askLogin(() => openHistory(docId));
    const D = dialog("histdlg", "История правок"); D.body.replaceChildren(el("p", { class: "meta", text: "Загружаю…" })); if (!D.d.open) D.d.showModal();
    let list;
    try { list = (await SheetDB.call({ action: "history", id: docId || "" })).history || []; }
    catch (e) { if (FT.noAccess(e)) return FT.lostAccess(); D.body.replaceChildren(el("p", { text: e && e.code === "unknown_action" ? "История заработает, когда обновится сервер сайта." : "Не удалось загрузить историю. Проверьте интернет." })); return; }
    const extra = new Map(); for (const h of list) if (h.collection === "people") for (const o of [h.after, h.before]) if (o && (o.firstName || o.lastName) && !extra.has(h.docId)) extra.set(h.docId, o);
    const groups = new Map(); for (const h of list) { const k = h.batch || h.id; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(h); }
    const line = (h) => {
      const b = h.before || {}, a = h.after || {}, noun = h.collection === "photos" ? "фото" : h.collection === "stories" ? "воспоминание" : "";
      const who = h.collection === "people" ? nameOf(h.docId, extra) : h.collection === "photos" ? "Фото" + ((b.title || a.title) ? " «" + (a.title || b.title) + "»" : "") : "Воспоминание" + (a.personId || b.personId ? ": " + nameOf(a.personId || b.personId, extra) : "");
      if (h.action === "create") return el("li", {}, el("b", { text: who }), noun ? " — добавлено" : " — добавлен новый человек");
      if (h.action === "delete") return el("li", {}, el("b", { text: who }), " — удалено");
      const f = Object.keys(a).filter((k) => FIELD[k]);
      return el("li", {}, el("b", { text: who }), f.length ? null : " — служебные сведения", ...f.map((k) => el("div", { class: "h-ch" }, FIELD[k] + ": ", el("s", { text: showVal(k, b[k], extra) }), " → ", el("span", { text: showVal(k, a[k], extra) }))));
    };
    const cards = [...groups.values()].map((g) => {
      const h = g[0], undone = g.every((x) => x.undone), btn = el("button", { type: "button", class: "chip" }, "Отменить"), msg = el("span", { class: "meta" }); let step = 0;
      btn.addEventListener("click", async () => {
        if (!step) { step = 1; btn.textContent = "Точно вернуть как было?"; return; }
        btn.disabled = true; msg.textContent = "Возвращаю…";
        try { await SheetDB.call({ action: "undo", ids: g.filter((x) => !x.undone).map((x) => x.id), force: step === 2 }); await SheetDB.db.refresh(); FT.render(); setStatus("Правка отменена."); openHistory(docId); }
        catch (e) {
          btn.disabled = false; if (FT.noAccess(e)) return FT.lostAccess();
          if (e.code === "conflict") { step = 2; btn.textContent = "Всё равно вернуть"; msg.textContent = "После этого запись меняли ещё раз. Более поздняя правка пропадёт."; } else { step = 0; btn.textContent = "Отменить"; msg.textContent = "Не получилось. Проверьте интернет."; }
        }
      });
      return el("div", { class: "h-item" + (undone ? " off" : "") }, el("div", { class: "h-top" }, el("span", {}, el("b", { text: h.by || "?" }), " · " + new Date(h.at).toLocaleString("ru-RU", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })), undone ? el("span", { class: "meta", text: g[0].undone === "too_big" ? "слишком большая правка" : "отменено" }) : btn), el("ul", {}, ...g.map(line)), msg);
    });
    D.body.replaceChildren(el("p", { class: "hint", text: docId ? "Правки карточки: " + (P(docId) ? shortName(P(docId)) : "") : "Последние правки людей, фото и воспоминаний. Любую можно отменить." }), ...(cards.length ? cards : [el("p", { class: "meta", text: "Правок пока нет. История ведётся с того дня, как появилась эта кнопка." })]));
  }
  $("btn-history").addEventListener("click", () => openHistory(""));
  const pathBtn = (p) => placesOf(p).length ? el("div", { class: "links" }, el("button", { type: "button", class: "chip", onclick: () => FT.showPath(p.id) }, "Путь на карте")) : null;
  FT.sideExtras = (p) => [pathBtn(p), archiveLinks(p)];
  FT.sideMore = (p) => el("div", { class: "links" }, el("button", { type: "button", class: "chip", onclick: () => openHistory(p.id) }, "История правок"));

  // =====================================================================
  // ---------- семейная книга ----------
  // =====================================================================
  const qrSVG = (text) => { const q = window.qrcode(0, "M"); q.addData(text); q.make(); const d = el("div", { class: "bk-qr" }); d.innerHTML = q.createSvgTag({ cellSize: 2, margin: 0, scalable: true }); return d; };
  $("btn-book").addEventListener("click", () => {
    const D = dialog("bookdlg", "Семейная книга"); let who = "";
    const pb = el("div"), ck = (t, on = true) => { const i = el("input", { type: "checkbox", checked: on }); return [i, el("label", { class: "pl-cb" }, i, t)]; };
    const [ph, phL] = ck("Фотографии"), [st, stL] = ck("Воспоминания, с QR-кодом на голос"), [nt, ntL] = ck("Заметки"), [gp, gpL] = ck("Пустые строки, чтобы дописать от руки", false);
    const title = el("input", { value: "Наша семья", maxlength: 60 });
    FT.pickOne(pb, { placeholder: "Вся семья. Или начните вводить имя", onPick: (id) => { who = id; } });
    D.body.replaceChildren(el("p", { class: "hint", text: "Сайт соберёт книгу из всего, что есть в древе. Её можно распечатать или сохранить в PDF и отнести в типографию." }),
      el("label", {}, "Название на обложке", title), el("label", {}, "О ком книга"), pb, el("div", { class: "bk-opts" }, phL, stL, ntL, gpL),
      ...(state.canWrite ? [] : [el("p", { class: "hint", text: "Вы смотрите без кода, поэтому места рождения и рассказы живых родственников в книгу не попадут." })]),
      el("button", { type: "button", class: "primary", onclick: () => { D.d.close(); buildBook({ title: title.value.trim() || "Наша семья", who, photos: ph.checked, stories: st.checked, notes: nt.checked, blanks: gp.checked }); } }, "Собрать книгу"));
    D.d.showModal();
  });
  function bookPeople(who) {
    if (!who) return people();
    const ids = new Set(FT.ancestry(who).dist.keys()), q = [who]; while (q.length) for (const c of childrenOf(q.pop())) if (!ids.has(c.id)) { ids.add(c.id); q.push(c.id); }
    for (const id of [...ids]) for (const s of spousesOf(P(id))) ids.add(s.id);
    return [...ids].map(P);
  }
  function buildBook(o) {
    const list = bookPeople(o.who), inBook = new Set(list.map((p) => p.id)), gen = FT.generations(), used = new Set(), done = new Set();
    const levels = [...new Set(list.map((p) => gen.get(p.id)))].sort((a, b) => a - b);
    const names = new Map(); for (const p of list) if (p.lastName) { const n = p.lastName.replace(/ова$/, "ов").replace(/ева$/, "ев").replace(/ёва$/, "ёв").replace(/ина$/, "ин").replace(/ская$/, "ский"); names.set(n, (names.get(n) || 0) + 1); }
    const top = [...names].sort((a, b) => b[1] - a[1]).slice(0, 4).map((x) => x[0]);
    const names4 = (l) => l.map((x) => fullName(x) + (years(x) ? " (" + years(x) + ")" : "")).join(", ");
    const img = (ph, big) => el("img", { src: purl(ph, big), alt: "", referrerpolicy: "no-referrer" });
    const entry = (p) => {
      const facts = el("dl", { class: "bk-f" }), row = (k, v) => v && facts.append(el("dt", { text: k }), el("dd", { text: v })), died = isGone(p);
      row("Девичья фамилия", p.maidenName !== p.lastName && p.maidenName); row(relWord(p, "Родился", "Родилась", "Рождение"), [p.birthDate, p.birthPlace].filter(Boolean).join(", "));
      row(relWord(p, "Где жил", "Где жила", "Где жил(а)"), placesText(p));
      if (died) row(relWord(p, "Умер", "Умерла", "Смерть"), [likelyGone(p) ? "вероятно, дата неизвестна" : FT.deathText(p), p.deathPlace].filter(Boolean).join(", ")); row("Место захоронения", [p.burialPlace, p.burialPlot].filter(Boolean).join(", "));
      row("Родители", names4(parentsOf(p))); row(FT.manyFamilies(p) ? relWord(p, "Жёны", "Мужья", "В браке") : relWord(p, "Жена", "Муж", "В браке"), names4(FT.familiesOf(p).map((x) => x.s).filter(Boolean))); if (FT.manyFamilies(p)) for (const x of FT.familiesOf(p)) row("Дети, " + FT.familyWord(p, x), names4(x.kids)); else row("Дети", names4(childrenOf(p.id)));
      const phs = o.photos ? photosOf(p.id).filter((ph) => purl(ph) && (ph.people || []).includes(p.id) && !used.has(ph.id)).slice(0, 6) : []; phs.forEach((ph) => used.add(ph.id));
      const st = o.stories ? [...state.stories.values()].filter((s) => s.personId === p.id) : [];
      return el("section", { class: "bk-p" }, el("div", { class: "bk-h" }, avCircle(p, "bk-av"), el("div", {}, el("h3", { text: fullName(p) }), el("div", { class: "bk-y", text: years(p) }))), facts,
        o.notes && p.notes ? el("p", { class: "bk-n", text: p.notes }) : null,
        ...st.map((s) => el("blockquote", {}, s.audioId && s.voice === "all" ? el("div", { class: "bk-voice" }, qrSVG(SITE + "#voice=" + enc(s.id)), el("small", { text: "Послушать голос" })) : null, el("div", {}, s.question ? el("b", { text: s.question }) : null, s.text ? el("p", { text: s.text }) : null, s.teller ? el("cite", { text: s.teller }) : null))),
        phs.length ? el("div", { class: "bk-ph" }, ...phs.map((ph) => el("figure", {}, img(ph, true), el("figcaption", { text: [(ph.people || []).map(P).filter(Boolean).map(shortName).join(", "), ph.year, ph.place].filter(Boolean).join(". ") })))) : null,
        o.blanks ? el("div", { class: "bk-lines" }, el("i"), el("i"), el("i"), el("i")) : null);
    };
    const chapters = levels.map((g, i) => {
      const row = list.filter((p) => gen.get(p.id) === g).sort(byBirth), order = [];
      for (const p of row) if (!done.has(p.id)) { done.add(p.id); order.push(p); for (const s of spousesOf(p)) if (inBook.has(s.id) && !done.has(s.id) && gen.get(s.id) === g) { done.add(s.id); order.push(s); } }
      const ys = row.map((p) => +year(p.birthDate)).filter(Boolean);
      return el("section", { class: "bk-ch" }, el("h2", {}, "Поколение " + (i + 1), ys.length ? el("small", { text: Math.min(...ys) === Math.max(...ys) ? "родились в " + ys[0] : "родились в " + Math.min(...ys) + "–" + Math.max(...ys) }) : null), ...order.map(entry));
    });
    const fanId = o.who || (state.me && P(state.me) && inBook.has(state.me) ? state.me : list.slice().sort((a, b) => FT.ancestry(b.id).dist.size - FT.ancestry(a.id).dist.size)[0].id), depth = Math.max(2, Math.min(5, Math.max(...FT.ancestry(fanId).dist.values())));
    const cover = o.who && avOf(P(o.who)) ? avOf(P(o.who)).ph : [...state.photos.values()].filter((ph) => purl(ph) && !FT.isDoc(ph) && (ph.people || []).filter((x) => inBook.has(x)).length > 1).sort((a, b) => b.people.length - a.people.length)[0];
    const dates = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"].map((m, i) => [m, list.flatMap((p) => { const w = when(p.birthDate); return w && w.day && w.day.getMonth() === i ? [[w.day.getDate(), shortName(p), w.from]] : []; }).sort((a, b) => a[0] - b[0])]).filter((x) => x[1].length);
    const status = el("span", { class: "meta" }), print = el("button", { type: "button", class: "primary", onclick: () => window.print() }, "Печать или PDF");
    const old = document.title, close = () => { book.remove(); document.body.classList.remove("book-mode"); document.title = old; };
    const book = el("div", { class: "book" }, el("div", { class: "bk-bar" }, el("button", { type: "button", onclick: close }, "← Закрыть"), status, print),
      el("article", { class: "bk" },
        el("section", { class: "bk-cover" }, cover && o.photos ? img(cover, true) : el("div", { class: "bk-leaf", text: "🌳" }), el("h1", { text: o.title }), el("p", { text: o.who ? "Предки и потомки: " + fullName(P(o.who)) : top.join(" · ") }), el("p", { class: "bk-yr", text: peopleN(list.length) + " · " + new Date().getFullYear() })),
        el("section", { class: "bk-ch bk-fan" }, el("h2", { text: "Предки: " + shortName(P(fanId)) }), fanSVG(fanId, depth, { print: true })), ...chapters,
        dates.length ? el("section", { class: "bk-ch" }, el("h2", { text: "Дни рождения" }), el("div", { class: "bk-cal" }, ...dates.map(([m, l]) => el("div", {}, el("h4", { text: m }), ...l.map(([d, n, y]) => el("div", { text: `${d} — ${n}, ${y}` })))))) : null));
    document.body.append(book); document.body.classList.add("book-mode"); document.title = o.title; book.scrollTop = 0; window.scrollTo(0, 0);
    // печатать можно, когда все фото загрузились
    const imgs = [...book.querySelectorAll("img")]; let left = imgs.length; imgs.forEach((x) => { x.loading = "eager"; });
    const tick = () => { print.disabled = left > 0; status.textContent = left > 0 ? "Загружаю фото: осталось " + left : "Книга готова. В окне печати выберите «Сохранить как PDF»."; };
    tick(); setTimeout(() => { if (left > 0) { left = 0; tick(); } }, 40000);
    for (const x of imgs) { const end = () => { left--; tick(); }; if (x.complete) end(); else { x.addEventListener("load", end, { once: true }); x.addEventListener("error", () => { (x.closest("figure") || x).remove(); end(); }, { once: true }); } }
  }
  // QR-код из книги: страница с одной записью
  function showVoice(id) {
    document.body.classList.add("anketa-mode"); const box = $("anketa"); box.hidden = false;
    const draw = () => {
      const s = state.stories.get(id), p = s && P(s.personId);
      box.replaceChildren(el("div", {}, el("button", { type: "button", class: "chip", onclick: () => { FT.onPeople = null; FT.closeAnketa(); } }, "← Открыть древо")),
        ...(p ? [el("p", { class: "lead", text: fullName(p) + (years(p) ? ", " + years(p) : "") }), el("h1", { class: "q-big", text: s.question || "Воспоминание" }), FT.storyVoice(s), s.text ? el("p", { style: "white-space:pre-wrap;margin:0", text: s.text }) : null, s.teller ? el("p", { class: "hint", text: "Рассказ: " + s.teller }) : null]
          : [el("h1", { class: "q-big", text: state.loaded ? "Эта запись только для родных" : "Загружаю…" }), state.loaded ? el("p", { class: "lead", text: "Рассказы живых родственников открываются после входа по коду." }) : null, state.loaded && !state.canWrite ? el("button", { type: "button", class: "primary", onclick: () => FT.askLogin(draw) }, "Войти") : null]).filter(Boolean));
      if (p) FT.onPeople = null; // нашли — больше не перерисовываем, чтобы не прервать запись
    };
    FT.onPeople = draw; draw();
  }

  // ---------- адреса #q=… и #voice=… ----------
  const route = () => { const m = location.hash.match(/^#(q|voice)=(.+)$/); if (!m) return; if (m[1] === "q") showQuestion(m[2]); else showVoice(decodeURIComponent(m[2])); };
  window.addEventListener("hashchange", route);
  route();
  if (state.loaded) { if (FT.onPeople) FT.onPeople(); FT.render(); }
})();
