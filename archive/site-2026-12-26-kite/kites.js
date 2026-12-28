// J. the kites: J itself, a small kite for each company, and one that flies off when you apply.
(function () {
  const COLORS = [['#B3A6F5', '#9A8AEC'], ['#86D3C4', '#62BFAE'], ['#FFD27C', '#FBBF55'], ['#FFB9D0', '#F99DBC'], ['#A9C6FA', '#87AEF3']];
  const defs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <symbol id="kite" viewBox="-50 -52 100 120" overflow="visible"><path d="M0 40L15 64H-15Z" fill="var(--k2)"/><path d="M0-48L46 0L0 48L-46 0Z" fill="var(--k)"/><path d="M0-48L46 0L0 48Z" fill="var(--k2)"/><path d="M0-48V48M-46 0Q0-40 46 0" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.6"/></symbol>
    <symbol id="jay" viewBox="-50 -52 100 120" overflow="visible"><path d="M0 40L15 64H-15Z" fill="#F0705F"/><path d="M0-48L46 0L0 48L-46 0Z" fill="#FF9A86"/><path d="M0-48L46 0L0 48Z" fill="#FA8571"/><path d="M-46 0Q0-46 46 0" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.6"/><g class="eyes" fill="#241C4A"><ellipse cx="-11" cy="-2" rx="3.6" ry="5"/><ellipse cx="11" cy="-2" rx="3.6" ry="5"/></g><path d="M-8 10Q0 19 8 10" fill="none" stroke="#241C4A" stroke-width="3" stroke-linecap="round"/><circle cx="-20" cy="7" r="4.5" fill="#fff" fill-opacity=".45"/><circle cx="20" cy="7" r="4.5" fill="#fff" fill-opacity=".45"/></symbol>
  </defs></svg>`;
  document.body.insertAdjacentHTML('afterbegin', defs);
  const jay = (cls = '') => `<svg class="jay ${cls}" viewBox="-50 -52 100 120" aria-hidden="true"><use href="#jay" x="-50" y="-52" width="100" height="120"/></svg>`;
  const color = (name) => COLORS[[...String(name)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % COLORS.length];
  const av = (name) => { const [a, b] = color(name); return `<span class="av" style="--k:${a};--k2:${b}" aria-hidden="true"><svg viewBox="-50 -52 100 120"><use href="#kite" x="-50" y="-52" width="100" height="120"/></svg><b>${String(name).trim().charAt(0).toUpperCase().replace(/[<>&"]/, '')}</b></span>`; };
  // The sky behind a result: one kite for each job that fits, up to nine.
  function sky(n) {
    const spots = [[8, 34, 74], [91, 30, 84], [17, 68, 52], [83, 70, 56], [27, 14, 44], [73, 13, 48], [4, 82, 40], [96, 78, 40], [60, 7, 34]];
    return `<div class="sky" aria-hidden="true">${spots.slice(0, Math.min(9, n)).map(([x, y, s], i) => { const [a, b] = COLORS[i % COLORS.length]; return `<svg viewBox="-50 -52 100 120" style="left:${x}%;top:${y}%;width:${s}px;--k:${a};--k2:${b};animation-delay:${-i * 1.3}s, ${i * 90}ms"><use href="#kite" x="-50" y="-52" width="100" height="120"/></svg>`; }).join('')}</div>`;
  }
  function fly() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const d = document.createElement('div'); d.className = 'flyoff'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = jay();
    document.body.append(d); setTimeout(() => d.remove(), 1900);
  }
  document.querySelectorAll('[data-jay]').forEach((x) => { x.innerHTML = jay(); });
  window.K = { jay, av, sky, fly };
})();
