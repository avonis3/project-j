// J. dashboard. Five places, each answering one question:
//   #jobs    What should I apply to?        #applied  What happened to each one?
//   #calls   Did HR call, and what do I say?   #score  How good is my profile?
//   #email   Where do my weekly jobs go?    (#profile is behind the person's name)
const D = window.JOBS_DATA;
const $ = (id) => document.getElementById(id);
const { esc, plural } = V;
const WEEKLY = { free: 5, assist: 40, autopilot: 40 };   // most jobs shown in a week
const PLAN = { free: 'Free', assist: 'Assist', autopilot: 'Autopilot' };
const SETUP = { office: 'In office', hybrid: 'Hybrid', remote: 'Remote' };
const STATUS = { self: 'You applied', queued: 'A person is checking it', checked: 'Checked, sending', sent: 'Sent', replied: 'They replied', hr_call: 'HR called', interview: 'Interview', offer: 'Offer', rejected: 'Not selected' };
const LOG = [['hr_call', 'HR called me'], ['interview', 'Got an interview'], ['offer', 'Got an offer'], ['rejected', 'Not selected']];
const when = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const posted = (n) => (n === 0 ? 'Posted today' : n === 1 ? 'Posted yesterday' : `Posted ${n} days ago`);

if (!J.getSession() || !J.getUser()?.name) location.replace('login.html');
else if (!J.getProfile()) location.replace('onboarding.html');

const main = $('main');
let data = null, filter = 'open', last = null, show_ = 8, at = 0, seen = false;
const P = () => J.getProfile();
const route = () => (['jobs', 'applied', 'calls', 'score', 'email', 'profile'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'jobs');

// ---------- Toast ----------
let tt, toastAt = 0;
const hush = () => { if (Date.now() - toastAt > 400) $('toast').classList.remove('is-on'); };   // an old message never follows you to a new screen
function toast(text, label, run) {
  toastAt = Date.now(); $('toastT').textContent = text; const b = $('toastB');
  b.hidden = !label; b.textContent = label || ''; b.onclick = () => { $('toast').classList.remove('is-on'); run(); };
  $('toast').classList.add('is-on'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('is-on'), 4500);
}
['mouseenter', 'focusin'].forEach((e) => $('toast').addEventListener(e, () => clearTimeout(tt)));
['mouseleave', 'focusout'].forEach((e) => $('toast').addEventListener(e, () => { tt = setTimeout(() => $('toast').classList.remove('is-on'), 4000); }));

// ---------- Jobs ----------
const place = (j) => (j.mode === 'remote' ? 'From home' : `${SETUP[j.mode]}, ${j.city}`);
const first = () => J.getUser().name.split(' ')[0];
const hello = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
const dayName = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'short' });
const today = (at_) => new Date(at_).toDateString() === new Date().toDateString();
const match = (j) => ({ job: j, hit: M.skillsHit(j, P()), miss: M.skillsMiss(j, P()) });

// This week's jobs, split by what the person has done with them.
function week(plan) {
  const s = J.getJobStates(), ids = J.weekJobs(data.ranked, WEEKLY[plan]), all = ids.map((id) => D.JOBS.find((j) => j.id === id)).filter(Boolean).map(match);
  return { all, open: all.filter((m) => !s[m.job.id]), no: all.filter((m) => s[m.job.id]?.state === 'skipped'), yes: all.filter((m) => s[m.job.id]?.state === 'applied'), next: J.getUser().week.at + 7 * 864e5 };
}

function act(m, plan) {
  const id = m.job.id, st = J.getJobStates()[id]?.state;
  if (st === 'skipped') return `<button type="button" class="btn btn--ghost" data-do="back" data-id="${id}">Bring it back</button>`;
  if (st === 'applied') return '';
  if (plan === 'assist') return `<button type="button" class="btn btn--go" data-do="yes" data-id="${id}">Yes, apply</button><button type="button" class="btn btn--ghost" data-do="no" data-id="${id}">No</button>`;
  if (plan === 'free') return `<button type="button" class="btn btn--go" data-do="self" data-id="${id}">Apply</button><button type="button" class="btn btn--ghost" data-do="skip" data-id="${id}">Not for me</button>`;
  return '';
}
function card(m, plan) {
  const j = m.job, n = m.hit.length;
  return `<li class="job" data-job="${j.id}">
    <div class="job__top">${K.av(j.company)}<div><h3><button type="button" class="job__open" data-do="open" data-id="${j.id}">${esc(j.title)}</button></h3><p class="job__co">${esc(j.company)}</p></div>${n / j.skills.length >= 0.75 ? '<span class="fit fit--ok">Strong match</span>' : ''}</div>
    <dl class="facts"><div><dt>Pay</dt><dd>${M.payText(j)}</dd></div><div><dt>Place</dt><dd>${place(j)}</dd></div><div><dt>Your skills</dt><dd>${n} of ${j.skills.length}</dd></div></dl>
    <div class="job__act">${act(m, plan)}<button type="button" class="link" data-do="open" data-id="${j.id}">Details</button></div>
  </li>`;
}
const holdUp = () => (P().resumeName ? '<strong>Add your resume again.</strong> HR software can’t read this file, so we won’t send it.' : '<strong>Add your resume.</strong> We can’t apply without it.');
const resumeBox = () => (M.canSend(P()) ? '' : `<div class="todo"><p>${holdUp()}</p>${upload(P().resumeName ? 'Add a readable file' : 'Add my resume')}</div>`);
const blocker = () => { const x = M.score(P()).bad[0]; return x ? `<p>${esc(x.text)}.</p><a class="btn btn--go" href="onboarding.html#q-${x.q}">${x.act}</a>` : '<p>A small change can open some.</p><a class="btn btn--go" href="#score">See what to change</a>'; };
const nojobs = () => `<div class="empty"><h2>No open job fits your answers yet</h2>${blocker()}</div>`;

