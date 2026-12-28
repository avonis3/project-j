// J. dashboard. Five places, each answering one question:
//   #jobs     Which jobs should I spend time on?     #applied  What happened to them?
//   #fix      How do I get more jobs?                  #call     What do I say when HR calls?
//   #profile  What do you know about me?
const D = window.JOBS_DATA;
const $ = (id) => document.getElementById(id);
const { esc, plural } = V;
const FREE = 10, WEEK = 3;   // Free: see your ten best jobs, apply to any three a week
const weekLeft = () => Math.max(0, WEEK - J.getApplications().filter((a) => a.by === 'self' && a.createdAt >= (J.getUser().week?.at || 0)).length);
const PLAN = { free: 'Free', assist: 'Assist', autopilot: 'Autopilot' };
const SETUP = { office: 'In office', hybrid: 'Hybrid', remote: 'Remote' };
const STATUS = { self: 'You applied', queued: 'A person is checking it', checked: 'Checked, sending', sent: 'Sent', replied: 'They replied', hr_call: 'HR called', interview: 'Interview', offer: 'Offer', rejected: 'Not selected' };
const LOG = [['replied', 'They replied'], ['hr_call', 'HR called me'], ['interview', 'I got an interview'], ['offer', 'I got an offer'], ['rejected', 'Not selected']];
const when = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const posted = (n) => (n === 0 ? 'Posted today' : n === 1 ? 'Posted yesterday' : `Posted ${n} days ago`);

if (!J.getSession() || !J.getUser()?.name) location.replace('login.html');
else if (!J.getProfile()) location.replace('onboarding.html');

