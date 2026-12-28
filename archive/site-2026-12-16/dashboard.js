// J. dashboard: matches to approve, applications, skills check, profile and account.
// Routes live in the hash: #jobs, #jobs/approved, #jobs/skipped, #applications, #check, #profile.
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const VIEWS = ['jobs', 'applications', 'check', 'profile'];
const FREE_LIMIT = 3;
const PLAN_NAMES = { free: 'Free', assist: 'Assist', autopilot: 'Autopilot' };
const STATUS = {
  queued: 'Waiting for a person to check', checked: 'Checked by our team', sent: 'Sent',
  replied: 'Recruiter replied', hr_call: 'HR call', interview: 'Interview', offer: 'Offer', rejected: 'Not selected',
};
const LOG_OPTIONS = [['replied', 'Recruiter replied'], ['hr_call', 'HR called me'], ['interview', 'I have an interview'], ['offer', 'I got an offer'], ['rejected', 'I wasn’t selected']];
const SKIP_REASONS = [['pay', 'Pay too low'], ['place', 'Wrong place'], ['company', 'Not this company'], ['role', 'Not this role'], ['other', 'Something else']];
const MODE = { remote: 'Remote', hybrid: 'Hybrid', office: 'In office' };
const SHIFT = { day: 'Day shifts', rotational: 'Rotational shifts', night: 'Night shifts' };
const TYPE = { startup: 'Startup', midsize: 'Mid-size company', large: 'Large company', government: 'Government or PSU' };
const relDays = (n) => (n === 0 ? 'Posted today' : n === 1 ? 'Posted yesterday' : `Posted ${n} days ago`);
const dateFmt = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const rupees = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const payLabel = (j) => (j.jobType === 'internship' ? `${rupees((j.ctcMin * 1e5) / 12)} to ${rupees((j.ctcMax * 1e5) / 12)} a month` : `₹${j.ctcMin} to ${j.ctcMax} LPA`);
const expLabel = (j) => `${j.expMin} to ${j.expMax} yrs`;

// ---------- Guard: signed in, named, with a profile ----------
if (!J.getSession() || !J.getUser()?.name) location.replace('login.html');
else if (!J.getProfile()) location.replace('onboarding.html');

let result = null;
let filter = 'review';