function viewJobs() {
  if (!data) { main.innerHTML = '<div class="wrap view"><p class="sr" role="status">Loading your jobs…</p><div class="jobs"><div class="skel"></div><div class="skel"></div></div></div>'; return; }
  const plan = J.getPlan();
  if (!data.board.open.length && !J.getApplications().length) { main.innerHTML = `<div class="wrap view"><div class="view__h"><h1 tabindex="-1">${hello()}, ${esc(first())}</h1></div>${nojobs()}</div>`; return; }
  ({ free: jobsFree, assist: jobsAssist, autopilot: jobsAuto })[plan]();
}

const allSeen = () => { main.innerHTML = `<div class="wrap view"><div class="view__h"><h1 tabindex="-1">${hello()}, ${esc(first())}</h1><p>You’ve seen every job that fits you today.</p></div><div class="empty"><h2>Want more to choose from?</h2><p>A small change in your answers can open more jobs.</p><a class="btn btn--go" href="#score">See what to change</a></div></div>`; };

// Free: five jobs a week. You apply on the company's site.
function jobsFree() {
  if (!week('free').all.length) return allSeen();
  const w = week('free'), more = data.ranked.filter((m) => !J.getJobStates()[m.job.id]).length - w.open.length, sc = M.score(P()), fix = sc.bad.find((x) => x.gain), done = w.yes.length;
  main.innerHTML = `<div class="wrap view">
    <div class="view__h"><h1 tabindex="-1">${hello()}, ${esc(first())}</h1><p>${w.all.length === 1 ? 'Here’s your job' : `Here are your ${w.all.length} jobs`} for this week. New ones come on ${dayName.format(w.next)}.</p></div>
    <div class="prog" role="img" aria-label="${done} of ${w.all.length} applied">${w.all.map((m) => `<i class="${w.yes.includes(m) ? 'is-yes' : w.no.includes(m) ? 'is-no' : ''}"></i>`).join('')}<span>${done} of ${w.all.length} applied</span></div>
    ${w.open.length ? `<ul class="jobs">${w.open.map((m) => card(m, 'free')).join('')}</ul>` : `<div class="empty"><h2>That’s all ${w.all.length} for this week</h2><p>${done ? 'Tell us in Applied if anyone calls.' : 'New ones are on the way.'}</p><a class="btn btn--ghost" href="#applied">Go to Applied</a></div>`}
    ${w.no.length ? `<details class="fold"><summary>Not for me (${w.no.length})</summary><ul class="jobs">${w.no.map((m) => card(m, 'free')).join('')}</ul></details>` : ''}
    ${more > 0 ? `<section class="up2"><div><h2>${more >= 10 ? `${more} more ${V.fits(more)} right now` : 'Want us to apply for you?'}</h2><p>On Assist you just say yes or no. We change your resume for each job and apply.</p></div><button type="button" class="btn" data-do="plans">See plans</button></section>` : ''}
    <ul class="next2">${!J.getUser().email ? '<li><div><strong>Get your jobs on email every week</strong><p>So you never miss them.</p></div><a class="btn btn--ghost" href="#email">Add my email</a></li>' : ''}
      ${fix ? `<li><div><strong>Your score is ${sc.total}</strong><p>${esc(fix.text)}.</p></div><a class="btn btn--ghost" href="#score">See my score</a></li>` : ''}</ul>
  </div>`;
}

// Assist: say yes or no. Nothing goes out without a yes.
function jobsAssist() {
  if (!week('assist').all.length) return allSeen();
  const w = week('assist'), list = filter === 'no' ? w.no : w.open, some = list.slice(0, show_), left = list.length - some.length;
  main.innerHTML = `<div class="wrap view">
    <div class="view__h"><h1 tabindex="-1">${w.open.length ? `${plural(w.open.length, 'job')} to look at` : 'All done for this week'}</h1><p>${w.open.length ? 'On a yes, we change your resume for that job and apply.' : `New jobs come on ${dayName.format(w.next)}.`}</p></div>
    ${resumeBox()}
    <div class="filters"><button type="button" class="chip" aria-pressed="${filter !== 'no'}" data-filter="open">To look at<b>${w.open.length}</b></button><button type="button" class="chip" aria-pressed="${filter === 'no'}" data-filter="no">Said no<b>${w.no.length}</b></button><a class="link" href="#applied">Said yes: ${w.yes.length}</a></div>
    <ul class="jobs">${some.map((m) => card(m, 'assist')).join('')}</ul>
    ${left ? `<button type="button" class="btn btn--ghost more1" data-do="more">Show ${Math.min(8, left)} more</button>` : ''}
    ${!list.length ? `<div class="empty"><p>${filter === 'no' ? 'You haven’t said no to any.' : w.yes.length ? 'We’re working on the ones you said yes to.' : 'You’ve been through all of them.'}</p>${filter === 'no' ? '' : w.yes.length ? '<a class="btn btn--go" href="#applied">See where they are</a>' : ''}</div>` : ''}
  </div>`;
}

