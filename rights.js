// Права мужчин и женщин по годам: метки на стволе древа и окно «Права мужчин и женщин».
// Загружается до основного кода страницы, поэтому window.FT нужен только в момент открытия окна.
window.RIGHTS = (() => {
  // Когда сверяли раздел «Сегодня». После новой проверки поменяйте и дату, и сведения.
  const CHECKED = "27 декабря 2026 года";
  const S = {
    dudar: "https://www.consultant.ru/edu/student/nauka/download/dudar_v_v.pdf",
    mel: "https://mel.fm/zhizn/istorii/8149670-bremya-rabotnitsy-materi-i-zheny-kak-menyalis-prava-i-rol-zhenshchiny--ot-rossyskoy-imperii-do-nashi",
    med: "https://russiaglobal.spbstu.ru/userfiles/files/7_korneva_v_a__89-105.pdf",
    best: "https://rapsinews.ru/incident_publication/20180522/282751462.html",
    prava: "https://cyberleninka.ru/article/n/prava-zhenschin-v-rossii-v-xix-xx-vv/pdf",
    kap: "https://ius.bg.ac.rs/wp-content/uploads/2021/09/Kapustin-Aleksei-Russian-Law-Codes-in-the-XIX-early-XX-century-and-women-from-gaps-and-inequalities-to-legal-recognition-and-legal-equality-1.pdf",
    fam: "https://en.wikipedia.org/wiki/Family_in_the_Soviet_Union",
    dekret: "https://t-j.ru/dekret-history/",
    list: "https://adcmemorial.org/wp-content/uploads/forbidden_2018ENG_www.pdf",
    school: "https://skillbox.ru/media/education/kak-shkoly-dlya-malchikov-i-shkoly-dlya-devochek-stali-sovmestnymi-a-potom-ikh-snova-razdelili/",
    rudn: "https://journals.rudn.ru/law/article/download/49405/26677",
    pens: "https://altapress.ru/story/spasibo-partii-za-eto-kakimi-bili-pensii-pri-lenine-staline-hrushcheve-i-brezhneve-291580",
    pens2: "https://t-j.ru/pensionnyy-vozrast/",
    un: "https://www.jurist.org/paperchase/2016/03/un-experts-russia-list-of-banned-jobs-violates-womens-rights.php",
    poboi: "https://pravo.ru/news/view/137986/",
    pilots: "https://rg.ru/2020/03/19/reg-ufo/foto-v-krasnodare-proshli-polety-pervyh-v-istorii-rf-voennyh-letchic.html",
    loc: "https://www.loc.gov/item/global-legal-monitor/2019-10-07/russian-federation-government-shortens-list-of-professions-in-which-womens-employment-is-restricted",
    metro: "https://www.interfax.ru/moscow/698062",
    excav: "https://www.pnp.ru/economics/zhenshhinam-razreshili-rabotat-mashinistami-ekskavatora.html",
    jobs: "https://www.sravni.ru/novost/2026/3/4/spisok-zapreshhennyh-dlya-zhenshhin-professij-mogut-sokratit-v-2027-godu/",
    army: "https://t-j.ru/zhenshchiny-v-armii/",
    pay: "https://161.ru/text/economics/2026/05/12/76411731/",
    duma: "https://news.mail.ru/politics/72543393/",
    dads: "https://finance.rambler.ru/money/56463951-papy-vmesto-mam-kazhdyy-sedmoy-dekret-v-rossii-teper-berut-ottsy/",
    viol: "https://63.ru/text/family/2026/12/17/76838878/",
    divorce: "https://www.consultant.ru/law/podborki/razvod_s_beremennoj_zhenoj/",
  };
  // [год, вид, что изменилось, источник или несколько]; вид: "+" шаг к равенству, "-" шаг назад или запрет, "=" разные правила для мужчин и женщин
  const EVENTS = [
    [1872, "+", "Женщинам впервые открыли высшее медицинское образование: курсы учёных акушерок в Петербурге", S.med],
    [1885, "=", "Женщинам и подросткам запретили работать ночью на некоторых фабриках", S.dudar],
    [1886, "-", "Прекращён приём на Бестужевские курсы, где женщины получали высшее образование", S.best],
    [1889, "=", "Бестужевские курсы сохранили, но для поступления нужно письменное разрешение родителей или опекунов", S.best],
    [1897, "+", "В Петербурге открыт Женский медицинский институт", S.med],
    [1906, "+", "Женщины Финляндии, тогда части Российской империи, получили право голоса. В остальной империи его нет", S.prava],
    [1912, "+", "Дочери наследуют имущество наравне с сыновьями, но не землю: доля сестры — седьмая часть доли брата", S.kap],
    [1913, "-", "Государственный совет не разрешил женщинам быть адвокатами", S.dudar],
    [1914, "+", "Замужняя женщина может получить свой паспорт без согласия мужа", S.kap],
    [1917, "+", "Женщины впервые голосуют наравне с мужчинами. Развод стал простым, введён оплачиваемый отпуск по беременности и родам", [S.kap, S.dudar, S.dekret]],
    [1918, "+", "Конституция закрепила равные права голоса. Мальчики и девочки учатся в одной школе", [S.dudar, S.school]],
    [1920, "+", "Женщинам разрешили прерывать беременность", S.dudar],
    [1926, "+", "Нажитое в браке имущество делится поровну, алименты положены и без регистрации брака", S.fam],
    [1932, "-", "Утверждён список тяжёлых и опасных работ, запрещённых женщинам", S.list],
    [1935, "+", "Отпуск по беременности и родам появился и у колхозниц", S.dekret],
    [1936, "-", "Аборты запрещены, развестись стало труднее", S.fam],
    [1939, "-", "Отпуск по беременности и родам сокращён со 112 до 63 дней", S.dekret],
    [1943, "=", "В больших городах мальчиков и девочек разделили по разным школам", S.school],
    [1944, "-", "Незамужняя мать больше не может через суд установить отца ребёнка и требовать алименты", S.rudn],
    [1954, "+", "Мальчики и девочки снова учатся вместе", S.school],
    [1955, "+", "Отменён запрет на аборты", S.mel],
    [1956, "=", "Новый закон о пенсиях: женщинам с 55 лет, мужчинам с 60. Отпуск по беременности и родам снова 112 дней", [S.pens, S.dekret]],
    [1957, "-", "Женщинам запрещены подземные работы", S.list],
    [1965, "+", "Развестись стало проще. Колхозницы получили такой же отпуск по беременности и родам, как работницы", [S.mel, S.dekret]],
    [1968, "+", "Мать снова может установить отцовство через суд", S.rudn],
    [1969, "+", "Мать может оставаться с ребёнком до года, сохраняя место, но без оплаты", S.dekret],
    [1978, "-", "Утверждён новый общесоюзный список работ, запрещённых женщинам", S.list],
    [1981, "+", "Отпуск по уходу за ребёнком до года стали частично оплачивать", S.dekret],
    [1989, "+", "Отпуск по уходу за ребёнком продлён до трёх лет, и его впервые может взять отец", S.dekret],
    [2000, "-", "Правительство утвердило список из 456 видов работ, запрещённых женщинам", S.loc],
    [2016, "=", "Комитет ООН признал, что список запрещённых работ нарушает права женщин", S.un],
    [2017, "-", "Первые побои в семье без тяжёлых последствий больше не уголовное преступление", S.poboi],
    [2017, "+", "Краснодарское лётное училище впервые набрало девушек", S.pilots],
    [2019, "=", "Пенсионный возраст начали повышать: женщинам с 55 до 60 лет, мужчинам с 60 до 65", S.pens2],
    [2021, "+", "Список запрещённых женщинам работ сокращён с 456 до 100. Женщины снова водят поезда московского метро", [S.loc, S.metro]],
    [2025, "+", "Женщинам разрешили работать машинистами экскаватора на открытых горных работах. Отцы берут уже 14% отпусков по уходу за ребёнком", [S.excav, S.dads]],
    [2026, "=", "Женщинам по-прежнему ограничены 100 видов работ. В новой Госдуме 80 женщин из 450 депутатов", [S.jobs, S.duma]],
  ];
  const TODAY = [
    ["Что ограничено женщинам", [
      ["100 видов работ в 21 отрасли", "Среди них подземные работы, часть химических производств, металлургия, бурение скважин. На некоторые женщину могут взять, если работодатель подтвердил безопасные условия.", S.jobs],
      ["Работа с постоянным подъёмом тяжестей", "Для женщин действуют отдельные предельные нормы веса.", S.loc],
      ["Часть военных должностей", "По контракту женщину берут только на должности из утверждённых перечней.", S.army],
    ]],
    ["Права равны, а в жизни нет", [
      ["Зарплата на 33,7% ниже", "Разница на крупных и средних предприятиях за 2025 год. В 2013 году она была 25,8%.", S.pay],
      ["17,8% мест в Госдуме", "80 женщин среди 450 депутатов, избранных в 2026 году.", S.duma],
      ["86% отпусков по уходу за ребёнком берут не отцы", "Доля отцов в 2025 году выросла до 14%, несколькими годами раньше было 2–3%.", S.dads],
      ["Нет отдельного закона о домашнем насилии", "Первые побои в семье считаются административным нарушением, а не преступлением.", S.viol],
    ]],
    ["Что по-другому у мужчин", [
      ["Срочная служба", "На неё призывают только мужчин.", S.army],
      ["Пенсия на пять лет позже", "К 2028 году возраст составит 65 лет для мужчин и 60 для женщин.", S.pens2],
      ["Ограничение на развод", "Муж не может подать на развод без согласия жены, пока она беременна, и год после рождения ребёнка.", S.divorce],
    ]],
  ];
  const KIND = { "+": ["up", "Шаг к равенству"], "-": ["down", "Шаг назад или запрет"], "=": ["diff", "Разные правила или спор о них"] };
  const byYear = new Map();
  for (const [y, k, t] of EVENTS) byYear.set(y, [...(byYear.get(y) || []), { cls: KIND[k][0], text: t }]);

  // life: { name, b, e, approx } — годы жизни выбранного человека, или null, если они неизвестны
  function open(life) {
    const { el } = window.FT;
    let d = document.getElementById("rightsdlg");
    if (!d) { d = el("dialog", { id: "rightsdlg", class: "wide", "aria-labelledby": "rights-title" }); document.body.append(d); }
    const src = (u) => [].concat(u).flatMap((x, i) => [i ? " " : null, el("a", { class: "rt-src", href: x, target: "_blank", rel: "noopener" }, i ? String(i + 1) : "источник")]);
    const list = el("div", { class: "rt-list" });
    const inLife = life ? EVENTS.filter(([y]) => y >= life.b && y <= life.e) : [];
    let all = !inLife.length;
    const bLife = el("button", { type: "button", onclick: () => { all = false; draw(); } }, life ? "При жизни: " + life.name : "");
    const bAll = el("button", { type: "button", onclick: () => { all = true; draw(); } }, "Все годы");
    const draw = () => {
      bLife.setAttribute("aria-pressed", String(!all)); bAll.setAttribute("aria-pressed", String(all));
      list.replaceChildren(...(all ? EVENTS : inLife).map(([y, k, t, u]) => {
        const age = life && y >= life.b && y <= life.e ? y - life.b : null;
        return el("div", { class: "rt-row " + KIND[k][0] },
          el("div", { class: "rt-y" }, el("b", { text: String(y) }), age == null ? null : el("small", { text: age ? (life.approx ? "≈ " : "") + age + " " + window.FT.plural(age, "год", "года", "лет") : "год рождения" })),
          el("span", { class: "rt-dot", role: "img", "aria-label": KIND[k][1], title: KIND[k][1] }),
          el("p", {}, t + " ", src(u)));
      }));
    };
    draw();
    d.replaceChildren(el("form", { method: "dialog", class: "stack" },
      el("h2", { id: "rights-title", text: "Права мужчин и женщин" }),
      el("section", { class: "rt-now" }, el("h3", { text: "Сегодня в России" }),
        ...TODAY.map(([h, items]) => el("div", { class: "rt-group" }, el("h4", { text: h }), el("ul", {}, items.map(([b, t, u]) => el("li", {}, el("b", { text: b + ". " }), t + " ", src(u)))))),
        el("p", { class: "hint", text: "Сведения проверены " + CHECKED + "." })),
      el("section", {}, el("h3", { text: "Как менялось: Российская империя, СССР, Россия" }),
        inLife.length ? el("div", { class: "rt-tabs" }, bLife, bAll) : null,
        el("div", { class: "rt-key" }, Object.values(KIND).map(([c, t]) => el("span", { class: c }, el("i", { class: "rt-dot" }), t))),
        list),
      el("div", { class: "formfoot" }, el("span", {}), el("div", { class: "actions" }, el("button", { type: "submit" }, "Закрыть")))));
    d.showModal(); d.scrollTop = 0;
  }
  return { byYear, open };
})();