// ---------- Routing ----------
function parseHash() {
  const [view, sub] = location.hash.slice(1).split('/');
  return { view: VIEWS.includes(view) ? view : 'jobs', sub };
}
let lastView = null;
function route() {
  const { view, sub } = parseHash();
  const sameView = view === lastView;
  if (view === 'jobs') { filter = ['approved', 'skipped'].includes(sub) ? sub : 'review'; renderJobs(); }
  if (view === 'applications') renderApps();
  if (view === 'check') renderCheck();
  if (view === 'profile') renderProfile();
  VIEWS.forEach((v) => { $(`view-${v}`).hidden = v !== view; });
  document.querySelectorAll('[data-nav]').forEach((a) => { if (a.dataset.nav === view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  document.title = `J. ${{ jobs: 'Your matches', applications: 'Applications', check: 'Skills check', profile: 'Profile' }[view]}`;
  // Moving between tabs focuses the new heading; switching job filters keeps focus on the filter.
  if (!sameView && lastView !== null) { window.scrollTo({ top: 0 }); $(`view-${view}`).querySelector('h1').focus({ preventScroll: true }); }
  lastView = view;
}
window.addEventListener('hashchange', route);

// ---------- Toast (always in the DOM so screen readers announce it) ----------
let toastTimer;
function toast(text, action) {
  const t = $('toast'), btn = $('toastBtn');
  $('toastText').textContent = text;
  btn.hidden = !action;
  if (action) { btn.textContent = action.label; btn.onclick = () => { hideToast(); action.run(); }; }
  t.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, 8000);
}
function hideToast() { $('toast').classList.remove('is-on'); }
// Keep it up while someone is reading or tabbing to it.
['mouseenter', 'focusin'].forEach((ev) => $('toast').addEventListener(ev, () => clearTimeout(toastTimer)));
['mouseleave', 'focusout'].forEach((ev) => $('toast').addEventListener(ev, () => { toastTimer = setTimeout(hideToast, 4000); }));

// ---------- Header + account ----------
const doLogout = () => { J.logout(); location.href = 'index.html'; };
$('logoutBtn').addEventListener('click', doLogout);
$('logoutBtn2').addEventListener('click', doLogout);

// ---------- Prototype: see the dashboard as each plan ----------
function mountPlanSwitcher() {
  const bar = $('protoBar');
  if (!bar || bar.querySelector('.proto__plans')) return;
  bar.insertAdjacentHTML('beforeend', `<div class="proto__plans" role="group" aria-label="Prototype: view as plan">
    <span>View as:</span>${Object.entries(PLAN_NAMES).map(([k, l]) => `<button type="button" data-asplan="${k}" aria-pressed="${J.getPlan() === k}">${l}</button>`).join('')}</div>`);
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('[data-asplan]');
    if (!b) return;
    J.setPlan(b.dataset.asplan);
    bar.querySelectorAll('[data-asplan]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    route();
  });
}

// ---------- Jobs ----------
async function loadJobs() {
  $('jobsLoading').hidden = false; $('jobsError').hidden = true; $('jobList').innerHTML = '';
  try {
    result = await J.findJobs();
    $('jobsLoading').hidden = true;
    if (parseHash().view === 'jobs') renderJobs();
  } catch {
    $('jobsLoading').hidden = true; $('jobsError').hidden = false;
  }
}
$('jobsRetry').addEventListener('click', loadJobs);

function bucketed() {
  const states = J.getJobStates();
  const all = result.matches;
  return {
    review: all.filter((m) => !states[m.job.id]),
    approved: all.filter((m) => states[m.job.id]?.state === 'approved'),
    skipped: all.filter((m) => states[m.job.id]?.state === 'skipped'),
    states,
  };
}

function actionsFor(m, plan, st) {
  const j = m.job;
  if (st?.state === 'skipped') {
    return `<p class="job__state">Skipped${st.reason ? `: ${esc(SKIP_REASONS.find((r) => r[0] === st.reason)?.[1] || '')}` : ''}</p>
      <button type="button" class="btn btn--line btn--sm" data-act="unskip" data-id="${j.id}">Move back to review</button>`;
  }
  if (st?.state === 'approved') {
    const app = J.getApplications().find((a) => a.jobId === j.id);
    return `<p class="job__state job__state--ok">${app ? esc(STATUS[app.status]) : 'Approved'}</p>
      ${app?.status === 'queued' ? `<button type="button" class="btn btn--line btn--sm" data-act="unapprove" data-id="${j.id}">Undo</button>` : ''}
      <a class="btn btn--line btn--sm" href="#applications">See application</a>`;
  }
  if (plan === 'free') {
    return `<button type="button" class="btn btn--marker btn--sm" data-act="plans">Join a plan list to apply</button>
      <button type="button" class="btn btn--line btn--sm" data-act="skip" data-id="${j.id}">Skip</button>`;
  }
  return `<button type="button" class="btn btn--ink btn--sm" data-act="${plan === 'assist' ? 'review' : 'approve'}" data-id="${j.id}">${plan === 'assist' ? 'Review and apply' : 'Approve'}</button>
    <button type="button" class="btn btn--line btn--sm" data-act="skip" data-id="${j.id}">Skip</button>`;
}

function jobCard(m, plan, states) {
  const j = m.job;
  const st = states[j.id];
  return `<li class="job" data-job="${j.id}">
    <div class="job__top">
      <div class="job__head">
        <h2 class="job__title"><button type="button" class="job__open" data-act="details" data-id="${j.id}">${esc(j.title)}</button></h2>
        <p class="job__co">${esc(j.company)}</p>
      </div>
      <span class="fit fit--${m.score >= 80 ? 'strong' : m.score >= 65 ? 'good' : 'ok'}">${esc(m.fit)}</span>
    </div>
    <ul class="job__meta">
      <li>${esc(payLabel(j))}</li><li>${esc(MODE[j.mode])}${j.mode === 'remote' ? '' : `, ${esc(j.city)}`}</li><li>${esc(expLabel(j))}</li><li>${esc(relDays(j.postedDays))}</li>
    </ul>
    <ul class="job__why" aria-label="Why it fits">${m.reasons.slice(0, 2).map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
    ${m.concerns.length ? `<ul class="job__watch" aria-label="Worth knowing"><li>${esc(m.concerns[0])}</li></ul>` : ''}
    <button type="button" class="linkbtn job__more" data-act="details" data-id="${j.id}">Full details${m.reasons.length + m.concerns.length > 3 ? ` and ${m.reasons.length + m.concerns.length - 3} more points` : ''}</button>
    <div class="job__actions">${actionsFor(m, plan, st)}</div>
    <div class="job__skip" data-skipfor="${j.id}" hidden>
      <p id="why-${j.id}">Skipped. Tell us why, so we show better jobs:</p>
      <div class="chipset" role="group" aria-labelledby="why-${j.id}">${SKIP_REASONS.map(([k, l]) => `<button type="button" class="chip" data-act="reason" data-id="${j.id}" data-reason="${k}" aria-pressed="false">${l}</button>`).join('')}</div>
    </div>
  </li>`;
}

function renderJobs() {
  if (!result) return;
  const plan = J.getPlan();
  const p = J.getProfile();
  const b = bucketed();
  const roles = (p.roles || []).join(', ');
  const total = result.matches.length;

  $('jobsSub').textContent = result.scanned
    ? `${total} of the ${result.scanned} ${roles} jobs we checked fit your answers.`
    : `We don’t have sample jobs for “${roles}” yet. Try a role from the suggestions.`;

  $('planBanner').hidden = plan !== 'free' || !total;
  if (plan === 'free') $('planBanner').innerHTML = `You’re on the free plan, so you see your top ${Math.min(FREE_LIMIT, total)}. <button type="button" class="linkbtn" data-act="plans">See plans</button> to see all ${total} and apply.`;

  document.querySelectorAll('[data-filter]').forEach((t) => {
    const on = t.dataset.filter === filter;
    t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
  });
  $('jobPanel').setAttribute('aria-labelledby', `tab-${filter}`);
  document.querySelectorAll('[data-n]').forEach((s) => { s.textContent = `(${b[s.dataset.n].length})`; });

  const list = b[filter];
  // Free plan: your top 3 matches only.
  const topIds = new Set(result.matches.slice(0, FREE_LIMIT).map((m) => m.job.id));
  const showable = plan === 'free' && filter === 'review' ? list.filter((m) => topIds.has(m.job.id)) : list;
  $('jobList').innerHTML = showable.map((m) => jobCard(m, plan, b.states)).join('');

  const hiddenCount = plan === 'free' && filter === 'review' ? list.length - showable.length : 0;
  $('lockedBlock').hidden = !hiddenCount;
  $('lockedBlock').innerHTML = hiddenCount ? `<p><strong>${hiddenCount} more ${hiddenCount === 1 ? 'match is' : 'matches are'}</strong> waiting.</p><button type="button" class="btn btn--marker" data-act="plans">See plans</button>` : '';

  $('approveAll').hidden = !(plan === 'autopilot' && filter === 'review' && list.length > 1);
  $('approveAll').textContent = `Approve all ${list.length}`;

  const empties = {
    review: total ? 'You’ve gone through every match. New jobs show up here as we find them.'
      : (() => { const top = result.skipped.find((x) => x.key !== 'jobType') || result.skipped[0]; return top ? `No jobs fit every answer yet. The biggest reason: “${top.label}” (${top.count} jobs). Loosen that answer to see more.` : 'No jobs fit every answer yet.'; })(),
    approved: plan === 'free' ? 'Join a plan list to approve jobs and let us apply.' : 'Nothing approved yet. Approve a job and we’ll start on it.',
    skipped: 'You haven’t skipped any jobs.',
  };
  $('jobsEmpty').hidden = !!showable.length || !!hiddenCount;
  $('jobsEmpty').innerHTML = `<p>${esc(empties[filter])}</p>${!total ? '<a class="btn btn--ink" href="onboarding.html#s-review">Change my answers</a>' : ''}`;

  const skippedTotal = result.skipped.reduce((s, x) => s + x.count, 0);
  $('skippedBox').hidden = !skippedTotal;
  $('skippedSummary').textContent = `Why we skipped ${skippedTotal} other ${skippedTotal === 1 ? 'job' : 'jobs'}`;
  $('skippedList').innerHTML = result.skipped.map((s) => {
    const label = s.key === 'pay' && p.minCtc ? `Paid under ₹${p.minCtc} LPA` : s.label;
    return `<li><span>${esc(label)}</span><strong>${s.count}</strong></li>`;
  }).join('');
}

// Filter tabs (arrow keys move between them)
const filterTabs = [...document.querySelectorAll('[data-filter]')];
filterTabs.forEach((t, i) => {
  t.addEventListener('click', () => { location.hash = t.dataset.filter === 'review' ? 'jobs' : `jobs/${t.dataset.filter}`; });
  t.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = filterTabs[(i + step + filterTabs.length) % filterTabs.length];
    next.click();
    setTimeout(() => next.focus(), 0);
  });
});