// Autopilot: we apply. The one thing we need back is whether HR called.
function jobsAuto() {
  const ok = M.canSend(P()), off = !!J.getUser().paused, apps = J.getApplications(), now = apps.filter((a) => a.by === 'autopilot' && today(a.createdAt)), left = data.ranked.some((m) => !J.getJobStates()[m.job.id]);
  main.innerHTML = `<div class="wrap view">
    <div class="view__h"><h1 tabindex="-1">${hello()}, ${esc(first())}</h1><p>${!ok ? 'One thing left before we start: your resume.' : off ? 'Autopilot is paused. We won’t apply to new jobs.' : now.length ? `We’re applying to ${plural(now.length, 'job')} for you today.` : left ? 'We apply to your next jobs tomorrow.' : 'We’ve been through every job that fits you. We look for new ones every day.'}</p></div>
    ${resumeBox()}
    ${apps.length ? askCall() : ''}
    ${apps.length ? `<div class="row2"><h2>Your applications</h2><a class="link" href="#applied">See all ${apps.length}</a></div>${runs(apps.slice(0, 6))}` : ''}
    ${ok ? `<button type="button" class="auto" role="switch" aria-checked="${!off}" data-do="pause">Autopilot <i class="sw"></i></button>` : ''}
  </div>`;
}
const runs = (apps) => `<ul class="runs">${apps.map((a) => `<li>${K.av(a.job.company)}<div><strong>${esc(a.job.title)}</strong><p>${esc(a.job.company)}, ${place(a.job)}</p></div><span class="fit ${a.status === 'queued' ? '' : ['hr_call', 'interview', 'offer'].includes(a.status) ? 'fit--a' : 'fit--ok'}">${STATUS[a.status]}</span>${a.status === 'queued' ? `<button type="button" class="link" data-do="stop" data-id="${a.jobId}" aria-label="Stop ${esc(a.job.title)} at ${esc(a.job.company)}">Stop</button>` : ''}</li>`).join('')}</ul>`;
function startAuto() { if (data) J.runAutopilot(data.ranked, 5); }

// ---------- Did HR call? ----------
const sentOut = (a) => a.steps.some((s) => ['self', 'sent'].includes(s.status));
function askCall() {
  const no = J.getUser().noCall && today(J.getUser().noCall), gone = J.getApplications().some(sentOut);
  if (!gone) return `<section class="hr"><h2>Did you receive any HR call?</h2><p>We’ll ask you here once your first applications are sent.${J.IS_PROTOTYPE ? ' In this demo that takes about a minute.' : ''}</p></section>`;
  return `<section class="hr" aria-labelledby="hrQ"><h2 id="hrQ">Did you receive any HR call?</h2>${no ? '<p>Not yet. We’ll ask you again tomorrow.</p><button type="button" class="btn" data-do="callyes">I got one now</button>' : '<div class="hr__b"><button type="button" class="btn" data-do="callyes">Yes</button><button type="button" class="btn btn--line" data-do="callno">Not yet</button></div>'}</section>`;
}

// ---------- Sheets ----------
const sheet = $('sheet');
function open(html) { $('sheetB').innerHTML = html; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; $('sheetT')?.focus(); }
sheet.addEventListener('click', (e) => { if (e.target === sheet || e.target.closest('[data-x]')) sheet.close(); });
const find = (id) => { const j = D.JOBS.find((x) => x.id === id); return j && match(j); };
const intro = (m) => M.intro(P(), m.job);

