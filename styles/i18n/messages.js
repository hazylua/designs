// Message catalogs for the examples, in i18next's JSON format. English is the source; the others are translations of it.
//   - Flat keys (the core sets keySeparator: false), so an identifier like "usage.tokens" is a plain string.
//   - Plural forms are suffixes named after CLDR categories: key_zero, key_one, key_two, key_few, key_many, key_other.
//     Each language needs only the categories it uses (English: one, other; Arabic: all six).
//   - `{{name}}` is a named placeholder; `{{count, number}}` formats the number for the active locale.
//   - `<b>...</b>` is rich text. It stays inside the message so a translator can move it.
// The pt-BR and ar strings are sample translations written for the demo: have a native speaker review any translation
// before it ships.

export const locales = {
  en: { name: "English" },
  "pt-BR": { name: "Português (Brasil)" },
  ar: { name: "العربية" },
  // Pseudo-locale: generated from `en` below (accented, ~40% longer). For testing layouts, never for users.
  "en-XA": { name: "Pseudo (test)" },
};

const en = {
  "theme.label": "Theme",
  "theme.neutral": "Neutral",
  "theme.tealWarm": "Teal and warm",
  "mode.label": "Mode",
  "mode.system": "System",
  "mode.light": "Light",
  "mode.dark": "Dark",
  "locale.label": "Language",

  "conn.live": "live",
  "conn.connecting": "connecting",
  "conn.reconnecting": "reconnecting",
  "queue.count_one": "{{count, number}} item in queue",
  "queue.count_other": "{{count, number}} items in queue",

  "action.install": "Install",
  "action.refresh": "Refresh",
  "action.details": "Details",
  "action.retry": "Try again",
  "action.closeError": "Close error message",

  "error.loadTitle": "Failed to load",
  "error.gameFolder": "Could not read the game folder. Check that the path still exists.",
  "notice.versionMismatch": "The plugin version differs from the page; some numbers may not appear.",

  "card.state.fight": "In fight",
  "table.name": "Name",
  "table.damage": "Damage",
  "table.dps": "DPS",

  "chat.title": "Chat",
  "chat.menu": "Open conversations",
  "chat.new": "New conversation",
  "chat.user1": "what can I cook tonight? I only have rice, eggs and spinach",
  "chat.assistant1":
    "Easy one: <b>egg fried rice with spinach</b>. Fry garlic, add day-old rice, push it aside, scramble 2 eggs, toss in the spinach until wilted and finish with soy sauce. 15 minutes.",
  "chat.user2": "thanks!",
  "chat.sendFailed": "Could not send the last message. Your message was kept.",

  "usage.title": "Usage for this answer",
  "usage.note": "Counted toward this conversation.",
  "usage.input": "Input",
  "usage.output": "Output",
  "usage.total": "Total",
  "usage.tokens_one": "{{count, number}} token",
  "usage.tokens_other": "{{count, number}} tokens",
  "usage.details": "View details",
  "usage.limit_one": "<b>Limit approaching.</b> {{count, number}} answer left in this session.",
  "usage.limit_other": "<b>Limit approaching.</b> {{count, number}} answers left in this session.",
  "usage.session_one": "This session: {{count, number}} token",
  "usage.session_other": "This session: {{count, number}} tokens",

  "composer.placeholder": "Message",
  "composer.footnote": "Answers can contain mistakes.",
  "composer.send": "Send",
  "composer.sending": "Sending",
};

