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

// ---------- J follows the string down the day as you scroll ----------
const line = document.querySelector('#path path'), box = document.querySelector('.day__path'), kite = $('follow');
const len = line.getTotalLength();
let queued = false;
function move() {
  queued = false;
  const r = box.getBoundingClientRect();
  const t = Math.min(1, Math.max(0, (innerHeight * 0.55 - r.top) / r.height));
  const at_ = (k) => { const q = line.getPointAtLength(len * k); return [q.x * r.width / 100, q.y * r.height / 100]; };
  const [x, y] = at_(t), [x2] = at_(Math.min(1, t + 0.01));
  kite.style.transform = `translate(${x}px, ${y}px) rotate(${Math.max(-22, Math.min(22, (x2 - x) * 1.2))}deg)`;
}
const ask = () => { if (!queued) { queued = true; requestAnimationFrame(move); } };
if (!calm) addEventListener('scroll', ask, { passive: true });
addEventListener('resize', ask); move();

// ---------- Logged in, waiting list, messages ----------
let tt;
function toast(text) { $('toast').textContent = text; $('toast').classList.add('is-on'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('is-on'), 6000); }
if (J.getProfile()) document.querySelectorAll('[data-out]').forEach((x) => { x.hidden = true; });
if (J.getProfile()) document.querySelectorAll('[data-in]').forEach((a) => { a.textContent = a.dataset.in; a.href = 'app.html#jobs'; });
document.querySelectorAll('[data-plan]').forEach((a) => a.addEventListener('click', async (e) => {
  if (!J.getProfile()) return;
  e.preventDefault(); await J.joinWaitlist(a.dataset.plan); toast(`You’re on the ${a.dataset.plan === 'assist' ? 'Assist' : 'Autopilot'} list.`);
}));
if (new URLSearchParams(location.search).get('deleted')) { toast('Your account and answers are deleted.'); history.replaceState(null, '', location.pathname); }