function sheetJob(m) {
  const j = m.job, plan = J.getPlan(), buttons = act(m, plan);
  open(`<h2 id="sheetT" tabindex="-1">${esc(j.title)}</h2><p class="sheet__sub">${esc(j.company)}. ${M.TYPE[j.companyType]}, ${esc(j.industry)}. ${plural(j.openings, 'opening')}. ${posted(j.postedDays)}.</p>
    <p style="margin-top:14px">${esc(j.about)}</p>
    <h3>What they want, and you</h3>${V.rules(M.ruleTable(j, P()))}
    <h3>Skills</h3><ul class="tags">${j.skills.map((s) => `<li class="${m.hit.includes(s) ? '' : 'is-off'}">${esc(s)}${m.hit.includes(s) ? '' : '<span class="sr"> (not on your list)</span>'}</li>`).join('')}</ul>
    ${plan === 'assist' && P().resumeName ? changes(m) : ''}
    ${buttons ? `<div class="sheet__act">${buttons}</div>` : ''}`);
}
// What we'd change on the resume for this one job.
const changes = (m) => `<h3>How we’d change your resume</h3><ol class="steps3"><li><strong>New opening line</strong><p class="quote">${esc(intro(m))}</p></li>${m.hit.length ? `<li><strong>These skills move to the top</strong><p>${esc(m.hit.join(', '))}</p></li>` : ''}${m.miss.length ? `<li><strong>We don’t add what you haven’t told us</strong><p>They also ask for ${esc(m.miss.join(', '))}. <a class="link" href="onboarding.html#q-skills">I know one of these</a></p></li>` : ''}</ol>`;
// Free: three plain steps to apply yourself.
function sheetSelf(m) {
  const j = m.job;
  open(`<h2 id="sheetT" tabindex="-1">Apply to ${esc(j.company)}</h2><p class="sheet__sub">${esc(j.title)}</p>
    <ol class="steps3"><li><strong>Copy your opening line</strong><p class="quote" id="line">${esc(intro(m))}</p><button type="button" class="btn btn--ghost btn--sm" data-copy>Copy it</button></li>
    <li><strong>Apply on their careers page</strong><p>${J.IS_PROTOTYPE ? 'This is a sample job, so there’s no page to open in the demo.' : ''}${m.hit.length ? ` Put these skills first: ${esc(m.hit.join(', '))}.` : ''}</p></li>
    <li><strong>Did you apply?</strong><p>We’ll keep track of it and ask if HR calls.</p></li></ol>
    <div class="sheet__act"><button type="button" class="btn btn--go" data-do="did" data-id="${j.id}">Yes, I applied</button><button type="button" class="btn btn--ghost" data-x>Not yet</button></div>`);
}
function sheetWho() {
  const apps = J.getApplications().filter((a) => sentOut(a) && a.status !== 'rejected');
  open(`<h2 id="sheetT" tabindex="-1">Good news. Who called?</h2><ul class="who1">${apps.map((a) => `<li><button type="button" data-do="called" data-id="${a.id}">${K.av(a.job.company)}<span><strong>${esc(a.job.company)}</strong>${esc(a.job.title)}${a.events.length ? `. ${STATUS[a.status]}` : ''}</span></button></li>`).join('')}<li><button type="button" data-do="other"><span class="av" aria-hidden="true"><b>?</b></span><span><strong>Someone else</strong>A company you applied to on your own</span></button></li></ul>`);
}
// One company, one call: what to have ready.
function sheetPrep(a) {
  const m = match(a.job), j = a.job, rows = M.ruleTable(j, P()).filter((r) => r.state !== 'ok').slice(0, 3);
  open(`<h2 id="sheetT" tabindex="-1">Your call with ${esc(j.company)}</h2><p class="sheet__sub">${esc(j.title)}. ${place(j)}.</p>
    <dl class="facts facts--box"><div><dt>This job pays</dt><dd>${M.payText(j)}</dd></div><div><dt>Shift</dt><dd>${{ day: 'Day', rotational: 'Rotational', night: 'Night' }[j.shift]}</dd></div><div><dt>Joining</dt><dd>${j.immediate ? 'Within 30 days' : 'Flexible'}</dd></div></dl>
    <h3>Say this first</h3><p class="quote" id="line">${esc(intro(m))}</p>
    ${m.hit.length ? `<h3>Talk about these</h3><ul class="tags">${m.hit.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
    ${m.miss.length || rows.length ? `<h3>They may ask about</h3><ul class="dots">${rows.map((r) => `<li><strong>${esc(r.name)}.</strong> They want: ${esc(r.want)}.</li>`).join('')}${m.miss.length ? `<li><strong>${esc(m.miss.slice(0, 2).join(' and '))}.</strong> If you don’t know it, say so and say what you know that’s close.</li>` : ''}</ul>` : ''}
    <h3>Before you hang up, ask</h3><ul class="dots">${M.callSheet(P()).ask.map((q) => `<li>${esc(q)}</li>`).join('')}</ul>`);
}
let yesTo = null;   // the job they said yes to before adding a resume
const needResume = () => open(`<h2 id="sheetT" tabindex="-1">Add your resume first</h2><p class="sheet__sub">${P().resumeName ? 'HR software can’t read the one you added.' : 'We can’t apply without one.'} PDF or Word (.docx), up to 5 MB.</p><div class="sheet__act">${upload('Choose my resume')}</div><p class="err" data-uperr></p>`);
const upload = (label) => `<label class="btn btn--go up">${label}<input type="file" data-resume accept=".pdf,.docx"></label>`;

// ---------- Actions ----------
async function apply(id, by) { await J.createApplication(id, by); }
function next(id) {   // keep keyboard focus near where it was
  const ids = [...document.querySelectorAll('.job')].map((x) => x.dataset.job), i = Math.max(0, ids.indexOf(id));
  return () => { const c = document.querySelectorAll('.job'); (c[Math.min(i, c.length - 1)]?.querySelector('.job__open') || document.querySelector('[data-filter]') || main.querySelector('h1'))?.focus({ preventScroll: true }); };
}
const WHY = [['pay', 'Pay'], ['place', 'Place'], ['company', 'This company'], ['work', 'Not my kind of work']];
const ACTIONS = {
  changed: (m) => open(`<h2 id="sheetT" tabindex="-1">Your resume for ${esc(m.job.company)}</h2><p class="sheet__sub">${esc(m.job.title)}</p>${changes(m).replace('How we’d change your resume', 'What we changed')}`),
  open: (m) => sheetJob(m), self: (m) => sheetSelf(m), more: () => { const n = document.querySelectorAll('.job').length; show_ += 8; paint(); document.querySelectorAll('.job')[n]?.querySelector('.job__open').focus({ preventScroll: true }); },
  plans: () => { location.hash = 'profile'; setTimeout(() => $('plans')?.scrollIntoView(), 80); },
  did: async (m, id) => { const f = next(id); await apply(id, 'self'); sheet.close(); paint(); f(); toast('Saved in Applied. Tell us there if HR calls.', 'Undo', () => undo(id)); },
  yes: async (m, id) => { if (!M.canSend(P())) { yesTo = id; return needResume(); } yesTo = null; const f = next(id); await apply(id, 'assist'); if (sheet.open) sheet.close(); paint(); f(); toast(`Applying to ${m.job.company}.`, 'Undo', () => undo(id)); },
  no: (m, id) => { const f = next(id); J.setJobState(id, 'skipped'); if (sheet.open) sheet.close(); paint(); f(); toast(`No to ${m.job.company}. Nothing is sent.`, 'Undo', () => { J.setJobState(id, null); paint(); }); },
  callyes: () => { J.setNoCall(null); sheetWho(); },
  other: () => { sheet.close(); location.hash = 'calls'; setTimeout(() => { $('prac').scrollIntoView({ block: 'center' }); document.querySelector('[data-do="say"], [data-do="nextq"]').focus({ preventScroll: true }); }, 80); },
  callno: () => { J.setNoCall(Date.now()); paint(); document.querySelector('.hr .btn')?.focus({ preventScroll: true }); },
  called: async (m, id) => { if (!J.getApplications().find((x) => x.id === id).events.length) await J.logEvent(id, 'hr_call'); if (sheet.open) sheet.close(); const a = J.getApplications().find((x) => x.id === id); if (route() !== 'calls') location.hash = 'calls'; else paint(); setTimeout(() => sheetPrep(a), 60); },
  prep: (m, id) => sheetPrep(J.getApplications().find((x) => x.id === id)),
  say: () => { seen = true; paint(); document.querySelector('[data-do="nextq"]').focus({ preventScroll: true }); },
  nextq: () => { at = (at + 1) % M.callSheet(P()).rows.length; seen = false; paint(); document.querySelector('[data-do="say"]').focus({ preventScroll: true }); },
  mailoff: () => { const on = J.getUser().mail !== false; J.setEmail({ mail: !on }); paint(); document.querySelector('[data-do="mailoff"]').focus({ preventScroll: true }); toast(on ? 'We won’t email you jobs.' : 'Weekly email is on.'); },
  mailedit: () => { editMail = true; paint(); $('mailIn').focus(); },
  pause: () => { const was = !!J.getUser().paused; J.setPaused(!was); if (was) startAuto(); paint(); document.querySelector('[data-do="pause"]').focus({ preventScroll: true }); toast(was ? 'Autopilot is on.' : 'Autopilot is paused. Jobs already being checked still go out.'); },
  stop: async (m, id) => { const a = J.getApplications().find((x) => x.jobId === id); if (a?.status !== 'queued') { paint(); return toast('Too late to stop this one. It’s on its way.'); } await J.cancelApplication(id); J.setJobState(id, 'skipped'); paint(); main.querySelector('h1').focus({ preventScroll: true }); toast(`Stopped. Nothing goes to ${a.job.company}.`); },
  del: async () => { await J.deleteAccount(); location.href = 'index.html?deleted=1'; },
  back: (m, id) => { const f = next(id); J.setJobState(id, null); paint(); f(); },
  skip: (m, id) => {
    if (sheet.open) sheet.close();
    J.setJobState(id, 'skipped');
    const li = document.querySelector(`[data-job="${id}"]`);
    if (!li) return paint();
    li.querySelectorAll('.facts, .job__act').forEach((x) => { x.hidden = true; });
    li.insertAdjacentHTML('beforeend', `<div class="why" role="group" aria-label="Why did you skip it?"><p>Okay. What put you off?</p><div class="chips">${WHY.map(([k, t]) => `<button type="button" class="chip" data-do="why" data-id="${id}" data-why="${k}">${t}</button>`).join('')}<button type="button" class="link" data-do="undoskip" data-id="${id}">Undo</button></div></div>`);
    li.querySelector('.chip').focus({ preventScroll: true });
  },
  undoskip: (m, id) => { J.setJobState(id, null); paint(); document.querySelector(`[data-job="${id}"] .job__open`)?.focus({ preventScroll: true }); },
  why: async (m, id, el) => {
    const w = el.dataset.why, f = next(id), co = m.job.company;
    J.setJobState(id, 'skipped', w);
    if (w === 'company') { await J.patchProfile({ avoid: [...(P().avoid || []), co] }); data = await J.findJobs(); paint(); f(); toast(`You won’t see ${co} again.`, 'Undo', async () => { await J.patchProfile({ avoid: (P().avoid || []).filter((x) => x !== co) }); J.setJobState(id, null); data = await J.findJobs(); paint(); }); return; }
    paint(); f();
    const to = { pay: ['Raise my minimum', m.job.jobType === 'internship' ? 'q-minStipend' : 'q-minCtc'], place: ['Change my cities', 'q-cities'], work: ['Change my jobs', 'q-roles'] }[w];
    toast('Got it.', to[0], () => { location.href = `onboarding.html#${to[1]}`; });
  },
};
async function undo(id) { await J.cancelApplication(id); paint(); }
document.addEventListener('click', async (e) => {
  const f = e.target.closest('[data-filter]');
  if (f) { filter = f.dataset.filter; show_ = 8; paint(); document.querySelector(`[data-filter="${filter}"]`)?.focus({ preventScroll: true }); return; }
  if (e.target.closest('[data-copy]')) { const b = e.target.closest('[data-copy]'); try { await navigator.clipboard.writeText($('line').textContent); b.textContent = 'Copied'; } catch { b.textContent = 'Select the text and copy it'; } return; }
  const b = e.target.closest('[data-do]');
  if (!b || b.disabled) return;
  b.disabled = true;
  try { await ACTIONS[b.dataset.do](b.dataset.id && find(b.dataset.id), b.dataset.id, b); } catch { toast('That didn’t go through. Check your internet and try again.'); } finally { b.disabled = false; }
});
document.addEventListener('change', async (e) => {
  if (e.target.dataset.resume == null) return;
  const f = e.target.files[0]; if (!f) return;
  const say = (t) => { const x = document.querySelector('[data-uperr]'); if (x) x.textContent = t; else toast(t); };
  if (R.bad(f)) return say(R.bad(f));
  const lb = e.target.parentElement.firstChild; lb.textContent = 'Reading it…';
  try { const [r, check] = await Promise.all([J.uploadResume(f), R.read(f)]); await J.patchProfile({ resumeName: r.fileName, resumeId: r.fileId, resumeCheck: check }); if (yesTo && M.canSend(P()) && sheet.open) { const id = yesTo; return await ACTIONS.yes(find(id), id); } yesTo = null; if (sheet.open) sheet.close(); startAuto(); paint(); toast(!check.read ? (check.why === 'scan' ? 'That’s a photo or scan, so software can’t read it. Try another file.' : 'We couldn’t read that file. Try another one.') : J.getPlan() === 'autopilot' ? 'Resume added. We’ve started applying.' : `Resume added. Your score is now ${M.score(P()).total}.`, 'See my score', () => { location.hash = 'score'; }); } catch { paint(); say('Upload failed. Check your internet and try again.'); }
});

// ---------- Applied ----------
const STAGES = [['Applied', (a) => sentOut(a)], ['HR called', (a) => a.steps.some((x) => ['hr_call', 'interview', 'offer'].includes(x.status))], ['Interview', (a) => a.steps.some((x) => ['interview', 'offer'].includes(x.status))], ['Offer', (a) => a.steps.some((x) => x.status === 'offer')]];
function viewApplied() {
  const apps = J.getApplications(), hold = apps.filter((a) => !sentOut(a)).length, plan = J.getPlan(), top = data && !apps.length && plan !== 'autopilot' ? week(plan).open[0] : null;
  main.innerHTML = `<div class="wrap view"><div class="view__h"><h1 tabindex="-1">Applied</h1><p>${apps.length ? 'Every job you’ve applied to, and where it stands.' + (hold ? ' A person checks each one before it goes.' : '') : 'Every job you apply to is tracked here, from sent to offer.'}</p></div>
    <ol class="pipe">${hold ? `<li class="is-on"><b>${hold}</b>Checking</li>` : ''}${STAGES.map(([t, f]) => { const n = apps.filter(f).length; return `<li class="${n ? 'is-on' : ''}"><b>${n}</b>${t}</li>`; }).join('')}</ol>
    ${apps.length ? `<ul class="apps">${apps.map((a) => `<li data-app="${a.id}"><div class="apps__t">${K.av(a.job.company)}<div><h3>${esc(a.job.title)}</h3><p>${esc(a.job.company)}, ${place(a.job)}</p></div><span class="fit ${['hr_call', 'interview', 'offer', 'replied'].includes(a.status) ? 'fit--a' : ['self', 'sent'].includes(a.status) ? 'fit--ok' : ''}">${STATUS[a.status]}</span></div>
      <p class="apps__w">${{ self: 'You applied', assist: 'You said yes', autopilot: 'We picked it' }[a.by]} on ${when.format(new Date(a.createdAt))}${a.status === 'queued' ? `. <button type="button" class="link" data-do="stop" data-id="${a.jobId}" aria-label="Stop ${esc(a.job.title)} at ${esc(a.job.company)}">Stop it</button>` : ''}${a.by === 'self' ? '' : ` <button type="button" class="link" data-do="changed" data-id="${a.jobId}" aria-label="See the resume changes for ${esc(a.job.title)} at ${esc(a.job.company)}">See resume changes</button>`}</p>
      ${a.steps.some((s) => ['self', 'sent'].includes(s.status)) ? `<div class="chips" role="group" aria-label="Any news from ${esc(a.job.company)}?"><span>Any news?</span>${LOG.map(([k, t]) => `<button type="button" class="chip" data-log="${k}" aria-pressed="${a.status === k}">${t}</button>`).join('')}${a.events.length ? '<button type="button" class="link" data-unlog>Undo</button>' : ''}</div>` : ''}</li>`).join('')}</ul>`
    : top ? `<h2 class="sub">Start with this one</h2><ul class="jobs">${card(top, plan)}</ul>` : data && !data.board.open.length ? nojobs() : plan === 'autopilot' && !M.canSend(P()) ? resumeBox() : `<div class="empty"><p>${plan === 'autopilot' ? 'We’ll add jobs here as we apply.' : 'Nothing here yet.'}</p><a class="btn btn--go" href="#jobs">Go to my jobs</a></div>`}</div>`;
}
main.addEventListener('click', async (e) => {
  const l = e.target.closest('[data-log]'), u = e.target.closest('[data-unlog]');
  if (!l && !u) return;
  const id = (l || u).closest('[data-app]').dataset.app;
  if (l?.getAttribute('aria-pressed') === 'true') return;
  if (l) await J.logEvent(id, l.dataset.log); else await J.undoEvent(id);
  paint();
  document.querySelector(`[data-app="${id}"] .chip`)?.focus({ preventScroll: true });
  if (l?.dataset.log === 'hr_call') toast('Good news. Get ready for the call.', 'Get ready', () => { location.hash = 'calls'; });
  else if (l?.dataset.log === 'offer') toast('Congratulations! Read the bond and fixed pay before you sign.');
  else if (l) toast('Noted.');
});
// Statuses move on their own. Repaint only when nobody is using that part of the page.
setInterval(() => { if (['applied', 'jobs'].includes(route()) && (route() === 'applied' || J.getPlan() === 'autopilot') && !sheet.open && !main.contains(document.activeElement) && J.getApplications().some((a) => ['queued', 'checked'].includes(a.status))) paint(); }, 10000);

// ---------- My score ----------
function viewScore() {
  main.innerHTML = '<div id="rep"></div>';
  V.report($('rep'), P(), { name: first(), cta: { label: 'Go to my jobs', href: '#jobs' }, edit: 'onboarding.html', onKeep: (n, look) => { J.setDraft(n); location.href = `onboarding.html${look ? '' : '?save=1'}#result`; } });
}

// ---------- HR calls ----------
// [Square brackets] are the parts only the person can fill in.
const fill = (a) => esc(a).replace(/\[([^\]]+)\]/g, '<mark>$1</mark>');
function viewCalls() {
  const apps = J.getApplications(), got = apps.filter((a) => STAGES[1][1](a)), s = M.callSheet(P()), n = s.rows.length; at = Math.min(at, n - 1); const r = s.rows[at];
  main.innerHTML = `<div class="wrap view"><div class="view__h"><h1 tabindex="-1">HR calls</h1><p>Tell us who called, and practise what you’ll say.</p></div>
    ${apps.length ? askCall() : '<section class="hr hr--soft"><h2>No calls to track yet</h2><p>Apply first. Then tell us here who called.</p><a class="btn btn--go" href="#jobs">Go to my jobs</a></section>'}
    ${got.length ? `<h2 class="sub">They called you</h2><ul class="runs">${got.map((a) => `<li>${K.av(a.job.company)}<div><strong>${esc(a.job.company)}</strong><p>${esc(a.job.title)}. ${STATUS[a.status]}.</p></div><button type="button" class="btn btn--ghost btn--sm" data-do="prep" data-id="${a.id}">Get ready</button></li>`).join('')}</ul>` : ''}
    <h2 class="sub">Practise the call</h2>
    <section class="prac" id="prac" aria-live="polite"><p class="prac__n">Question ${at + 1} of ${n}</p><h3>“${esc(r.q)}”</h3>
      ${seen ? `<p class="prac__a">${fill(r.a)}</p>${r.tip ? `<p class="prac__t">${esc(r.tip)}</p>` : ''}<button type="button" class="btn btn--go" data-do="nextq">${at === n - 1 ? 'Start again' : 'Next question'}</button>` : '<p class="soft">Say your answer out loud first.</p><button type="button" class="btn btn--go" data-do="say">Show my answer</button>'}</section>
    <details class="fold"><summary>All my answers</summary><dl class="qa">${s.rows.map((x) => `<div><dt>${esc(x.q)}</dt><dd>${fill(x.a)}</dd></div>`).join('')}</dl><p><button type="button" class="btn btn--ghost btn--sm" onclick="print()">Print</button> <a class="link" href="onboarding.html#result">Change my answers</a></p></details>
    <details class="fold"><summary>What to ask them</summary><ul class="dots">${s.ask.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></details>
    <p class="warn">Never pay a fee or share an OTP. Real employers don’t ask.</p></div>`;
}

