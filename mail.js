// Письмо раз в месяц с датами родни. Адрес берётся из контактов человека в древе (поле socials),
// рассылает сервер в первых числах (Code.gs, action mail). Здесь: раздел в окне «Напоминания» и отписка по ссылке из письма (#pismo=ключ).
(() => {
  const FT = window.FT;
  const { state, $, el, P, shortName, MONTHS } = FT;
  const api = (op, o = {}) => SheetDB.call({ action: "mail", op, ...o });
  const MAIL = /^[^\s@<>"'():,;]+@[^\s@<>"'():,;]+\.[^\s@<>"'().,;:]{2,}$/;
  const ERR = { no_email: "Сначала укажите почту.", too_often: "Пробное письмо уже отправлено. Подождите полминуты.", bad_token: "Эта ссылка больше не действует." };
  const say = (e) => ERR[e && e.code] || (e && e.message === "Failed to fetch" ? "Нет связи с интернетом." : "Не получилось. Попробуйте ещё раз чуть позже.");
  const nextMonth = () => { const d = new Date(); return "1 " + MONTHS[(d.getMonth() + 1) % 12]; };

  // Раздел в окне «Напоминания»
  FT.mailBox = () => {
    const box = el("div", { class: "push-sec mail-sec" }), title = () => el("b", { text: "✉️ Письмо раз в месяц" });
    const about = "В начале месяца на почту придёт письмо: дни рождения и памятные даты вашей родни до конца месяца. Если дат нет, письма не будет.";
    if (!SheetDB.auth.code) { box.append(title(), el("p", { class: "meta", text: about + " Чтобы указать почту, войдите по личному коду." })); return box; }
    box.hidden = true; // пока сервер не ответил
    const err = el("span", { class: "formerr", role: "alert" });
    const run = (b, fn) => async () => { err.textContent = ""; b.disabled = true; try { await fn(); } catch (e) { b.disabled = false; if (FT.noAccess(e)) return FT.lostAccess(); err.textContent = say(e); } };
    const btn = (text, fn, cls) => { const b = el("button", { type: "button", class: cls || "" }, text); b.addEventListener("click", run(b, () => fn(b))); return b; };

    function draw(s) {
      const me = state.me && P(state.me), rows = [];
      if (!s.on && !s.list) { box.hidden = true; return; } // рассылка ещё не включена
      if (!me) rows.push(el("p", { class: "meta", text: "Сначала отметьте, кто вы в древе." }), btn("Кто вы? Найти себя", () => { $("pushdlg").close(); FT.openMe(); }));
      else if (!s.mine) rows.push(el("p", { class: "meta", text: "Ваш код не привязан к карточке «" + shortName(me) + "». Попросите Влада привязать его." }));
      else if (!s.email) {
        const inp = el("input", { type: "email", autocomplete: "email", placeholder: "imya@mail.ru", "aria-label": "Ваша почта" });
        const add = btn("Присылать", async (b) => {
          const v = inp.value.trim(); if (!MAIL.test(v)) { b.disabled = false; err.textContent = "Проверьте адрес почты."; return; }
          const p = P(me.id), line = FTContacts.save([{ type: "email", value: v }]);
          await state.db.collection("people").doc(me.id).update({ socials: [String(p.socials || "").trim(), line].filter(Boolean).join("\n"), updatedBy: state.myName, updatedAt: new Date().toISOString() });
          draw(await api("status", { personId: me.id }));
        }, "primary");
        inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); add.click(); } });
        rows.push(el("div", { class: "push-btns" }, inp, add), el("p", { class: "meta", text: "Адрес сохранится в вашей карточке. Его видят только родные с кодом." }));
      } else rows.push(el("div", { class: "push-state" + (s.off ? "" : " on") }, s.off ? "Письма выключены: " + s.email : s.on ? "✓ Письма приходят на " + s.email : "Письма будут приходить на " + s.email),
        s.off || !s.on ? null : el("p", { class: "meta", text: "Ближайшее письмо: " + nextMonth() + ". Другой адрес можно указать в своей карточке, в разделе «Как связаться»." }),
        el("div", { class: "push-btns" }, btn(s.off ? "Присылать снова" : "Не присылать", async () => draw(await api("set", { personId: me.id, off: !s.off })), s.off ? "primary" : "")));

      if (s.list) {
        const who = (x) => x.people.map((id) => P(id) ? shortName(P(id)) : "?").join(", ") + " (" + x.email + ")" + (x.off ? ", не присылать" : "");
        const bad = /^ошибка/.test(s.last || "");
        rows.push(el("div", { class: "push-admin" }, el("b", { text: "Для Влада: " }), s.on ? "рассылка включена." : "рассылка родным пока выключена.",
          s.last ? el("div", { class: bad ? "push-warn" : "" }, bad ? s.last : "Последняя рассылка: " + new Date(s.last.split(" ")[0]).toLocaleDateString("ru-RU") + ", писем: " + s.last.split(" ")[1] + ".") : null,
          el("div", {}, s.list.length ? "Почта указана у: " + s.list.map(who).join("; ") + "." : "Почта пока ни у кого не указана."),
          el("div", { class: "push-btns" }, btn(s.on ? "Выключить рассылку всем" : "Включить рассылку родным", async () => draw(await api("power", { personId: state.me, on: !s.on })), s.on ? "" : "primary"),
            s.email ? btn("Прислать пробное мне", async (b) => { await api("test", { personId: state.me }); b.textContent = "✓ Отправлено на " + s.email; }) : null)));
      }
      box.replaceChildren(title(), el("p", { class: "meta", text: about }), ...rows.filter(Boolean), err);
      box.hidden = false;
    }
    api("status", { personId: state.me || "" }).then(draw).catch(() => {});
    return box;
  };

  // Ссылка «Больше не присылать» из письма: работает без кода и только после нажатия кнопки
  function stopPage(token) {
    const text = el("p", {}), err = el("span", { class: "formerr", role: "alert" }), go = el("button", { type: "button", class: "primary" });
    const d = el("dialog", { id: "maildlg" }, el("form", { method: "dialog", class: "stack" }, el("h2", { text: "Письма о семейных датах" }), text,
      el("div", { class: "formfoot" }, err, el("div", { class: "actions" }, go, el("button", { type: "submit" }, "Закрыть")))));
    let off = false;
    const show = () => { text.textContent = off ? "Письма больше не приходят. Если передумаете, их можно вернуть здесь же." : "Раз в месяц вам приходит письмо с днями рождения и памятными датами родни. Перестать присылать?"; go.textContent = off ? "Присылать снова" : "Больше не присылать"; go.disabled = false; };
    const ask = async (o) => { err.textContent = ""; go.disabled = true; try { off = (await api("link", { token, ...o })).off; show(); } catch (e) { err.textContent = say(e); if (e.code === "bad_token") { text.textContent = ""; go.hidden = true; } else go.disabled = false; } };
    go.addEventListener("click", () => ask({ off: !off }));
    d.addEventListener("close", () => d.remove());
    document.body.append(d); show(); d.showModal(); ask({});
  }
  const route = () => { const m = location.hash.match(/^#pismo=(\w+)$/); if (!m) return; try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {} stopPage(m[1]); };
  window.addEventListener("hashchange", route);
  route();
})();
