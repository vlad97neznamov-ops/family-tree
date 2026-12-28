// Напоминания на телефон: дни рождения, памятные даты и вопрос недели приходят уведомлением,
// если сайт сохранён на экран телефона (на iPhone — только так, с iOS 16.4). Даты — только своей родни.
// Сервер (Code.gs, action push) хранит подписку и утром шлёт «звонок»; текст телефон забирает сам (sw.js).
(() => {
  const FT = window.FT;
  const { state, $, el, P, shortName, lsGet, lsSet, pickOne, isIOS, standalone } = FT;
  const PREF = "ft-push";
  const supported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  const call = (body) => SheetDB.call({ action: "push", ...body });
  const pref = () => { try { return JSON.parse(lsGet(PREF) || "null") || {}; } catch (e) { return {}; } };
  const savePref = (o) => lsSet(PREF, JSON.stringify(o));
  const b64ToBytes = (s) => { const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)); return Uint8Array.from(b, (c) => c.charCodeAt(0)); };
  async function currentSub() {
    if (!supported()) return null;
    const reg = await navigator.serviceWorker.getRegistration();
    return reg ? reg.pushManager.getSubscription() : null;
  }

  // ---------- родня человека: то же правило, что на сервере (kinIds_ в Code.gs) ----------
  // Все кровные родственники (предки и все их потомки), их мужья и жёны, и кровная родня мужа или жены.
  function kinIds(me) {
    if (!P(me)) return null;
    const kids = {}, sp = {}, sib = {};
    const link = (m, a, b) => { (m[a] = m[a] || []).push(b); (m[b] = m[b] || []).push(a); };
    for (const p of state.people.values()) {
      for (const x of [p.fatherId, p.motherId]) if (x && P(x)) (kids[x] = kids[x] || []).push(p.id);
      if (p.fatherId && p.motherId && P(p.fatherId) && P(p.motherId)) link(sp, p.fatherId, p.motherId);
      for (const x of p.spouseIds || []) if (P(x)) link(sp, p.id, x);
      for (const x of p.siblingIds || []) if (P(x)) link(sib, p.id, x);
    }
    const blood = (x) => {
      const up = new Set(), st = [x];
      while (st.length) { const y = st.pop(); if (up.has(y) || !P(y)) continue; up.add(y); const d = P(y); st.push(...[d.fatherId, d.motherId, ...(sib[y] || [])].filter(Boolean)); }
      const all = new Set(), st2 = [...up];
      while (st2.length) { const y = st2.pop(); if (all.has(y)) continue; all.add(y); st2.push(...(kids[y] || []), ...(sib[y] || [])); }
      return all;
    };
    const out = blood(me);
    for (const s of sp[me] || []) for (const z of blood(s)) out.add(z);
    for (const z of [...out]) for (const s of sp[z] || []) out.add(s);
    return out;
  }
  FT.kinIds = kinIds;

  // ---------- окно «Напоминания на телефон» ----------
  let dlg = null;
  function dialog() {
    if (dlg) return dlg;
    dlg = el("dialog", { id: "pushdlg", class: "wide" }, el("form", { method: "dialog", class: "stack" },
      el("h2", { text: "Напоминания" }), el("div", { class: "dlg-body" }),
      el("div", { class: "formfoot" }, el("span", { class: "formerr", role: "alert" }), el("div", { class: "actions" }, el("button", { type: "submit" }, "Закрыть")))));
    document.body.append(dlg);
    return dlg;
  }
  const err = (t) => { dialog().querySelector(".formerr").textContent = t || ""; };
  const ERR = { bad_endpoint: "Этот браузер не поддерживает уведомления сайта.", too_many: "Слишком много запросов. Попробуйте через час.", too_often: "Пробное уведомление уже отправлено — подождите полминуты.", not_subscribed: "Сначала включите напоминания." };
  const errText = (e) => ERR[e && (e.code || e.message)] || (e && e.message === "Failed to fetch" ? "Нет связи с интернетом." : "Не получилось: " + ((e && e.message) || e));

  const mailBox = () => (FT.mailBox ? FT.mailBox() : ""); // письмо раз в месяц (mail.js)

  async function open() {
    const d = dialog(), body = d.querySelector(".dlg-body"); err("");
    const intro = el("p", { class: "hint", text: "Утром, около 9:00 по Москве, на телефоне появится уведомление: дни рождения и памятные даты родных, а по понедельникам — вопрос недели. Приходит, только когда есть что сказать." });
    if (!d.open) d.showModal();
    // iPhone и iPad: уведомления сайта работают, только если он открыт с экрана «Домой»
    if (isIOS && !standalone()) {
      body.replaceChildren(intro, el("div", { class: "push-steps" },
        el("b", { text: "На iPhone сначала сохраните сайт на экран «Домой»:" }),
        el("ol", {}, el("li", {}, "В Safari нажмите ", el("b", { text: "Поделиться ⬆︎" }), " внизу экрана."), el("li", {}, "Выберите ", el("b", { text: "«На экран „Домой“»" }), " → «Добавить»."),
          el("li", {}, "Откройте древо ", el("b", { text: "иконкой с берёзой" }), " и нажмите здесь же «Напоминания на телефон»."))),
        el("p", { class: "meta", text: "Нужна iOS 16.4 или новее. В обычной вкладке Safari Apple уведомления сайтов не разрешает." }), mailBox());
      return;
    }
    if (!supported()) {
      body.replaceChildren(intro, el("p", { class: "push-warn", text: "Этот браузер не умеет показывать уведомления сайтов. Откройте древо в Chrome, Яндекс Браузере или Safari (на iPhone — с экрана «Домой»). А ещё можно получать напоминания в семейном чате Telegram — спросите Влада." }), mailBox());
      return;
    }
    const pr = pref();
    // уведомления включены только ради переписки (chat.js) — для напоминаний это «пока выключено»
    if (pr.dates === false && pr.question === false) pr.dates = pr.question = true, pr.chatOnly = true;
    const sub = pr.chatOnly ? null : await currentSub().catch(() => null);
    let who = pr.personId && P(pr.personId) ? pr.personId : (state.me && P(state.me) ? state.me : "");
    let scope = pr.scope || "kin", dates = pr.dates !== false, question = pr.question !== false;
    const denied = Notification.permission === "denied";

    const whoBox = el("div", { class: "push-who" });
    const kinNote = el("p", { class: "meta" });
    const drawKin = () => {
      const k = who && kinIds(who);
      kinNote.textContent = !who ? "Не выбрано — будут приходить даты всей семьи."
        : scope === "all" ? "Будут приходить даты всех " + state.people.size + " человек в древе."
        : "Ваша родня в древе: " + k.size + " из " + state.people.size + " человек — кровные родственники по всем линиям, их мужья и жёны, и родня вашего мужа или жены.";
    };
    pickOne(whoBox, { value: who, placeholder: "Ваша фамилия или имя", onPick: (id) => { who = id; drawKin(); } });
    const radio = (val, label) => el("label", { class: "push-opt" }, el("input", { type: "radio", name: "push-scope", value: val, checked: scope === val, onchange: () => { scope = val; drawKin(); } }), label);
    const check = (val, label, set) => el("label", { class: "push-opt" }, el("input", { type: "checkbox", checked: val, onchange: (e) => set(e.target.checked) }), label);
    drawKin();

    const state0 = el("div", { class: "push-state" + (sub ? " on" : "") }, sub ? "✓ Напоминания на этом устройстве включены" : denied ? "Уведомления для сайта запрещены в настройках браузера" : "Пока выключено");
    const btnOn = el("button", { type: "button", class: "primary" }, sub ? "Сохранить" : "Включить напоминания");
    const btnTest = el("button", { type: "button", hidden: !sub }, "Прислать пробное");
    const btnOff = el("button", { type: "button", class: "danger", hidden: !sub }, "Выключить");
    btnOn.addEventListener("click", async () => {
      err(""); btnOn.disabled = true;
      try {
        if (!dates && !question) throw new Error("Отметьте, что присылать: даты или вопрос недели.");
        await enable({ personId: who, scope: who ? scope : "all", dates, question });
        state0.className = "push-state on"; state0.textContent = "✓ Напоминания на этом устройстве включены";
        btnOn.textContent = "Сохранить"; btnTest.hidden = btnOff.hidden = false;
        if (who && !state.me) FT.setMe(who);
      } catch (e) { err(e.message === "denied" ? "Вы не разрешили уведомления. Разрешить можно в настройках телефона: Настройки → Уведомления → Семейное древо." : errText(e)); }
      btnOn.disabled = false;
    });
    btnTest.addEventListener("click", async () => {
      err(""); btnTest.disabled = true;
      try { const s = await currentSub(); const r = await call({ op: "test", endpoint: s && s.endpoint }); if (!(r.status >= 200 && r.status < 300)) throw new Error("служба уведомлений ответила " + r.status); btnTest.textContent = "✓ Отправлено — посмотрите уведомления"; }
      catch (e) { err(errText(e)); }
      setTimeout(() => { btnTest.disabled = false; btnTest.textContent = "Прислать пробное"; }, 30000);
    });
    btnOff.addEventListener("click", async () => {
      err("");
      try { await disable(); state0.className = "push-state"; state0.textContent = "Выключено"; btnOn.textContent = "Включить напоминания"; btnTest.hidden = btnOff.hidden = true; }
      catch (e) { err(errText(e)); }
    });

    const admin = el("div", { class: "push-admin" });
    if (state.admin) SheetDB.call({ action: "tg", op: "status" }).then((r) => {
      const t = r.lastDaily ? new Date(r.lastDaily) : null, fresh = t && Date.now() - t < 36 * 36e5;
      admin.replaceChildren(el("b", { text: "Для Влада: " }), fresh
        ? "утренняя рассылка работает, последний раз — " + t.toLocaleString("ru-RU", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) + ". Подписанных устройств: " + (r.pushSubs || 0) + "."
        : el("span", { class: "push-warn" }, (t ? "утренняя рассылка давно не запускалась (последний раз " + t.toLocaleDateString("ru-RU") + "). " : "утренняя рассылка ещё ни разу не запускалась. ") + "Проверьте, что в Apps Script есть ежедневный триггер для функции dailyReminders. Подписанных устройств: " + (r.pushSubs || 0) + "."));
    }).catch(() => {});

    body.replaceChildren(intro,
      el("div", { class: "push-sec" }, el("div", {}, el("b", { text: "Кто вы? " }), el("span", { class: "meta", text: "Чтобы присылать даты именно вашей родни." })), whoBox),
      el("div", { class: "push-sec" }, el("b", { text: "Чьи даты присылать" }), radio("kin", "Только моей родни"), radio("all", "Всей семьи в древе"), kinNote),
      el("div", { class: "push-sec" }, el("b", { text: "Что присылать" }), check(dates, "Дни рождения и памятные даты (и за 3 дня до дня рождения)", (v) => { dates = v; }), check(question, "Вопрос недели — по понедельникам", (v) => { question = v; })),
      state0, el("div", { class: "push-btns" }, btnOn, btnTest, btnOff), admin, mailBox());
  }

  async function enable(o) {
    if (Notification.permission !== "granted") {
      const p = await Notification.requestPermission();
      if (p !== "granted") throw new Error("denied");
    }
    const reg = await navigator.serviceWorker.register("sw.js");
    await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      const key = (await call({ op: "key" })).key;
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(key) });
    }
    await call({ op: "sub", sub: sub.toJSON(), ...o, ua: isIOS ? "iOS" : /Android/i.test(navigator.userAgent) ? "Android" : "ПК" });
    savePref({ ...o, synced: Date.now() });
  }
  async function disable() {
    const sub = await currentSub();
    if (sub) { await call({ op: "unsub", endpoint: sub.endpoint }).catch(() => {}); await sub.unsubscribe().catch(() => {}); }
    const pr = pref(); delete pr.synced; savePref(pr); lsSet("ft-chat-push", null);
  }

  // Раз в неделю напоминаем серверу о подписке: адрес у телефона иногда меняется.
  (async () => {
    const pr = pref();
    if (!pr.synced || Date.now() - pr.synced < 7 * 864e5 || !supported() || Notification.permission !== "granted") return;
    try { const sub = await currentSub(); if (sub) { await call({ op: "sub", sub: sub.toJSON(), personId: pr.personId, scope: pr.scope, dates: pr.dates, question: pr.question }); savePref({ ...pr, synced: Date.now() }); } } catch (e) {}
  })();

  FT.openPush = open;
  FT.pushApi = { supported, currentSub, enable }; // для уведомлений о сообщениях (chat.js)
  const b = $("btn-push"); if (b) b.addEventListener("click", open);
  if (/^#?push$/.test(location.hash)) setTimeout(open, 800);
})();