// ---------- Email ----------
let editMail = false;
const MAIL = { free: ['5 jobs every week', (n) => `your ${n === 1 ? 'job' : `${n} jobs`} for this week`], assist: ['New jobs to say yes or no to, every week', (n) => `${plural(n, 'job')} ${n === 1 ? 'needs' : 'need'} your yes or no`], autopilot: ['What we applied to, every week', () => 'where we applied for you'] };
function viewEmail() {
  if (!data) return viewJobs();
  const u = J.getUser(), plan = J.getPlan(), on = u.mail !== false, form = !u.email || editMail, apps = J.getApplications().map((a) => a.job), w = week(plan), list = (plan === 'autopilot' ? apps : (plan === 'assist' ? w.open : w.all).map((m) => m.job)).slice(0, 5), n = plan === 'assist' ? w.open.length : w.all.length;
  main.innerHTML = `<div class="wrap view"><div class="view__h"><h1 tabindex="-1">Jobs on your email</h1><p>${MAIL[plan][0]}. You still log in with your mobile number.</p></div>
    ${form ? `<form class="mail" id="mail" novalidate><label class="field__label" for="mailIn">Your email</label><div class="mail__r"><input class="input" id="mailIn" type="email" inputmode="email" autocomplete="email" spellcheck="false" maxlength="120" placeholder="name@gmail.com" value="${esc(u.email || '')}" aria-describedby="mailE"><button class="btn btn--go">Save</button></div><p class="field__err" id="mailE" aria-live="polite"></p></form>`
    : `<div class="mail mail--set"><div><strong>${esc(u.email)}</strong><button type="button" class="link" data-do="mailedit">Change</button></div><button type="button" class="auto" role="switch" aria-checked="${on}" data-do="mailoff">Weekly email <i class="sw"></i></button></div>`}
    ${list.length ? `<h2 class="sub">What you’ll get</h2><div class="letter${form || on ? '' : ' is-off'}"><p class="letter__s"><strong>${esc(first())}, ${MAIL[plan][1](n)}</strong><span>From J.</span></p><ul>${list.map((j) => `<li><div><strong>${esc(j.title)}</strong><p>${esc(j.company)}, ${esc(V.place(j))}</p></div><span>${M.payText(j)}</span></li>`).join('')}</ul></div>` : `<p class="soft" style="margin-top:20px">${plan === 'autopilot' ? 'Your first email comes after we apply to your first jobs.' : 'Your next email comes with your next jobs.'}</p>`}
    ${J.IS_PROTOTYPE ? '<p class="soft" style="margin-top:14px">This is a demo, so no email is sent yet.</p>' : ''}</div>`;
}
main.addEventListener('submit', (e) => {
  if (e.target.id !== 'mail') return;
  e.preventDefault(); const f = $('mailIn'), v = f.value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { $('mailE').textContent = 'Enter a full email, like name@gmail.com.'; f.setAttribute('aria-invalid', 'true'); f.focus(); return; }
  J.setEmail({ email: v, mail: true }); editMail = false; paint(); document.querySelector('[data-do="mailedit"]').focus({ preventScroll: true }); toast('Email saved.');
});

