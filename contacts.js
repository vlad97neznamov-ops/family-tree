// Способы связи: телефон, почта, мессенджеры и соцсети.
// Хранятся в поле socials, по одному на строку: ссылка целиком («https://vk.com/ivan») или «Телефон: +7 900 123-45-67».
// Подпись перед телефоном нужна и для таблицы: голый «+79001234567» она превращает в число и теряет плюс.
// Поле видно только вошедшим с кодом: гостям его не отдаёт сервер (listAll_ в Code.gs).
// Контуры значков соцсетей — Simple Icons (CC0), телефон, почта, MAX и ссылка нарисованы здесь.
(() => {
  "use strict";
  const T = {
    phone: { name: "Телефон", hint: "+7 900 123-45-67", color: "#2f9e5b", re: /^(телефон|тел|моб(ильный)?|phone|tel)$/i,
      d: "M6.6 10.8a15.2 15.2 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z" },
    email: { name: "Почта", hint: "imya@mail.ru", color: "#3478c6", re: /^(почта|e-?mail|эл\.? ?почта|mail)$/i,
      d: "M4 4.5h16a2 2 0 0 1 2 2v.4l-10 6.2L2 6.9v-.4a2 2 0 0 1 2-2zM2 9.2l9.5 5.9a1 1 0 0 0 1 0L22 9.2v8.3a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z" },
    whatsapp: { name: "WhatsApp", hint: "+7 900 123-45-67", color: "#1fa855", re: /^(whats ?app|ватсап|вацап|вотсап)$/i, host: /(^|\.)(wa\.me|whatsapp\.com)$/i, d: "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" },
    telegram: { name: "Телеграм", hint: "@имя или номер телефона", color: "#2496d6", re: /^(телеграмм?|telegram|тг|tg)$/i, host: /(^|\.)(t\.me|telegram\.(me|org))$/i, d: "M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" },
    max: { name: "MAX", hint: "номер телефона или ссылка на профиль", color: "#6a4df0", re: /^(max|макс)$/i, host: /(^|\.)max\.ru$/i, d: "M12 2.5a9.5 9.5 0 1 1-4.7 17.8c-1.2.9-2.7 1.4-4.5 1.4.7-1.6.6-3.2.1-4.9A9.5 9.5 0 0 1 12 2.5zm0 4.9a4.6 4.6 0 1 0 0 9.2 4.6 4.6 0 0 0 0-9.2z" },
    viber: { name: "Viber", hint: "+7 900 123-45-67", color: "#7360f2", re: /^(viber|вайбер)$/i, d: "M11.4 0C9.473.028 5.333.344 3.02 2.467 1.302 4.187.696 6.7.633 9.817.57 12.933.488 18.776 6.12 20.36h.003l-.004 2.416s-.037.977.61 1.177c.777.242 1.234-.5 1.98-1.302.407-.44.972-1.084 1.397-1.58 3.85.326 6.812-.416 7.15-.525.776-.252 5.176-.816 5.892-6.657.74-6.02-.36-9.83-2.34-11.546-.596-.55-3.006-2.3-8.375-2.323 0 0-.395-.025-1.037-.017zm.058 1.693c.545-.004.88.017.88.017 4.542.02 6.717 1.388 7.222 1.846 1.675 1.435 2.53 4.868 1.906 9.897v.002c-.604 4.878-4.174 5.184-4.832 5.395-.28.09-2.882.737-6.153.524 0 0-2.436 2.94-3.197 3.704-.12.12-.26.167-.352.144-.13-.033-.166-.188-.165-.414l.02-4.018c-4.762-1.32-4.485-6.292-4.43-8.895.054-2.604.543-4.738 1.996-6.173 1.96-1.773 5.474-2.018 7.11-2.03zm.38 2.602c-.167 0-.303.135-.304.302 0 .167.133.303.3.305 1.624.01 2.946.537 4.028 1.592 1.073 1.046 1.62 2.468 1.633 4.334.002.167.14.3.307.3.166-.002.3-.138.3-.304-.014-1.984-.618-3.596-1.816-4.764-1.19-1.16-2.692-1.753-4.447-1.765zm-3.96.695c-.19-.032-.4.005-.616.117l-.01.002c-.43.247-.816.562-1.146.932-.002.004-.006.004-.008.008-.267.323-.42.638-.46.948-.008.046-.01.093-.007.14 0 .136.022.27.065.4l.013.01c.135.48.473 1.276 1.205 2.604.42.768.903 1.5 1.446 2.186.27.344.56.673.87.984l.132.132c.31.308.64.6.984.87.686.543 1.418 1.027 2.186 1.447 1.328.733 2.126 1.07 2.604 1.206l.01.014c.13.042.265.064.402.063.046.002.092 0 .138-.008.31-.036.627-.19.948-.46.004 0 .003-.002.008-.005.37-.33.683-.72.93-1.148l.003-.01c.225-.432.15-.842-.18-1.12-.004 0-.698-.58-1.037-.83-.36-.255-.73-.492-1.113-.71-.51-.285-1.032-.106-1.248.174l-.447.564c-.23.283-.657.246-.657.246-3.12-.796-3.955-3.955-3.955-3.955s-.037-.426.248-.656l.563-.448c.277-.215.456-.737.17-1.248-.217-.383-.454-.756-.71-1.115-.25-.34-.826-1.033-.83-1.035-.137-.165-.31-.265-.502-.297zm4.49.88c-.158.002-.29.124-.3.282-.01.167.115.312.282.324 1.16.085 2.017.466 2.645 1.15.63.688.93 1.524.906 2.57-.002.168.13.306.3.31.166.003.305-.13.31-.297.025-1.175-.334-2.193-1.067-2.994-.74-.81-1.777-1.253-3.05-1.346h-.024zm.463 1.63c-.16.002-.29.127-.3.287-.008.167.12.31.288.32.523.028.875.175 1.113.422.24.245.388.62.416 1.164.01.167.15.295.318.287.167-.008.295-.15.287-.317-.03-.644-.215-1.178-.58-1.557-.367-.378-.893-.574-1.52-.607h-.018z" },
    vk: { name: "ВКонтакте", hint: "ссылка на страницу", color: "#0077ff", re: /^(вконтакте|вк|vk)$/i, host: /(^|\.)(vk\.com|vk\.ru|vkontakte\.ru)$/i, d: "m9.489.004.729-.003h3.564l.73.003.914.01.433.007.418.011.403.014.388.016.374.021.36.025.345.03.333.033c1.74.196 2.933.616 3.833 1.516.9.9 1.32 2.092 1.516 3.833l.034.333.029.346.025.36.02.373.025.588.012.41.013.644.009.915.004.98-.001 3.313-.003.73-.01.914-.007.433-.011.418-.014.403-.016.388-.021.374-.025.36-.03.345-.033.333c-.196 1.74-.616 2.933-1.516 3.833-.9.9-2.092 1.32-3.833 1.516l-.333.034-.346.029-.36.025-.373.02-.588.025-.41.012-.644.013-.915.009-.98.004-3.313-.001-.73-.003-.914-.01-.433-.007-.418-.011-.403-.014-.388-.016-.374-.021-.36-.025-.345-.03-.333-.033c-1.74-.196-2.933-.616-3.833-1.516-.9-.9-1.32-2.092-1.516-3.833l-.034-.333-.029-.346-.025-.36-.02-.373-.025-.588-.012-.41-.013-.644-.009-.915-.004-.98.001-3.313.003-.73.01-.914.007-.433.011-.418.014-.403.016-.388.021-.374.025-.36.03-.345.033-.333c.196-1.74.616-2.933 1.516-3.833.9-.9 2.092-1.32 3.833-1.516l.333-.034.346-.029.36-.025.373-.02.588-.025.41-.012.644-.013.915-.009ZM6.79 7.3H4.05c.13 6.24 3.25 9.99 8.72 9.99h.31v-3.57c2.01.2 3.53 1.67 4.14 3.57h2.84c-.78-2.84-2.83-4.41-4.11-5.01 1.28-.74 3.08-2.54 3.51-4.98h-2.58c-.56 1.98-2.22 3.78-3.8 3.95V7.3H10.5v6.92c-1.6-.4-3.62-2.34-3.71-6.92Z" },
    ok: { name: "Одноклассники", hint: "ссылка на страницу", color: "#ee7808", re: /^(одноклассники|ок|ok)$/i, host: /(^|\.)(ok\.ru|odnoklassniki\.ru)$/i, d: "M12 0a6.2 6.2 0 0 0-6.194 6.195 6.2 6.2 0 0 0 6.195 6.192 6.2 6.2 0 0 0 6.193-6.192A6.2 6.2 0 0 0 12.001 0zm0 3.63a2.567 2.567 0 0 1 2.565 2.565 2.568 2.568 0 0 1-2.564 2.564 2.568 2.568 0 0 1-2.565-2.564 2.567 2.567 0 0 1 2.565-2.564zM6.807 12.6a1.814 1.814 0 0 0-.91 3.35 11.611 11.611 0 0 0 3.597 1.49l-3.462 3.463a1.815 1.815 0 0 0 2.567 2.566L12 20.066l3.405 3.403a1.813 1.813 0 0 0 2.564 0c.71-.709.71-1.858 0-2.566l-3.462-3.462a11.593 11.593 0 0 0 3.596-1.49 1.814 1.814 0 1 0-1.932-3.073 7.867 7.867 0 0 1-8.34 0c-.318-.2-.674-.29-1.024-.278z" },
    instagram: { name: "Инстаграм", hint: "@имя или ссылка", color: "#d6306f", re: /^(инстаграмм?|instagram|инста)$/i, host: /(^|\.)instagram\.com$/i, d: "M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077" },
    facebook: { name: "Фейсбук", hint: "ссылка на страницу", color: "#1877f2", re: /^(фейсбук|facebook)$/i, host: /(^|\.)(facebook\.com|fb\.com)$/i, d: "M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z" },
    youtube: { name: "YouTube", hint: "ссылка на канал", color: "#e62117", re: /^(youtube|ютуб)$/i, host: /(^|\.)(youtube\.com|youtu\.be)$/i, d: "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" },
    tiktok: { name: "TikTok", hint: "ссылка на страницу", color: "#1d1d1f", re: /^(tiktok|тикток)$/i, host: /(^|\.)tiktok\.com$/i, d: "M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" },
    x: { name: "X", hint: "ссылка на страницу", color: "#1d1d1f", re: /^(x|twitter|твиттер)$/i, host: /(^|\.)(x\.com|twitter\.com)$/i, d: "M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z" },
    link: { name: "Другое", hint: "ссылка или как связаться", color: "#6e6e73", re: /^(ссылка|сайт|другое)$/i,
      d: "M3.9 12a3.1 3.1 0 0 1 3.1-3.1h4V7H7a5 5 0 0 0 0 10h4v-1.9H7A3.1 3.1 0 0 1 3.9 12zM8 13h8v-2H8zm9-6h-4v1.9h4a3.1 3.1 0 0 1 0 6.2h-4V17h4a5 5 0 0 0 0-10z" },
  };
  const MAIL = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"'.]{2,}$/;
  const PHONE = /^(\+?\(?\d[\d\s().\u2010-\u2015-]*\d)(.*)$/;
  const digits = (s) => s.replace(/\D/g, "");

  // Номер для ссылки: 8 900… и 900… — российские, 00… — международные. Без кода страны международным не считаем.
  function intl(s) {
    const d = digits(s);
    if (/^\s*\+/.test(s)) return "+" + d;
    if (/^00\d{9}/.test(d)) return "+" + d.slice(2);
    if (/^[78]\d{10}$/.test(d)) return "+7" + d.slice(1);
    if (/^9\d{9}$/.test(d)) return "+7" + d;
    return "";
  }
  const pretty = (n) => n.replace(/^\+7(\d{3})(\d{3})(\d\d)(\d\d)$/, "+7 $1 $2-$3-$4").replace(/^\+33(\d)(\d\d)(\d\d)(\d\d)(\d\d)$/, "+33 $1 $2 $3 $4 $5");
  // sure — тип указан явно, тогда подойдёт и короткий городской номер
  function phoneOf(s, sure) {
    const m = s.match(PHONE); if (!m) return null;
    const n = digits(m[1]).length, plus = m[1].startsWith("+");
    if (n > 15 || n < (sure ? 5 : plus ? 8 : 10)) return null;
    const full = intl(m[1]);
    return { tel: full || digits(m[1]), full, text: full ? pretty(full) : m[1].trim(), note: m[2].trim().replace(/^[,;:–—-]+\s*/, "").replace(/^\((.*)\)$/, "$1") };
  }
  function urlOf(s) {
    if (/\s/.test(s)) return null;
    if (!/^https?:\/\//i.test(s)) { if (/^[a-z][\w+.-]*:/i.test(s) || !/^[\w-]+(\.[\w-]+)*\.[a-zа-я]{2,}(\/|$)/i.test(s)) return null; s = "https://" + s; }
    try { const u = new URL(s); return /^https?:$/.test(u.protocol) ? u : null; } catch (e) { return null; }
  }
  const pathText = (u) => { let p = u.pathname; try { p = decodeURIComponent(p); } catch (e) { /* как есть */ } return p.replace(/^\/+|\/+$/g, ""); };

  // Один способ связи. type — выбранный вручную тип; без него узнаём сами.
  // Ответ: { type, value — что хранить, text — что показать, url — куда ведёт (или null), note }
  function read(value, type) {
    value = String(value || "").trim();
    const out = (t, text, url, note) => ({ type: t, value, text, url: url || null, note: note || "" });
    const u = urlOf(value);
    if (u && !MAIL.test(value)) {
      const t = Object.keys(T).find((k) => T[k].host && T[k].host.test(u.hostname)) || "link";
      const path = pathText(u), wa = t === "whatsapp" && digits(path || u.searchParams.get("phone") || "");
      const text = wa ? pretty("+" + wa) : t === "telegram" && /^\w+$/.test(path) ? "@" + path : t === "telegram" && /^\+\d{8,15}$/.test(path) ? pretty(path)
        : t === "link" ? (u.hostname.replace(/^www\./, "") + (path ? "/" + path : "")) : path && path.length < 28 && !/^profile(\.php)?(\/|$)/.test(path) ? path : "страница";
      return out(t, text, u.href);
    }
    if (!type || type === "email") { const m = value.replace(/^mailto:/i, ""); if (MAIL.test(m)) return out("email", m, "mailto:" + encodeURIComponent(m).replace(/%40/g, "@")); }
    if (!type && /^@[\w.]{3,}$/.test(value)) type = "telegram";
    const ph = phoneOf(value, type === "phone"), nick = (value.match(/^@?([\w.-]{2,})$/) || [])[1];
    if ((!type || type === "phone") && ph) return out("phone", ph.text, "tel:" + ph.tel, ph.note);
    if (ph && ["whatsapp", "telegram", "viber", "max"].includes(type)) {
      const n = ph.full && digits(ph.full);
      return out(type, ph.text, !n ? null : type === "whatsapp" ? "https://wa.me/" + n : type === "telegram" ? "https://t.me/+" + n : type === "viber" ? "viber://chat?number=%2B" + n : null, ph.note);
    }
    if (nick) {
      const page = { telegram: "https://t.me/", vk: "https://vk.com/", ok: /^\d+$/.test(nick) ? "https://ok.ru/profile/" : "https://ok.ru/", instagram: "https://instagram.com/", tiktok: "https://www.tiktok.com/@", x: "https://x.com/", youtube: "https://www.youtube.com/@", facebook: "https://facebook.com/" }[type];
      if (page) return out(type, type === "telegram" || type === "instagram" ? "@" + nick : nick, page + nick);
    }
    return out(type || "link", value);
  }
  function line(raw) {
    const m = raw.match(/^([^:\d@/]{1,16}):\s*(\S.*)$/), t = m && !/^\/\//.test(m[2]) && Object.keys(T).find((k) => T[k].re.test(m[1].trim()));
    return t ? read(m[2], t) : read(raw);
  }
  function parse(text) {
    return String(text || "").split(/\n+/).map((s) => s.trim()).filter(Boolean).flatMap((raw) => {
      const parts = raw.split(/[,;]\s*/).filter(Boolean).map(line); // «8 900 123-45-67, ivan@mail.ru» — это два способа
      return parts.length > 1 && parts.every((c) => c.url) ? parts : [line(raw)];
    });
  }
  // Строка для хранения: ссылка — как есть, остальное с подписью
  function store(c) {
    const v = String(c.value || "").trim().replace(/\s*\n\s*/g, " "); if (!v) return "";
    const plain = read(v);
    if (plain.type === c.type && c.type !== "phone") return v;
    return T[c.type].name + ": " + v;
  }
  const save = (list) => list.map(store).filter(Boolean).join("\n");
  const text = (value) => parse(value).map((c) => T[c.type].name + ": " + (c.type === "link" || c.text === "страница" ? c.value : c.text) + (c.note ? " (" + c.note + ")" : "")).join("; ");

  const NS = "http://www.w3.org/2000/svg";
  function icon(type) {
    const s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", T[type].d); s.append(p);
    const i = document.createElement("span"); i.className = "ct-ico"; i.style.setProperty("--ct", T[type].color); i.append(s);
    return i;
  }
  const verb = (c) => (c.type === "phone" ? "Позвонить" : c.type === "email" ? "Написать письмо" : ["whatsapp", "telegram", "max", "viber"].includes(c.type) ? "Написать в " + T[c.type].name : T[c.type].name);

  function linkTo(c, cls) {
    const a = document.createElement(c.url ? "a" : "span"); a.className = cls;
    if (c.url) { a.href = c.url; if (/^https?:/.test(c.url)) { a.target = "_blank"; a.rel = "noopener noreferrer"; } }
    a.title = verb(c) + ": " + c.text + (c.note ? " (" + c.note + ")" : "");
    a.append(icon(c.type));
    return a;
  }
  async function copy(btn, value) {
    let ok = true;
    try { await navigator.clipboard.writeText(value); } catch (e) { ok = false; }
    btn.textContent = ok ? "✓" : "✕"; btn.title = ok ? "Скопировано" : "Не получилось скопировать"; setTimeout(() => { btn.textContent = "⧉"; btn.title = "Копировать"; }, 1800);
  }
  // Карточка человека: значок, что это и сам номер или адрес
  function block(value) {
    const box = document.createElement("div"); box.className = "ct-list";
    for (const c of parse(value)) {
      const a = linkTo(c, "ct"), t = document.createElement("span"), b = document.createElement("b"), s = document.createElement("small");
      t.className = "ct-t"; b.textContent = c.text; s.textContent = T[c.type].name + (c.note ? " · " + c.note : ""); t.append(b, s); a.append(t);
      const row = document.createElement("div"); row.className = "ct-row"; row.append(a);
      if (c.type === "phone" || c.type === "email" || !c.url) {
        const k = document.createElement("button"); k.type = "button"; k.className = "ct-copy"; k.textContent = "⧉"; k.title = "Копировать"; k.setAttribute("aria-label", "Копировать: " + c.text); k.addEventListener("click", () => copy(k, c.text)); row.append(k);
      }
      box.append(row);
    }
    return box;
  }
  // Список людей: только значки
  function icons(value) {
    const box = document.createElement("div"); box.className = "ct-icons";
    for (const c of parse(value)) {
      const a = linkTo(c, "ct-i"); a.setAttribute("aria-label", a.title); if (!c.url) a.setAttribute("role", "img");
      a.addEventListener("click", (e) => e.stopPropagation()); a.addEventListener("keydown", (e) => e.stopPropagation());
      box.append(a);
    }
    return box;
  }

  // Поля в форме человека: кнопка со значком добавляет строку, вставленная ссылка сама находит свой значок
  function form(box, bar, onchange) {
    const rows = () => [...box.children].map((r) => r._get()).filter((c) => c.value);
    function add(c) {
      let type = c.type;
      const row = document.createElement("div"), pic = document.createElement("span"), sel = document.createElement("select"), inp = document.createElement("input"), del = document.createElement("button"), msg = document.createElement("span");
      row.className = "ct-edit"; msg.className = "hint";
      for (const k in T) sel.append(new Option(T[k].name, k)); sel.setAttribute("aria-label", "Способ связи");
      inp.value = c.value || ""; inp.autocomplete = "off"; inp.spellcheck = false;
      del.type = "button"; del.className = "chip"; del.textContent = "✕"; del.title = "Убрать"; del.setAttribute("aria-label", "Убрать");
      const show = () => {
        sel.value = type; pic.replaceChildren(icon(type)); inp.placeholder = T[type].hint; inp.setAttribute("aria-label", T[type].name);
        inp.inputMode = type === "phone" || type === "whatsapp" || type === "viber" ? "tel" : type === "email" ? "email" : "text";
        const r = read(inp.value, type), v = inp.value.trim();
        msg.textContent = !v || r.url || type === "link" ? "" : type === "phone" ? "Не похоже на номер телефона" : type === "email" ? "Проверьте адрес почты"
          : type === "max" && phoneOf(v) ? "В MAX нельзя открыть чат по номеру со страницы: родные увидят номер и найдут по нему" : phoneOf(v, true) ? "Начните номер с + и кода страны, тогда значок откроет чат" : "Лучше вставить ссылку целиком, тогда значок её откроет";
        onchange();
      };
      inp.addEventListener("input", () => { const r = read(inp.value); if (r.url && r.type !== "link" && r.type !== "phone" && !(r.type === "telegram" && type === "instagram" && inp.value.trim()[0] === "@")) type = r.type; show(); });
      sel.addEventListener("change", () => { type = sel.value; show(); inp.focus(); });
      del.addEventListener("click", () => { row.remove(); onchange(); });
      row._get = () => ({ ...read(inp.value, type), type });
      row.append(pic, sel, inp, del, msg); box.append(row); show();
      return inp;
    }
    for (const k in T) {
      const b = document.createElement("button"); b.type = "button"; b.className = "ct-add"; b.append(icon(k), T[k].name);
      b.addEventListener("click", () => add({ type: k }).focus()); bar.append(b);
    }
    return { load(value) { box.replaceChildren(); parse(value).forEach((c) => add({ type: c.type, value: c.value })); onchange(); }, read: () => save(rows()), rows };
  }

  window.FTContacts = { types: T, parse, save, read, text, block, icons, form };
})();
