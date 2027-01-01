(() => {
  if (typeof document === 'undefined' || window.__listobookWidgetLoaded || window.__citaWidgetLoaded) return;
  window.__listobookWidgetLoaded = true;
  window.__citaWidgetLoaded = true;

  const script = document.currentScript || document.querySelector('script[src*="widget.js"]');
  if (!script) return;

  const rawColor = (script.getAttribute('data-color') || '#9b6b4a').trim();
  const color = /^#[0-9a-f]{3,8}$/i.test(rawColor) ? rawColor : '#9b6b4a';
  const lang = (script.getAttribute('data-lang') || '').trim().toLowerCase();
  const label = (script.getAttribute('data-label') || (lang === 'es' ? 'Reserva ahora' : 'Book now')).trim();
  const pos = (script.getAttribute('data-position') || 'right').toLowerCase() === 'left' ? 'left' : 'right';
  const business = (script.getAttribute('data-business') || '').trim();
  const dataUrl = (script.getAttribute('data-url') || '').trim();

  function contrastColor(hex) {
    const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    if (!m) return '#fff';
    const [r, g, b] = [1, 2, 3].map(i => {
      const c = parseInt(m[i], 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.204 ? '#1e1916' : '#fff';
  }

  function resolveBookingUrl() {
    let base = dataUrl;
    if (!base) {
      try {
        const scriptOrigin = new URL(script.src, location.href);
        base = new URL('./index.html', scriptOrigin).href;
      } catch {
        base = business ? `https://listobook.com/${encodeURIComponent(business)}` : 'https://listobook.com/';
      }
    }
    try {
      const u = new URL(base, location.href);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return '';
      u.searchParams.set('embed', '1');
      if (lang === 'en' || lang === 'es') u.searchParams.set('lang', lang);
      return u.href;
    } catch {
      return '';
    }
  }

  const iframeUrl = resolveBookingUrl();
  if (!iframeUrl) return;

  const fg = contrastColor(color);
  const style = document.createElement('style');
  style.textContent = `
    .cita-w-btn{position:fixed;bottom:20px;${pos}:20px;z-index:2147483000;display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:0 22px;border:0;border-radius:999px;background:${color};color:${fg};font:600 14px/1 system-ui,-apple-system,sans-serif;cursor:pointer;box-shadow:0 12px 30px rgba(0,0,0,.24);transition:transform .16s,opacity .16s}
    .cita-w-btn:hover{transform:translateY(-2px);opacity:.96}
    .cita-w-btn:focus-visible{outline:3px solid ${color};outline-offset:3px}
    .cita-w-bg{position:fixed;inset:0;z-index:2147483001;background:rgba(18,14,11,.62);backdrop-filter:blur(5px);display:flex;align-items:center;justify-content:center;padding:16px}
    .cita-w-bg[hidden]{display:none}
    .cita-w-box{width:100%;max-width:980px;height:min(88vh,780px);background:#faf7f2;border-radius:20px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 24px 64px rgba(0,0,0,.36)}
    .cita-w-hd{display:flex;align-items:center;justify-content:space-between;padding:10px 14px 10px 18px;background:#1e1916;color:#f6f0e8;font:600 14px/1.2 system-ui,-apple-system,sans-serif}
    .cita-w-x{background:transparent;border:0;color:#f6f0e8;font-size:24px;line-height:1;width:36px;height:36px;border-radius:999px;cursor:pointer}
    .cita-w-x:hover{background:rgba(255,255,255,.14)}
    .cita-w-fr{border:0;width:100%;flex:1;background:#faf7f2}
    @media(max-width:640px){.cita-w-bg{padding:0}.cita-w-box{height:100%;max-width:none;border-radius:0}}
  `;
  document.head.appendChild(style);

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'cita-w-btn';
  btn.textContent = label;
  btn.setAttribute('aria-haspopup', 'dialog');

  const bg = document.createElement('div');
  bg.className = 'cita-w-bg';
  bg.hidden = true;

  const box = document.createElement('div');
  box.className = 'cita-w-box';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', label);

  const hd = document.createElement('div');
  hd.className = 'cita-w-hd';
  const titleEl = document.createElement('span');
  titleEl.textContent = label;
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'cita-w-x';
  closeBtn.setAttribute('aria-label', lang === 'es' ? 'Cerrar' : 'Close');
  closeBtn.textContent = '×';
  hd.append(titleEl, closeBtn);

  const frame = document.createElement('iframe');
  frame.className = 'cita-w-fr';
  frame.title = label;
  frame.loading = 'lazy';

  box.append(hd, frame);
  bg.appendChild(box);

  let lastFocus = null;
  function openWidget() {
    lastFocus = document.activeElement;
    if (!frame.src) frame.src = iframeUrl;
    bg.hidden = false;
    closeBtn.focus();
  }
  function closeWidget() {
    if (bg.hidden) return;
    bg.hidden = true;
    lastFocus?.focus?.();
  }

  btn.addEventListener('click', openWidget);
  closeBtn.addEventListener('click', closeWidget);
  bg.addEventListener('click', e => { if (e.target === bg) closeWidget(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !bg.hidden) closeWidget(); });

  const mount = () => {
    document.body.append(btn, bg);
  };
  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount, { once: true });
})();
