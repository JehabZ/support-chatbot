/* Rule-based support engine. No network, no DOM: respond(state, text, env) returns
   { state, reply, effects }. The page (or a server) stores the state and applies effects. */
(function (root) {
  const KB = typeof module !== 'undefined' && module.exports ? require('./knowledge.js') : root.KB;
  const MAX = 500;

  /* ---------- text ---------- */
  const isAr = s => /[\u0621-\u064A]/.test(s);
  const digits = s => s.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
  function norm(s) {
    return digits(String(s)).toLowerCase()
      .replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/['’]/g, '').replace(/[^a-z0-9\u0621-\u064A:/.+-]+/g, ' ').replace(/[.:/-]+(?=\s|$)/g, '').trim();
  }
  function stem(w) {
    if (/[\u0621-\u064A]/.test(w)) return w.replace(/^(وال|بال|لل|ال|ول)(?=..{2,})/, '');
    return w.length > 3 ? w.replace(/(?<!s)s$/, '') : w;
  }
  const toks = s => norm(s).split(/\s+/).filter(Boolean).map(stem);
  // One typo is forgiven in words of five letters or more.
  function near(a, b) {
    if (a === b) return true;
    if (a.length === 4 && b.length === 4 && a[0] === b[0]) { const d = [1, 2, 3].filter(i => a[i] !== b[i]); return d.length === 2 && d[1] - d[0] === 1 && a[d[0]] === b[d[1]] && a[d[1]] === b[d[0]]; }
    if (a.length < 5 || b.length < 5 || Math.abs(a.length - b.length) > 1 || /\d/.test(a + b)) return false;
    let i = 0; while (i < a.length && a[i] === b[i]) i++;
    let x = a.length - 1, y = b.length - 1; while (x >= i && y >= i && a[x] === b[y]) { x--; y--; }
    if (Math.max(x, y) - i <= 0) return true;
    return x === y && x - i === 1 && a[i] === b[x] && a[x] === b[i]; // swapped neighbours
  }
  const cache = {};
  const split = p => cache[p] || (cache[p] = toks(p));
  function has(t, phrase) {
    const p = split(phrase);
    for (let i = 0; i + p.length <= t.length; i++) if (p.every((w, k) => near(t[i + k], w))) return p.length;
    return 0;
  }
  const any = (t, list) => list.reduce((best, p) => Math.max(best, has(t, p)), 0);

  /* ---------- intents ---------- */
  const INTENTS = {
    human: ['human', 'real person', 'agent', 'representative', 'speak to someone', 'talk to someone', 'talk to a person', 'call me', 'contact me', 'complaint', 'complain', 'manager', 'موظف', 'شخص حقيقي', 'اكلم احد', 'اكلم موظف', 'اتصلوا', 'كلموني', 'شكوي', 'اشتكي', 'مدير', 'خدمه العملاء', 'no one replied', 'nobody replied', 'no reply', 'did not reply', 'not replying', 'not answering', 'محد رد', 'ومحد رد', 'وما احد رد', 'وما ردوا', 'وما رديتوا', 'ولا احد رد', 'ولا رديتوا', 'ما احد رد', 'ما ردوا', 'ما رديتوا', 'ما تردون', 'ماتردون', 'ما يردون', 'ماحد يرد', 'محد يرد', 'ما ترد'],
    cancelbooking: ['cancel my booking', 'cancel my appointment', 'cancel booking', 'cancel the booking', 'cancel appointment', 'الغي الحجز', 'الغي حجزي', 'الغي موعدي', 'الغاء الحجز', 'الغاء حجزي', 'الغاء الموعد', 'الغي الموعد'],
    status: ['booking status', 'my booking', 'my appointment', 'status of', 'check my booking', 'is it confirmed', 'حاله الحجز', 'حاله حجزي', 'حجزي', 'موعدي', 'تاكد حجزي'],
    book: ['book', 'booking', 'appointment', 'reserve', 'schedule', 'make a booking', 'book an appointment', 'احجز', 'حجز', 'موعد', 'ابي احجز', 'ابغي احجز', 'اريد حجز'],
    cancelpolicy: ['cancellation policy', 'can i cancel', 'if i cancel', 'reschedule', 'refund', 'move my booking', 'سياسه الالغاء', 'اقدر الغي', 'اذا الغيت', 'تغيير الموعد', 'اغير الموعد', 'استرجاع'],
    hours: ['open', 'hour', 'opening hour', 'close', 'closing', 'closed', 'what time do you', 'working hour', 'ساعات العمل', 'دوام', 'دوامكم', 'متي تفتحون', 'تفتحون', 'فاتحين', 'مفتوح', 'مفتوحين', 'تقفلون', 'تسكرون', 'اوقات العمل'],
    location: ['where are you', 'where', 'location', 'address', 'located', 'direction', 'map', 'وين', 'وينكم', 'موقع', 'موقعكم', 'عنوان', 'عنوانكم', 'اين'],
    duration: ['how long', 'how many day', 'how many hour', 'duration', 'take long', 'كم ياخذ', 'كم يوم', 'كم ساعه', 'كم تاخذ', 'مده', 'كم مده', 'يستغرق', 'كم وقت'],
    price: ['price', 'cost', 'how much', 'charge', 'pricing', 'rate', 'quote', 'cheaper', 'cheapest', 'ارخص', 'كم سعر', 'سعر', 'اسعار', 'اسعاركم', 'بكم', 'كم يكلف', 'تكلفه', 'كم'],
    payment: ['pay', 'payment', 'mada', 'visa', 'mastercard', 'apple pay', 'cash', 'credit card', 'deposit', 'instalment', 'installment', 'الدفع', 'ادفع', 'مدي', 'فيزا', 'كاش', 'ابل باي', 'عربون', 'تقسيط', 'نقدا'],
    redo: ['warranty', 'guarantee', 'not happy', 'unhappy', 'redo', 'touch up', 'did not like', 'dont like', 'ضمان', 'ما عجبني', 'ما عجبتني', 'ما ضبط', 'ما ضبطت', 'تعديل'],
    home: ['come to me', 'my home', 'my house', 'at home', 'home service', 'home visit', 'تجون', 'تجونا', 'البيت', 'للبيت', 'خدمه منزليه', 'منزليه'],
    ladies: ['women only', 'ladies only', 'female', 'men', 'male', 'privacy', 'private', 'رجال', 'للرجال', 'نساء فقط', 'للنساء', 'خصوصيه'],
    kids: ['kid', 'child', 'children', 'daughter', 'my daughter', 'little girl', 'اطفال', 'طفله', 'بنتي', 'بناتي', 'بنوتي'],
    late: ['running late', 'be late', 'arrive late', 'am late', 'اتاخر', 'تاخرت', 'متاخره', 'بتاخر'],
    stylist: ['stylist', 'hairdresser', 'same girl', 'كوافيره', 'خبيره', 'مصففه', 'نفس البنت'],
    group: ['group', 'my friends', 'bridesmaid', 'how many people', 'people together', 'مجموعه', 'صديقاتي', 'خواتي', 'كم شخص', 'اشخاص'],
    health: ['allergy', 'allergic', 'pregnant', 'pregnancy', 'breastfeeding', 'sensitive', 'حساسيه', 'حامل', 'حمل', 'ارضع', 'مرضع'],
    walkin: ['walk in', 'walk-in', 'without booking', 'without appointment', 'without a booking', 'without an appointment', 'need an appointment', 'need a booking', 'بدون موعد', 'بدون حجز', 'لازم حجز', 'لازم موعد'],
    discount: ['discount', 'any offer', 'special offer', 'promo', 'promotion', 'coupon', 'خصم', 'عرض', 'عروض', 'كوبون'],
    phone: ['phone number', 'your number', 'telephone', 'call you', 'whatsapp', 'رقمكم', 'رقم الجوال', 'رقم التواصل', 'واتساب', 'اتصل عليكم'],
    branch: ['branch', 'other city', 'jeddah', 'dammam', 'makkah', 'فرع', 'فروع', 'جده', 'بجده', 'الدمام'],
    prep: ['prepare', 'before i come', 'before the appointment', 'aftercare', 'after the service', 'wash my hair after', 'get ready', 'اجهز', 'قبل الموعد', 'اتجهز', 'بعد الجلسه', 'العنايه بعد'],
    difference: ['difference', 'compare', ' vs ', 'versus', 'better', 'الفرق', 'فرق', 'افضل', 'احسن'],
    recommend: ['recommend', 'suggest', 'which service', 'what do i need', 'what should i', 'advise', 'help me choose', 'budget', 'تنصحني', 'تنصحوني', 'وش تنصح', 'ايش تنصح', 'اي خدمه', 'وش يناسب', 'ميزانيه', 'ميزانيتي', 'اختار'],
    services: ['service', 'what do you do', 'what do you offer', 'what can you do', 'menu', 'list', 'خدمات', 'خدماتكم', 'وش عندكم', 'ايش عندكم', 'وش تسوون'],
    bot: ['are you a bot', 'are you human', 'are you real', 'are you a robot', 'who are you', 'are you ai', 'انت روبوت', 'انت بوت', 'من انت', 'هل انت', 'مين انت'],
    thanks: ['thank', 'thank you', 'thx', 'great thanks', 'شكرا', 'مشكور', 'يعطيك العافيه', 'تسلم'],
    bye: ['bye', 'goodbye', 'see you', 'مع السلامه', 'باي'],
    greet: ['hi', 'hello', 'hey', 'good morning', 'good evening', 'salam', 'السلام عليكم', 'الو', 'سلام', 'مرحبا', 'هلا', 'اهلا', 'صباح الخير', 'مساء الخير'],
  };
  // Small talk never outranks a real question in the same message.
  const RANK = { human: 1.6, cancelbooking: 2, walkin: 1.6, phone: 1.4, branch: 1.4, cancelpolicy: 1.5, bot: 1.6, status: 1.2, book: 1.1, redo: 1.2, health: 1.8, stylist: 1.3, home: 1.3, late: 1.3, duration: 1.1, difference: 1.1, price: 1, thanks: .5, bye: .5, greet: .4, services: .8 };
  const INFO = ['hours', 'location', 'duration', 'price', 'payment', 'redo', 'home', 'ladies', 'kids', 'late', 'stylist', 'group', 'health', 'walkin', 'discount', 'prep', 'cancelpolicy', 'phone', 'branch'];

  function intents(t) {
    const out = [];
    for (const k in INTENTS) { const n = any(t, INTENTS[k]); if (n) out.push({ k, score: (0.6 + n * 0.4) * (RANK[k] || 1) }); }
    return out.sort((a, b) => b.score - a.score);
  }
  function findServices(t) {
    const f = Object.keys(KB.services).map(id => ({ id, n: any(t, KB.services[id].words) })).filter(x => x.n).sort((a, b) => b.n - a.n).map(x => x.id);
    // "bridal hair and makeup" also contains "makeup": keep only the package.
    return f.includes('bridal') ? f.filter(x => x === 'bridal' || (x !== 'makeup' && x !== 'blowdry')) : f;
  }
  const findGoal = t => Object.keys(KB.goals).map(id => ({ id, n: any(t, KB.goals[id].words) })).filter(x => x.n).sort((a, b) => b.n - a.n).map(x => x.id)[0];
  const SIZE = {
    long: ['long', 'below the shoulder', 'below my shoulder', 'past my shoulder', 'waist', 'طويل', 'طويله', 'تحت الكتف', 'تحت كتفي'],
    short: ['short', 'up to the shoulder', 'shoulder', 'bob', 'قصير', 'قصيره', 'الكتف', 'كتفي'],
  };
  // "how long" asks about time, not about hair.
  const findSize = t => { const x = t.filter((w, i) => !(w === 'long' && (t[i - 1] === 'how' || t[i - 1] === 'so' || t[i - 1] === 'too'))); return any(x, SIZE.long) ? 'long' : any(x, SIZE.short) ? 'short' : null; };
  const byLength = id => KB.services[id].price.short !== KB.services[id].price.long;
  function findBudget(s) {
    const n = norm(s).replace(/(\d)[,\s](?=\d{3}\b)/g, '$1');
    const m = n.match(/(?:budget|under|below|max|less than|up to|ميزانيه|ميزانيتي|اقل من|تحت|حدود)\D{0,14}(\d{2,6})/) || n.match(/(\d{2,6})\s*(?:sar|riyal|ريال)/);
    return m ? +m[1] : null;
  }

  /* ---------- dates (Riyadh is UTC+3 all year) ---------- */
  const DAYS = { en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], ar: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'] };
  const DAYW = [['sunday', 'sun', 'الاحد'], ['monday', 'mon', 'الاثنين', 'الاثنين'], ['tuesday', 'tue', 'الثلاثاء', 'الثلاثا'], ['wednesday', 'wed', 'الاربعاء', 'الاربعا'], ['thursday', 'thu', 'الخميس'], ['friday', 'fri', 'الجمعه'], ['saturday', 'sat', 'السبت']];
  const MON = { en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'] };
  function clock(now) { const d = new Date(now.getTime() + 108e5); return { day: Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()), min: d.getUTCHours() * 60 + d.getUTCMinutes() }; }
  const dow = day => new Date(day).getUTCDay();
  const ADAY = 864e5;
  function fmtDate(day, l) { const d = new Date(day); return `${DAYS[l][d.getUTCDay()]}${l === 'ar' ? '،' : ','} ${d.getUTCDate()} ${MON[l][d.getUTCMonth()]}`; }
  function fmtTime(m, l) { const h = Math.floor(m / 60), x = h % 12 || 12, mm = String(m % 60).padStart(2, '0'); return `${x}:${mm} ${l === 'ar' ? (h < 12 ? 'ص' : 'م') : (h < 12 ? 'AM' : 'PM')}`; }
  // Returns a day number, 'bad' for a date that does not exist, or null.
  function findDate(s, now) {
    const n = norm(s), t = n.split(' ').map(stem), today = clock(now).day;
    if (any(t, ['day after tomorrow', 'بعد بكره', 'بعد غد', 'بعد بكرا'])) return today + 2 * ADAY;
    if (any(t, ['tomorrow', 'tmrw', 'بكره', 'بكرا', 'غدا'])) return today + ADAY;
    if (any(t, ['today', 'tonight', 'اليوم', 'الليله'])) return today;
    const y0 = new Date(today).getUTCFullYear();
    const make = (d, m, y) => {
      let v = Date.UTC(y || y0, m, d); if (new Date(v).getUTCDate() !== d || m > 11) return 'bad';
      if (!y && v < today) v = Date.UTC(y0 + 1, m, d); return v;
    };
    let m = n.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/); if (m) return make(+m[3], m[2] - 1, +m[1]);
    m = n.match(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}))?\b/); if (m) return m[2] < 1 ? 'bad' : make(+m[1], m[2] - 1, m[3] && +m[3]);
    for (let i = 0; i < 12; i++) {
      const en = MON.en[i].slice(0, 3).toLowerCase(), ar = norm(MON.ar[i]);
      m = n.match(new RegExp(`(?:^|\\s)(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(?:${en}[a-z]*|${ar})(?:\\s|$)`)) || n.match(new RegExp(`(?:^|\\s)(?:${en}[a-z]*|${ar})\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:\\s|$)`));
      if (m) return make(+m[1], i);
    }
    for (let i = 0; i < 7; i++) if (DAYW[i].some(w => t.includes(stem(norm(w))))) return today + ((i - dow(today) + 7) % 7 || 7) * ADAY;
    return null;
  }
  function findTime(s) {
    const n = norm(s);
    let m = n.match(/(?:^|\s)(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m|p\.m|ص|م|صباحا|مساء|الصباح|العصر|المغرب|المساء|الليل|الظهر)(?=\s|$)/);
    if (m) { let h = +m[1], x = +(m[2] || 0); if (h < 1 || h > 23 || x > 59) return null; const am = /^(a|ص|الص)/.test(m[3]); if (!am && h < 12) h += 12; if (am && h === 12) h = 0; return h * 60 + x; }
    m = n.match(/(?:^|\s)(\d{1,2}):(\d{2})(?=\s|$)/); if (m && m[1] < 24 && m[2] < 60) { let h = +m[1]; if (h >= 1 && h < 8) h += 12; return h * 60 + +m[2]; }
    m = n.match(/(?:^(?:at\s+|الساعه\s+)?|(?:^|\s)at\s+|الساعه\s+)(\d{1,2})(?=$|\s(?!km|sar))/); if (m && m[1] >= 1 && m[1] < 24) { let h = +m[1]; if (h < 8) h += 12; return h * 60; }
    return null;
  }
  function findPhone(s) {
    const n = digits(s).replace(/[\s()-]/g, ''), m = n.match(/(?:\+|00)?\d{7,16}/);
    if (!m) return null; const p = m[0].replace(/^00/, '+');
    if (/^05\d{8}$/.test(p) || /^\+9665\d{8}$/.test(p) || /^9665\d{8}$/.test(p) || (/^\+(?!966)\d{8,15}$/.test(p))) return p;
    return 'bad';
  }
  const latest = (r, id) => r[1] - (id ? KB.services[id].mins : 60); // the service must end before closing
  function slotProblem(day, min, now, id) {
    const c = clock(now), r = KB.business.hours[dow(day)];
    if (day < c.day) return 'past'; if (day > c.day + 60 * ADAY) return 'far';
    if (min == null) return day === c.day && c.min > latest(r, id) - 1 ? 'late' : null;
    if (min < r[0] || min > latest(r, id)) return 'closed'; if (day === c.day && min <= c.min) return 'late'; return null;
  }
  function dayChips(now, l, id) {
    const c = clock(now), out = [];
    for (let d = c.day; out.length < 4; d += ADAY) if (!slotProblem(d, null, now, id)) { const x = new Date(d); out.push({ label: d === c.day ? (l === 'ar' ? 'اليوم' : 'Today') : d === c.day + ADAY ? (l === 'ar' ? 'بكرة' : 'Tomorrow') : fmtDate(d, l), send: `${x.getUTCDate()} ${MON[l][x.getUTCMonth()]}` }); }
    return out;
  }
  function timeChips(day, now, l, id) {
    const r = KB.business.hours[dow(day)], out = [];
    for (let m = r[0]; m <= latest(r, id); m += 60) if (!slotProblem(day, m, now, id)) out.push(m);
    const step = Math.max(1, Math.ceil(out.length / 5));
    return out.filter((_, i) => i % step === 0).map(m => ({ label: fmtTime(m, l), send: fmtTime(m, l) }));
  }

  /* ---------- wording ---------- */
  const T = {
    hello: ['Hello, welcome to Ghosn Lilac. I can give prices, suggest what suits your hair, or take a booking request. What can I do for you?', 'حياك الله في غصن ليلك. أقدر أعطيك الأسعار، وأقترح اللي يناسب شعرك، وآخذ طلب حجز. كيف أخدمك؟'],
    thanks: ['You are welcome. Is there anything else you need?', 'العفو، تحت أمرك. تحتاجين شيء ثاني؟'],
    bye: ['Thank you for visiting. See you soon.', 'شكراً لزيارتك، ونشوفك على خير.'],
    empty: ['I did not get any text. What would you like to know?', 'ما وصلني نص. وش تحبين تعرفين؟'],
    long: ['That message is too long for me. Please keep it under 500 characters.', 'الرسالة طويلة علي. ممكن تختصرينها إلى أقل من ٥٠٠ حرف؟'],
    miss1: ['I do not have an answer for that, and I would rather not guess. You can rephrase it, pick a topic below, or have our team reply to you.', 'ما عندي إجابة أكيدة على هذا وما ودي أخمن. تقدرين تعيدين صياغة السؤال، أو تختارين موضوعاً، أو يرد عليك الفريق.'],
    miss2: ['I still cannot answer that. Shall I pass your question to our team so a person can reply?', 'ما زلت ما أقدر أجاوب. أحول سؤالك للفريق عشان ترد عليك موظفة؟'],
    which: ['Which service would you like to book?', 'أي خدمة تبين تحجزين؟'],
    size: ['How long is your hair?', 'كم طول شعرك؟'],
    date: ['Which day suits you?', 'أي يوم يناسبك؟'],
    time: ['What time would you like to start?', 'أي وقت يناسبك؟'],
    name: ['What name should I put on the request?', 'باسم مين أسجل الطلب؟'],
    phone: ['Which mobile number can our team reach you on? As this is a demo, please use a made-up one such as 0555550123.', 'على أي رقم جوال يتواصل معك الفريق؟ هذا عرض تجريبي، فاكتبي رقماً وهمياً مثل 0555550123.'],
    badphone: ['That number does not look right. A Saudi mobile has 10 digits and starts with 05, for example 0555550123.', 'الرقم غير صحيح. رقم الجوال السعودي ١٠ أرقام ويبدأ بـ 05، مثل 0555550123.'],
    badname: ['Please send just the name, for example Sara Ahmed.', 'اكتبي الاسم فقط، مثل سارة أحمد.'],
    baddate: ['I could not find that date in the calendar. Try something like tomorrow or 12 January.', 'ما لقيت هذا التاريخ. جربي مثلاً: بكرة، أو 12 يناير.'],
    past: ['That day has already passed. Please choose another one.', 'هذا اليوم مضى. اختاري يوماً ثانياً.'],
    far: ['I can only take requests for the next 60 days. Please choose a closer date.', 'أقدر آخذ طلبات خلال ٦٠ يوم فقط. اختاري تاريخاً أقرب.'],
    late: ['That time is too late for today. Please choose another one.', 'فات الوقت لهذا اليوم. اختاري وقتاً ثانياً.'],
    nodate: ['I did not catch the day. You can say tomorrow, Sunday or 12 January.', 'ما فهمت اليوم. تقدرين تقولين بكرة، أو الأحد، أو 12 يناير.'],
    notime: ['I did not catch the time. You can say 11 AM or 4:30 PM.', 'ما فهمت الوقت. تقدرين تقولين 11 صباحاً أو 4:30 مساءً.'],
    dropped: ['No problem, I have stopped that request. Nothing was sent.', 'ولا يهمك، أوقفت الطلب وما انرسل شيء.'],
    yesno: ['Please reply yes to send it, or tell me what to change.', 'ردي بنعم للإرسال، أو قولي لي وش أغير.'],
    change: ['What would you like to change?', 'وش تحبين تغيرين؟'],
    hmsg: ['Of course. What should I tell our team?', 'أكيد. وش أبلغ الفريق؟'],
    norequests: ['I cannot find a booking in this browser. Would you like to make one?', 'ما لقيت حجزاً في هذا المتصفح. تبين تحجزين؟'],
    goalask: ['Tell me what you want for your hair or the occasion, and I will suggest a service.', 'قولي لي وش تبين لشعرك أو وش المناسبة، وأقترح لك الخدمة.'],
  };
  const tr = (k, l) => T[k][l === 'ar' ? 1 : 0];
  const L = (l, en, ar) => l === 'ar' ? ar : en;
  const chip = (l, en, ar, sen, sar) => ({ label: L(l, en, ar), send: L(l, sen || en, sar || ar) });
  const MENU = l => [chip(l, 'Prices', 'الأسعار'), chip(l, 'Suggest a service', 'اقترح لي خدمة', 'Which service do you recommend?', 'وش تنصحني؟'), chip(l, 'Opening hours', 'أوقات العمل'), chip(l, 'Book an appointment', 'أبي أحجز موعد')];
  const NOMISS = l => [chip(l, 'Ask the team', 'حول سؤالي للفريق', 'I want to talk to a person', 'أبي أكلم موظفة'), ...MENU(l).slice(0, 3)];
  const STATUS = { new: ['waiting for our team to confirm it', 'بانتظار تأكيد الفريق'], confirmed: ['confirmed', 'مؤكد'], declined: ['declined by our team. Please choose another time', 'معتذر عنه من الفريق. اختاري وقتاً ثانياً'], cancelled: ['cancelled', 'ملغي'] };
  const money = (n, l) => `${n.toLocaleString('en-US')} ${L(l, 'SAR', 'ريال')}`;
  const svc = (id, l) => KB.services[id].name[l];

  /* ---------- answers from the knowledge base ---------- */
  const num = n => n.toLocaleString('en-US');
  function priceText(ids, size, l) {
    if (!ids.length) return L(l, size ? `Here are our prices for hair ${KB.sizes[size].en.toLowerCase()}, VAT included:` : 'Here are our prices, VAT included. The range depends on hair length:', size ? `أسعارنا للشعر ${KB.sizes[size].ar} شاملة الضريبة:` : 'هذي أسعارنا شاملة الضريبة، والفرق حسب طول الشعر:') + '\n' + Object.keys(KB.services).map(id => { const p = KB.services[id].price; return `${svc(id, l)}: ${size || !byLength(id) ? money(p[size || 'short'], l) : L(l, `${num(p.short)} to ${money(p.long, l)}`, `من ${num(p.short)} إلى ${money(p.long, l)}`)}`; }).join('\n');
    return ids.map(id => { const p = KB.services[id].price; return !byLength(id) ? L(l, `${svc(id, l)} is ${money(p.short, l)}, VAT included.`, `${svc(id, l)}: ${money(p.short, l)} شامل الضريبة.`)
      : size ? L(l, `${svc(id, l)} is ${money(p[size], l)} for hair ${KB.sizes[size].en.toLowerCase()}, VAT included.`, `${svc(id, l)}: ${money(p[size], l)} للشعر ${KB.sizes[size].ar}، شامل الضريبة.`)
      : L(l, `${svc(id, l)} is ${money(p.short, l)} for hair up to the shoulders and ${money(p.long, l)} for longer hair, VAT included.`, `${svc(id, l)}: ${money(p.short, l)} للشعر إلى الكتف و${money(p.long, l)} للشعر الأطول، شامل الضريبة.`); }).join('\n');
  }
  function hoursText(text, now, l) {
    const c = clock(now), d = findDate(text, now), H = KB.business.hours;
    if (typeof d === 'number' && d !== c.day) { const r = H[dow(d)]; return L(l, `On ${DAYS.en[dow(d)]} we are open from ${fmtTime(r[0], l)} to ${fmtTime(r[1], l)}.`, `يوم ${DAYS.ar[dow(d)]} نفتح من ${fmtTime(r[0], l)} إلى ${fmtTime(r[1], l)}.`); }
    const r = H[dow(c.day)], open = c.min >= r[0] && c.min < r[1];
    return L(l, `We open Saturday to Thursday from 10:00 AM to 10:00 PM, and Friday from 2:00 PM to 11:00 PM. `, `نفتح من السبت إلى الخميس من 10:00 ص إلى 10:00 م، والجمعة من 2:00 م إلى 11:00 م. `) +
      (open ? L(l, `We are open now until ${fmtTime(r[1], l)}.`, `إحنا فاتحين الآن إلى ${fmtTime(r[1], l)}.`) : c.min < r[0] ? L(l, `We are closed now and open today at ${fmtTime(r[0], l)}.`, `إحنا مقفلين الآن ونفتح اليوم ${fmtTime(r[0], l)}.`) : L(l, `We are closed now and open tomorrow at ${fmtTime(H[(dow(c.day) + 1) % 7][0], l)}.`, `إحنا مقفلين الآن ونفتح بكرة ${fmtTime(H[(dow(c.day) + 1) % 7][0], l)}.`));
  }
  function info(k, text, ids, size, now, l) {
    if (k === 'price') return priceText(ids, size, l);
    if (k === 'hours') return hoursText(text, now, l);
    if (k === 'location') return L(l, `We are in ${KB.business.city.en}. This business is fictional, so there is no real map pin to share.`, `إحنا في ${KB.business.city.ar}. النشاط خيالي، فما فيه موقع حقيقي على الخريطة.`);
    if (k === 'duration') return ids.length ? ids.map(id => L(l, `${svc(id, l)} takes ${KB.services[id].time.en}.`, `${svc(id, l)}: ${KB.services[id].time.ar}.`)).join('\n') : L(l, 'It depends on the service: about 1 hour for a haircut, blow-dry or makeup, 1.5 hours for nails, 3 hours for colour or keratin, 4 hours for highlights and 5 hours for the bridal package.', 'حسب الخدمة: القص والاستشوار والمكياج حوالي ساعة، الأظافر ساعة ونص، الصبغة والكيراتين ٣ ساعات، الهايلايت ٤ ساعات، وباكج العروس ٥ ساعات.');
    if (k === 'prep') return ids.length ? ids.map(id => `${svc(id, l)}: ${KB.services[id].prep[l]}`).join('\n') : L(l, 'Which service is it for? The preparation differs.', 'لأي خدمة؟ التجهيز يختلف.');
    return KB.faqs[k][l];
  }

  /* ---------- flows ---------- */
  const YES = ['yes', 'yeah', 'yep', 'ok', 'okay', 'sure', 'confirm', 'correct', 'send it', 'go ahead', 'نعم', 'ايوه', 'اي', 'ايه', 'تمام', 'اوكي', 'اكد', 'صح', 'ارسل', 'ارسلي', 'اكدي', 'اوك'];
  const NO = ['no', 'nope', 'not now', 'لا', 'مو الحين'];
  const STOP = ['cancel', 'stop', 'never mind', 'nevermind', 'forget it', 'quit', 'start over', 'الغاء', 'الغي', 'وقف', 'خلاص', 'انسي', 'بطلت'];
  const fresh = lang => ({ lang: lang || 'en', flow: null, step: null, slots: {}, ctx: {}, misses: 0, lastMiss: '' });

  function nextStep(s) { const o = s.flow === 'book' ? ['service', 'size', 'date', 'time', 'name', 'phone'] : ['message', 'name', 'phone']; return o.find(k => s.slots[k] == null && !(k === 'size' && !byLength(s.slots.service))) || 'confirm'; }
  function ask(s, now) {
    const l = s.lang, x = s.slots; s.step = nextStep(s);
    if (s.step === 'service') return { text: tr('which', l), chips: Object.keys(KB.services).map(id => ({ label: svc(id, l), send: svc(id, l) })) };
    if (s.step === 'size') return { text: tr('size', l), chips: ['short', 'long'].map(k => ({ label: KB.sizes[k][l], send: KB.sizes[k][l] })) };
    if (s.step === 'date') return { text: tr('date', l), chips: dayChips(now, l, x.service) };
    if (s.step === 'time') return { text: tr('time', l), chips: timeChips(x.date, now, l, x.service) };
    if (s.step === 'message') return { text: tr('hmsg', l) };
    if (s.step !== 'confirm') return { text: tr(s.step, l) };
    if (s.flow === 'human') return { text: L(l, 'I will send this to our team. Is it right?', 'برسل هذا للفريق. صحيح؟'), summary: [[L(l, 'Message', 'الرسالة'), x.message], [L(l, 'Name', 'الاسم'), x.name], [L(l, 'Mobile', 'الجوال'), x.phone]], chips: [chip(l, 'Yes, send it', 'نعم، أرسل'), chip(l, 'Cancel', 'إلغاء')] };
    return {
      text: L(l, 'Here is your booking request. Shall I send it?', 'هذا طلب الحجز. أرسله؟'),
      summary: [[L(l, 'Service', 'الخدمة'), svc(x.service, l)], ...(byLength(x.service) ? [[L(l, 'Hair', 'الشعر'), KB.sizes[x.size][l]]] : []), [L(l, 'Time', 'الموعد'), `${fmtDate(x.date, l)}، ${fmtTime(x.time, l)}`.replace('،', l === 'ar' ? '،' : ',').replace(/،(?= \d)/, l === 'ar' ? '،' : ',')], [L(l, 'Price', 'السعر'), money(KB.services[x.service].price[x.size || 'short'], l)], [L(l, 'Name', 'الاسم'), x.name], [L(l, 'Mobile', 'الجوال'), x.phone]],
      chips: [chip(l, 'Yes, send it', 'نعم، أرسل'), chip(l, 'Change the time', 'غير الوقت'), chip(l, 'Change the day', 'غير اليوم'), chip(l, 'Cancel', 'إلغاء')],
    };
  }
  // Reads whatever the customer already gave. Returns an error key, true if something was filled, or false.
  function fill(s, text, t, now) {
    const x = s.slots; let got = false;
    if (s.flow === 'book') {
      const sv = findServices(t); if (sv.length && !(s.step === 'name')) { x.service = sv[0]; got = true; }
      const z = findSize(t); if (z) { x.size = z; got = true; }
      let min = findTime(text), day = findDate(text, now);
      if (s.step === 'phone' || s.step === 'name') { min = null; day = null; }
      if (day === 'bad') return 'baddate';
      if (day != null) { const p = slotProblem(day, null, now, x.service); if (p) return p; x.date = day; if (x.time != null && slotProblem(day, x.time, now, x.service)) x.time = null; got = true; }
      if (min != null) {
        if (x.date == null) { x.time = min; got = true; }
        else { const p = slotProblem(x.date, min, now, x.service); if (p) return p; x.time = min; got = true; }
      }
      if (x.date != null && x.time != null) { const p = slotProblem(x.date, x.time, now, x.service); if (p) { x.time = null; return p; } }
    }
    return got;
  }
  const cleanName = s => s.trim().replace(/^(my name is|i am|i'm|im|it's|this is|اسمي|انا|أنا)\s+/i, '');
  function okName(s) { const n = cleanName(s); return n.length >= 2 && n.length <= 40 && n.split(/\s+/).length <= 4 && /^[\p{L}\p{M}'’. -]+$/u.test(n) ? n : null; }

  function closedText(x, l) {
    const d = dow(x.date), h = KB.business.hours[d], id = x.service, from = fmtTime(h[0], l), to = fmtTime(latest(h, id), l);
    return L(l, `That time does not work${id ? `, because ${svc(id, l).toLowerCase()} takes ${KB.services[id].time.en}` : ''}. On ${DAYS.en[d]} you can start from ${from} to ${to}.`, `هذا الوقت ما يناسب${id ? `، لأن مدة ${svc(id, l)} ${KB.services[id].time.ar}` : ''}. يوم ${DAYS.ar[d]} تقدرين تبدين من ${from} إلى ${to}.`);
  }

  function respond(prev, text, env) {
    const s = JSON.parse(JSON.stringify(prev || fresh())), now = env.now, reqs = env.requests || [], effects = [];
    text = String(text || '').trim();
    if (/\p{L}/u.test(text) && text.length <= MAX) { const letters = /[a-z]/i.test(text); if (isAr(text)) s.lang = 'ar'; else if (letters && !(s.flow && (s.step === 'name' || /^(am|pm|\d)/i.test(text)) && s.lang === 'ar')) s.lang = 'en'; }
    const l = s.lang, done = (r, intent, conf, source) => ({ state: s, effects, reply: { chips: [], ...r, lang: l, intent, confidence: Math.round(Math.min(1, conf) * 100), source } });
    if (!text) return done({ text: tr('empty', l), chips: MENU(l) }, 'empty', 1, 'Input check');
    if (text.length > MAX) return done({ text: tr('long', l) }, 'too long', 1, 'Input check');

    const t = toks(text), found = intents(t), ids = findServices(t), size = findSize(t), goal = findGoal(t), budget = findBudget(text);
    // Wordings that need more than keywords.
    const lasts = /how long.*\blast\b/.test(norm(text)) || any(t, ['كم يدوم', 'كم يقعد', 'يثبت']), day0 = findDate(text, now);
    if (lasts && (ids[0] || s.ctx.service)) found.splice(0, found.length); // the service description says how long it lasts
    if (lasts && !ids.length && s.ctx.service) ids.push(s.ctx.service);
    if (day0 && !s.flow && !ids.length && any(t, ['work', 'available', 'متوفر', 'تشتغلون']) && !found.some(f => f.k === 'hours')) found.unshift({ k: 'hours', score: 1.2 });
    if (day0 && !s.flow && ids.length && !/[?؟]/.test(text) && !found.some(f => INFO.includes(f.k))) found.unshift({ k: 'book', score: 1.5 });
    if (found.length === 0 && !s.flow && t.length <= 5 && any(t, ['cancel', 'الغاء', 'الغي'])) found.push({ k: 'cancelbooking', score: 1.2 });
    const top = found[0], conf = top ? Math.min(.98, .62 + top.score * .14) : .3;
    if (size) s.ctx.size = size; if (ids.length) s.ctx.service = ids[0];

    /* a booking or a message to the team is in progress */
    if (s.flow) {
      const flowName = s.flow === 'book' ? 'booking' : 'message to team';
      if (any(t, STOP) && t.length <= 4 && s.step !== 'message') { s.flow = s.step = null; s.slots = {}; return done({ text: tr('dropped', l), chips: MENU(l) }, 'stop ' + flowName, .95, 'Booking steps'); }
      const again = lead => { const a = ask(s, now); return done({ ...a, text: lead + '\n\n' + a.text }, flowName + ': ' + s.step, .9, 'Booking steps'); };
      if (s.step === 'message') { s.slots.message = text; return done(ask(s, now), flowName, .95, 'Message form'); }
      // "wait" or "open" inside a booking is still a question: answer it, then return to the step.
      const q = found.find(f => INFO.includes(f.k) && f.score >= .9), asks = /[?؟]/.test(text) || /^(what|how|do|does|is|are|can|where|when|كم|هل|وين|متى|وش|ايش)(\s|$)/i.test(text);
      if (q && asks) { const about = ids.length ? ids : s.slots.service ? [s.slots.service] : []; const a = ask(s, now); return done({ ...a, text: info(q.k, text, about, size || s.slots.size, now, l) + '\n\n' + a.text }, q.k + ' (during ' + flowName + ')', conf, 'Knowledge base: ' + q.k); }
      if (s.step === 'confirm') {
        if (any(t, YES) && t.length <= 5) {
          const x = s.slots, ref = 'GL-' + (1041 + (env.nextId || reqs.length + 1));
          const r = s.flow === 'book' ? { ref, type: 'booking', service: x.service, size: byLength(x.service) ? x.size : null, date: x.date, time: x.time, price: KB.services[x.service].price[x.size || 'short'] } : { ref, type: 'message', message: x.message };
          effects.push({ type: 'create', request: { ...r, name: x.name, phone: x.phone, lang: l, status: 'new', at: now.getTime() } });
          const booked = s.flow === 'book'; s.flow = s.step = null; s.slots = {}; s.misses = 0;
          return done({ text: booked ? L(l, `Your request is sent. The reference is ${ref}. Our team will confirm the time with you.\n\n${KB.services[r.service].prep.en}`, `تم إرسال طلبك، ورقمه ${ref}. الفريق بيأكد معك الوقت.\n\n${KB.services[r.service].prep.ar}`) : L(l, `Sent. The reference is ${ref}, and a person will reply to you during opening hours.`, `تم الإرسال، والرقم ${ref}. بترد عليك موظفة خلال أوقات العمل.`), chips: booked ? [chip(l, 'Booking status', 'حالة الحجز'), chip(l, 'Payment options', 'طرق الدفع')] : MENU(l) }, flowName + ' sent', .98, 'Request created');
        }
        const ch = { service: ['service', 'الخدمه'], size: ['hair', 'length', 'الشعر', 'الطول'], date: ['day', 'date', 'اليوم', 'التاريخ'], time: ['time', 'الوقت'], name: ['name', 'الاسم'], phone: ['phone', 'number', 'mobile', 'الجوال', 'الرقم'], message: ['message', 'الرساله'] };
        const f = findDate(text, now) == null || any(t, ['غير', 'غيري', 'تغيير']) ? Object.keys(ch).find(k => k in s.slots && any(t, ch[k])) : null;
        if (f && findTime(text) == null && !ids.length) { delete s.slots[f]; if (f === 'date') delete s.slots.time; return done(ask(s, now), flowName + ': change ' + f, .92, 'Booking steps'); }
        if (any(t, NO) && t.length <= 3) return done({ text: tr('change', l), chips: s.flow === 'book' ? [chip(l, 'The service', 'الخدمة'), chip(l, 'The day', 'اليوم', 'Change the day', 'غير اليوم'), chip(l, 'The time', 'الوقت'), chip(l, 'Cancel', 'إلغاء')] : [chip(l, 'The message', 'الرسالة'), chip(l, 'Cancel', 'إلغاء')] }, flowName + ': change', .9, 'Booking steps');
      }
      const r = fill(s, text, t, now);
      if (typeof r === 'string') {
        if (r === 'closed') { return again(closedText(s.slots, l)); }
        return again(tr(r, l));
      }
      if (r) return done(ask(s, now), flowName, .95, 'Booking steps');
      if (s.step === 'name') { if (q || found.find(f => f.k === 'human')) { /* handled below */ } const n = okName(text); if (!n) return again(tr('badname', l)); s.slots.name = n; return done(ask(s, now), flowName, .95, 'Booking steps'); }
      if (s.step === 'phone') { const p = findPhone(text); if (!p || p === 'bad') return again(tr('badphone', l)); s.slots.phone = p; return done(ask(s, now), flowName, .95, 'Booking steps'); }
      if (s.step === 'size') return done({ ...ask(s, now) }, flowName + ': size', .6, 'Booking steps');
      if (s.step === 'date') return again(tr('nodate', l));
      if (s.step === 'time') return again(tr('notime', l));
      if (s.step === 'confirm') return done({ ...ask(s, now), text: tr('yesno', l) }, flowName + ': confirm', .6, 'Booking steps');
      return done(ask(s, now), flowName, .6, 'Booking steps');
    }

    const start = (flow, slots) => { s.flow = flow; s.slots = slots; s.misses = 0; };
    const ok = (r, k, c, src) => { s.misses = 0; return done(r, k, c == null ? conf : c, src); };

    /* yes / no after an offer to contact the team */
    if (s.misses >= 2 && any(t, YES) && t.length <= 3) { start('human', { message: s.lastMiss }); return done(ask(s, now), 'message to team', .95, 'Message form'); }

    const k = top && top.k;
    if (k === 'cancelbooking' || k === 'status') {
      const m = norm(text).match(/gl\s*-?\s*(\d{4})/), list = reqs.filter(r => r.type === 'booking'), r = m ? list.find(x => x.ref === 'GL-' + m[1]) : list.filter(x => x.status !== 'cancelled').slice(-1)[0];
      if (!r) return ok({ text: tr('norequests', l), chips: [MENU(l)[3], MENU(l)[0]] }, 'booking ' + (k === 'status' ? 'status' : 'cancellation'), null, 'Saved requests');
      const line = L(l, `${r.ref}: ${svc(r.service, l)}, ${fmtDate(r.date, l)} at ${fmtTime(r.time, l)}`, `${r.ref}: ${svc(r.service, l)}، ${fmtDate(r.date, l)}، ${fmtTime(r.time, l)}`);
      if (k === 'cancelbooking' && r.status !== 'cancelled') { effects.push({ type: 'status', ref: r.ref, status: 'cancelled' }); return ok({ text: L(l, `I have cancelled this booking.\n${line}`, `ألغيت هذا الحجز.\n${line}`), chips: [MENU(l)[3]] }, 'booking cancellation', null, 'Saved requests'); }
      return ok({ text: L(l, `${line}.\nIt is ${STATUS[r.status][0]}.`, `${line}.\nالحالة: ${STATUS[r.status][1]}.`), chips: r.status === 'cancelled' || r.status === 'declined' ? [MENU(l)[3]] : [chip(l, 'Cancel my booking', 'إلغاء الحجز')] }, 'booking status', null, 'Saved requests');
    }
    if (k === 'human') { start('human', {}); return done(ask(s, now), 'talk to a person', conf, 'Message form'); }
    if (k === 'book' && !found.some(f => f.k === 'walkin' || f.k === 'cancelpolicy')) {
      const said = any(t, ['it', 'that', 'this', 'one']) && !ids.length ? s.ctx.service : ids[0];
      start('book', {}); if (said) s.slots.service = said; if (s.ctx.size) s.slots.size = s.ctx.size;
      const r = fill(s, text, t, now), a = ask(s, now);
      if (r === 'closed') a.text = closedText(s.slots, l) + '\n\n' + a.text;
      else if (typeof r === 'string') a.text = tr(r, l) + '\n\n' + a.text;
      return done(a, 'booking', conf, 'Booking steps');
    }
    if (k === 'bot') return ok({ text: KB.faqs.bot[l], chips: MENU(l) }, 'who am I talking to', null, 'Knowledge base: about');

    const bookIt = id => chip(l, 'Book ' + svc(id, 'en').toLowerCase(), 'احجز ' + svc(id, 'ar'));
    if (found.some(f => f.k === 'difference') && ids.length >= 1) {
      const pair = ids.length >= 2 ? ids.slice(0, 2) : ['color', 'highlights'].includes(ids[0]) ? ['color', 'highlights'] : ['keratin', 'blowdry'].includes(ids[0]) ? ['keratin', 'blowdry'] : ['makeup', 'bridal'].includes(ids[0]) ? ['makeup', 'bridal'] : null;
      if (pair) return ok({ text: pair.map(id => `${svc(id, l)}: ${KB.services[id].about[l]}`).join('\n\n'), cards: pair, size: s.ctx.size, chips: pair.map(bookIt) }, 'compare services', .9, 'Knowledge base: services');
    }
    /* one or two factual questions in the same message */
    const bare = !any(t, ['price', 'cost', 'how much', 'سعر', 'بكم', 'اسعار', 'تكلفه', 'ارخص', 'cheaper']); // "كم" alone also starts other questions
    const facts = found.filter(f => INFO.includes(f.k) && f.score >= .9).filter((f, i, a) => !(f.k === 'price' && bare && a.length > 1)).filter((f, i, a) => !(f.k === 'price' && a.some(o => o.k === 'duration')) || any(t, ['price', 'cost', 'how much', 'سعر', 'بكم', 'كم سعر'])).slice(0, 2);
    if (facts.length && !(goal && !ids.length && ['price', 'duration', 'prep'].includes(facts[0].k))) {
      const need = facts.some(f => ['price', 'duration', 'prep'].includes(f.k)), wide = any(t, ['prices', 'services', 'list', 'all', 'اسعار', 'اسعاركم', 'خدمات']);
      const about = ids.length ? ids.slice(0, 2) : need && !wide && s.ctx.service ? [s.ctx.service] : [];
      const cards = about.length && facts[0].k === 'price' ? about : undefined;
      const extra = facts.some(f => f.k === 'discount') ? NOMISS(l).slice(0, 1) : [];
      return ok({ text: facts.map(f => info(f.k, text, about, s.ctx.size, now, l)).join('\n\n'), cards, size: s.ctx.size, chips: [...extra, ...(about[0] ? [bookIt(about[0])] : []), ...MENU(l).filter(c => about.length ? c !== MENU(l)[3] : true)].slice(0, 4) }, facts.map(f => f.k).join(' + '), null, 'Knowledge base: ' + facts.map(f => f.k).join(', '));
    }
    if (goal && !ids.length || budget || k === 'recommend') {
      let list = goal ? KB.goals[goal].ids : null, text2 = goal ? KB.goals[goal].why[l] : '';
      if (budget) {
        const sz = s.ctx.size || 'short', all = list || Object.keys(KB.services).sort((a, b) => KB.services[b].price[sz] - KB.services[a].price[sz]), fit = all.filter(id => KB.services[id].price[sz] <= budget).slice(0, 2);
        const head = fit.length ? L(l, `Within ${money(budget, l)} for hair ${KB.sizes[sz].en.toLowerCase()}, these fit:`, `ضمن ${money(budget, l)} للشعر ${KB.sizes[sz].ar}، هذي تناسبك:`) : L(l, `Nothing suitable fits ${money(budget, l)}. These are the closest options:`, `ما فيه خيار مناسب ضمن ${money(budget, l)}. هذي أقرب الخيارات:`);
        list = fit.length ? fit : all.slice().sort((a, b) => KB.services[a].price[sz] - KB.services[b].price[sz]).slice(0, 2); text2 = (goal ? text2 + '\n\n' : '') + head;
      }
      if (!list) return ok({ text: tr('goalask', l), chips: [chip(l, 'Frizzy hair', 'شعري هايش'), chip(l, 'Cover grey hair', 'أغطي الشيب'), chip(l, 'A new look', 'أبي لوك جديد'), chip(l, 'Split ends', 'أطراف متقصفة', 'I have split ends'), chip(l, 'A wedding or party', 'عندي زواج أو حفلة')] }, 'recommendation', .85, 'Recommendation rules');
      s.ctx.service = list[0];
      return ok({ text: text2, cards: list, size: s.ctx.size, chips: list.map(bookIt) }, 'recommendation' + (goal ? ': ' + (goal === 'newlook' ? 'new look' : goal) : ''), .9, 'Recommendation rules');
    }
    if (ids.length) return ok({ text: ids.slice(0, 2).map(id => KB.services[id].about[l] + ' ' + L(l, `It takes ${KB.services[id].time.en}.`, `المدة ${KB.services[id].time.ar}.`)).join('\n\n'), cards: ids.slice(0, 2), size: s.ctx.size, chips: [bookIt(ids[0]), chip(l, 'Price', 'السعر', 'How much is it?', 'كم السعر؟'), chip(l, 'How to prepare', 'كيف أتجهز؟', 'How do I prepare?')] }, 'service: ' + ids.slice(0, 2).join(', '), .88, 'Knowledge base: services');
    if (size && t.length <= 4) return ok({ text: priceText([], size, l), chips: MENU(l).slice(1) }, 'hair length', .8, 'Knowledge base: price');
    if (k === 'services') return ok({ text: L(l, 'We offer eight services. Tell me which one interests you:', 'عندنا ثمان خدمات. أي وحدة تهمك؟'), chips: Object.keys(KB.services).map(id => ({ label: svc(id, l), send: svc(id, l) })) }, 'services', null, 'Knowledge base: services');
    if (any(t, NO) && t.length <= 2) return ok({ text: L(l, 'All right. I am here if you need anything.', 'تمام، أنا موجود إذا احتجتي شيء.'), chips: MENU(l) }, 'no', .9, 'Small talk');
    if (k === 'thanks' || k === 'bye') return ok({ text: tr(k, l), chips: k === 'thanks' ? MENU(l) : [] }, k, .95, 'Small talk');
    if (k === 'greet' && t.length <= 5) return ok({ text: tr('hello', l), chips: MENU(l) }, 'greeting', .95, 'Small talk');

    s.misses++; s.lastMiss = text; effects.push({ type: 'miss', text, at: now.getTime() });
    return done({ text: tr(s.misses >= 2 ? 'miss2' : 'miss1', l), chips: s.misses >= 2 ? [chip(l, 'Yes', 'نعم'), ...MENU(l).slice(0, 2)] : NOMISS(l), miss: true }, 'not understood', .2, 'No match');
  }


  const api = { fresh, respond, fmtDate, fmtTime, clock, MENU, hello: l => ({ text: tr('hello', l), chips: MENU(l), lang: l }), MAX };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(typeof self !== 'undefined' ? self : this);
