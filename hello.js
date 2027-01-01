// Первый вход: предлагаем человеку дополнить свою карточку. Отложил — вверху остаётся уведомление, закрыл его — больше не напоминаем.
// Ответ хранят устройство и сервер (Code.gs, action hello), чтобы закрытое не появилось снова на другом телефоне.
(() => {
  const FT = window.FT;
  const { state, $, el, P, shortName, fullName, relWord, spousesOf, placesOf, avOf, isGone, lsGet, lsSet } = FT;
  const KEY = "ft-hello", RANK = { later: 1, closed: 2, done: 2 };
  const FULL = /^\d{1,2}\.\d{1,2}\.\d{4}$/, MAIL = /^[^\s@<>"'():,;]+@[^\s@<>"'():,;]+\.[^\s@<>"'().,;:]{2,}$/;
  const code = () => SheetDB.auth.code;
  const bar = $("hello-bar");
  let dlg = null, dlgFor = "", asked = "", sent = "";

  // ---------- кто вошёл и что он уже ответил ----------
  const me = () => P(state.myPerson) || P(state.me) || null; // личная ссылка важнее отметки «Это я»: отметить могли и другого
  const who = () => state.myPerson || state.me || "-";
  const all = () => { try { return JSON.parse(lsGet(KEY) || "{}") || {}; } catch (e) { return {}; } };
  const answer = () => { const a = all()[who()] || "", b = state.hello || ""; return (RANK[b] || 0) > (RANK[a] || 0) ? b : a; };
  function tell(v) { // старый сервер ответа hello не присылает, тогда помнит только устройство
    if (state.hello === undefined || state.hello === v || sent === code() + v) return;
    sent = code() + v;
    SheetDB.call({ action: "hello", value: v }).then(() => { state.hello = v; }, () => { sent = ""; });
  }
  function remember(v) {
    if ((RANK[v] || 0) >= (RANK[answer()] || 0)) { lsSet(KEY, JSON.stringify({ ...all(), [who()]: v })); tell(v); }
    show();
  }

  // ---------- чего не хватает ----------
  const contact = (p, types) => FTContacts.parse(p.socials).some((c) => types.includes(c.type));
  const PHONE = ["phone", "whatsapp", "viber"];
  function gaps(p) {
    const g = [];
    if (!avOf(p)) g.push("photo");
    if (!p.middleName) g.push("middle");
    if (p.gender === "f" && !p.maidenName && spousesOf(p).length) g.push("maiden");
    if (!FULL.test(p.birthDate || "")) g.push("birth");
    if (!p.birthPlace) g.push("place");
    if (!placesOf(p).some((x) => x.now)) g.push("lives");
    if (!contact(p, PHONE)) g.push("phone");
    if (!contact(p, ["email"])) g.push("email");
    return g;
  }
  const WORD = { photo: "фото", birth: "дата рождения", place: "место рождения", lives: "город проживания", phone: "телефон", email: "почта", middle: "отчество", maiden: "девичья фамилия" };
  // отчества и девичьей фамилии может не быть вовсе, ради них одних не беспокоим
  const worth = (g) => g.some((k) => k !== "middle" && k !== "maiden");

  // private — данные пока гостевые: скрытое выглядит как незаполненное
  const fit = (p) => !isGone(p) && !p.private && worth(gaps(p));

  // ---------- уведомление вверху ----------
  function can() { return !!code() && state.canWrite && state.loaded && state.people.size && !SheetDB.db.copy && !SheetDB.db.offline; }
  function show() {
    const p = can() && me(), g = p ? gaps(p) : [];
    const on = can() && (RANK[answer()] || 0) < 2 && (p ? fit(p) : true);
    bar.hidden = !on || !!(dlg && dlg.open); if (bar.hidden) return on;
    const names = g.map((k) => WORD[k]), few = names.slice(0, 3).join(", ") + (names.length > 3 ? " и другое" : "");
    bar.replaceChildren(
      el("div", {}, el("b", { text: p ? "Дополните свою карточку в древе" : "Отметьте себя в древе" }), el("span", { class: "meta", text: p ? "Пока нет: " + few + "." : "Тогда сайт подскажет, чего не хватает в вашей карточке." })),
      el("div", { class: "links" }, el("button", { type: "button", class: "primary", onclick: open }, p ? "Заполнить" : "Найти себя"),
        el("button", { type: "button", class: "hello-x", title: "Закрыть и больше не показывать", "aria-label": "Закрыть и больше не показывать", onclick: () => { remember("closed"); FT.setStatus("Хорошо, больше не напомним. Дополнить свою карточку можно в любой момент."); } }, "✕")));
    return on;
  }

  // ---------- окно ----------
  function open() {
    const p = me(); if (!p) return FT.openMe(open);
    if (!fit(p)) { show(); return FT.setStatus(isGone(p) ? "Похоже, вы отметили не себя: этого человека уже нет в живых." : "Спасибо, в вашей карточке уже всё заполнено.", isGone(p)); } // отметил себя, а дополнять нечего
    if (!dlg || dlgFor !== p.id) { if (dlg) dlg.remove(); dlg = build(p); dlgFor = p.id; document.body.append(dlg); } // отложенное не стираем: начатое останется в окне
    dlg.showModal(); dlg.scrollTop = 0; show();
  }
  function build(p) {
    const g = gaps(p), has = (k) => g.includes(k), F = {};
    const field = (k, label, attrs, hint) => { if (!has(k)) return null; F[k] = el("input", { autocomplete: "off", ...attrs }); return el("label", {}, label, F[k], hint ? el("span", { class: "hint", text: hint }) : null); };
    const d = el("dialog", { class: "hello", "aria-labelledby": "hello-t" }), err = el("span", { class: "formerr", role: "alert" });
    const ok = el("button", { type: "submit", class: "primary" }, "Сохранить"), later = el("button", { type: "button", onclick: () => d.close() }, "Позже");
    let file = null, url = "";
    let photo = null;
    if (has("photo")) {
      const inp = el("input", { type: "file", accept: "image/*", hidden: true }), pic = el("span", { class: "hello-pic", "aria-hidden": "true" }, "📷"), t = el("span", { text: "Добавить своё фото" });
      inp.addEventListener("change", () => {
        if (!inp.files[0]) return; file = inp.files[0]; t.textContent = "Фото выбрано. Заменить";
        if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(file);
        const im = el("img", { src: url, alt: "" }); im.addEventListener("error", () => pic.replaceChildren("✓")); pic.replaceChildren(im); // HEIC браузер может не показать, но сервер примет
      });
      photo = el("label", { class: "hello-photo" }, pic, t, inp);
    }
    const now = new Date(), today = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
    const form = el("form", { method: "dialog", novalidate: true },
      el("h2", { id: "hello-t", tabindex: "-1", autofocus: true, text: "Расскажите о себе" }),
      el("p", { class: "hello-lead", text: "В древе вы записаны как " + fullName(p) + ". Дополните свою карточку, чтобы родные знали о вас больше. Заполнять всё не обязательно." }),
      photo,
      field("middle", "Отчество", {}),
      field("maiden", "Девичья фамилия", {}),
      field("birth", "Дата рождения", { type: "date", min: "1900-01-01", max: today }, p.birthDate ? "Сейчас записано: " + p.birthDate : ""),
      field("place", "Где вы родились", { placeholder: "город или село, область" }),
      field("lives", "Где вы живёте сейчас", { placeholder: "город или село" }, "Точный адрес не нужен."),
      field("phone", "Телефон", { type: "tel", inputmode: "tel", autocomplete: "tel", placeholder: "+7 900 123-45-67" }),
      field("email", "Почта", { type: "email", inputmode: "email", autocomplete: "email", placeholder: "imya@mail.ru" }, "Раз в месяц на неё придёт письмо с днями рождения родных. Отписаться можно прямо в письме."),
      el("p", { class: "hint", text: "Имя, дату рождения и фото видят все, у кого есть ссылка на сайт. Остальное видят только родные, вошедшие по коду." }),
      el("div", { class: "formfoot" }, err, el("div", { class: "actions" }, later, ok)));
    d.append(form);
    d.addEventListener("close", () => { if (d.dataset.ok) { if (url) URL.revokeObjectURL(url); d.remove(); dlg = null; } show(); });
    d.addEventListener("cancel", (e) => { if (ok.disabled) e.preventDefault(); }); // пока сохраняем, окно не закрываем

    const val = (k) => (F[k] ? F[k].value.trim() : "");
    const stop = (k, text) => { err.textContent = text; F[k].focus(); };
    // Сравниваем со свежей карточкой: при повторном нажатии после сбоя ничего не запишется дважды
    function patch() {
      const c = P(p.id) || p, o = {}, add = [];
      if (val("middle")) o.middleName = val("middle");
      if (val("maiden")) o.maidenName = val("maiden");
      if (val("birth")) o.birthDate = val("birth").split("-").reverse().join(".");
      if (val("place")) o.birthPlace = val("place");
      for (const k of Object.keys(o)) if (o[k] === c[k]) delete o[k];
      if (val("lives") && !placesOf(c).some((x) => x.now)) o.places = JSON.stringify([...placesOf(c), { n: val("lives"), now: 1 }]);
      if (val("phone") && !contact(c, PHONE)) add.push({ type: "phone", value: val("phone") });
      if (val("email") && !contact(c, ["email"])) add.push({ type: "email", value: val("email") });
      if (add.length) o.socials = [String(c.socials || "").trim(), FTContacts.save(add)].filter(Boolean).join("\n");
      return o;
    }
    form.addEventListener("submit", async (e) => {
      e.preventDefault(); err.textContent = "";
      if (!file && !Object.keys(F).some(val) && !(F.birth && F.birth.validity.badInput)) { err.textContent = "Заполните хотя бы одно поле или нажмите «Позже»."; return; }
      if (F.birth && !F.birth.validity.valid) return stop("birth", "Проверьте дату рождения.");
      if (val("phone") && !FTContacts.read(val("phone"), "phone").url) return stop("phone", "Не похоже на номер телефона.");
      if (val("email") && !MAIL.test(val("email"))) return stop("email", "Проверьте адрес почты.");
      ok.disabled = later.disabled = true; err.textContent = "Сохраняю…";
      let step = "";
      try {
        await SheetDB.together(async () => {
          const o = patch(), at = new Date().toISOString();
          if (Object.keys(o).length) await state.db.collection("people").doc(p.id).update({ ...o, updatedBy: state.myName, updatedAt: at });
          if (!file) return;
          step = "photo"; err.textContent = "Загружаю фото…";
          const a = await state.assets.upload(file);
          await state.db.collection("photos").doc("ph" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)).set({ driveId: a.id, title: shortName(p), year: "", place: "", note: "", people: [p.id], guessPeople: [], source: "Загружено со страницы", kind: "photo", createdAt: at, createdBy: state.myName, updatedAt: at, updatedBy: state.myName });
        });
      } catch (x) {
        ok.disabled = later.disabled = false;
        if (FT.noAccess(x)) { d.close(); return FT.lostAccess(); }
        err.textContent = step ? "Остальное сохранено, а фото загрузить не удалось." + (x && x.code === "too_big" ? " Файл больше 14 МБ." : " Попробуйте ещё раз.") : "Не удалось сохранить. Проверьте интернет и попробуйте ещё раз.";
        return;
      }
      d.dataset.ok = "1"; remember("done"); d.close(); FT.render();
      FT.setStatus("Спасибо! Ваша карточка дополнена.");
    });
    return d;
  }

  // ---------- на сайте ----------
  // Само окно открываем один раз, сразу после входа. Если человек уже занят другим окном, хватит уведомления вверху.
  function first() {
    if (asked === code() || !can()) return;
    const mine = asked = code(), a = answer();
    if (a) { if (state.hello !== undefined && (RANK[a] || 0) > (RANK[state.hello] || 0)) tell(a); return; } // ответили, пока сервер этого не умел
    setTimeout(() => {
      if (mine !== code() || !can() || answer() || !me() || !fit(me())) return;
      if (!document.querySelector("dialog[open]") && !document.body.classList.contains("anketa-mode")) open();
      remember("later"); // закрыл окно или саму страницу — значит, отложил
    }, 700);
  }
  const prev = FT.onRender;
  FT.onRender = () => {
    if (prev) prev();
    if (!code() && asked) { asked = ""; state.hello = undefined; state.myPerson = ""; if (dlg && !dlg.open) { dlg.remove(); dlg = null; } }
    show(); first();
  };
  FT.onRender();
})();
