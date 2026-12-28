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
    vote: "https://en.wikipedia.org/wiki/Women%27s_suffrage",
    fr: "https://www.vie-publique.fr/eclairage/19590-histoire-des-droits-des-femmes-chronologie-1945-2026",
    frBank: "https://www.info.gouv.fr/actualite/la-femme-mariee-avait-le-statut-de-mineure-au-meme-titre-que-les-enfants",
    frIcp: "https://www.icp.fr/a-propos-de-licp/actualites/journee-internationale-des-droits-des-femmes-deux-siecles-davancees-en-france?toPdf=true",
    frEdu: "https://www.letudiant.fr/lifestyle/engagement-et-vie-associative/article/les-huit-dates-cles-de-l-histoire-de-l-education-des-femmes-en-france.html",
    frDad: "https://www.info.gouv.fr/actualite/la-duree-du-conge-paternite-passe-de-14-a-28-jours",
    frPay: "https://www.inegalites.fr/Les-inegalites-de-salaires-entre-les-femmes-et-les-hommes-etat-des-lieux",
    frParl: "https://www.europe1.fr/politique/nouvelle-assemblee-nationale-moins-de-deputees-que-de-senatrices-la-feminisation-de-la-chambre-basse-recule-4257334",
    de: "https://www.bpb.de/politik/hintergrund-aktuell/271712/gleichberechtigung",
    ch: "https://en.wikipedia.org/wiki/Women_in_Switzerland",
    se: "https://government.se/articles/2020/11/three-important-welfare-reforms-to-promote-gender-equality-in-sweden",
    es: "https://en.wikipedia.org/wiki/Women_in_Spain",
    uk: "https://www.ebsco.com/research-starters/history/british-parliament-passes-equal-pay-act-1970",
    is: "https://en.wikipedia.org/wiki/Women_in_Iceland",
    euPay: "https://www.brusselstimes.com/2179572/eu-gender-pay-gap-exposed-as-women-earn-11-1-less-than-men",
    euArmy: "https://www.euronews.com/my-europe/2025/07/02/which-european-nations-require-women-to-do-military-service",
    euAb: "https://reproductiverights.org/resources/fact-sheet-europe-abortion-laws-2026/",
    us: "https://nationalwomenshistoryalliance.org/resources/womens-rights-movement/detailed-timeline/",
    usHist: "https://www.history.com/articles/womens-history-us-timeline",
    usLaw: "https://history.house.gov/Exhibitions-and-Publications/WIC/Historical-Data/Constitutional-Amendments-and-Major-Legislation/",
    usBank: "https://prologue.blogs.archives.gov/2023/03/22/on-the-basis-of-sex-equal-credit-opportunities/",
    usAb: "https://www.kff.org/womens-health-policy/abortion-in-the-u-s-dashboard/",
    usPay: "https://usafacts.org/answers/what-is-the-gender-pay-gap-in-the-us/country/united-states/",
    usCong: "https://heroines.us/equality-news/women-in-congress-2026-count/",
    usCong27: "https://gsmglobalnews.com/article/d20261222-audit-womcong1.html",
    usDraft: "https://www.yahoo.com/news/politics/articles/u-military-prepares-automatic-draft-195000454.html",
    usLeave: "https://www.everycrsreport.com/reports/R44835.html",
    tr: "https://en.wikipedia.org/wiki/Timeline_of_women%27s_legal_rights_(other_than_voting)_in_the_20th_century",
    cedaw: "https://legal.un.org/avl/ha/cedaw/cedaw.html",
    saudi: "https://www.dawn.com/news/1415805",
    afg: "https://www.unesco.org/en/articles/five-years-unesco-calls-full-restoration-right-education-afghan-girls-and-women",
    wb: "https://www.worldbank.org/en/news/press-release/2026/02/24/women-s-economic-opportunity-laws-only-half-enforced-globally",
    ipu: "https://www.ipu.org/news/press-releases/2026-03/womens-representation-in-parliament-sees-sluggish-gains",
    atLaw: "https://ius.bg.ac.rs/wp-content/uploads/2021/09/Mundsperger-Marie-Therese-Womens-suffrage-in-the-Austrian-monarchy-1848-1918.pdf",
    atUni: "https://geschichte.univie.ac.at/en/node/31374",
    ukProp: "https://en.wikipedia.org/wiki/Married_Women%27s_Property_Act_1882",
    deCode: "https://hist259.web.unc.edu/german-civil-code-burgerliches-gesetzbuch-bgb-1900/",
    deUni: "https://germanhistorydocs.org/wilhelmine-germany-and-the-first-world-war-1890-1918/female-university-students-1908",
    deParty: "https://www.bpb.de/geschichte/deutsche-geschichte/frauenwahlrecht/278831/die-parteien-und-das-frauenwahlrecht-im-kaiserreich",
    deRape: "https://feminist.org/news/german-law-criminalizes-marital-rape/",
    ottLaw: "https://en.wikipedia.org/wiki/Family_law_in_the_Ottoman_Empire",
    ottW: "https://en.wikipedia.org/wiki/Women_in_the_Ottoman_Empire",
    trW: "https://en.wikipedia.org/wiki/Women_in_Turkey",
    trWork: "https://www.refworld.org/node/29048",
    cnMar: "https://en.wikipedia.org/wiki/New_Marriage_Law",
    cnW: "https://en.wikipedia.org/wiki/Women_in_China",
    cnViol: "https://asiapacific.unwomen.org/en/news-and-events/stories/2016/03/family-violence-law-takes-a-historical-step-forward-for-women",
    cnPens: "https://www.hlc.com/en/publications/statutory-retirement-age-reform-in-china",
    ddr50: "https://www.bpb.de/geschichte/zeitgeschichte/deutschland-chronik/131423/27-september-1950",
    ddrAb: "https://www.rosalux.de/news/id/52742/das-abtreibungsrecht-in-der-ddr",
    pl: "https://en.wikipedia.org/wiki/Abortion_in_Poland",
    inW: "https://en.wikipedia.org/wiki/Women_in_India",
    inSeats: "https://www.drishtijudiciary.com/current-affairs/womens-reservation-law-brought-into-force",
    br: "https://en.wikipedia.org/wiki/Women%27s_rights_in_Brazil",
    parl: "https://numbersatlas.com/politics/women-in-parliament-by-country/",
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
  // То же для других стран: [год, край, вид, что изменилось, источник]; край: eu — Франция и Европа, us — США, world — остальной мир.
  // Название страны с двоеточием в начале текста важно: по нему событие попадает в сравнение по эпохам
  const ABROAD = [
    [1804, "eu", "-", "Франция: по Кодексу Наполеона замужняя женщина бесправна, как несовершеннолетняя, и должна слушаться мужа", [S.frBank, S.frIcp]],
    [1861, "eu", "+", "Франция: Жюли Добье первой из женщин сдала экзамен на бакалавра", S.frEdu],
    [1869, "us", "+", "Территория Вайоминг первой в США дала женщинам право голоса", S.usHist],
    [1881, "eu", "+", "Франция: открываются государственные лицеи для девочек, женщина может завести сберкнижку без разрешения мужа", [S.frEdu, S.frBank]],
    [1893, "world", "+", "Новая Зеландия первой в мире дала женщинам право голоса на выборах в парламент", S.vote],
    [1907, "eu", "+", "Франция: замужняя женщина сама распоряжается своей зарплатой", S.frBank],
    [1908, "us", "=", "Верховный суд разрешил ограничивать рабочий день женщин десятью часами", S.us],
    [1913, "eu", "+", "Женщины Норвегии получили право голоса", S.vote],
    [1918, "eu", "+", "Германия: женщины получили право голоса", S.vote],
    [1918, "eu", "+", "Великобритания: право голоса получили женщины старше 30 лет, и то не все", S.vote],
    [1920, "us", "+", "Женщины получили право голоса по всей стране. Чернокожих женщин защитили на деле только в 1965 году", [S.usLaw, S.vote]],
    [1924, "eu", "+", "Франция: у девочек и мальчиков одинаковая программа, девочки готовятся к тому же экзамену на бакалавра", S.frEdu],
    [1926, "world", "+", "Турция: женщины получили равные права в наследстве, браке и разводе", S.tr],
    [1928, "eu", "+", "Великобритания: женщины голосуют наравне с мужчинами", S.vote],
    [1938, "eu", "+", "Франция: отменена обязанность жены слушаться мужа, она может сама подписывать договоры", S.frIcp],
    [1944, "eu", "+", "Франция: женщины получили право голоса", S.fr],
    [1958, "eu", "+", "ФРГ: муж больше не решает всё за жену. Работать она может, если это не мешает семье", S.de],
    [1963, "us", "+", "Запрещено платить женщине меньше за ту же работу", S.usLaw],
    [1964, "us", "+", "Запрещено отказывать в работе из-за пола", S.usLaw],
    [1965, "eu", "+", "Франция: жена может работать и открыть счёт в банке без разрешения мужа", [S.fr, S.frBank]],
    [1965, "us", "+", "Супругам разрешили противозачаточные средства по всей стране", S.us],
    [1967, "eu", "+", "Франция: разрешены противозачаточные средства", S.fr],
    [1970, "eu", "+", "Франция: вместо «отцовской власти» над детьми — общая власть обоих родителей", S.fr],
    [1970, "eu", "+", "Великобритания: принят закон о равной оплате, он заработал в 1975 году", S.uk],
    [1971, "eu", "+", "Женщины Швейцарии получили право голоса на общенациональных выборах", S.ch],
    [1972, "us", "+", "Запрещено неравенство полов в школах и вузах, которые получают деньги государства", S.usLaw],
    [1973, "us", "+", "Верховный суд разрешил аборт по всей стране", S.us],
    [1974, "us", "+", "Банкам запрещено отказывать женщине в кредите из-за пола. Раньше часто требовали поручителя-мужчину", S.usBank],
    [1974, "eu", "+", "Швеция первой в мире ввела оплачиваемый отпуск по уходу за ребёнком и для матери, и для отца", S.se],
    [1975, "eu", "+", "Франция: разрешён аборт", S.fr],
    [1975, "eu", "+", "Испания: жене больше не нужно разрешение мужа, чтобы работать", S.es],
    [1975, "us", "+", "Штатам запретили не допускать женщин в присяжные", S.us],
    [1977, "eu", "+", "ФРГ: жена может работать без всяких оговорок", S.de],
    [1979, "world", "+", "ООН приняла конвенцию о ликвидации дискриминации женщин", S.cedaw],
    [1980, "eu", "+", "Исландия: Вигдис Финнбогадоттир — первая в мире женщина, избранная президентом на всеобщих выборах", S.is],
    [1981, "us", "=", "Верховный суд решил, что не призывать женщин законно. В нём самом появилась первая женщина-судья", S.us],
    [1988, "eu", "+", "Швейцария: вступил в силу закон о равенстве супругов в браке", S.ch],
    [1991, "eu", "+", "Последний швейцарский кантон допустил женщин к местным выборам", S.ch],
    [1993, "us", "+", "Работникам крупных фирм дали до 12 недель отпуска по семейным причинам, но без оплаты", S.usLaw],
    [1994, "us", "+", "Принят закон о защите женщин от насилия", S.usLaw],
    [2000, "eu", "+", "Франция: закон о равном доступе женщин и мужчин к выборным должностям", S.fr],
    [2013, "us", "+", "Военные сняли запрет на участие женщин в боевых частях", S.usHist],
    [2015, "world", "+", "Женщины Саудовской Аравии впервые голосуют, на местных выборах", S.vote],
    [2016, "eu", "=", "Норвегия начала призывать в армию и женщин", S.euArmy],
    [2018, "world", "+", "Саудовская Аравия последней в мире разрешила женщинам водить машину", S.saudi],
    [2021, "eu", "+", "Франция: отпуск отца после рождения ребёнка вырос с 14 до 28 дней", S.frDad],
    [2021, "us", "+", "Камала Харрис — первая женщина на посту вице-президента", S.usHist],
    [2021, "world", "-", "Афганистан: девочкам закрыли учёбу после начальной школы", S.afg],
    [2022, "us", "-", "Верховный суд отменил право на аборт по всей стране, теперь решает каждый штат", S.usHist],
    [2024, "eu", "+", "Франция: свобода прервать беременность записана в Конституцию", S.fr],
    [2025, "eu", "+", "Франция: секс без согласия прямо назван в законе насилием", S.fr],
    [2025, "eu", "=", "Дания: женщин призывают в армию наравне с мужчинами", S.euArmy],
    // государства, похожие на Российскую империю, СССР и нынешнюю Россию
    [1867, "eu", "-", "Австро-Венгрия: женщинам запрещено состоять в политических союзах. Запрет отменили только в 1918 году", S.atLaw],
    [1869, "world", "+", "Османская империя: начальная школа стала обязательной, открывается много школ для девочек", S.ottW],
    [1882, "eu", "+", "Великобритания: замужней женщине разрешили самой владеть имуществом, покупать и продавать его", S.ukProp],
    [1897, "eu", "+", "Австро-Венгрия: женщин допустили в Венский университет, а в 1900 году и на его медицинский факультет", S.atUni],
    [1900, "eu", "-", "Германия: по новому Гражданскому кодексу последнее слово в семье за мужем", [S.deCode, S.de]],
    [1900, "eu", "+", "Германия: в Бадене женщины впервые стали полноправными студентками, к 1909 году их приняли во всех землях", S.deUni],
    [1907, "eu", "-", "Австро-Венгрия: в австрийской части голосовать разрешили всем мужчинам, но не женщинам", S.atLaw],
    [1908, "eu", "+", "Германия: женщинам разрешили вступать в политические партии", S.deParty],
    [1917, "world", "+", "Османская империя: жена может развестись, если муж пропал или бросил её без средств", S.ottLaw],
    [1930, "world", "+", "Турция: женщины голосуют на местных выборах", S.trW],
    [1932, "world", "+", "Бразилия: женщины получили право голоса", S.br],
    [1934, "world", "+", "Турция: женщины голосуют на всех выборах и могут избираться в парламент", S.trW],
    [1950, "world", "+", "Китай: запрещены браки по принуждению и наложницы, женщина может развестись и владеть землёй", S.cnMar],
    [1950, "eu", "+", "ГДР: муж и жена по закону решают семейные дела на равных", S.ddr50],
    [1950, "eu", "-", "ГДР: аборты снова запрещены, кроме особых случаев", S.ddrAb],
    [1956, "eu", "+", "Польша: аборт разрешён женщинам в трудных жизненных условиях", S.pl],
    [1962, "world", "+", "Бразилия: замужняя женщина может владеть собственным имуществом", S.br],
    [1972, "eu", "+", "ГДР: аборт разрешён по желанию женщины в первые три месяца", S.ddrAb],
    [1979, "world", "-", "Китай: семьям разрешают иметь только одного ребёнка", S.cnW],
    [1992, "world", "+", "Турция: жене больше не нужно разрешение мужа, чтобы работать", S.trWork],
    [1993, "eu", "-", "Польша: аборт запрещён почти во всех случаях", S.pl],
    [1997, "eu", "+", "Германия: изнасилование в браке стало преступлением", S.deRape],
    [2002, "world", "+", "Турция: муж и жена уравнены в правах на имущество, в браке и при разводе", S.trW],
    [2005, "world", "+", "Индия: дочери в индуистских семьях наследуют имущество наравне с сыновьями", S.inW],
    [2006, "world", "+", "Бразилия: домашнее насилие внесли в уголовный закон, наказания утроили", S.br],
    [2016, "world", "+", "Китай: вступил в силу закон против домашнего насилия", S.cnViol],
    [2021, "world", "-", "Турция: страна вышла из Стамбульской конвенции о защите женщин от насилия", S.trW],
    [2025, "world", "=", "Китай: пенсионный возраст начали повышать, женщинам до 55 или 58 лет, мужчинам до 63", S.cnPens],
    [2026, "world", "=", "Индия: вступил в силу закон о трети мест для женщин в парламенте, но к выборам его пока не применяют", S.inSeats],
  ];
  const AREA = { ru: "Россия", eu: "Европа", us: "США", world: "Мир" };
  // Array.prototype.sort сохраняет порядок равных, поэтому внутри года первой идёт Россия
  const ALL = [...EVENTS.map(([y, k, t, u]) => [y, "ru", k, t, u]), ...ABROAD].sort((a, b) => a[0] - b[0]);
  // Сравнение: [что, Россия, Франция, США, мир]; у каждой ячейки текст, источник и, если нужно, своя подпись
  const COMPARE = [
    ["Женщины голосуют наравне с мужчинами", ["с 1917", S.kap], ["с 1944", S.fr], ["с 1920", S.usLaw], ["первой была Новая Зеландия, 1893", S.vote]],
    ["Женщины в парламенте", ["17,8%", S.duma], ["36%", S.frParl], ["28%", S.usCong], ["27,5%", S.ipu]],
    ["Женщины зарабатывают меньше на", ["33,7%", S.pay], ["14%", S.frPay], ["16%", S.usPay], ["11,1%", S.euPay, "Евросоюз"]],
  ];
  // Эпохи нашей страны и похожие на неё в то время государства, последний год входит в эпоху.
  // peers: названия — как в начале текста событий; США там без названия, их узнаём по краю us
  const EPOCHS = [
    { to: 1917, name: "Российская империя", span: "до 1917 года", why: "Большие империи того времени", peers: ["Германия", "Австро-Венгрия", "Османская империя", "Великобритания"] },
    { to: 1991, name: "Советская Россия и СССР", span: "1918–1991", why: "Вторая сверхдержава и другие социалистические страны", peers: ["США", "ГДР", "Польша", "Китай"] },
    { to: 9999, name: "Россия", span: "с 1992 года", why: "Большие страны наших дней", peers: ["США", "Германия", "Китай", "Турция", "Индия", "Бразилия"],
      seats: [["Россия", "17,8%", S.duma], ["США", "28%", S.usCong], ["Германия", "32,4%", S.parl], ["Китай", "26,5%", S.parl], ["Турция", "20,1%", S.trW], ["Бразилия", "18,1%", S.parl], ["Индия", "13,8%", S.parl]] },
  ];
  // «Турция: женщины…» → ["Турция", "Женщины…"]
  const splitCountry = (a, t) => {
    if (a === "ru") return ["Россия", t]; if (a === "us") return ["США", t];
    const m = t.match(/^([А-ЯЁ][^:.,]{2,24}): (.)/); return m ? [m[1], m[2].toUpperCase() + t.slice(m[0].length)] : ["", t];
  };
  const isFrance = (x) => { if (/франц/i.test(x.n)) return true; const g = window.FT.parseGeo(x.g); return !!g && g[0] > 42.4 && g[0] < 51 && g[1] > -5 && g[1] < 7.4 && !/испан|бельг|швейц|люксемб|герман/i.test(x.n); };
  const TODAY_RU = [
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
  const TODAY = {
    ru: TODAY_RU,
    eu: [
      ["Франция", [
        ["Зарплата на 14% ниже при полном рабочем дне", "С учётом неполной занятости разница 22%. Частные компании, 2024 год.", S.frPay],
        ["36% мест в Национальном собрании", "208 женщин избраны в 2024 году. В 2017 году было 38,8%.", S.frParl],
        ["28 дней отпуска для отца", "Столько положено после рождения ребёнка, из них 7 дней обязательны.", S.frDad],
      ]],
      ["Европа", [
        ["Зарплата на 11,1% ниже", "В среднем по Евросоюзу, оплата за час. Данные Евростата, опубликованные в июне 2026 года.", S.euPay],
        ["Аборт почти запрещён в пяти странах", "Это Андорра, Лихтенштейн, Мальта, Монако и Польша. В 43 странах из 49 он доступен по желанию женщины.", S.euAb],
        ["Призыв", "Женщин призывают Норвегия, Швеция и Дания. В Финляндии, Греции и на Кипре служить обязаны только мужчины.", S.euArmy],
      ]],
    ],
    us: [
      ["Где женщинам труднее", [
        ["Аборт запрещён в 13 штатах", "По данным на 16 ноября 2026 года.", S.usAb],
        ["Нет общего закона об оплачиваемом отпуске по уходу за ребёнком", "Он есть только в части штатов, по всей стране гарантирован лишь неоплачиваемый.", [S.usLeave, S.usLaw]],
        ["84 цента на каждый доллар мужчины", "Заработок при полной занятости, третий квартал 2026 года.", S.usPay],
        ["28% мест в Конгрессе", "150 женщин из 535 на начало 2025 года. С января 2027 года их будет 162, это рекорд.", [S.usCong, S.usCong27]],
      ]],
      ["Что по-другому у мужчин", [
        ["Воинский учёт", "На случай призыва на учёт ставят только мужчин от 18 до 25 лет.", S.usDraft],
      ]],
    ],
    world: [
      ["В среднем по миру", [
        ["Почти полное равенство в законах есть лишь у 4% женщин", "В остальных странах закон в чём-то ограничивает женщин. В среднем у них около двух третей прав мужчин.", S.wb],
        ["27,5% мест в парламентах", "Данные на 1 января 2026 года.", S.ipu],
        ["Афганистан", "Единственная страна, где девочкам запрещено учиться после начальной школы. Без учёбы остались около 2,4 миллиона.", S.afg],
      ]],
    ],
  };
  const NOWT = { all: "Сегодня: сравнение", ru: "Сегодня в России", eu: "Сегодня во Франции и Европе", us: "Сегодня в США", world: "Сегодня в мире" };
  const PASTT = { all: "Как менялось в России, Европе, США и мире", ru: "Как менялось: Российская империя, СССР, Россия", eu: "Как менялось во Франции и Европе", us: "Как менялось в США", world: "Как менялось в других странах" };
  const KIND = { "+": ["up", "Шаг к равенству"], "-": ["down", "Шаг назад или запрет"], "=": ["diff", "Разные правила или спор о них"] };
  const byYear = new Map();
  for (const [y, k, t] of EVENTS) byYear.set(y, [...(byYear.get(y) || []), { cls: KIND[k][0], text: t }]);

  // life: { name, gender, b, e, approx, places } — годы жизни и места выбранного человека (places — из placesOf), или null, если годы неизвестны
  function open(life) {
    const { el } = window.FT;
    let d = document.getElementById("rightsdlg");
    if (!d) { d = el("dialog", { id: "rightsdlg", class: "wide", "aria-labelledby": "rights-title" }); document.body.append(d); }
    const src = (u) => [].concat(u).flatMap((x, i) => [i ? " " : null, el("a", { class: "rt-src", href: x, target: "_blank", rel: "noopener" }, i ? String(i + 1) : "источник")]);
    const lived = (y) => !!life && y >= life.b && y <= life.e;
    let area = "epoch", side = "home", all = !ALL.some(([y]) => lived(y));
    const hasLife = !all;
    const pick = (label, on, go) => el("button", { type: "button", "aria-pressed": String(on), onclick: go }, label);
    const areas = el("div", { class: "rt-tabs", role: "group", "aria-label": "Страна" }), now = el("section", { class: "rt-now" }), past = el("section", {});
    const compare = () => [
      el("div", { class: "rt-cmp" }, COMPARE.map(([h, ...cells]) => el("div", { class: "rt-cmp-row" }, el("h4", { text: h }),
        el("dl", {}, cells.map(([t, u, name], i) => el("div", {}, el("dt", { text: name || ["Россия", "Франция", "США", "Мир"][i] }), el("dd", {}, t + " ", src(u)))))))),
      el("p", { class: "hint", text: "Зарплаты в странах считают по-разному, поэтому сравнение примерное. Что ограничено женщинам и мужчинам в каждой стране, смотрите по кнопкам выше." })];
    const row = (y, k, t, u, badge) => {
      const age = lived(y) ? y - life.b : null;
      return el("div", { class: "rt-row " + KIND[k][0] },
        el("div", { class: "rt-y" }, el("b", { text: String(y) }), age == null ? null : el("small", { text: age ? (life.approx ? "≈ " : "") + age + " " + window.FT.plural(age, "год", "года", "лет") : "год рождения" })),
        el("span", { class: "rt-dot", role: "img", "aria-label": KIND[k][1], title: KIND[k][1] }),
        el("p", {}, badge, t + " ", src(u)));
    };
    // места с понятными границами: год начала и конца; у записи без конца, за которой есть следующая, считаем только год начала
    const places = (life && life.places || []).map((x, i, a) => {
      const f = +window.FT.year(x.f) || 0, t = +window.FT.year(x.t) || 0;
      return { n: x.n.replace(/\s*\(.*$/, ""), fr: isFrance(x), f: f || (life ? life.b : 0), t: t || (f && i < a.length - 1 ? f : life.e) };
    });
    const inFrance = (y) => places.some((x) => x.fr && y >= x.f && y <= x.t);
    const lives = !life ? "" : life.alive ? "живёт" : life.gender === "f" ? "жила" : life.gender === "m" ? "жил" : "живёт или жил(а)";
    // две колонки на каждую эпоху: что было там, где жил человек, и что в это время в похожих странах
    const epochs = () => EPOCHS.map((ep, i) => {
      const from = i ? EPOCHS[i - 1].to + 1 : 0, inEp = (y) => y >= from && y <= ep.to && (all || lived(y));
      if (!all && (life.b > ep.to || life.e < from)) return null;
      const home = [], away = [];
      for (const [y, a, k, t, u] of ALL) {
        if (!inEp(y)) continue;
        const [c, text] = splitCountry(a, t), fr = !all && inFrance(y);
        if (c === (fr ? "Франция" : "Россия")) home.push(row(y, k, text, u, fr ? el("span", { class: "rt-area eu", text: c }) : null));
        else if (ep.peers.includes(c)) away.push(row(y, k, text, u, el("span", { class: "rt-area " + a, text: c })));
      }
      const where = all ? [] : [...new Set(places.filter((x) => x.n && x.f <= ep.to && x.t >= from).map((x) => x.n))];
      const none = (t) => el("p", { class: "hint", text: t });
      return el("section", { class: "rt-epoch" }, el("h3", {}, ep.name + " ", el("small", { text: ep.span })),
        el("div", { class: "rt-two" },
          el("div", {}, el("h4", { text: all ? "В нашей стране" : "Там, где " + lives + " " + life.name }), where.length ? el("p", { class: "hint", text: where.join("; ") }) : none(all ? "Законы для всей страны" : "Законы страны, где " + (life.alive ? "проходит жизнь" : life.gender === "f" ? "она жила" : life.gender === "m" ? "он жил" : "прошла жизнь")),
            el("div", { class: "rt-list" }, home.length ? home : none("За эти годы перемен в списке нет."))),
          el("div", {}, el("h4", { text: "В это время в похожих странах" }), none(ep.why + ": " + ep.peers.join(", ")),
            el("div", { class: "rt-list" }, away.length ? away : none("За эти годы перемен в списке нет.")))),
        ep.seats ? el("div", { class: "rt-cmp-row rt-seats" }, el("h4", { text: "Сколько женщин в парламенте в последние годы" }), el("dl", {}, ep.seats.map(([c, t, u]) => el("div", {}, el("dt", { text: c }), el("dd", {}, t + " ", src(u)))))) : null);
    }).filter(Boolean);
    const lifeTabs = () => hasLife ? el("div", { class: "rt-tabs", role: "group", "aria-label": "Годы" }, pick("При жизни: " + life.name, !all, () => { all = false; draw(); }), pick("Все годы", all, () => { all = true; draw(); })) : "";
    const key = () => el("div", { class: "rt-key" }, Object.values(KIND).map(([c, t]) => el("span", { class: c }, el("i", { class: "rt-dot" }), t)));
    const draw = () => {
      areas.replaceChildren(...[["epoch", "Дома и в мире"], ["all", "Сравнить"], ["ru", "Россия"], ["eu", "Франция и Европа"], ["us", "США"], ["world", "Весь мир"]].map(([k, t]) => pick(t, area === k, () => { area = k; draw(); areas.querySelector('[aria-pressed="true"]').focus(); })));
      now.hidden = area === "epoch"; d.classList.toggle("rt-wide", area === "epoch");
      if (area === "epoch") {
        // на телефоне колонки не помещаются рядом: показываем одну, переключатель остаётся наверху при прокрутке
        const flip = (v) => () => { side = v; draw(); d.querySelector(".rt-side [aria-pressed=true]").focus({ preventScroll: true }); };
        past.dataset.side = side;
        past.replaceChildren(lifeTabs(), key(), el("div", { class: "rt-tabs rt-side", role: "group", "aria-label": "Что показать" }, pick("Дома", side === "home", flip("home")), pick("В похожих странах", side === "away", flip("away"))), ...epochs());
        return;
      }
      now.replaceChildren(el("h3", { text: NOWT[area] }),
        ...(area === "all" ? compare() : TODAY[area].map(([h, items]) => el("div", { class: "rt-group" }, el("h4", { text: h }), el("ul", {}, items.map(([b, t, u]) => el("li", {}, el("b", { text: b + ". " }), t + " ", src(u))))))),
        el("p", { class: "hint", text: "Сведения проверены " + CHECKED + "." }));
      const rows = ALL.filter(([y, a]) => (area === "all" || a === area) && (all || lived(y)));
      past.replaceChildren(el("h3", { text: PASTT[area] }),
        lifeTabs(), key(),
        el("div", { class: "rt-list" }, rows.length ? rows.map(([y, a, k, t, u]) => row(y, k, t, u, area === "all" ? el("span", { class: "rt-area " + a, text: AREA[a] }) : null)) : el("p", { class: "hint", text: "В эти годы здесь событий нет. Нажмите «Все годы»." })));
    };
    draw();
    d.replaceChildren(el("form", { method: "dialog", class: "stack" },
      el("h2", { id: "rights-title", text: "Права мужчин и женщин" }), areas, now, past,
      el("div", { class: "formfoot" }, el("span", {}), el("div", { class: "actions" }, el("button", { type: "submit" }, "Закрыть")))));
    d.showModal(); d.scrollTop = 0;
  }
  return { byYear, open };
})();