const findMatch = (id) => result.matches.find((m) => m.job.id === id);
const hasResume = () => !!J.getProfile().resumeName;

// After a card leaves the list, put focus on the next card (or the list's tab).
function focusAfter(id) {
  const ids = [...document.querySelectorAll('#jobList .job')].map((li) => li.dataset.job);
  const i = ids.indexOf(id);
  return () => {
    const cards = [...document.querySelectorAll('#jobList .job')];
    const target = cards[Math.min(i, cards.length - 1)];
    (target?.querySelector('.job__open') || document.querySelector(`[data-filter="${filter}"]`))?.focus();
  };
}

// ---------- Sheet: job details, apply, resume needed ----------
const sheet = $('sheet');
function openSheet(html) { $('sheetBody').innerHTML = html; sheet.showModal(); sheet.querySelector('h2')?.focus(); }
sheet.addEventListener('click', (e) => { if (e.target.closest('[data-close]') || e.target === sheet) sheet.close(); });

function needResumeSheet() {
  openSheet(`<h2 class="auth__title" id="sheetTitle" tabindex="-1">Add your resume first</h2>
    <p class="auth__sub">Companies need a resume to consider you. Upload one and we’ll tailor it for each job.</p>
    <a class="btn btn--ink btn--lg btn--wide" href="#check" data-close>Upload my resume</a>`);
}