const main = $('main');
let data = null, filter = 'open', last = null;
const P = () => J.getProfile();
const route = () => (['jobs', 'applied', 'fix', 'call', 'profile'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'jobs');

// ---------- Toast ----------
let tt;
function toast(text, label, run) {
  $('toastT').textContent = text; const b = $('toastB');
  b.hidden = !label; b.textContent = label || ''; b.onclick = () => { $('toast').classList.remove('is-on'); run(); };
  $('toast').classList.add('is-on'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('is-on'), 8000);
}
['mouseenter', 'focusin'].forEach((e) => $('toast').addEventListener(e, () => clearTimeout(tt)));
['mouseleave', 'focusout'].forEach((e) => $('toast').addEventListener(e, () => { tt = setTimeout(() => $('toast').classList.remove('is-on'), 4000); }));

// ---------- Jobs ----------
const lists = () => { const s = J.getJobStates(); return { open: data.ranked.filter((m) => !s[m.job.id]), skipped: data.ranked.filter((m) => s[m.job.id]?.state === 'skipped') }; };
const place = (j) => (j.mode === 'remote' ? 'Remote' : `${SETUP[j.mode]}, ${j.city}`);
function act(m, plan) {
  const id = m.job.id;
  if (J.getJobStates()[id]?.state === 'skipped') return plan === 'free' && !J.weekJobs(data.ranked, FREE).includes(id) ? '<p class="job__co">From an earlier week</p>' : `<button type="button" class="btn btn--ghost" data-do="back" data-id="${id}">Move back</button>`;
  if (plan === 'free' && !weekLeft()) return `<button type="button" class="btn btn--ghost" data-do="plans">See plans to apply now</button>`;
  const go = { free: ['self', 'Get it ready'], assist: ['resume', 'See my resume and apply'] }[plan];
  if (plan === 'autopilot') return `<button type="button" class="btn btn--ghost" data-do="skip" data-id="${id}">Leave it out</button>`;
  return `<button type="button" class="btn btn--go" data-do="${go[0]}" data-id="${id}">${go[1]}</button><button type="button" class="btn btn--ghost" data-do="skip" data-id="${id}">Skip</button>`;
}
function card(m, plan) {
  const j = m.job, ask = M.ruleTable(j, P()).filter((r) => r.state === 'ask');
  return `<li class="job" data-job="${j.id}">
    <div class="job__top">${K.av(j.company)}<div><h2><button type="button" class="job__open" data-do="open" data-id="${j.id}">${esc(j.title)}</button></h2><p class="job__co">${esc(j.company)}</p></div></div>
    <p class="job__facts">${m.hit.length / j.skills.length >= 0.6 ? '<span class="is-strong">Strong match</span>' : ''}<span>${M.payText(j)}</span><span>${place(j)}</span></p>
    <p class="job__pass">${m.hit.length ? '<i class="mark"></i>' : ''}${m.hit.length ? `You have ${m.hit.length} of ${j.skills.length} skills` : 'You haven’t listed their skills yet'}${ask.length ? `. Check: ${esc(ask.map((r) => r.name.toLowerCase()).join(', '))}` : ''}</p>
    <div class="job__act">${act(m, plan)}<button type="button" class="link" data-do="open" data-id="${j.id}">Details</button></div>
  </li>`;
}
const hello = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
function viewJobs() {
  if (!data) { main.innerHTML = '<div class="wrap view"><p class="sr" role="status">Loading your jobs…</p><div class="jobs"><div class="skel"></div><div class="skel"></div></div></div>'; return; }
  const plan = J.getPlan(), l = lists(), b = data.board, p = P();
  if (plan === 'autopilot' && b.open.length) return viewAuto();
  const top = new Set(plan === 'free' ? J.weekJobs(data.ranked, FREE) : []);
  const list = plan === 'free' && filter === 'open' ? l.open.filter((m) => top.has(m.job.id)) : l[filter];
  const list0 = plan === 'free' ? l.open.filter((m) => top.has(m.job.id)) : l.open;
  const hidden = plan === 'free' && filter === 'open' ? l.open.length - list.length : 0;
  const n = b.open.length;
  main.innerHTML = `<div class="wrap view">
    <div class="view__h view__h--j">${K.jay()}<h1 tabindex="-1">${hello()}, ${esc(J.getUser().name.split(' ')[0])}</h1>
      <p>${n ? (plan === 'free' ? list0.length ? `${list0.length > 1 ? `Your top ${list0.length} jobs are here.` : 'Your job is here.'} ${weekLeft() ? `${list0.length <= weekLeft() ? 'Apply to them' : weekLeft() < WEEK ? `Apply to ${weekLeft()} more` : `Apply to any ${WEEK}`} this week.` : 'You’ve used this week’s 3.'}` : 'You’re done for this week. New jobs come next week.' : list0.length ? `${plural(list0.length, 'job is', 'jobs are')} ready. Say yes or no.` : 'You’re all caught up.') : 'Let’s see what we can open up.'}</p></div>
    ${list0.length && filter === 'open' ? `<ul class="did" aria-label="What J did for you">${['Found your jobs', 'Removed the bad fits', 'Wrote your opening lines'].map((t) => `<li><i class="mark"></i>${t}</li>`).join('')}</ul>` : ''}
    ${plan !== 'free' && !p.resumeName && n ? `<div class="todo"><p>Add your resume so we can apply for you.</p>${upload('Add my resume')}</div>` : ''}
    ${n ? `<div class="filters">${[['open', 'For you'], ['skipped', 'Skipped']].map(([k, t]) => `<button type="button" class="chip" aria-pressed="${filter === k}" data-filter="${k}">${t}<b>${k === 'open' ? list0.length : l[k].length}</b></button>`).join('')}</div>
    <ul class="jobs">${list.map((m) => card(m, plan)).join('')}</ul>` : `<div class="empty"><p>${M.unlocks(p).length ? 'One small change could add some.' : M.otherWork(p).length ? 'Other work fits you.' : 'Let’s look at what we can change.'}</p><a class="btn btn--go" href="#fix">Show me how</a></div>`}
    ${n && !list.length ? `<div class="empty"><p>${filter === 'skipped' ? 'Nothing skipped.' : hidden ? 'You’ve been through this week’s jobs.' : 'You’ve been through every open job. New ones show up here.'}</p>${filter === 'open' ? '<a class="btn btn--ghost" href="#fix">Get more jobs</a>' : ''}</div>` : ''}
    ${hidden ? `<div class="more"><p><strong>${hidden} more ${V.fits(hidden)}.</strong> Assist shows them all and applies for you.</p><button type="button" class="btn btn--go" data-do="plans">See plans</button></div>` : ''}
  </div>`;
}

// Autopilot: nothing to approve. You see what J is doing today and what comes next.
function viewAuto() {
  const l = lists(), p = P(), paused = !!J.getUser().paused, day = new Date().toDateString(), SHOW = 6;
  const today = J.getApplications().filter((a) => a.by === 'autopilot' && new Date(a.createdAt).toDateString() === day), list = filter === 'open' ? l.open.slice(0, SHOW) : l.skipped;
  main.innerHTML = `<div class="wrap view">
    <div class="view__h view__h--j">${K.jay()}<h1 tabindex="-1">${hello()}, ${esc(J.getUser().name.split(' ')[0])}</h1>
      <p>${!p.resumeName ? 'One thing left: your resume.' : paused ? 'J is paused. It won’t pick new jobs.' : today.length ? 'J is applying for you. You don’t need to do anything.' : l.open.length ? 'J picks your next jobs tomorrow.' : 'You’re all caught up. J keeps looking.'}</p></div>
    ${p.resumeName ? `<button type="button" class="auto" role="switch" aria-checked="${!paused}" data-do="pause">Autopilot <i class="sw"></i></button>` : `<div class="todo"><p>Add it and J starts applying.</p>${upload('Add my resume')}</div>`}
    ${today.length ? `<h2 class="sub">Today</h2><ul class="runs">${today.map((a) => `<li>${K.av(a.job.company)}<div><strong>${esc(a.job.title)}</strong><p>${esc(a.job.company)}, ${place(a.job)}</p></div><span class="fit ${a.steps.length > 2 ? 'fit--a' : ''}">${STATUS[a.status]}</span>${a.status === 'queued' ? `<button type="button" class="link" data-do="stop" data-id="${a.jobId}" aria-label="Stop ${esc(a.job.title)} at ${esc(a.job.company)}">Stop</button>` : ''}</li>`).join('')}</ul>` : ''}
    <h2 class="sub">Next up</h2><p>Leave out any you don’t want.</p>
    <div class="filters">${[['open', 'Next up'], ['skipped', 'Left out']].map(([k, t]) => `<button type="button" class="chip" aria-pressed="${filter === k}" data-filter="${k}">${t}<b>${l[k].length}</b></button>`).join('')}</div>
    <ul class="jobs">${list.map((m) => card(m, 'autopilot')).join('')}</ul>
    ${!list.length ? `<div class="empty"><p>${filter === 'skipped' ? 'Nothing left out.' : 'New jobs show up here.'}</p>${filter === 'open' ? '<a class="btn btn--ghost" href="#fix">Get more jobs</a>' : ''}</div>` : filter === 'open' && l.open.length > SHOW ? `<p class="hint">${plural(l.open.length - SHOW, 'more job')} after these.</p>` : ''}
  </div>`;
}
function startAuto() { if (data && J.runAutopilot(data.ranked).length) K.fly(); }

// ---------- Sheets ----------
const sheet = $('sheet');
function open(html) { $('sheetB').innerHTML = html; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; $('sheetT')?.focus(); }
sheet.addEventListener('click', (e) => { if (e.target === sheet || e.target.closest('[data-x]')) sheet.close(); });
const find = (id) => data.ranked.find((m) => m.job.id === id);
const intro = (m) => { const p = P(); return `${M.who(p)}.${M.skillLine(m.hit)}${p.result ? ` ${p.result.replace(/\.$/, '')}.` : ''} I’d like to join ${m.job.company} as ${/^([aeiou]|MIS|HR|SEO|SQL|MR\b)/i.test(m.job.title) ? 'an' : 'a'} ${m.job.title}.`; };

function sheetJob(m) {
  const j = m.job, plan = J.getPlan(), st = J.getJobStates()[j.id]?.state;
  open(`<h2 id="sheetT" tabindex="-1">${esc(j.title)}</h2><p class="sheet__sub">${esc(j.company)}. ${M.TYPE[j.companyType]}, ${esc(j.industry)}. ${plural(j.openings, 'opening')}.</p>
    <p style="margin-top:14px">${esc(j.about)}</p>
    <h3>What they want, and you</h3>${V.rules(M.ruleTable(j, P()))}
    <h3>Skills</h3><ul class="tags">${j.skills.map((s) => `<li class="${m.hit.includes(s) ? '' : 'is-off'}">${esc(s)}${m.hit.includes(s) ? '' : '<span class="sr"> (not on your list)</span>'}</li>`).join('')}</ul>
    ${st === 'applied' ? '' : `<div class="sheet__act">${act(m, plan)}</div>`}`);
}
function sheetSelf(m) {
  const j = m.job;
  open(`<h2 id="sheetT" tabindex="-1">Ready for ${esc(j.company)}</h2><p class="sheet__sub">${esc(j.title)}. J did the writing.</p>
    <h3>Your opening line</h3><p class="quote" id="line">${esc(intro(m))}</p><button type="button" class="link" data-copy>Copy it</button>
    ${m.hit.length ? `<h3>Show these skills first</h3><ul class="tags">${m.hit.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : '<h3>Show your closest skills</h3><p>This job asks for skills you haven’t listed. Add any you do have.</p>'}
    <h3>Last step: send it on their site</h3><p>In the live product this opens the job on the company’s own site. This one is a sample job.</p>
    <div class="sheet__act"><button type="button" class="btn btn--go" data-do="did" data-id="${j.id}">I’ve applied</button><button type="button" class="btn btn--ghost" data-x>Not yet</button></div>`);
}
function sheetResume(m) {
  const j = m.job;
  open(`<h2 id="sheetT" tabindex="-1">Your resume for ${esc(j.company)}</h2><p class="sheet__sub">${esc(j.title)}. Only your own facts.</p>
    <h3>New opening line</h3><p class="quote">${esc(intro(m))}</p>
    ${m.hit.length ? `<h3>Skills moved to the top</h3><ul class="tags">${m.hit.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
    ${m.miss.length ? `<h3>Left out, because you didn’t list them</h3><ul class="tags">${m.miss.map((s) => `<li class="is-off">${esc(s)}</li>`).join('')}</ul><a class="link" href="onboarding.html#q-skills">I do have one of these</a>` : ''}
    <p style="margin-top:16px">A person on our team checks it, then sends it on the company’s careers page.</p>
    <div class="sheet__act"><button type="button" class="btn btn--go" data-do="send" data-id="${j.id}">Send my application</button></div>`);
}
const needResume = () => open(`<h2 id="sheetT" tabindex="-1">Add your resume first</h2><p class="sheet__sub">We can’t apply without one. PDF or Word, up to 5 MB.</p><div class="sheet__act">${upload('Choose my resume')}</div><p class="err" data-uperr></p>`);
const upload = (label) => `<label class="btn btn--go up">${label}<input type="file" data-resume accept=".pdf,.doc,.docx"></label>`;

// ---------- Actions ----------
async function apply(id, by) { await J.createApplication(id, by); }
function next(id) {   // keep keyboard focus near where it was
  const ids = [...document.querySelectorAll('.job')].map((x) => x.dataset.job), i = Math.max(0, ids.indexOf(id));
  return () => { const c = document.querySelectorAll('.job'); (c[Math.min(i, c.length - 1)]?.querySelector('.job__open') || document.querySelector('[data-filter]') || main.querySelector('h1'))?.focus({ preventScroll: true }); };
}
const WHY = [['pay', 'Pay'], ['place', 'Place'], ['company', 'This company'], ['work', 'Not my kind of work']];
const ACTIONS = {
  open: (m) => sheetJob(m), self: (m) => sheetSelf(m),
  resume: (m) => (P().resumeName ? sheetResume(m) : needResume()),
  plans: () => { location.hash = 'profile'; setTimeout(() => $('plans')?.scrollIntoView(), 80); },
  did: async (m, id) => { const f = next(id); await apply(id, 'self'); sheet.close(); paint(); f(); K.fly(); toast('Added to Applied. Tell us if they reply.', 'Undo', () => undo(id)); },
  send: async (m, id) => { const f = next(id); await apply(id, 'assist'); sheet.close(); paint(); f(); K.fly(); toast(`A person is checking it before it goes to ${m.job.company}.`, 'Undo', () => undo(id)); },
  pause: () => { const was = !!J.getUser().paused; J.setPaused(!was); if (was) startAuto(); paint(); document.querySelector('[data-do="pause"]').focus({ preventScroll: true }); toast(was ? 'Autopilot is on.' : 'Autopilot is paused. Jobs already being checked still go out.'); },
  stop: async (m, id) => { const a = J.getApplications().find((x) => x.jobId === id); if (a?.status !== 'queued') { paint(); return toast('Too late to stop this one. It’s on its way.'); } await J.cancelApplication(id); J.setJobState(id, 'skipped'); paint(); main.querySelector('h1').focus({ preventScroll: true }); toast(`Stopped. Nothing goes to ${a.job.company}.`); },
  del: async () => { await J.deleteAccount(); location.href = 'index.html?deleted=1'; },
  back: (m, id) => { const f = next(id); J.setJobState(id, null); paint(); f(); },
  skip: (m, id) => {
    if (sheet.open) sheet.close();
    J.setJobState(id, 'skipped');
    const li = document.querySelector(`[data-job="${id}"]`);
    if (!li) return paint();
    li.querySelectorAll('.job__facts, .job__pass, .job__act').forEach((x) => { x.hidden = true; });
    li.insertAdjacentHTML('beforeend', `<div class="why" role="group" aria-label="Why did you skip it?"><p>${J.getPlan() === 'autopilot' ? 'Left out' : 'Skipped'}. What put you off?</p><div class="chips">${WHY.map(([k, t]) => `<button type="button" class="chip" data-do="why" data-id="${id}" data-why="${k}">${t}</button>`).join('')}<button type="button" class="link" data-do="undoskip" data-id="${id}">Undo</button></div></div>`);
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
  if (f) { filter = f.dataset.filter; paint(); document.querySelector(`[data-filter="${filter}"]`)?.focus({ preventScroll: true }); return; }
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
  if (!/\.(pdf|docx?)$/i.test(f.name)) return say('That file won’t work. Use a PDF or Word file.');
  if (f.size > 5242880) return say('That file is over 5 MB. Save a smaller PDF.');
  try { const r = await J.uploadResume(f); await J.patchProfile({ resumeName: r.fileName, resumeId: r.fileId }); if (sheet.open) sheet.close(); startAuto(); paint(); toast(J.getPlan() === 'autopilot' ? `${r.fileName} added. J has started.` : `${r.fileName} added. You can apply now.`); } catch { say('Upload failed. Check your internet and try again.'); }
});

// ---------- Applied ----------
function viewApplied() {
  const apps = J.getApplications(), busy = apps.filter((a) => ['queued', 'checked'].includes(a.status)).length, had = (...s) => apps.filter((a) => a.steps.some((x) => s.includes(x.status))).length;
  main.innerHTML = `<div class="wrap view"><div class="view__h"><h1 tabindex="-1">Applied</h1><p>${busy ? 'We’re on it.' : apps.length ? 'Tell us what happens next.' : 'We keep track of every job here.'}</p></div>
    ${apps.length ? `<dl class="stats">${[['In progress', busy], ['Sent', had('self', 'sent')], ['Replies', had('replied', 'hr_call')], ['HR calls', had('hr_call')], ['Interviews', had('interview')]].filter(([, n]) => n).map(([t, n]) => `<div><dt>${t}</dt><dd>${n}</dd></div>`).join('')}</dl>
    <ul class="jobs">${apps.map((a) => `<li class="job" data-app="${a.id}"><div class="job__top">${K.av(a.job.company)}<div><h2>${esc(a.job.title)}</h2><p class="job__co">${esc(a.job.company)}, ${place(a.job)}</p></div><span class="fit ${['hr_call', 'interview', 'offer', 'replied'].includes(a.status) ? 'fit--a' : ''}">${STATUS[a.status]}</span></div>
      <ol class="time">${a.steps.map((s) => `<li>${a.steps.length > 1 ? STATUS[s.status] : ''} <time>${when.format(new Date(s.at))}</time></li>`).join('')}</ol>
      ${a.status === 'queued' ? `<button type="button" class="link" data-do="stop" data-id="${a.jobId}" aria-label="Stop ${esc(a.job.title)} at ${esc(a.job.company)}">Stop this one</button>` : ''}
      ${a.steps.some((s) => ['self', 'sent'].includes(s.status)) ? `<div class="why" role="group" aria-label="What happened?"><p>Heard back?</p><div class="chips">${LOG.map(([k, t]) => `<button type="button" class="chip" data-log="${k}" aria-pressed="${a.status === k}">${t}</button>`).join('')}${a.events.length ? '<button type="button" class="link" data-unlog>Undo last</button>' : ''}</div></div>` : ''}</li>`).join('')}</ul>`
    : `<div class="empty">${K.jay()}<p>Nothing yet. Start with your best fit.</p><a class="btn btn--go" href="#jobs">See my jobs</a></div>`}</div>`;
}
main.addEventListener('click', async (e) => {
  const l = e.target.closest('[data-log]'), u = e.target.closest('[data-unlog]');
  if (!l && !u) return;
  const id = (l || u).closest('[data-app]').dataset.app;
  if (l?.getAttribute('aria-pressed') === 'true') return;
  if (l) await J.logEvent(id, l.dataset.log); else await J.undoEvent(id);
  paint();
  document.querySelector(`[data-app="${id}"] .chip`)?.focus({ preventScroll: true });
  if (l?.dataset.log === 'hr_call' || l?.dataset.log === 'replied') toast('Good. Your answers for the call are ready.', 'See my answers', () => { location.hash = 'call'; });
  else if (l?.dataset.log === 'offer') toast('Congratulations! Read the bond and fixed pay before you sign.');
  else if (l) toast('Noted.');
});
setInterval(() => { if ((route() === 'applied' || (route() === 'jobs' && J.getPlan() === 'autopilot' && !document.activeElement?.closest('.job') && !document.querySelector('.job .why'))) && !sheet.open && !document.activeElement?.closest('[data-app], .auto, .filters, .runs') && J.getApplications().some((a) => ['queued', 'checked'].includes(a.status))) paint(); }, 10000);

// ---------- Get more jobs ----------
function viewFix() {
  main.innerHTML = '<div id="fix" class="view--fix"></div>';
  V.diagnosis($('fix'), P(), { cta: (way, n) => (n ? '<a class="btn btn--go btn--lg" href="#jobs">See my jobs</a>' : `<a class="btn btn--go btn--lg" href="onboarding.html#q-${way}">Change my answers</a>`), edit: 'onboarding.html', onKeep: (n, look) => { J.setDraft(n); location.href = `onboarding.html${look ? '' : '?save=1'}#result`; } });
}

// ---------- HR call ----------
function viewCall() {
  main.innerHTML = `<div class="wrap view"><div class="view__h"><h1 tabindex="-1">When HR calls</h1><p>Your answers, ready to say.</p></div>
    <div style="margin-top:32px">${V.callSheet(P())}</div><p class="noprint" style="margin-top:18px"><button type="button" class="btn btn--ghost" onclick="print()">Print it</button> <a class="link" href="onboarding.html#result" style="margin-left:10px">Change my answers</a></p></div>`;
}

// ---------- Profile ----------
function viewProfile() {
  const p = P(), u = J.getUser(), plan = J.getPlan();
  const rows = [['Jobs', p.roles.join(', ')], ['Experience', M.newToWork(p) ? 'New to work' : `${M.YEARS_LABEL[p.exp]}${p.relExp && p.relExp !== 'all' ? ', part of it in this work' : ''}`], ['Can join', p.stage === 'student' ? `After ${p.gradYear}` : M.joinLabel(p) || 'Not asked'].map((x, i) => (i ? x.charAt(0).toUpperCase() + x.slice(1) : x)), ['Where', `${p.modes.map((m) => SETUP[m]).join(', ')}${p.cities?.length ? `. ${p.cities.map((c) => (c === 'anywhere' ? 'Anywhere in India' : c)).join(', ')}` : ''}`],
    ['Lowest pay', [p.minCtc && `₹${p.minCtc} LPA`, p.minStipend != null && `${M.rupees(p.minStipend)} a month`].filter(Boolean).join(', ')], ['Skills', p.skills?.join(', ') || 'None yet'], ...(p.notes ? [['Keep in mind', p.notes]] : [])];
  main.innerHTML = `<div class="wrap view"><div class="view__h"><h1 tabindex="-1">${esc(u.name)}</h1><p>${J.formatPhone(u.phone)}</p></div>
    <section><dl class="card rows">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl><a class="btn btn--go" style="margin-top:16px" href="onboarding.html#result">Change my answers</a></section>
    <section><h2>Resume</h2><div class="card card--pad"><p style="margin-bottom:14px">${p.resumeName ? `<strong>${esc(p.resumeName)}</strong>` : 'We need it only to apply for you.'}</p>${upload(p.resumeName ? 'Replace it' : 'Add my resume')}</div></section>
    <section><h2>Hidden companies</h2><div class="card card--pad"><div class="chips">${[p.currentCompany, ...(p.avoid || [])].filter(Boolean).map((c) => `<button type="button" class="chip" data-unavoid="${esc(c)}" aria-label="Show ${esc(c)} again">${esc(c)}${c === p.currentCompany ? ' (where you work)' : ''} <b aria-hidden="true">✕</b></button>`).join('') || '<p>Add a company to hide its jobs.</p>'}</div>
      <form class="addrow" id="avoid"><label class="sr" for="avoidIn">Company name</label><input class="input" id="avoidIn" list="cos" maxlength="60" autocomplete="off" placeholder="Company name…"><datalist id="cos">${[...new Set(D.JOBS.map((j) => j.company))].sort().map((c) => `<option value="${esc(c)}">`).join('')}</datalist><button class="btn btn--ghost">Add</button></form></div></section>
    <section id="plans"><h2>Your plan: ${PLAN[plan]}</h2>
      <div class="plans plans--app">${[['free', '₹0', 'See your top 10 jobs. Apply to 3 a week.'], ['assist', '₹499', 'You say yes or no. We apply, up to 30 a month.'], ['autopilot', '₹2,499', 'We pick and apply, 10 to 20 jobs a week. You relax.']].filter(([k]) => k !== plan).map(([k, c, t]) => `<article class="plan"><h3>${PLAN[k]}</h3><p class="plan__price"><b>${c}</b> a month</p><p class="plan__what">${t}</p><button type="button" class="btn ${k === 'free' ? 'btn--ghost' : 'btn--go'}" data-join="${k}">Switch to ${PLAN[k]}</button></article>`).join('')}</div></section>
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
  J.setPlan(plan); filter = 'open'; startAuto();
  document.querySelectorAll('[data-as]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.as === plan)));
  if (!quiet) toast(`You’re on ${PLAN[plan]}.${plan === 'free' ? '' : ' This demo charges nothing.'}`);
}

// ---------- Start ----------
const TITLES = { jobs: 'My jobs', applied: 'Applied', fix: 'Get more jobs', call: 'HR call', profile: 'Profile' };
function paint() { ({ jobs: viewJobs, applied: viewApplied, fix: viewFix, call: viewCall, profile: viewProfile })[route()](); }
function show() {
  const r = route();
  document.querySelectorAll('.tabs a').forEach((a) => { if (a.hash === `#${r}`) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  document.title = `J. ${TITLES[r]}`;
  paint();
  if (last && last !== r) { window.scrollTo({ top: 0 }); main.querySelector('h1')?.focus({ preventScroll: true }); }
  last = r;
}
async function load() {
  try { data = await J.findJobs(); startAuto(); if (route() === 'jobs') paint(); } catch { main.innerHTML = '<div class="wrap view"><div class="empty"><p>We couldn’t load your jobs. Check your internet and try again.</p><button type="button" class="btn btn--go" id="retry">Try again</button></div></div>'; $('retry').onclick = () => { data = null; show(); load(); }; }
}
if (J.getProfile() && J.getUser()?.name) {
  ['j3.seen', 'j3.built', 'j3.fresh', 'j3.saved'].forEach((k) => sessionStorage.removeItem(k));
  J.clearDraft();   // unsaved edits from an earlier visit must not overwrite the saved profile
  $('name').textContent = J.getUser().name.split(' ')[0];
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