// ---------- Profile ----------
function viewProfile() {
  const p = P(), u = J.getUser(), plan = J.getPlan();
  const rows = [['Jobs', p.roles.join(', ')], ['Experience', M.newToWork(p) ? 'New to work' : `${M.YEARS_LABEL[p.exp]}${p.relExp && p.relExp !== 'all' ? ', part of it in this work' : ''}`], ['Can join', p.stage === 'student' ? `After ${p.gradYear}` : M.joinLabel(p) || 'Not asked'].map((x, i) => (i ? x.charAt(0).toUpperCase() + x.slice(1) : x)), ['Where', `${p.modes.map((m) => SETUP[m]).join(', ')}${p.cities?.length ? `. ${p.cities.map((c) => (c === 'anywhere' ? 'Anywhere in India' : c)).join(', ')}` : ''}`],
    ['Lowest pay', [p.minCtc && `₹${p.minCtc} LPA`, p.minStipend != null && `${M.rupees(p.minStipend)} a month`].filter(Boolean).join(', ')], ['Skills', p.skills?.join(', ') || 'None yet'], ...(p.notes ? [['Keep in mind', p.notes]] : [])];
  main.innerHTML = `<div class="wrap view"><div class="view__h"><h1 tabindex="-1">${esc(u.name)}</h1><p>${J.formatPhone(u.phone)}</p></div>
    <section><dl class="card rows">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl><a class="btn btn--go" style="margin-top:16px" href="onboarding.html#result">Change my answers</a></section>
    <section><h2>Resume</h2><div class="card card--pad"><p style="margin-bottom:14px">${p.resumeName ? `<strong>${esc(p.resumeName)}</strong>` : 'We need it only to apply for you.'}</p>${upload(p.resumeName ? 'Replace it' : 'Add my resume')}</div></section>
    <section><h2>Email</h2><div class="card card--pad"><p>${u.email ? `<strong>${esc(u.email)}</strong>` : 'Get your weekly jobs on email.'} <a class="link" href="#email">${u.email ? 'Change' : 'Add my email'}</a></p></div></section>
    <section><h2>Hidden companies</h2><div class="card card--pad"><div class="chips">${[p.currentCompany, ...(p.avoid || [])].filter(Boolean).map((c) => `<button type="button" class="chip" data-unavoid="${esc(c)}" aria-label="Show ${esc(c)} again">${esc(c)}${c === p.currentCompany ? ' (where you work)' : ''} <b aria-hidden="true">✕</b></button>`).join('') || '<p>Add a company to hide its jobs.</p>'}</div>
      <form class="addrow" id="avoid"><label class="sr" for="avoidIn">Company name</label><input class="input" id="avoidIn" list="cos" maxlength="60" autocomplete="off" placeholder="Company name…"><datalist id="cos">${[...new Set(D.JOBS.map((j) => j.company))].sort().map((c) => `<option value="${esc(c)}">`).join('')}</datalist><button class="btn btn--ghost">Add</button></form></div></section>
    <section id="plans"><h2>Your plan: ${PLAN[plan]}</h2>${V.plans(plan, 'data-join', { now: 'You’re on this plan', go: (x) => `Switch to ${x.name}` })}<p class="soft" style="margin-top:14px">This demo charges nothing.</p></section>
    <section><h2>Account</h2><div class="job__act"><button type="button" class="btn btn--ghost" data-out>Log out</button><button type="button" class="link link--red" data-del>Delete my account and answers</button></div></section></div>`;
}
main.addEventListener('submit', async (e) => {
  if (e.target.id !== 'avoid') return;
  e.preventDefault(); const v = $('avoidIn').value.trim(); if (v.length < 2) { toast('Type the company’s name.'); return $('avoidIn').focus(); }
  await J.patchProfile({ avoid: [...new Set([...(P().avoid || []), v])] }); data = await J.findJobs(); viewProfile(); $('avoidIn').focus(); toast(`We’ll leave out jobs at ${M.companyName(v)}.`);
});
main.addEventListener('click', async (e) => {
  const un = e.target.closest('[data-unavoid]'), j = e.target.closest('[data-join]');
  if (un) { const c = un.dataset.unavoid, was = { currentCompany: P().currentCompany, avoid: P().avoid }; toast(`${c} can show up again.`, 'Undo', async () => { await J.patchProfile(was); data = await J.findJobs(); viewProfile(); }); await J.patchProfile(c === P().currentCompany ? { currentCompany: undefined } : { avoid: (P().avoid || []).filter((x) => x !== c) }); data = await J.findJobs(); viewProfile(); $('avoidIn').focus({ preventScroll: true }); }
  if (j) { usePlan(j.dataset.join); location.hash = 'jobs'; }
  if (e.target.closest('[data-out]')) { J.logout(); location.href = 'index.html'; }
  if (e.target.closest('[data-del]')) open('<h2 id="sheetT" tabindex="-1">Delete your account?</h2><p class="sheet__sub">Your answers and applications go too. This can’t be undone.</p><div class="sheet__act"><button type="button" class="btn btn--red" data-do="del">Delete everything</button><button type="button" class="btn btn--ghost" data-x>Keep my account</button></div>');
});