const ptBR = {
  "theme.label": "Tema",
  "theme.neutral": "Neutro",
  "theme.tealWarm": "Petróleo e quente",
  "mode.label": "Modo",
  "mode.system": "Sistema",
  "mode.light": "Claro",
  "mode.dark": "Escuro",
  "locale.label": "Idioma",

  "conn.live": "ao vivo",
  "conn.connecting": "conectando",
  "conn.reconnecting": "reconectando",
  "queue.count_one": "{{count, number}} item na fila",
  "queue.count_other": "{{count, number}} itens na fila",

  "action.install": "Instalar",
  "action.refresh": "Atualizar",
  "action.details": "Detalhes",
  "action.retry": "Tentar novamente",
  "action.closeError": "Fechar mensagem de erro",

  "error.loadTitle": "Falha ao carregar",
  "error.gameFolder": "Não foi possível ler a pasta do jogo. Verifique se o caminho ainda existe.",
  "notice.versionMismatch": "A versão do plugin é diferente da página; alguns números podem não aparecer.",

  "card.state.fight": "Em luta",
  "table.name": "Nome",
  "table.damage": "Dano",
  "table.dps": "DPS",

  "chat.title": "Chat",
  "chat.menu": "Abrir conversas",
  "chat.new": "Nova conversa",
  "chat.user1": "o que posso cozinhar hoje? só tenho arroz, ovos e espinafre",
  "chat.assistant1":
    "Fácil: <b>arroz frito com ovo e espinafre</b>. Refogue o alho, junte o arroz de ontem, empurre para o lado, mexa 2 ovos, entre com o espinafre até murchar e finalize com shoyu. 15 minutos.",
  "chat.user2": "valeu!",
  "chat.sendFailed": "Não foi possível enviar a última mensagem. Sua mensagem foi mantida.",

  "usage.title": "Uso desta resposta",
  "usage.note": "Contabilizado nesta conversa.",
  "usage.input": "Entrada",
  "usage.output": "Saída",
  "usage.total": "Total",
  "usage.tokens_one": "{{count, number}} token",
  "usage.tokens_other": "{{count, number}} tokens",
  "usage.details": "Ver detalhes",
  "usage.limit_one": "<b>Limite próximo.</b> Resta {{count, number}} resposta nesta sessão.",
  "usage.limit_other": "<b>Limite próximo.</b> Restam {{count, number}} respostas nesta sessão.",
  "usage.session_one": "Nesta sessão: {{count, number}} token",
  "usage.session_other": "Nesta sessão: {{count, number}} tokens",

  "composer.placeholder": "Mensagem",
  "composer.footnote": "As respostas podem conter erros.",
  "composer.send": "Enviar",
  "composer.sending": "Enviando",
};

