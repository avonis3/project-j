// J. the little face (the dot of the J), a tile for each company, and the paper plane that leaves when you apply.
(function () {
  const COLORS = [['#B3A6F5', '#9A8AEC'], ['#86D3C4', '#62BFAE'], ['#FFD27C', '#FBBF55'], ['#FFB9D0', '#F99DBC'], ['#A9C6FA', '#87AEF3']];
  if (!document.getElementById('jay')) document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <symbol id="jay" viewBox="-50 -50 100 100" overflow="visible"><circle r="46" fill="#241C4A"/><circle cx="8" cy="-19" r="9.500" fill="#FF9A86"/><path d="M8-3V13a11 11 0 0 1-22 0" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/></symbol>
    <symbol id="case" viewBox="-50 -50 100 100" overflow="visible"><path d="M-16-22v-8a8 8 0 0 1 8-8H8a8 8 0 0 1 8 8v8" fill="none" stroke="var(--k2)" stroke-width="8"/><rect x="-44" y="-24" width="88" height="62" rx="14" fill="var(--k)"/><path d="M-44 2Q0 20 44 2V24a14 14 0 0 1-14 14H-30A14 14 0 0 1-44 24Z" fill="var(--k2)"/><rect x="-7" y="4" width="14" height="14" rx="4" fill="#fff"/></symbol>
    <symbol id="plane" viewBox="-50 -50 100 100" overflow="visible"><path d="M-46-4L46-40L10 40L-4 10Z" fill="#fff"/><path d="M46-40L-4 10L-10 36L8 18Z" fill="#D9D2F5"/><path d="M46-40L-4 10L10 40Z" fill="#F1EEFD"/></symbol>
  </defs></svg>`);
  const jay = (cls = '') => `<svg class="jay ${cls}" viewBox="-50 -50 100 100" aria-hidden="true"><use href="#jay" x="-50" y="-50" width="100" height="100"/></svg>`;
  const color = (name) => COLORS[[...String(name)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % COLORS.length];
  const av = (name) => { const [a, b] = color(name); return `<span class="av" style="--k:${a};--k2:${b}" aria-hidden="true"><b>${String(name).trim().charAt(0).toUpperCase().replace(/[<>&"]/, '')}</b></span>`; };
  // Behind a result: one briefcase for each job that fits, up to nine.
  function sky(n) {
    const spots = [[8, 34, 74], [91, 30, 84], [17, 68, 52], [83, 70, 56], [11, 10, 40], [77, 12, 48], [5, 88, 40], [95, 86, 40], [24, 16, 34]];
    return `<div class="sky" aria-hidden="true">${spots.slice(0, Math.min(9, n)).map(([x, y, s], i) => { const [a, b] = COLORS[i % COLORS.length]; return `<svg viewBox="-50 -50 100 100" style="left:${x}%;top:${y}%;width:${s}px;--k:${a};--k2:${b};animation-delay:${-i * 1.3}s, ${i * 90}ms"><use href="#case" x="-50" y="-50" width="100" height="100"/></svg>`; }).join('')}</div>`;
  }
  function fly() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const d = document.createElement('div'); d.className = 'flyoff'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = '<svg viewBox="-50 -50 100 100"><use href="#plane" x="-50" y="-50" width="100" height="100"/></svg>';
    document.body.append(d); setTimeout(() => d.remove(), 1900);
  }
  document.querySelectorAll('[data-jay]').forEach((x) => { x.innerHTML = jay(); });
  window.K = { jay, av, sky, fly };
})();