// ---------- Plan ----------
// PROTOTYPE: switches at once. The live product takes the payment first.
function usePlan(plan, quiet) {
  J.setPlan(plan); filter = 'open'; show_ = 8; startAuto();
  document.querySelectorAll('[data-as]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.as === plan)));
  if (!quiet) toast(`You’re on ${PLAN[plan]}.${plan === 'free' ? '' : ' This demo charges nothing.'}`);
}

// ---------- Start ----------
const TITLES = { jobs: 'My jobs', applied: 'Applied', calls: 'HR calls', score: 'My score', email: 'Email', profile: 'Profile' };
function paint() { ({ jobs: viewJobs, applied: viewApplied, calls: viewCalls, score: viewScore, email: viewEmail, profile: viewProfile })[route()](); }
function show() {
  const r = route();
  document.querySelectorAll('.tabs a').forEach((a) => { if (a.hash === `#${r}`) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  document.title = `J. ${TITLES[r]}`;
  paint();
  if (last && last !== r) { window.scrollTo({ top: 0 }); main.querySelector('h1')?.focus({ preventScroll: true }); }
  if (r === 'profile') $('name').setAttribute('aria-current', 'page'); else $('name').removeAttribute('aria-current');
  if (last !== r) hush();
  last = r;
}
async function load() {
  try { data = await J.findJobs(); startAuto(); if (['jobs', 'applied', 'email'].includes(route())) paint(); } catch { main.innerHTML = '<div class="wrap view"><div class="empty"><p>We couldn’t load your jobs. Check your internet and try again.</p><button type="button" class="btn btn--go" id="retry">Try again</button></div></div>'; $('retry').onclick = () => { data = null; show(); load(); }; }
}
if (J.getProfile() && J.getUser()?.name) {
  ['j3.seen', 'j3.built', 'j3.fresh', 'j3.saved'].forEach((k) => sessionStorage.removeItem(k));
  J.clearDraft();   // unsaved edits from an earlier visit must not overwrite the saved profile
  $('name').innerHTML = `<b aria-hidden="true">${esc(first().charAt(0).toUpperCase())}</b>${esc(first())}`;
  const want = sessionStorage.getItem('j3.plan'); if (want) { sessionStorage.removeItem('j3.plan'); usePlan(want); }
  window.addEventListener('hashchange', () => { if (sheet.open) sheet.close(); show(); });
  window.addEventListener('pageshow', (e) => { if (e.persisted) { J.clearDraft(); show(); } });   // restored by the browser’s Back button
  show(); load();
  document.addEventListener('DOMContentLoaded', () => {   // PROTOTYPE: preview each plan
    const bar = $('protoBar'); if (!bar) return;
    bar.insertAdjacentHTML('beforeend', `<div class="proto__plans" role="group" aria-label="Preview a plan"><span>Preview as</span>${Object.keys(PLAN).map((k) => `<button type="button" data-as="${k}" aria-pressed="${J.getPlan() === k}">${PLAN[k]}</button>`).join('')}</div>`);
    bar.addEventListener('click', (e) => { const b = e.target.closest('[data-as]'); if (!b) return; usePlan(b.dataset.as, true); if (data) paint(); });
  });
}
