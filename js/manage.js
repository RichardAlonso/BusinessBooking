// The page behind a client's private booking link (?manage=<token>): see the visit, confirm it,
// move it, cancel it, or review it afterwards. `backend` is the server, or this device in the demo.

const DAYS = 14;
const MAX_AHEAD = 90;

export function createManage({ root, backend, h }) {
  const { t, tf, esc, $$, fmtD, fmtT, nm } = h;
  const fresh = () => ({ step: 'view', from: null, days: null, date: null, slots: null, anyone: false, pick: null, err: '' });
  let v = null, ui = fresh(), busy = false, note = '', stars = 5, words = '', dead = '', run = 0;

  const usd = c => $$((c || 0) / 100);
  const errText = r => {
    const code = r?.body?.error, k = 'mgE_' + code;
    if (!r || !code) return t('netErr');
    return t(k) === k ? (r.body.message || t('netErr')) : tf(k, { h: v?.business.cancelH ?? 24, p: usd(r.body.extraCents) });
  };
  const shift = (date, n) => { const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

  async function load() {
    const r = await backend.view().catch(() => null);
    if (r?.status === 200) { v = r.body; dead = ''; h.onView(v); } else dead = r?.status === 404 ? t('mgGone') : t('netErr');
    render();
  }

  async function act(fn, done) {
    if (busy) return;
    busy = true; ui.err = ''; render();
    const r = await fn().catch(() => null);
    busy = false;
    if (r?.status === 200) { v = r.body; ui = fresh(); note = done; h.onView(v); render(); root.querySelector('#mgNote')?.focus(); return; }
    ui.err = errText(r);
    const code = r?.body?.error;
    if (code === 'price_changed') ui.pick = { ...ui.pick, extraCents: r.body.extraCents };
    else if (['slot_taken', 'too_soon', 'closed'].includes(code)) { ui.pick = null; if (ui.date) { render(); return loadSlots(ui.date, true); } }
    // the visit changed while the page was open: show how it stands now
    else if (['cancelled', 'past', 'too_late', 'business_paused', 'reviewed', 'not_done'].includes(code)) { const e = ui.err; ui = fresh(); ui.err = e; return load(); }
    render();
  }

  async function loadDays(from) {
    const me = ++run;
    ui.from = from; ui.days = null; ui.date = null; ui.slots = null; ui.pick = null; ui.err = ''; render();
    const r = await backend.days(from, DAYS, ui.anyone).catch(() => null);
    if (me !== run || ui.step !== 'move') return;
    if (r?.status !== 200) { ui.days = []; ui.err = errText(r); render(); return; }
    ui.days = r.body.days;
    const first = ui.days.find(d => d.slots > 0);
    if (first) return loadSlots(first.date);
    render();
  }
  async function loadSlots(date, keepErr) {
    const me = ++run;
    ui.date = date; ui.slots = null; ui.pick = null; if (!keepErr) ui.err = ''; render();
    const r = await backend.slots(date, ui.anyone).catch(() => null);
    if (me !== run || ui.step !== 'move') return;
    ui.slots = r?.status === 200 ? r.body.slots : [];
    if (r?.status !== 200) ui.err = errText(r);
    render();
  }

  function click(k, val) {
    if (k === 'confirm') act(() => backend.confirm(), t('mgConfirmed'));
    else if (k === 'move') { ui = { ...fresh(), step: 'move' }; note = ''; loadDays(v.today); }
    else if (k === 'anyone') { ui.anyone = val === '1'; loadDays(ui.from); }
    else if (k === 'page') loadDays(shift(ui.from, +val * DAYS));
    else if (k === 'date') loadSlots(val);
    else if (k === 'time') { ui.pick = ui.slots.find(s => String(s.start) === val) || null; ui.err = ''; render(); root.querySelector('[data-k=save]')?.scrollIntoView({ block: 'nearest' }); }
    else if (k === 'save' && ui.pick) act(() => backend.move({ date: ui.date, start: ui.pick.start, anyone: ui.anyone, extraCents: ui.pick.extraCents || 0 }), t('mgMoved'));
    else if (k === 'cancel') { ui = { ...fresh(), step: 'cancel' }; note = ''; render(); root.querySelector('[data-k=cancelYes]')?.focus(); }
    else if (k === 'cancelYes') act(() => backend.cancel(), t('mgCancelled'));
    else if (k === 'back') { run++; ui = fresh(); render(); }
    else if (k === 'star') { words = root.querySelector('#mgText')?.value ?? words; stars = +val; render(); }
    else if (k === 'review') {
      words = (root.querySelector('#mgText')?.value || '').trim();
      if (!words) { ui.err = t('revNeedText'); render(); root.querySelector('#mgText')?.focus(); return; }
      act(() => backend.review({ rating: stars, text: words }), t('wRevThanks'));
    } else if (k === 'retry') { dead = ''; render(); load(); }
  }

  const btn = (k, label, cls = '', val = '') => `<button type="button" class="btn ${cls}" data-act="mg" data-k="${k}" data-v="${esc(val)}"${busy ? ' disabled' : ''}>${esc(label)}</button>`;

  function moveHtml() {
    const from = ui.from, last = shift(v.today, MAX_AHEAD);
    const to = shift(from, DAYS - 1);
    let x = `<h2>${t('mgMoveH')}</h2><div class="chips" role="group"><button type="button" class="chip sm" data-act="mg" data-k="anyone" data-v="0" aria-pressed="${!ui.anyone}">${esc(tf('mgSame', { s: v.visit.staff.join(' + ') || '—' }))}</button><button type="button" class="chip sm" data-act="mg" data-k="anyone" data-v="1" aria-pressed="${ui.anyone}">${t('mgAnyone')}</button></div>
    <div class="mg-page"><button type="button" class="chip sm" data-act="mg" data-k="page" data-v="-1" aria-label="${esc(t('mgEarlier'))}"${from <= v.today ? ' disabled' : ''}>‹</button><b>${esc(fmtD(from, { month: 'short', day: 'numeric' }))} – ${esc(fmtD(to > last ? last : to, { month: 'short', day: 'numeric' }))}</b><button type="button" class="chip sm" data-act="mg" data-k="page" data-v="1" aria-label="${esc(t('mgLater'))}"${shift(from, DAYS) > last ? ' disabled' : ''}>›</button></div>`;
    if (!ui.days) x += `<p class="mute">${t('loadingT')}</p>`;
    else {
      x += `<div class="mg-days">${ui.days.map(d => `<button type="button" class="chip sm" data-act="mg" data-k="date" data-v="${d.date}" aria-pressed="${ui.date === d.date}"${d.slots ? '' : ' disabled'}>${esc(fmtD(d.date, { weekday: 'short', day: 'numeric' }))}</button>`).join('')}</div>`;
      if (!ui.days.some(d => d.slots)) x += `<p class="mute">${t(ui.anyone ? 'mgNoDays' : 'mgNoDaysSame')}</p>`;
      else if (!ui.slots) x += `<p class="mute">${t('loadingT')}</p>`;
      else x += ui.slots.length
        ? `<div class="sgrid">${ui.slots.map(s => `<button type="button" class="chip sm" data-act="mg" data-k="time" data-v="${s.start}" aria-pressed="${ui.pick?.start === s.start}"><span>${fmtT(s.start)}</span>${s.extraCents ? `<span class="optag">+${usd(s.extraCents)}</span>` : ''}</button>`).join('')}</div>`
        : `<p class="mute">${t('noSlots')}</p>`;
    }
    if (ui.pick) {
      x += `<div class="sel-slot"><span>${esc(tf('selSlot', { d: fmtD(ui.date, { weekday: 'long', month: 'long', day: 'numeric' }), tm: fmtT(ui.pick.start), who: ui.pick.staff.join(' + ') }))}</span></div>`;
      if (ui.pick.extraCents) x += `<p class="warn small">${esc(tf('mgExtra', { p: usd(ui.pick.extraCents), total: usd(v.visit.priceCents + ui.pick.extraCents) }))}</p>`;
    }
    return x + `<div class="acts">${ui.pick ? btn('save', busy ? t('wait') : t('mgSave')) : ''}${btn('back', t('mgKeep'), 'ghost')}</div>`;
  }

  function cancelHtml() {
    return `<h2>${t('mgCancelH')}</h2><p>${t('mgCancelP')}${v.visit.creditsUsed ? ' ' + t('mgCredits') : ''}${v.visit.depositCents ? ' ' + esc(tf('mgDeposit', { p: usd(v.visit.depositCents), name: v.business.name })) : ''}</p>
    <div class="acts">${btn('cancelYes', busy ? t('wait') : t('mgCancelYes'), 'danger')}${btn('back', t('mgKeep'), 'ghost')}</div>`;
  }

  function viewHtml() {
    const s = v.visit, live = v.canConfirm;
    let x = '';
    if (live) {
      x += `<div class="acts mg-acts">${s.clientConfirmed ? '' : btn('confirm', busy ? t('wait') : t('mgConfirm'))}${v.canMove ? btn('move', t('mgMove'), 'ghost') : ''}${v.canChange ? btn('cancel', t('mgCancel'), 'ghost') : ''}</div>`;
      if (!v.canChange) x += `<p class="warn small">${esc(tf('mgTooLate', { h: v.business.cancelH, name: v.business.name }))}</p>`;
      else if (!v.canMove) x += `<p class="warn small">${esc(t('mgE_business_paused'))}</p>`;
      else x += `<p class="small mute">${esc(v.business.cancelH ? tf('mgUntil', { h: v.business.cancelH }) : t('mgUntilAny'))}</p>`;
    } else if (s.status === 'done') {
      x += v.reviewed ? `<p class="ok-line">✓ ${t('mgReviewed')}</p>`
        : `<h2>${t('mgRevH')}</h2><div class="starpick" role="group" aria-label="${esc(t('revRating'))}">${[1, 2, 3, 4, 5].map(n => `<button type="button" class="${n <= stars ? 'on' : ''}" data-act="mg" data-k="star" data-v="${n}" aria-label="${n}/5" aria-pressed="${n === stars}">★</button>`).join('')}</div><label class="field">${t('revText')}<textarea id="mgText" rows="3" maxlength="1000">${esc(words)}</textarea></label><p class="small mute">${esc(tf('mgRevP', { name: v.business.name }))}</p>${btn('review', busy ? t('wait') : t('mgRevSend'))}`;
    }
    if (!live && v.business.status === 'active' && v.business.slug) x += `<p style="margin-top:14px"><a class="btn${s.status === 'done' ? ' ghost' : ''}" href="${esc(h.bookUrl(v.business.slug))}">${t('mgAgain')}</a></p>`;
    return x;
  }

  function render() {
    if (dead || !v) {
      root.innerHTML = `<div class="mg-card">${dead ? `<h1>${t('mgH')}</h1><p role="alert">${esc(dead)}</p>${btn('retry', t('retry'), 'ghost')}` : `<p class="mute">${t('loadingT')}</p>`}</div>`;
      return;
    }
    const b = v.business, s = v.visit, tel = String(b.phone || '').replace(/[^\d+]/g, '');
    const badge = s.status === 'confirmed' ? (!v.canConfirm ? t('mgPast') : s.clientConfirmed ? `✓ ${t('mgOk')}` : t('mgBooked')) : t('st_' + s.status);
    root.innerHTML = `<div class="mg-card"><p class="eyebrow">${esc(b.name)}</p><h1>${esc(s.clientName ? tf('mgHi', { name: s.clientName }) : t('mgH'))}</h1>
      ${note ? `<p class="ok-line" id="mgNote" role="status" tabindex="-1">✓ ${esc(note)}</p>` : ''}${ui.err ? `<p class="warn" role="alert">${esc(ui.err)}</p>` : ''}
      <div class="mg-visit${s.status === 'cancelled' ? ' off' : ''}"><span class="badge${s.clientConfirmed && v.canConfirm ? ' ok' : ''}">${esc(badge)}</span>
        <b class="mg-when">${esc(fmtD(s.date, { weekday: 'long', month: 'long', day: 'numeric' }))} · ${fmtT(s.start)}</b>
        <span>${esc(nm(s.services))}</span><span class="mute">${esc([s.staff.length ? `${t('with')} ${s.staff.join(' + ')}` : '', `${s.durationMin} ${t('min')}`, usd(s.priceCents), s.depositCents ? `${t('paidDep')} ${usd(s.depositCents)}` : ''].filter(Boolean).join(' · '))}</span></div>
      ${ui.step === 'move' ? moveHtml() : ui.step === 'cancel' ? cancelHtml() : viewHtml()}
      <div class="mg-foot">${tel ? `<a class="soc-pill" href="tel:${esc(tel)}">${esc(tf('mgCall', { p: b.phone }))}</a>${tel.replace(/\D/g, '').length >= 10 ? `<a class="soc-pill" href="${esc(h.waLink(b.phone, tf('mgWa', { name: b.name, d: fmtD(s.date), tm: fmtT(s.start) })))}" target="_blank" rel="noopener">${t('chatWa')}</a>` : ''}` : ''}${b.address ? `<a class="soc-pill" href="${esc(h.mapsUrl(b.address))}" target="_blank" rel="noopener">${t('getDir')}</a>` : ''}</div>
      ${b.removeBranding ? '' : `<p class="small mute mg-by">${esc(t('poweredBy'))}</p>`}</div>`;
  }

  render();
  return { load, click, render };
}