const ar = {
  "theme.label": "السمة",
  "theme.neutral": "محايد",
  "theme.tealWarm": "بترولي ودافئ",
  "mode.label": "الوضع",
  "mode.system": "النظام",
  "mode.light": "فاتح",
  "mode.dark": "داكن",
  "locale.label": "اللغة",

  "conn.live": "مباشر",
  "conn.connecting": "جارٍ الاتصال",
  "conn.reconnecting": "جارٍ إعادة الاتصال",
  "queue.count_zero": "لا عناصر في قائمة الانتظار",
  "queue.count_one": "عنصر واحد في قائمة الانتظار",
  "queue.count_two": "عنصران في قائمة الانتظار",
  "queue.count_few": "{{count, number}} عناصر في قائمة الانتظار",
  "queue.count_many": "{{count, number}} عنصرًا في قائمة الانتظار",
  "queue.count_other": "{{count, number}} عنصر في قائمة الانتظار",

  "action.install": "تثبيت",
  "action.refresh": "تحديث",
  "action.details": "التفاصيل",
  "action.retry": "حاول مرة أخرى",
  "action.closeError": "إغلاق رسالة الخطأ",

  "error.loadTitle": "فشل التحميل",
  "error.gameFolder": "تعذّرت قراءة مجلد اللعبة. تأكد من أن المسار ما زال موجودًا.",
  "notice.versionMismatch": "إصدار الإضافة يختلف عن إصدار الصفحة؛ قد لا تظهر بعض الأرقام.",

  "card.state.fight": "في قتال",
  "table.name": "الاسم",
  "table.damage": "الضرر",
  "table.dps": "ضرر/ث",

  "chat.title": "محادثة",
  "chat.menu": "فتح المحادثات",
  "chat.new": "محادثة جديدة",
  "chat.user1": "ماذا أطبخ الليلة؟ لدي فقط أرز وبيض وسبانخ",
  "chat.assistant1":
    "سهل: <b>أرز مقلي بالبيض والسبانخ</b>. قلّب الثوم، أضف أرز اليوم السابق، أزحه جانبًا، اخفق بيضتين، أضف السبانخ حتى تذبل ثم أضف صلصة الصويا. 15 دقيقة.",
  "chat.user2": "شكرًا!",
  "chat.sendFailed": "تعذّر إرسال الرسالة الأخيرة. تم الاحتفاظ برسالتك.",

  "usage.title": "الاستخدام لهذه الإجابة",
  "usage.note": "محسوب ضمن هذه المحادثة.",
  "usage.input": "الإدخال",
  "usage.output": "الإخراج",
  "usage.total": "الإجمالي",
  "usage.tokens_zero": "لا رموز",
  "usage.tokens_one": "رمز واحد",
  "usage.tokens_two": "رمزان",
  "usage.tokens_few": "{{count, number}} رموز",
  "usage.tokens_many": "{{count, number}} رمزًا",
  "usage.tokens_other": "{{count, number}} رمز",
  "usage.details": "عرض التفاصيل",
  "usage.limit_zero": "<b>اقتربت من الحد.</b> لم تتبقَّ إجابات في هذه الجلسة.",
  "usage.limit_one": "<b>اقتربت من الحد.</b> تبقّت إجابة واحدة في هذه الجلسة.",
  "usage.limit_two": "<b>اقتربت من الحد.</b> تبقّت إجابتان في هذه الجلسة.",
  "usage.limit_few": "<b>اقتربت من الحد.</b> تبقّت {{count, number}} إجابات في هذه الجلسة.",
  "usage.limit_many": "<b>اقتربت من الحد.</b> تبقّت {{count, number}} إجابة في هذه الجلسة.",
  "usage.limit_other": "<b>اقتربت من الحد.</b> تبقّت {{count, number}} إجابة في هذه الجلسة.",
  "usage.session_zero": "في هذه الجلسة: لا رموز",
  "usage.session_one": "في هذه الجلسة: رمز واحد",
  "usage.session_two": "في هذه الجلسة: رمزان",
  "usage.session_few": "في هذه الجلسة: {{count, number}} رموز",
  "usage.session_many": "في هذه الجلسة: {{count, number}} رمزًا",
  "usage.session_other": "في هذه الجلسة: {{count, number}} رمز",

  "composer.placeholder": "رسالة",
  "composer.footnote": "قد تحتوي الإجابات على أخطاء.",
  "composer.send": "إرسال",
  "composer.sending": "جارٍ الإرسال",
};

/** Accents the letters outside placeholders and tags and pads ~40%, to expose clipping and hard-coded widths. */
function pseudo(text) {
  const map = { a: "á", e: "é", i: "í", o: "ó", u: "ú", A: "Á", E: "É", I: "Í", O: "Ó", U: "Ú", c: "ç", n: "ñ" };
  const parts = text.split(/(\{\{[^}]+\}\}|<\/?b>)/);
  const body = parts.map((p) => (/^(\{\{|<)/.test(p) ? p : p.replace(/[aeiouAEIOUcn]/g, (ch) => map[ch]))).join("");
  const plain = text.replace(/\{\{[^}]+\}\}|<\/?b>/g, "");
  return `[${body}${"~".repeat(Math.ceil(plain.length * 0.4))}]`;
}

const pseudoCatalog = Object.fromEntries(Object.entries(en).map(([key, text]) => [key, pseudo(text)]));

/** i18next `resources`: one `translation` namespace per locale. */
export const resources = {
  en: { translation: en },
  "pt-BR": { translation: ptBR },
  ar: { translation: ar },
  "en-XA": { translation: pseudoCatalog },
};
