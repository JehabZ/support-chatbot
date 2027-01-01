/* User interface: React with htm templates, so the page needs no build step. */
{
  const { useState, useEffect, useRef } = React;
  const html = htm.bind(React.createElement);
  const KEY = 'ghosn-salon-v1', clone = o => JSON.parse(JSON.stringify(o));

  const UI = {
    en: { chats: 'Chats', chat: 'Chat', inbox: 'Salon inbox', fresh: 'New chat', placeholder: 'Type your question', send: 'Send', online: 'Automated assistant', del: 'Delete chat', sample: 'Sample', none: 'No requests yet. Book something in the chat and it appears here.', confirm: 'Confirm', decline: 'Decline', status: { new: 'New', confirmed: 'Confirmed', declined: 'Declined', cancelled: 'Cancelled' }, booking: 'Booking', message: 'Message', why: 'How the last reply was chosen', topic: 'Topic', source: 'Source', match: 'Match', missed: 'Questions it could not answer', nomiss: 'None so far.', reset: 'Reset demo', typing: 'Writing a reply', mins: 'from', wait: 'Wait for the reply', from: 'to' },
    ar: { chats: 'المحادثات', chat: 'المحادثة', inbox: 'طلبات الصالون', fresh: 'محادثة جديدة', placeholder: 'اكتبي سؤالك', send: 'إرسال', online: 'مساعد آلي', del: 'حذف المحادثة', sample: 'عينة', none: 'لا توجد طلبات. احجزي من المحادثة ويظهر الطلب هنا.', confirm: 'تأكيد', decline: 'اعتذار', status: { new: 'جديد', confirmed: 'مؤكد', declined: 'معتذر عنه', cancelled: 'ملغي' }, booking: 'حجز', message: 'رسالة', why: 'كيف اختار الرد الأخير', topic: 'الموضوع', source: 'المصدر', match: 'التطابق', missed: 'أسئلة لم يستطع الإجابة عنها', nomiss: 'لا يوجد حتى الآن.', reset: 'إعادة ضبط العرض', typing: 'يكتب الرد', wait: 'انتظر الرد', from: 'إلى' },
  };

  // The page opens in Arabic; ?lang=en opens it in English.
  const ASKED = (/[?&]lang=(ar|en)\b/.exec(location.search) || [])[1];

  /* ---------- drawing: a lock of hair treated the way the service treats it ---------- */
  const WAVE = (x, a) => `M${x} 4C${x + a} 24 ${x - a} 44 ${x} 64S${x + a} 92 ${x} 106`, LINE = (x, end = 106) => `M${x} 4V${end}`;
  const XS = Array.from({ length: 21 }, (_, i) => 20 + i * 14);
  function Look({ id, label }) {
    const strands = (d, on) => XS.map((x, i) => html`<path key=${x} className=${on(i) ? 'on' : ''} d=${d(x, i)}/>`);
    const art = {
      cut: () => html`${strands((x, i) => LINE(x, 74), () => false)}<path className="snip" d="M8 84H312"/>${XS.map((x, i) => html`<path key=${'t' + x} className="bit" d=${`M${x} ${92 + i % 3 * 3}l${i % 2 ? 4 : -4} 8`}/>`)}`,
      blowdry: () => strands(x => WAVE(x, 16), i => i % 7 === 3),
      color: () => strands(x => WAVE(x, 7), () => true),
      highlights: () => strands(x => WAVE(x, 7), i => i % 3 === 1),
      keratin: () => html`${strands(x => LINE(x), () => false)}<path className="shine" d="M10 40Q160 62 310 40"/>`,
      nails: () => [0, 1, 2, 3, 4].map(i => html`<rect key=${i} className="nail" x=${30 + i * 54} y=${[34, 18, 12, 18, 34][i]} width="38" height="76" rx="19"/>`),
      makeup: () => html`<rect className="case" x="34" y="52" width="40" height="54" rx="4"/><path className="nail" d="M40 52V26q0-6 6-9l22-9v44z"/>${[0, 1, 2].map(i => html`<circle key=${i} className=${i === 1 ? 'nail' : 'pan'} cx=${140 + i * 66} cy="62" r="27"/>`)}`,
      bridal: () => html`${strands(x => WAVE(x, 10), () => false)}${[[62, 38], [112, 64], [162, 34], [212, 62], [262, 36]].map(([x, y]) => html`<g key=${x}>${[0, 72, 144, 216, 288].map(a => html`<circle key=${a} className="petal" r="8" cx=${x + 10 * Math.cos(a * Math.PI / 180)} cy=${y + 10 * Math.sin(a * Math.PI / 180)}/>`)}<circle className="nail" cx=${x} cy=${y} r="5"/></g>`)}`,
    };
    return html`<svg className="look" viewBox="0 0 320 110" role="img" aria-label=${label}>${art[id]()}</svg>`;
  }

  /* ---------- conversation helpers ---------- */
  let seq = 0; const uid = () => Date.now().toString(36) + (seq++).toString(36);
  const newChat = (lang, extra) => ({ id: uid(), at: Date.now(), state: Engine.fresh(lang), msgs: [{ who: 'bot', ...Engine.hello(lang) }], ...extra });

  // One turn through the rules. Returns new data; never changes the old.
  function turn(data, chatId, text, opt = {}) {
    const d = clone(data), c = d.chats.find(x => x.id === chatId); if (!c) return data;
    if (!opt.noUser) c.msgs.push({ who: 'me', text, lang: /[\u0621-\u064A]/.test(text) ? 'ar' : 'en' });
    const now = new Date(), mine = d.requests.filter(r => r.chat === chatId || (!r.sample && !c.sample));
    const r = Engine.respond(c.state, text, { now, requests: mine, nextId: d.nextId });
    c.state = r.state; c.at = now.getTime();
    c.msgs.push({ who: 'bot', ...r.reply });
    for (const e of r.effects) {
      if (e.type === 'create') { d.requests.push({ ...e.request, chat: chatId, sample: c.sample }); d.nextId++; }
      if (e.type === 'status') d.requests.find(x => x.ref === e.ref).status = e.status;
      if (e.type === 'miss') d.missed.unshift({ text: e.text, sample: c.sample });
    }
    d.missed = d.missed.slice(0, 20); return d;
  }
  // The sample chats are made by the same engine, so they show its real output.
  function seed(lang) {
    let d = { lang: 'en', chats: [], active: null, requests: [], missed: [], nextId: 1 };
    let day = Engine.clock(new Date()).day + 2 * 864e5; if (new Date(day).getUTCDay() === 5) day += 864e5; // not a Friday
    const iso = new Date(day).toISOString().slice(0, 10);
    const add = (lang, turns) => { const c = newChat(lang, { sample: true }); d.chats.push(c); turns.forEach(q => { d = turn(d, c.id, q); }); return c.id; };
    add('en', ['Do you sell gift cards?', 'I want to book highlights for long hair on ' + iso + ' at 11 am', 'Maya', '0555550123', 'Yes, send it']);
    add('ar', ['السلام عليكم', 'بكم المناكير؟', 'احجز مناكير ' + iso + ' الساعة 4 العصر', 'نورة', '0555550188', 'نعم، أرسل']);
    d.requests[0].status = 'confirmed';
    const talk = { ar: ['شعري هايش وعندي زواج بعد أسبوعين، وش تنصحوني؟', 'كم سعر الكيراتين للشعر الطويل؟ وأنتم فاتحين يوم الجمعة؟'], en: ['My hair is frizzy. What do you recommend?', 'How much is keratin for long hair, and are you open on Friday?'] };
    const open = add(lang, talk[lang]); d.active = open; d.lang = lang;
    d.chats.forEach((c, i) => { c.at -= (d.chats.length - 1 - i) * 36e5; }); return d;
  }
  function load() { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && Array.isArray(d.chats) && d.chats.some(c => c.id === d.active)) return ASKED ? { ...d, lang: ASKED } : d; } catch (e) { /* storage blocked: the demo still works for this visit */ } return seed(ASKED || 'ar'); }

  /* ---------- messages ---------- */
  function Message({ m, l, last, onChip, busy }) {
    const dir = m.lang === 'ar' ? 'rtl' : 'ltr', ml = m.lang || l;
    return html`<li className=${'msg ' + m.who}>
      <div className="bubble" dir=${dir} lang=${ml}>
        <p>${m.text || html`<span className="dots" aria-label=${UI[l].typing}><i/><i/><i/></span>`}</p>
        ${m.summary && html`<dl>${m.summary.map(([k, v]) => html`<div key=${k}><dt>${k}</dt><dd dir="auto">${v}</dd></div>`)}</dl>`}
        ${m.cards && html`<div className="cards">${m.cards.map(id => { const s = KB.services[id]; return html`<article key=${id}>
          <${Look} id=${id} label=${s.name[ml]}/>
          <h3>${s.name[ml]}</h3>
          <b>${m.size || s.price.short === s.price.long ? s.price[m.size || 'short'].toLocaleString('en-US') : s.price.short.toLocaleString('en-US') + ' – ' + s.price.long.toLocaleString('en-US')} ${ml === 'ar' ? 'ريال' : 'SAR'}</b><span>${s.time[ml]}</span>
        </article>`; })}</div>`}
      </div>
      ${last && m.chips && m.chips.length > 0 && html`<div className="chips" dir=${dir}>${m.chips.map(c => html`<button key=${c.label} type="button" disabled=${busy} onClick=${() => onChip(c.send)}>${c.label}</button>`)}</div>`}
    </li>`;
  }

  function Inbox({ data, t, l, setStatus }) {
    const list = data.requests.slice().reverse(), chat = data.chats.find(c => c.id === data.active);
    const last = chat && chat.msgs.slice().reverse().find(m => m.intent);
    return html`<aside className="inbox" aria-label=${t.inbox}>
      <h2>${t.inbox} <em>${list.filter(r => r.status === 'new').length} ${t.status.new}</em></h2>
      ${!list.length && html`<p className="empty">${t.none}</p>`}
      <ul className="reqs">${list.map(r => html`<li key=${r.ref} className=${r.status}>
        <header><b dir="ltr">${r.ref}</b><span className="tag">${t.status[r.status]}</span>${r.sample && html`<span className="samp">${t.sample}</span>`}</header>
        <p dir="auto">${r.type === 'booking' ? KB.services[r.service].name[l] + (r.size ? (l === 'ar' ? '، شعر ' : ', hair ') + (l === 'ar' ? KB.sizes[r.size].ar : KB.sizes[r.size].en.toLowerCase()) : '') : r.message}</p>
        <p className="when">${r.type === 'booking' ? `${Engine.fmtDate(r.date, l)}${l === 'ar' ? '،' : ','} ${Engine.fmtTime(r.time, l)}. ${r.price.toLocaleString('en-US')} ${l === 'ar' ? 'ريال' : 'SAR'}` : t.message}</p>
        <p className="when"><bdi>${r.name}</bdi>${l === 'ar' ? '،' : ','} <bdi dir="ltr">${r.phone}</bdi></p>
        ${r.status === 'new' && html`<div className="acts"><button type="button" onClick=${() => setStatus(r.ref, 'confirmed')} aria-label=${t.confirm + ' ' + r.ref}>${t.confirm}</button><button type="button" className="quiet" onClick=${() => setStatus(r.ref, 'declined')} aria-label=${t.decline + ' ' + r.ref}>${t.decline}</button></div>`}
      </li>`)}</ul>
      <h2>${t.why}</h2>
      ${last && html`<dl className="why" dir="ltr"><div><dt>${t.topic}</dt><dd>${last.intent}</dd></div><div><dt>${t.source}</dt><dd>${last.source}</dd></div>${last.confidence != null && html`<div><dt>${t.match}</dt><dd><span className="bar"><i style=${{ width: last.confidence + '%' }}/></span>${last.confidence}%</dd></div>`}</dl>`}
      <h2>${t.missed}</h2>
      ${data.missed.length ? html`<ul className="missed">${data.missed.slice(0, 5).map((q, i) => html`<li key=${i} dir="auto">${q.text}</li>`)}</ul>` : html`<p className="empty">${t.nomiss}</p>`}
    </aside>`;
  }

  /* ---------- app ---------- */
  function App() {
    const [data, setData] = useState(() => load());
    const [draft, setDraft] = useState('');
    const [view, setView] = useState('chat');
    const [pending, setPending] = useState(null); // {chat, text}: a reply being prepared
    const log = useRef(null), input = useRef(null), ref = useRef(data);
    ref.current = data;
    const l = data.lang, t = UI[l], chat = data.chats.find(c => c.id === data.active), busy = !!pending;

    useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* not saved */ } }, [data]);
    useEffect(() => { const e = log.current; if (e) e.scrollTop = e.scrollHeight; }, [data.active, chat.msgs.length, pending, view]);

    useEffect(() => { const h = document.documentElement; h.lang = l; h.dir = l === 'ar' ? 'rtl' : 'ltr'; }, [l]);

    const push = fn => setData(d => fn(d));
    async function send(raw) {
      const text = raw.trim(); if (!text || pending) return;
      const id = data.active; setDraft(''); setPending({ chat: id, text });
      await new Promise(r => setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 450));
      push(d => turn(d, id, text)); setPending(null);
    }
    const start = () => { const c = newChat(l); push(d => ({ ...d, chats: [...d.chats, c], active: c.id })); setView('chat'); setTimeout(() => input.current && input.current.focus(), 50); };
    const remove = id => push(d => { const chats = d.chats.filter(c => c.id !== id); if (!chats.length) chats.push(newChat(l)); return { ...d, chats, active: d.active === id ? chats[chats.length - 1].id : d.active }; });
    const setStatus = (r, status) => push(d => ({ ...d, requests: d.requests.map(x => x.ref === r ? { ...x, status } : x) }));
    const title = c => { const m = c.msgs.find(x => x.who === 'me'); return m ? m.text : t.fresh; };
    const shown = pending && pending.chat === chat.id;

    return html`<div className=${'app show-' + view} dir=${l === 'ar' ? 'rtl' : 'ltr'} lang=${l}>
      <div className="tabs" role="group" aria-label="View">${[['chats', t.chats], ['chat', t.chat], ['inbox', t.inbox]].map(([k, n]) => html`<button key=${k} type="button" aria-pressed=${view === k} onClick=${() => setView(k)}>${n}</button>`)}</div>
      <nav className="chats" aria-label=${t.chats}>
        <button type="button" id="new-chat" className="main" disabled=${busy} onClick=${start}>${t.fresh}</button>
        <ul>${data.chats.slice().sort((a, b) => b.at - a.at).map(c => html`<li key=${c.id} className=${c.id === data.active ? 'here' : ''}>
          <button type="button" className="open" disabled=${busy} aria-current=${c.id === data.active} onClick=${() => { push(d => ({ ...d, active: c.id })); setView('chat'); }}><span dir="auto">${title(c)}</span>${c.sample && html`<small>${t.sample}</small>`}</button>
          <button type="button" className="x" disabled=${busy} aria-label=${t.del} title=${t.del} onClick=${() => remove(c.id)}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg></button>
        </li>`)}</ul>
        <button type="button" id="reset" className="quiet" disabled=${busy} onClick=${() => { setData(seed(l)); setView('chat'); }}>${t.reset}</button>
      </nav>
      <section className="chat" aria-label=${t.chat}>
        <header><div><h2>${KB.business.name[l]}</h2><p>${t.online}</p></div><button type="button" id="lang" lang=${l === 'ar' ? 'en' : 'ar'} onClick=${() => push(d => { const n = l === 'ar' ? 'en' : 'ar', chats = d.chats.map(c => c.id === d.active && c.msgs.length === 1 ? { ...c, state: Engine.fresh(n), msgs: [{ who: 'bot', ...Engine.hello(n) }] } : c); return { ...d, lang: n, chats }; })}>${l === 'ar' ? 'English' : 'العربية'}</button></header>
        <ol className="log" ref=${log} aria-live="polite" tabIndex="0" aria-label=${t.chat}>
          ${chat.msgs.map((m, i) => html`<${Message} key=${i} m=${m} l=${l} busy=${busy} last=${i === chat.msgs.length - 1 && !shown} onChip=${send}/>`)}
          ${shown && html`<${Message} key="p1" l=${l} m=${{ who: 'me', text: pending.text, lang: /[\u0621-\u064A]/.test(pending.text) ? 'ar' : 'en' }}/><${Message} key="p2" l=${l} m=${{ who: 'bot', text: '', lang: l }}/>`}
        </ol>
        <form onSubmit=${e => { e.preventDefault(); send(draft); }}>
          <input ref=${input} id="message" autoComplete="off" dir="auto" maxLength="600" aria-label=${t.placeholder} placeholder=${t.placeholder} value=${draft} onChange=${e => setDraft(e.target.value)}/>
          <button type="submit" disabled=${busy || !draft.trim()}>${t.send}</button>
        </form>
      </section>
      <${Inbox} data=${data} t=${t} l=${l} setStatus=${setStatus}/>
    </div>`;
  }

  ReactDOM.createRoot(document.getElementById('app')).render(html`<${App}/>`);
}