function detailsSheet(m) {
  const j = m.job, plan = J.getPlan(), st = J.getJobStates()[j.id];
  const req = [
    ['Pay', payLabel(j)],
    ['Experience', `${expLabel(j)}${j.expMin === 0 ? ', open to freshers' : ''}`],
    ['Where', j.mode === 'remote' ? 'Remote' : `${MODE[j.mode]}, ${j.city}`],
    ['Shifts', `${SHIFT[j.shift]}${j.sixDay ? ', six-day week' : ''}`],
    ['Education', j.edu === 'tech' ? 'B.Tech, BCA, MCA or similar' : j.edu === 'masters' ? 'Master’s degree' : j.edu === 'commerce' ? 'Commerce degree or MBA' : 'Any graduate'],
    j.cutoff ? ['Minimum score', `${j.cutoff}%`] : null,
    j.batch ? ['Pass-out years', j.batch.join(', ')] : null,
    j.noBacklogs ? ['Backlogs', 'None allowed'] : null,
    j.bond ? ['Service bond', `${j.bond} year${j.bond > 1 ? 's' : ''}`] : null,
    j.language ? ['Language', j.language] : null,
    j.englishMin ? ['Spoken English', { basic: 'Basic', conversational: 'Conversational', fluent: 'Fluent' }[j.englishMin]] : null,
    j.vehicle ? ['Needs', 'Own two-wheeler and licence'] : null,
    j.laptop ? ['Needs', 'Own laptop and broadband'] : null,
    ['Company', `${TYPE[j.companyType]}, ${j.industry}`],
  ].filter(Boolean);
  const canAct = !st && plan !== 'free';
  openSheet(`<h2 class="auth__title" id="sheetTitle" tabindex="-1">${esc(j.title)}</h2>
    <p class="auth__sub">${esc(j.company)}. ${esc(relDays(j.postedDays))}. ${j.openings} opening${j.openings > 1 ? 's' : ''}.</p>
    <p class="sheet__about">${esc(j.about)}</p>
    <h3 class="tailor__h">Why it fits you</h3>
    <ul class="job__why">${m.reasons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
    ${m.concerns.length ? `<h3 class="tailor__h">Worth knowing</h3><ul class="job__watch">${m.concerns.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}
    <h3 class="tailor__h">Skills it asks for</h3>
    <ul class="chips">${j.skills.map((k) => `<li class="${m.matched.includes(k) ? '' : 'is-off'}">${esc(k)}${m.matched.includes(k) ? '' : '<span class="visually-hidden"> (you didn’t list this)</span>'}</li>`).join('')}</ul>
    <h3 class="tailor__h">Requirements</h3>
    <dl class="reqs">${req.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    <p class="flow__note">From the ${esc(j.source.toLowerCase())}. Sample job for this prototype.</p>
    ${canAct ? `<div class="sheet__actions">
      <button type="button" class="btn btn--ink btn--lg" data-sheet="${plan === 'assist' ? 'review' : 'approve'}" data-id="${j.id}">${plan === 'assist' ? 'Review and apply' : 'Approve'}</button>
      <button type="button" class="btn btn--line btn--lg" data-sheet="skip" data-id="${j.id}">Skip</button></div>` : ''}
    ${!st && plan === 'free' ? '<button type="button" class="btn btn--marker btn--lg btn--wide" data-sheet="plans">Join a plan list to apply</button>' : ''}`);
}

function applySheet(m) {
  const p = J.getProfile();
  const j = m.job;
  // Built only from the person's own answers. Nothing is invented.
  const thisYear = new Date().getFullYear();
  const deg = p.pgDegree || p.degree;
  const who = p.qualification === '12th' && p.stage === 'fresher'
    ? '12th pass'
    : p.stage === 'fresher'
      ? (Number(p.gradYear) > thisYear ? `${deg || 'College'} student, graduating ${p.gradYear}` : `${deg ? `${deg} graduate` : 'Graduate'}${p.gradYear ? ` (${p.gradYear})` : ''}`)
      : `${p.currentTitle || p.lastTitle || 'Professional'} with ${J.EXP_LABEL[p.exp] || 'some'} of experience`;
  const summary = `${who}${m.matched.length ? `, skilled in ${m.matched.slice(0, 3).join(', ')}` : ''}.`;
  openSheet(`<h2 class="auth__title" id="sheetTitle" tabindex="-1">Apply to ${esc(j.company)}</h2>
    <p class="auth__sub">${esc(j.title)}. Here’s how we’ll tailor your resume, using only what you told us.</p>
    <div class="tailor">
      <p class="tailor__h">New summary at the top</p>
      <p class="tailor__summary">${esc(summary)}</p>
      ${p.result ? `<p class="tailor__h">Your result, in your words</p><p class="tailor__summary">${esc(p.result)}</p>` : ''}
      ${m.matched.length ? `<p class="tailor__h">Skills moved up, because this job asks for them</p><ul class="chips">${m.matched.map((k) => `<li>${esc(k)}</li>`).join('')}</ul>` : ''}
      ${m.unmatched.length ? `<p class="tailor__h">Not added, because you didn’t list them</p><ul class="chips chips--off">${m.unmatched.map((k) => `<li>${esc(k)}</li>`).join('')}</ul>
        <p class="flow__note">Have them? <a href="onboarding.html#s-skills">Add them to your skills</a> first.</p>` : ''}
    </div>
    <p class="flow__note">A person on our team checks it, then we submit it on the company’s careers page. Recruiters reply to an email address we set up for you, and their replies show up in Applications.</p>
    <button type="button" class="btn btn--ink btn--lg btn--wide" id="applyGo">Apply now</button>`);
  $('applyGo').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true; btn.textContent = 'Applying…';
    const restore = focusAfter(j.id);
    try {
      await J.createApplication(j.id, 'assist');
      J.setJobState(j.id, 'approved');
      sheet.close();
      renderJobs(); restore();
      toast(`Sent to our team. A person checks it before we apply to ${j.company}.`, { label: 'See it', run: () => { location.hash = 'applications'; } });
    } catch { btn.disabled = false; btn.textContent = 'Try again'; }
  });
}

// ---------- Job actions ----------
async function approve(id) {
  await J.createApplication(id, 'autopilot');
  J.setJobState(id, 'approved');
}

async function doAction(act, id, el) {
  const m = id && findMatch(id);
  if (act === 'plans') { sheet.open && sheet.close(); location.hash = 'profile'; setTimeout(() => { $('planTitle').scrollIntoView(); $('planTitle').focus({ preventScroll: true }); }, 60); return; }
  if (act === 'details') { detailsSheet(m); return; }
  if (act === 'review') { if (!hasResume()) return needResumeSheet(); applySheet(m); return; }
  if (act === 'approve') {
    if (!hasResume()) return needResumeSheet();
    if (el) el.disabled = true;
    const restore = focusAfter(id);
    try { await approve(id); }
    catch { if (el) el.disabled = false; toast('We couldn’t approve that job. Check your internet and try again.'); return; }
    if (sheet.open) sheet.close();
    renderJobs(); restore();
    toast(`Approved. A person checks it before we apply to ${m.job.company}.`, { label: 'Undo', run: async () => { await J.cancelApplication(id); J.setJobState(id, null); renderJobs(); } });
    return;
  }
  if (act === 'unapprove') { const r = focusAfter(id); await J.cancelApplication(id); J.setJobState(id, null); renderJobs(); r(); toast('Moved back to review.'); return; }
  if (act === 'skip') {
    if (sheet.open) sheet.close();
    J.setJobState(id, 'skipped');
    // Keep the card in place for a moment so a reason can be picked.
    const card = document.querySelector(`[data-job="${id}"]`);
    if (card) {
      card.querySelectorAll('.job__actions, .job__why, .job__watch, .job__more').forEach((x) => { x.hidden = true; });
      card.querySelector(`[data-skipfor="${id}"]`).hidden = false;
      card.querySelector('.job__skip .chip').focus();
    }
    document.querySelectorAll('[data-n]').forEach((s) => { s.textContent = `(${bucketed()[s.dataset.n].length})`; });
    toast(`Skipped ${m.job.company}.`, { label: 'Undo', run: () => { J.setJobState(id, null); renderJobs(); } });
    return;
  }
  if (act === 'reason') {
    const reason = el.dataset.reason;
    J.setJobState(id, 'skipped', reason);
    el.closest('.chipset').querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === el)));
    const follow = reason === 'pay' ? { label: 'Raise my minimum', run: () => { location.href = 'onboarding.html?return=app#s-pay'; } }
      : reason === 'place' ? { label: 'Change my cities', run: () => { location.href = 'onboarding.html?return=app#s-place'; } }
        : reason === 'role' ? { label: 'Change my roles', run: () => { location.href = 'onboarding.html?return=app#s-target'; } } : null;
    toast('Thanks. We’ll use that to pick better jobs.', follow);
    const restore = focusAfter(id);
    setTimeout(() => { renderJobs(); restore(); }, 700);
    return;
  }
  if (act === 'unskip') { const r = focusAfter(id); J.setJobState(id, null); renderJobs(); r(); toast('Moved back to review.'); }
}

$('view-jobs').addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (el) doAction(el.dataset.act, el.dataset.id, el);
});
sheet.addEventListener('click', (e) => {
  const el = e.target.closest('[data-sheet]');
  if (el) doAction(el.dataset.sheet, el.dataset.id, el);
});

$('approveAll').addEventListener('click', async () => {
  if (!hasResume()) return needResumeSheet();
  const ids = bucketed().review.map((m) => m.job.id);
  if (!window.confirm(`Approve all ${ids.length} jobs? A person checks each one before we apply.`)) return;
  const btn = $('approveAll');
  btn.disabled = true; btn.textContent = 'Approving…';
  try { for (const id of ids) await approve(id); }
  catch { toast('Some jobs couldn’t be approved. Check your internet and try again.'); }
  btn.disabled = false;
  renderJobs();
  document.querySelector('[data-filter="review"]').focus();
  toast(`Approved ${ids.length} jobs.`, { label: 'Undo', run: async () => { for (const id of ids) { await J.cancelApplication(id); J.setJobState(id, null); } renderJobs(); } });
});

// ---------- Applications ----------
function renderApps() {
  const apps = J.getApplications();
  const ever = (s) => apps.filter((a) => a.steps.some((x) => x.status === s)).length;
  $('appStats').innerHTML = [['Sent', ever('sent')], ['Replies', ever('replied')], ['HR calls', ever('hr_call')], ['Interviews', ever('interview')]]
    .map(([l, n]) => `<div><dt>${l}</dt><dd>${n}</dd></div>`).join('');
  $('appStats').hidden = !apps.length;

  $('appsEmpty').hidden = !!apps.length;
  $('appsEmpty').innerHTML = J.getPlan() === 'free'
    ? '<p>On a paid plan, every application shows up here.</p><a class="btn btn--marker" href="#profile">See plans</a>'
    : '<p>No applications yet. Approve a job and it shows up here.</p><a class="btn btn--ink" href="#jobs">See my matches</a>';

  $('appList').innerHTML = apps.map((a) => {
    const j = a.job;
    const sent = a.steps.some((s) => s.status === 'sent');
    return `<li class="appc" data-app="${a.id}">
      <div class="appc__top">
        <div><h2 class="job__title">${esc(j.title)}</h2><p class="job__co">${esc(j.company)}${j.mode === 'remote' ? ', Remote' : `, ${esc(j.city)}`}</p></div>
        <span class="pill pill--${a.status}">${esc(STATUS[a.status])}</span>
      </div>
      <ol class="timeline">${a.steps.map((s) => `<li>${esc(STATUS[s.status])} <time>${esc(dateFmt.format(new Date(s.at)))}</time></li>`).join('')}</ol>
      ${sent ? `<div class="appc__log">
        <p class="field__label" id="log-${a.id}">Heard back? Tell us what happened</p>
        <div class="chipset" role="group" aria-labelledby="log-${a.id}">${LOG_OPTIONS.map(([k, l]) => `<button type="button" class="chip" data-log="${k}" data-app="${a.id}" aria-pressed="${a.status === k}">${l}</button>`).join('')}</div>
        ${a.userEvents.length ? `<button type="button" class="linkbtn" data-undo="${a.id}">Undo last update</button>` : ''}
      </div>` : '<p class="flow__note">You can add updates once it’s sent.</p>'}
    </li>`;
  }).join('');
}
$('appList').addEventListener('click', async (e) => {
  const logBtn = e.target.closest('[data-log]');
  const undoBtn = e.target.closest('[data-undo]');
  if (!logBtn && !undoBtn) return;
  const appId = (logBtn || undoBtn).dataset.app || undoBtn.dataset.undo;
  if (logBtn) {
    if (logBtn.getAttribute('aria-pressed') === 'true') return;
    await J.logAppEvent(appId, logBtn.dataset.log);
    renderApps();
    toast(logBtn.dataset.log === 'offer' ? 'Congratulations! We’ve noted your offer.' : `Saved: ${logBtn.textContent}.`, { label: 'Undo', run: async () => { await J.undoAppEvent(appId); renderApps(); } });
  } else {
    await J.undoAppEvent(appId);
    renderApps();
    toast('Last update removed.');
  }
  document.querySelector(`[data-app="${appId}"] .chip`)?.focus();
});
// PROTOTYPE: refresh so the faked "checked" and "sent" steps appear during a demo.
setInterval(() => { if (parseHash().view === 'applications' && J.getApplications().some((a) => ['queued', 'checked'].includes(a.status))) renderApps(); }, 15000);

// ---------- Skills check + resume ----------
function renderCheck() {
  const p = J.getProfile();
  const r = J.resumeCheck(p);
  $('checkSub').textContent = 'Compares the skills you listed with what most jobs for your first role ask for. A full resume read is coming.';
  $('scoreNum').textContent = r.present.length;
  $('scoreOf').textContent = `/${r.total}`;
  $('scoreLabel').textContent = `Skills ${r.role} jobs ask for most`;
  $('scoreVerdict').textContent = `You listed ${r.present.length} of the ${r.total} skills most ${r.role} listings ask for.`;
  $('scoreBar').style.width = `${(r.present.length / r.total) * 100}%`;
  $('fixes').innerHTML = r.fixes.map((f) => `<li><h3>${esc(f.title)}</h3><p>${esc(f.body)}</p>${f.chips ? `<ul class="chips">${f.chips.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}</li>`).join('');
  $('drop').classList.toggle('has-file', !!p.resumeName);
  $('dropMain').textContent = p.resumeName || 'Choose your resume';
  $('fileHelp').textContent = p.resumeName ? 'Tap to replace it' : 'PDF or Word, up to 5 MB';
}
$('resumeFile').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  $('fileErr').textContent = '';
  if (!file) return;
  if (!/\.(pdf|docx?)$/i.test(file.name)) { $('fileErr').textContent = 'That file type won’t work. Upload a PDF or Word file.'; return; }
  if (file.size > 5 * 1024 * 1024) { $('fileErr').textContent = 'That file is over 5 MB. Save a smaller PDF and try again.'; return; }
  $('fileStatus').textContent = `Uploading ${file.name}…`;
  try {
    const res = await J.uploadResume(file);
    await J.patchProfile({ resumeName: res.fileName, resumeId: res.fileId });
    renderCheck();
    $('fileStatus').innerHTML = `${res.fileName.replace(/[<>&]/g, '')} uploaded. <a href="#jobs">Back to my matches</a>`;
  } catch {
    $('fileStatus').textContent = '';
    $('fileErr').textContent = 'Upload failed. Check your internet and try again.';
  }
});

