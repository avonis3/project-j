// J. landing page. The hero runs the real engine on the sample jobs, and the sections below
// it (what closed, what would reopen, a job's rules) follow whatever the visitor picks.
const D = window.JOBS_DATA;
const $ = (id) => document.getElementById(id);
const { esc, plural } = V;
const ROLES = ['Data Analyst', 'Customer Support Executive', 'Full Stack Developer', 'Sales Executive', 'Frontend Developer', 'Digital Marketing Executive', 'HR Recruiter', 'UI/UX Designer', 'Accounts Executive', 'Operations Executive', 'Business Analyst', 'QA Engineer', 'Content Writer', 'Product Manager'];
$('mRole').innerHTML = ROLES.map((r) => `<option>${r}</option>`).join('');
$('mCity').innerHTML = D.CITIES.map((c) => `<option ${c === 'Pune' ? 'selected' : ''}>${c}</option>`).join('');

let state;
function person() {
  const exp = $('mExp').value, none = exp === '0';
  const p = { roles: [$('mRole').value], cities: [$('mCity').value], modes: ['office', 'hybrid', 'remote'], jobTypes: ['fulltime'] };
  return none ? { ...p, stage: 'fresher', joinBy: { immediate: 'now', 30: '1m' }[$('mJoin').value] || 'later' } : { ...p, stage: 'working', exp, relExp: 'all', notice: $('mJoin').value };
}
function update() {
  const p = person(), b = M.board(p);
  state = { b, p };
  V.board($('hBoard'), b);
  $('hN').textContent = b.open.length;
  $('hT').textContent = `of ${b.total} sample ${p.roles[0]} jobs are open to you. ${b.near.length ? `${b.near.length} more ${b.near.length === 1 ? 'closes' : 'close'} on just one rule.` : ''}`;
  $('wTitle').textContent = `What closed the other ${b.total - b.open.length}`;
  const max = b.reasons[0]?.count || 1;
  $('wBars').innerHTML = b.reasons.map((r) => `<li><span class="bars__n">${r.count}</span><span class="bars__t">${esc(r.phrase)}</span>${r.near ? `<span class="bars__near">${r.near} only for this</span>` : '<span></span>'}<span class="bars__bar" aria-hidden="true"><i style="width:${(r.count / max) * 100}%"></i></span></li>`).join('');
  const ups = M.unlocks(p).slice(0, 3);
  $('gUnlocks').innerHTML = ups.length ? ups.map((u) => `<div class="unlock"><span class="unlock__gain">+${u.gain}</span><span class="unlock__body"><strong>${esc(u.title)}</strong><small>${esc(u.note)}</small></span></div>`).join('') : '<p>No single change reopens jobs here. The full check looks at more rules.</p>';
  const near = b.near.find((j) => b.why.get(j.id)[0] === 'notice') || b.near[0] || b.open[0];
  if (near) {
    const rows = M.ruleTable(near, p).filter((r) => r.you !== 'Not answered');
    $('gRules').innerHTML = `<h4 class="rules__t">${esc(near.title)}, ${esc(near.city)}</h4>${V.rules(rows)}`;
  }
  $('gSheet').innerHTML = V.callSheet({ ...p, currentCtc: p.stage === 'working' ? 6 : undefined, minCtc: p.stage === 'working' ? 8 : 4, skills: D.FAMILIES[D.familyOf(p.roles[0])].skills.slice(0, 3), result: p.stage === 'working' ? 'I cut a weekly report from 2 days to 3 hours' : 'I built a project 1,200 students used' });
}
const touched = new Set();   // only what the visitor changed is carried into the check
$('mad').addEventListener('change', (e) => { touched.add(e.target.name); update(); });
$('mad').addEventListener('submit', (e) => e.preventDefault());
V.boardTips($('hBoard'), $('hTip'), () => state);

// First view: every light is on, then this person's rules switch most of them off.
const all = M.board({ roles: ['Data Analyst'], jobTypes: ['fulltime'] });
V.board($('hBoard'), all); $('hN').textContent = all.total; $('hT').textContent = 'sample Data Analyst jobs. Now add your rules.';
setTimeout(update, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 900);

// Carry the sentence into the full check, so nobody answers twice.
$('heroGo').addEventListener('click', () => {
  if (J.getProfile()) return;
  const p = person();
  const d = {};
  if (touched.has('role')) d.roles = p.roles;
  if (touched.has('city')) { d.cities = p.cities; d.fromHome = true; }
  if (touched.has('exp') && p.exp) d.exp = p.exp;
  if (touched.has('join')) { if (p.stage === 'fresher') d.joinBy = p.joinBy; else d.notice = p.notice; }
  if (Object.keys(d).length) J.saveDraft(d);   // keep a check that's already in progress
});

if (J.getProfile()) {
  document.querySelectorAll('[data-in]').forEach((a) => { a.textContent = a.dataset.in; a.href = 'app.html#jobs'; });
  document.querySelectorAll('[data-hide-in]').forEach((a) => { a.hidden = true; });
}
document.querySelectorAll('[data-plan]').forEach((a) => a.addEventListener('click', async (e) => {
  if (!J.getProfile()) return;
  e.preventDefault(); await J.joinWaitlist(a.dataset.plan); location.href = 'app.html#profile';
}));
if (new URLSearchParams(location.search).get('deleted')) {
  $('toast').textContent = 'Your account and answers are deleted.'; $('toast').classList.add('is-on');
  history.replaceState(null, '', location.pathname); setTimeout(() => $('toast').classList.remove('is-on'), 6000);
}
