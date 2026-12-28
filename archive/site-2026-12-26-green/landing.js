// J. home page. One example job in the hero: change one answer and it fits.
const $ = (id) => document.getElementById(id);
$('dFlip').addEventListener('click', () => {
  const on = $('dFlip').getAttribute('aria-checked') !== 'true';
  $('dFlip').setAttribute('aria-checked', String(on));
  $('dRule').classList.toggle('is-no', !on);
  $('dVal').textContent = on ? 'in 1 month' : 'in 3 months';
  $('dAns').classList.toggle('is-ok', on);
  $('dAns').textContent = on ? 'Now this job fits you.' : 'Doesn’t fit. They need someone in 1 month.';
});

let tt;
function toast(text) { $('toast').textContent = text; $('toast').classList.add('is-on'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('is-on'), 6000); }

if (J.getProfile()) {
  document.querySelectorAll('[data-in]').forEach((a) => { a.textContent = a.dataset.in; a.href = 'app.html#jobs'; });
  document.querySelectorAll('[data-hide-in]').forEach((x) => { x.hidden = true; });
}
document.querySelectorAll('[data-plan]').forEach((a) => a.addEventListener('click', async (e) => {
  if (!J.getProfile()) return;
  e.preventDefault(); await J.joinWaitlist(a.dataset.plan); toast(`You’re on the ${a.dataset.plan === 'assist' ? 'Assist' : 'Autopilot'} list.`);
}));
if (new URLSearchParams(location.search).get('deleted')) {
  toast('Your account and answers are deleted.');
  history.replaceState(null, '', location.pathname);
}