// ---------- Profile ----------
function renderProfile() {
  const p = J.getProfile();
  const u = J.getUser();
  const join = (a) => (a && a.length ? a.join(', ') : 'Any');
  const L = {
    stage: { fresher: 'Fresher', employed: 'Working, wants to switch', between: 'Between jobs', change: 'Changing fields', returning: 'Coming back after a break' },
    level: { internship: 'Internship', entry: 'Entry level', mid: 'Mid level', senior: 'Senior', lead: 'Lead or manager' },
    modes: { office: 'In office', hybrid: 'Hybrid', remote: 'Remote' },
    shift: { day: 'Day shifts only', rotational: 'Rotational is fine', night: 'Night shifts are fine' },
  };
  const pay = [p.minCtc ? `At least ₹${p.minCtc} LPA` : '', p.minStipend ? `stipend at least ₹${Number(p.minStipend).toLocaleString('en-IN')} a month` : ''].filter(Boolean).join(', ');
  const rows = [
    ['Situation', L.stage[p.stage]],
    ['Roles', join(p.roles)],
    ['Level', L.level[p.level]],
    ['Lives in', p.currentCity === 'other' ? 'Another city' : p.currentCity],
    ['Work setup', (p.modes || []).map((m) => L.modes[m]).join(', ')],
    ['Cities', p.modes?.length === 1 && p.modes[0] === 'remote' ? 'Remote only' : `${join(p.cities)}${p.relocate === 'anywhere' ? ', or anywhere in India' : ''}`],
    ['Pay', pay || 'Not set'],
    ['Shifts', L.shift[p.shift]],
    ['Skills', join(p.skills)],
    ['Languages', join(p.languages)],
    ['Resume', p.resumeName || 'Not uploaded yet'],
  ];
  $('profileList').innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v || 'Not set')}</dd></div>`).join('');

  const plan = J.getPlan();
  $('planNow').textContent = plan === 'free'
    ? `You’re on the free plan.${u.waitlist ? ` You’ve joined the ${PLAN_NAMES[u.waitlist]} list.` : ' Paid plans open with our first batch.'}`
    : `You’re on ${PLAN_NAMES[plan]}.`;
  $('planCards').hidden = plan !== 'free';
  document.querySelectorAll('[data-plan-card]').forEach((c) => {
    const on = c.dataset.planCard === u.waitlist;
    c.classList.toggle('is-picked', on);
    const btn = c.querySelector('[data-choose]');
    btn.textContent = on ? `On the ${PLAN_NAMES[c.dataset.planCard]} list` : `Join the ${PLAN_NAMES[c.dataset.planCard]} list`;
    btn.setAttribute('aria-pressed', String(on));
  });

  $('accountList').innerHTML = [['Name', u.name], ['Mobile', J.formatPhone(u.phone)], ['Member since', new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(u.createdAt))]]
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
}

document.querySelectorAll('[data-choose]').forEach((btn) => btn.addEventListener('click', async () => {
  if (btn.getAttribute('aria-pressed') === 'true') return;
  btn.disabled = true;
  await J.joinWaitlist(btn.dataset.choose);
  btn.disabled = false;
  renderProfile();
  $('planMsg').textContent = 'Done. We’ll SMS you before we charge anything.';
  btn.focus();
}));

$('deleteBtn').addEventListener('click', async () => {
  if (!window.confirm('Delete your account, answers, resume and applications? This can’t be undone.')) return;
  const btn = $('deleteBtn');
  btn.disabled = true; btn.textContent = 'Deleting…';
  try { await J.deleteAccount(); location.href = 'index.html?deleted=1'; }
  catch { btn.disabled = false; btn.textContent = 'Delete my account'; window.alert('We couldn’t delete your account. Check your internet and try again.'); }
});

// ---------- Start ----------
if (J.getProfile() && J.getUser()?.name) {
  $('accountName').textContent = J.getUser().name;
  document.addEventListener('DOMContentLoaded', mountPlanSwitcher);
  if (!location.hash) history.replaceState(null, '', '#jobs');
  route();
  loadJobs();
}
