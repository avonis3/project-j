// J. home page.
const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- 8 am: say yes or no ----------
const picks = [...document.querySelectorAll('[data-pick]')];
let at = 0;
function deal() {
  picks.forEach((p, i) => { const d = i - at; p.dataset.at = d; p.inert = d !== 0; p.style.zIndex = 9 - i; });
  const end = document.querySelector('.deck__end'), yes = picks.filter((p) => p.classList.contains('is-yes')).length;
  end.hidden = at < picks.length;
  if (!end.hidden) end.querySelector('[data-end]').textContent = yes ? `You said yes to ${yes}. J takes it from here.` : 'No problem. J keeps looking.';
}
$('deck').addEventListener('click', (e) => {
  if (e.target.closest('[data-again]')) { at = 0; picks.forEach((p) => p.classList.remove('is-yes', 'is-no')); deal(); picks[0].querySelector('[data-yes]').focus({ preventScroll: true }); return; }
  const b = e.target.closest('.yn'); if (!b) return;
  picks[at].classList.add(b.dataset.yes != null ? 'is-yes' : 'is-no');
  at += 1; deal();
  (at < picks.length ? picks[at].querySelector('[data-yes]') : document.querySelector('[data-again]')).focus({ preventScroll: true });
});
deal();

// ---------- J rolls down the day as you scroll ----------
const line = document.querySelector('#path path'), box = document.querySelector('.day__path'), ball = $('follow');
const len = line.getTotalLength();
let queued = false;
function move() {
  queued = false;
  const r = box.getBoundingClientRect();
  const t = Math.min(1, Math.max(0, (innerHeight * 0.55 - r.top) / r.height));
  const at_ = (k) => { const q = line.getPointAtLength(len * k); return [q.x * r.width / 100, q.y * r.height / 100]; };
  const [x, y] = at_(t), [x2] = at_(Math.min(1, t + 0.01));
  ball.style.transform = `translate(${x}px, ${y}px) rotate(${Math.max(-22, Math.min(22, (x2 - x) * 1.2))}deg)`;
}
const ask = () => { if (!queued) { queued = true; requestAnimationFrame(move); } };
if (!calm) addEventListener('scroll', ask, { passive: true });
addEventListener('resize', ask); move();

// ---------- Assist or Autopilot: the same day, with or without your yes ----------
const SAY = { assist: 'You say yes or no. J does the rest.', autopilot: 'J picks and applies. You relax.' };
document.querySelector('.tog').addEventListener('click', (e) => {
  const b = e.target.closest('[data-tog]'); if (!b) return;
  const k = b.dataset.tog;
  document.querySelectorAll('[data-tog]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  document.querySelectorAll('[data-for]').forEach((x) => { x.hidden = x.dataset.for !== k; });
  $('togP').textContent = SAY[k];
});

// ---------- Logged in, messages ----------
// Back on the home page, the plan is chosen afresh. An earlier tap on a paid plan never sticks.
addEventListener('pageshow', () => sessionStorage.removeItem('j3.plan'));
let tt;
function toast(text) { $('toast').textContent = text; $('toast').classList.add('is-on'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('is-on'), 6000); }
if (J.getProfile()) document.querySelectorAll('[data-in]').forEach((a) => { a.textContent = a.dataset.in; a.href = 'app.html#jobs'; });
// Your answers are already here, so a plan starts straight away.
if (J.getProfile()) document.querySelectorAll('[data-plan]').forEach((a) => { a.href = 'app.html#jobs'; a.addEventListener('click', () => sessionStorage.setItem('j3.plan', a.dataset.plan)); });
if (new URLSearchParams(location.search).get('deleted')) { toast('Your account and answers are deleted.'); history.replaceState(null, '', location.pathname); }

// ---------- DEMO ONLY: compare the hero pictures ----------
document.addEventListener('DOMContentLoaded', () => {
  const bar = $('protoBar'); if (!bar) return;
  const all = { phone: $('pic').innerHTML, ...window.PICTURES }, NAME = { phone: 'Phone', planes: 'Paper planes', kites: 'Kites' };
  const show = (k) => { $('pic').innerHTML = all[k]; document.querySelector('.hero').dataset.pic = k; bar.querySelectorAll('[data-pic]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.pic === k))); try { localStorage.setItem('j3.pic', k); } catch {} };
  bar.insertAdjacentHTML('beforeend', `<div class="proto__plans" role="group" aria-label="Compare pictures"><span>Picture</span>${Object.keys(NAME).map((k) => `<button type="button" data-pic="${k}">${NAME[k]}</button>`).join('')}</div>`);
  bar.addEventListener('click', (e) => { const b = e.target.closest('[data-pic]'); if (b) show(b.dataset.pic); });
  const was = localStorage.getItem('j3.pic'); show(all[was] ? was : 'phone');
});
