// J. the job check. One question per screen, and a live board that shows what each answer does.
//
// The rule that keeps it relevant: `when(a, jobs)` gets the answers so far and the jobs still
// open. A question only shows if one of those jobs depends on it. A fresher never sees
// experience questions, and nobody is asked about bonds unless an open job has one.
const D = window.JOBS_DATA;
const $ = (id) => document.getElementById(id);
const { esc, plural } = V;
const some = (jobs, fn) => jobs.some(fn);
const count = (jobs, fn) => jobs.filter(fn).length;
const young = (a) => a.stage === 'student' || a.stage === 'fresher';
const worked = (a) => a.stage === 'working' || a.stage === 'notworking';
const o = (v, l, s) => ({ v, l, s });
const yesNo = [o('yes', 'Yes'), o('no', 'No')];
const mainRole = (a) => a.roles?.[0] || 'this';
const need = (n, text) => (n === 1 ? `1 job still open to you ${text.one}` : `${n} jobs still open to you ${text.many}`);

const INTERESTS = [
  ['Coding', ['frontend', 'backend', 'fullstack', 'qa']], ['Numbers and data', ['data', 'business_analyst', 'finance']],
  ['Talking to people', ['sales', 'support', 'hr']], ['Writing and design', ['content', 'design', 'marketing']],
  ['Organising things', ['operations', 'hr', 'business_analyst']], ['Money and accounts', ['finance', 'operations']],
];

const QUESTIONS = [
  // ---------- The job ----------
  { id: 'roles', phase: 'The job', type: 'roles', max: 3, title: () => 'What job do you want?', why: () => 'Pick up to 3 that are close to each other. Answer honestly: only you see this.' },
  { id: 'stage', phase: 'The job', type: 'one', title: () => 'Where are you right now?', options: () => [
    o('student', 'Still studying'), o('fresher', 'Finished studying, no full-time job yet'), o('working', 'Working now'), o('notworking', 'Worked before, not working now')] },
  { id: 'jobTypes', phase: 'The job', type: 'many', title: () => 'What are you looking for?', why: () => 'Pick all that work for you.', options: (a) => (a.stage === 'student'
    ? [o('internship', 'An internship'), o('fulltime', 'A full-time job after college')]
    : a.stage === 'fresher' ? [o('fulltime', 'Full-time job'), o('internship', 'Internship'), o('contract', 'Contract')] : [o('fulltime', 'Full-time job'), o('contract', 'Contract')]) },

  // ---------- You ----------
  { id: 'exp', phase: 'You', type: 'one', when: worked, title: () => 'How long have you worked, in total?', options: () => [
    o('lt1', 'Under 1 year'), o('1-2', '1 to 2 years'), o('3-5', '3 to 5 years'), o('6-8', '6 to 8 years'), o('9-12', '9 to 12 years'), o('13+', '13 years or more')] },
  { id: 'relExp', phase: 'You', type: 'one', when: worked, title: (a) => (a.roles?.length > 1 ? 'How much of that was in these jobs?' : `How much of that was ${mainRole(a)} work?`), why: (a) => `${a.roles?.length > 1 ? `${a.roles.join(', ')}. ` : ''}Recruiters look for years in the same kind of work.`, options: () => [
    o('all', 'All or most of it'), o('half', 'About half'), o('course', 'None, but I’ve done courses or projects'), o('none', 'None. I’m changing fields')] },
  { id: 'notice', phase: 'You', type: 'one', when: (a) => a.stage === 'working', title: () => 'How soon could you join a new job?',
    why: (a, j) => { const n = count(j, (x) => x.immediate); return `${n ? need(n, { one: 'needs someone within 30 days.', many: 'need someone within 30 days.' }) : 'HR will ask.'} Already serving notice? Count the days left.`; },
    options: () => [o('immediate', 'Right away', 'No notice left'), o('15', 'In 15 days'), o('30', 'In 1 month'), o('60', 'In 2 months'), o('90', 'In 3 months')] },
  { id: 'currentCompany', phase: 'You', type: 'text', optional: true, when: (a) => a.stage === 'working', title: () => 'Where do you work now?', why: () => 'So we leave its jobs out. Use the full name.', auto: 'organization' },
  { id: 'gap', phase: 'You', type: 'one', when: (a) => a.stage === 'notworking', title: () => 'How long since your last job?', why: () => 'HR will ask. Some companies also have programmes for people coming back.', options: () => [
    o('lt6', 'Under 6 months'), o('6m', '6 to 12 months'), o('1y', '1 to 2 years'), o('2y', 'More than 2 years')] },
  { id: 'joinBy', phase: 'You', type: 'one', when: (a, j) => ['fresher', 'notworking'].includes(a.stage) && some(j, (x) => x.immediate), title: () => 'When could you start?',
    why: (a, j) => need(count(j, (x) => x.immediate), { one: 'needs someone within 30 days.', many: 'need someone within 30 days.' }), options: () => [o('now', 'Right away'), o('1m', 'Within a month'), o('later', 'Later than that')] },
  { id: 'qualification', phase: 'You', type: 'one', title: (a) => (a.stage === 'student' ? 'What are you studying for?' : 'What’s the highest you’ve finished?'), options: (a) => [
    ...(a.stage === 'student' ? [] : [o('10th', '10th or below'), o('iti', 'ITI'), o('12th', '12th')]), o('diploma', 'Diploma'), o('bachelors', 'Bachelor’s degree'), o('masters', 'Master’s degree or MBA'), o('phd', 'PhD')] },
  { id: 'fields', phase: 'You', type: 'many', when: (a, j) => !['10th', 'iti', '12th'].includes(a.qualification) && some(j, (x) => ['tech', 'commerce'].includes(x.edu)), title: (a) => (a.stage === 'student' ? 'What are you studying?' : 'What did you study?'),
    why: (a, j) => `${need(count(j, (x) => ['tech', 'commerce'].includes(x.edu)), { one: 'asks for a certain degree.', many: 'ask for a certain degree.' })} Pick every one you have.`,
    options: () => [o('tech', 'Engineering or computers', 'B.Tech, BCA, MCA, B.Sc IT'), o('commerce', 'Commerce or business', 'B.Com, BBA, MBA'), o('science', 'Science'), o('arts', 'Arts or humanities'), o('design', 'Design'), o('other', 'Something else')] },
  { id: 'gradYear', phase: 'You', type: 'one', when: (a, j) => a.stage === 'student' || (some(j, (x) => x.batch && x.jobType !== 'internship')), title: (a) => (a.stage === 'student' ? 'Which year do you finish?' : 'Which year did you pass out?'),
    why: (a, j) => { const n = count(j, (x) => x.batch && x.jobType !== 'internship'); return n ? need(n, { one: 'only takes certain batches.', many: 'only take certain batches.' }) : ''; },
    options: (a) => (a.stage === 'student' ? [0, 1, 2, 3, 4].map((n) => String(M.YEAR + n)).map((y) => o(y, y)) : [...[0, 1, 2, 3].map((n) => String(M.YEAR - n)).map((y) => o(y, y)), o(String(M.YEAR - 9), 'Earlier')]) },
  { id: 'score60', phase: 'You', type: 'one', when: (a, j) => some(j, (x) => x.cutoff), title: (a) => (a.qualification === '10th' ? 'Did you get 60% or more?' : ['iti', '12th'].includes(a.qualification) ? 'Did you get 60% or more in 10th and after?' : 'Did you get 60% or more in 10th, 12th and college?'), why: (a, j) => `${need(count(j, (x) => x.cutoff), { one: 'has a 60% cut-off.', many: 'have a 60% cut-off.' })} If you have a CGPA, use your college’s formula.`, options: () => [o('yes', 'Yes, in all'), o('no', 'No, not in all'), o('unsure', 'Not sure yet')] },
  { id: 'backlogs', phase: 'You', type: 'one', when: (a, j) => young(a) && some(j, (x) => x.noBacklogs), title: () => 'Any active backlogs?', why: (a, j) => need(count(j, (x) => x.noBacklogs), { one: 'doesn’t allow them.', many: 'don’t allow them.' }), options: () => [o('no', 'No'), o('yes', 'Yes')] },

  // ---------- Your terms ----------
  { id: 'modes', phase: 'Your terms', type: 'many', title: () => 'Where would you work?', why: () => 'Pick all that work for you.', options: () => [o('office', 'In an office'), o('hybrid', 'Some days at home'), o('remote', 'Fully from home')] },
  { id: 'cities', phase: 'Your terms', type: 'cities', max: 5, when: (a, j) => some(a.modes || [], (m) => m !== 'remote') && some(j, (x) => x.mode !== 'remote'), title: () => 'Which cities work for you?', why: () => 'Pick up to 5. The number is how many of your open jobs are there.' },
  { id: 'laptop', phase: 'Your terms', type: 'one', when: (a, j) => some(j, (x) => x.laptop), title: () => 'Do you have a laptop and broadband at home?', why: (a, j) => need(count(j, (x) => x.laptop), { one: 'needs both.', many: 'need both.' }), options: () => yesNo },
  { id: 'currentCtc', phase: 'Your terms', type: 'number', optional: true, unit: 'LPA', max_: 500, when: worked, title: (a) => (a.stage === 'working' ? 'What’s your CTC now?' : 'What was your last CTC?'), why: () => 'In lakhs a year, like 4.5. Or type your monthly pay before cuts, like 25000. HR will ask, so it goes in your call sheet. We never send it to employers.', hint: () => '' },
  { id: 'minCtc', phase: 'Your terms', type: 'number', unit: 'LPA', min_: 0.5, max_: 500, when: (a) => some(a.jobTypes || [], (t) => t !== 'internship'), title: () => 'What’s the least you’d say yes to?', why: () => 'In lakhs a year, like 3.5. Or type a monthly amount before cuts, like 25000. Jobs that can’t reach it will close.',
    hint: (a) => (a.minCtc ? `About ${M.rupees(M.monthly(a.minCtc) * 0.9)} a month before income tax.${a.currentCtc && a.minCtc < a.currentCtc ? ' That’s less than you earn now.' : ''}` : a.currentCtc ? `20% more than now is ₹${(a.currentCtc * 1.2).toFixed(1)} LPA.` : '') },
  { id: 'minStipend', phase: 'Your terms', type: 'number', unit: '₹ a month', min_: 0, max_: 200000, when: (a) => (a.jobTypes || []).includes('internship'), title: () => 'What’s the lowest stipend that works?', why: () => 'Per month. Enter 0 if learning matters more right now.' },
  { id: 'shift', phase: 'Your terms', type: 'one', when: (a, j) => some(j, (x) => x.shift !== 'day'), title: () => 'Which shifts are OK?', why: (a, j) => need(count(j, (x) => x.shift !== 'day'), { one: 'isn’t day-only.', many: 'aren’t day-only.' }), options: () => [o('day', 'Day only'), o('rotational', 'Day and rotational'), o('night', 'Any, including nights')] },
  { id: 'sixDay', phase: 'Your terms', type: 'one', when: (a, j) => some(j, (x) => x.sixDay), title: () => 'Would you work a six-day week?', why: (a, j) => need(count(j, (x) => x.sixDay), { one: 'runs six days or weekends.', many: 'run six days or weekends.' }), options: () => yesNo },
  { id: 'travel', phase: 'Your terms', type: 'one', when: (a, j) => some(j, (x) => x.travel !== 'none'), title: () => 'How much travel is OK?', why: (a, j) => need(count(j, (x) => x.travel !== 'none'), { one: 'involves travel.', many: 'involve travel.' }), options: () => [o('none', 'None'), o('some', 'Some trips'), o('field', 'Out meeting customers most days')] },
  { id: 'vehicle', phase: 'Your terms', type: 'one', when: (a, j) => some(j, (x) => x.vehicle), title: () => 'Do you have a two-wheeler and a licence?', why: (a, j) => need(count(j, (x) => x.vehicle), { one: 'needs both.', many: 'need both.' }), options: () => yesNo },
  { id: 'bond', phase: 'Your terms', type: 'one', when: (a, j) => some(j, (x) => x.bond), title: () => 'Would you sign a bond?', why: (a, j) => `${need(count(j, (x) => x.bond), { one: 'asks for one.', many: 'ask for one.' })} It means paying a fee if you leave early.`, options: () => [o('0', 'No'), o('1', 'Up to 1 year'), o('2', 'Up to 2 years')] },
  { id: 'languages', phase: 'Your terms', type: 'many', none: 'None of these', when: (a, j) => some(j, (x) => x.language), title: () => 'Which of these do you speak well?', why: (a, j) => need(count(j, (x) => x.language), { one: 'needs a local language.', many: 'need a local language.' }), options: (a, j) => [...new Set(j.map((x) => x.language).filter(Boolean))].sort().map((l) => o(l, l)) },
  { id: 'english', phase: 'Your terms', type: 'one', when: (a, j) => some(j, (x) => x.englishMin && x.englishMin !== 'basic'), title: () => 'How’s your spoken English?', why: (a, j) => need(count(j, (x) => x.englishMin && x.englishMin !== 'basic'), { one: 'checks this on the call.', many: 'check this on the call.' }), options: () => [o('basic', 'I manage simple sentences'), o('conversational', 'I can hold a conversation'), o('fluent', 'I can lead a meeting in it')] },

  // ---------- Your strengths ----------
  { id: 'skills', phase: 'Your strengths', type: 'skills', none: 'None yet', title: () => 'Which of these can you do?', why: () => 'The number is how many of your open jobs ask for it. Only pick what you could show in a test.' },
  { id: 'result', phase: 'Your strengths', type: 'area', optional: true, title: () => 'One thing you’re proud of, with a number', why: () => 'It goes in your resume and your HR call, in your own words.', placeholder: (a) => (young(a) ? 'Built a college fest app used by 1,200 students' : 'Handled about 400 customer tickets a month') },
  { id: 'priorities', phase: 'Your strengths', type: 'many', max: 2, when: (a, j) => j.length > 1, title: () => 'If two jobs fit equally, what wins?', why: () => 'Pick up to 2. This sets the order of your jobs.', options: () => [o('pay', 'More pay'), o('growth', 'More to learn'), o('balance', 'Time for life outside work'), o('security', 'A stable company'), o('remote', 'Working from home')] },

  // ---------- Your search ----------
  { id: 'applied', phase: 'Your search', type: 'one', title: () => 'How many jobs did you apply to in the last 30 days?', why: () => 'Last few. These show where your search gets stuck.', options: () => [o('0', 'None yet'), o('1-20', '1 to 20'), o('21-100', '21 to 100'), o('100+', 'More than 100')] },
  { id: 'calls', phase: 'Your search', type: 'one', when: (a) => a.applied && a.applied !== '0', title: () => 'How many HR calls came from those?', options: () => [o('0', 'None'), o('1-2', '1 or 2'), o('3+', '3 or more')] },
  { id: 'stop', phase: 'Your search', type: 'one', when: (a) => a.applied !== '0' && a.calls && a.calls !== '0', title: () => 'Where does it usually stop?', options: () => [o('hr', 'After the HR call'), o('test', 'At the test or assignment'), o('interview', 'After an interview'), o('offer', 'At salary or offer'), o('waiting', 'Still waiting to hear')] },
];

// ---------- Which questions apply, and the answers that count ----------
const answered = (q, v) => (Array.isArray(v) ? v.length > 0 || !!q.none : v !== undefined && v !== null && v !== '');
const reach = (b) => (b.open.length ? b.open : b.near);
// Walks the list in order. Each question sees only the answers before it, so it can't hide itself.
// Answers to questions that no longer apply are left out of `clean`.
function flow(a) {
  const clean = {}, list = [];
  QUESTIONS.forEach((q) => {
    const jobs = reach(M.board(clean));
    if (q.when && !q.when(clean, jobs)) return;
    let v = a[q.id];
    if (q.options && answered(q, v)) {
      const ok = q.options(clean, jobs).map((x) => x.v);
      if (q.type === 'one' && !ok.includes(v)) v = undefined;
      if (q.type === 'many') { v = v.filter((x) => ok.includes(x)); if (!v.length && !q.none) v = undefined; }
    }
    const before = { ...clean };
    if (answered(q, v)) clean[q.id] = v;
    list.push({ q, before, jobs, value: v, done: answered(q, v) });
  });
  ['avoid', 'companyTypes', 'resumeName', 'resumeId', 'linkedin', 'notes'].forEach((k) => { if (a[k] !== undefined) clean[k] = a[k]; });
  return { list, clean };
}

const seen = new Set(JSON.parse(sessionStorage.getItem('j3.seen') || '[]'));     // optional questions already offered
const markSeen = (id) => { seen.add(id); sessionStorage.setItem('j3.seen', JSON.stringify([...seen])); };
const editing = !!J.getProfile();
const firstTodo = (f) => f.list.find((x) => !x.done && !(x.q.optional && (editing || seen.has(x.q.id))));
let cur = null, interest = null, search = '', showAll = false, busy = false;

// ---------- The live board ----------
function live(p, msg) {
  const b = M.board(p);
  document.querySelector('.live').classList.toggle('is-empty', !b.total);
  $('liveN').textContent = b.total ? b.open.length : '';
  $('liveT').textContent = b.total ? `of ${b.total} ${p.roles.length === 1 ? `${p.roles[0]} ` : ''}${p.jobTypes?.length === 1 && p.jobTypes[0] === 'internship' ? 'internships' : 'jobs'} still open to you` : 'Pick a job to light up your board';
  if (b.total) V.board($('liveBoard'), b);
  else if ($('liveBoard').dataset.key !== 'none') { $('liveBoard').dataset.key = 'none'; $('liveBoard').innerHTML = Array.from({ length: 60 }, (_, i) => `<i class="tile" style="--i:${i}"></i>`).join(''); }
  if (msg !== undefined) $('liveMsg').textContent = msg;
}
const KINDS = { fulltime: 'full-time jobs', internship: 'internships', contract: 'contracts' };
function change(before, after) {
  const x = M.board(before), y = M.board(after);
  if (!y.total) return '';
  if (!x.total || (before.roles || []).join() !== (after.roles || []).join()) return `${y.total} sample jobs lit up. Each answer may switch some off.`;
  if (x.total !== y.total) return `Your board now has ${y.total} ${after.jobTypes.map((t) => KINDS[t]).join(' and ')}. ${y.open.length} still open.`;
  const lost = x.open.filter((j) => y.why.get(j.id).length), back = y.open.filter((j) => x.why.get(j.id).length);
  if (lost.length) {
    const c = {};
    lost.forEach((j) => y.why.get(j.id).forEach((k) => { c[k] = (c[k] || 0) + 1; }));
    const k = Object.entries(c).sort((m, n) => n[1] - m[1])[0][0];
    return lost.length === 1 ? `1 job closed on ${M.RULES[k].name.toLowerCase()}.` : `${lost.length} jobs closed. They ${M.RULES[k].phrase(after)}.`;
  }
  if (back.length) return `${plural(back.length, 'job')} reopened.`;
  return y.open.length ? `Nothing closed. ${y.open.length === 1 ? 'It’s' : y.open.length === 2 ? 'Both are' : `All ${y.open.length} are`} still open.` : '';
}

// ---------- Rendering a question ----------
const choice = (x, on) => `<button type="button" class="opt" data-v="${esc(x.v)}" aria-pressed="${on}"><span>${esc(x.l)}${x.s ? `<small>${esc(x.s)}</small>` : ''}</span></button>`;
const chip = (v, on, n) => `<button type="button" class="chip" data-v="${esc(v)}" aria-pressed="${on}">${esc(v === 'anywhere' ? 'Anywhere in India' : v)}${n != null ? `<b>${n}</b>` : ''}</button>`;

function body(x) {
  const { q, before, jobs, value } = x;
  if (q.type === 'one') return `<div class="opts" role="group" aria-labelledby="qTitle">${q.options(before, jobs).map((c) => choice(c, c.v === value)).join('')}</div>`;
  if (q.type === 'many') {
    const v = value || [];
    return `<div class="opts opts--many" role="group" aria-labelledby="qTitle">${q.options(before, jobs).map((c) => choice(c, v.includes(c.v))).join('')}${q.none ? choice(o('__none', q.none), Array.isArray(value) && !value.length) : ''}</div>`;
  }
  if (q.type === 'roles') {
    const v = value || [];
    const fams = interest != null ? INTERESTS[interest][1] : null;
    let list = fams ? fams.flatMap((f) => D.FAMILIES[f].titles) : D.ROLE_SUGGESTIONS;
    if (search) list = D.ROLE_SUGGESTIONS.filter((r) => r.toLowerCase().includes(search.toLowerCase()));
    else if (!fams && !showAll) list = ['Data Analyst', 'Customer Support Executive', 'Full Stack Developer', 'Sales Executive', 'Frontend Developer', 'Digital Marketing Executive', 'HR Recruiter', 'UI/UX Designer', 'Accounts Executive', 'Operations Executive'];
    const shown = [...new Set([...v, ...list])];
    return `<label class="sr" for="find">Search job titles</label><input id="find" class="input" type="search" autocomplete="off" placeholder="Search job titles…" value="${esc(search)}">
      <div class="chips" data-chips>${shown.map((r) => chip(r, v.includes(r))).join('')}${!search && !fams && !showAll ? '<button type="button" class="chip chip--more" data-all>All jobs</button>' : ''}</div>
      ${search && !list.length ? `<p class="note">${D.familyOf(search) ? `<button type="button" class="link" data-use="${esc(search)}">Use “${esc(search)}”</button>` : `We don’t cover “${esc(search)}” yet. Try a close title.`}</p>` : ''}
      <div class="unsure"><p>Not sure? Start with what you enjoy.</p><div class="chips">${INTERESTS.map(([l], i) => `<button type="button" class="chip chip--soft" data-interest="${i}" aria-pressed="${interest === i}">${l}</button>`).join('')}</div></div>`;
  }
  if (q.type === 'cities') {
    const v = value || [];
    const n = (c) => jobs.filter((j) => j.city === c).length;
    const list = D.CITIES.map((c) => [c, n(c)]).sort((a, b) => b[1] - a[1]);
    return `<div class="chips" data-chips>${chip('anywhere', v.includes('anywhere'), jobs.filter((j) => j.mode !== 'remote').length)}${list.map(([c, k]) => chip(c, v.includes(c), k)).join('')}</div>`;
  }
  if (q.type === 'skills') {
    const v = value || [];
    const dem = M.skillDemand(jobs);
    const extra = v.filter((s) => !dem.some((d) => d.skill === s));
    return `<div class="chips" data-chips>${dem.map((d) => chip(d.skill, v.includes(d.skill), d.count)).join('')}${extra.map((s) => chip(s, true)).join('')}<button type="button" class="chip chip--soft" data-v="__none" aria-pressed="${Array.isArray(value) && !value.length}">${q.none}</button></div>
      <div class="addrow"><label class="sr" for="addSkill">Add another skill</label><input id="addSkill" class="input" autocomplete="off" maxlength="40" placeholder="Add another skill…"><button type="button" class="btn btn--ghost" data-add>Add</button></div>`;
  }
  if (q.type === 'number') return `<div class="num"><input class="input" id="field" type="text" inputmode="decimal" autocomplete="off" aria-labelledby="qTitle" aria-describedby="numHint qErr" value="${esc(value ?? '')}"><span>${q.unit}</span></div><p class="hint" id="numHint">${esc(q.hint?.({ ...before, [q.id]: value }) || '')}</p>`;
  if (q.type === 'area') return `<textarea class="input" id="field" rows="3" maxlength="160" aria-labelledby="qTitle" placeholder="${esc(q.placeholder(before))}">${esc(value || '')}</textarea>`;
  return `<input class="input" id="field" type="text" autocomplete="${q.auto || 'off'}" maxlength="80" aria-labelledby="qTitle" value="${esc(value || '')}">`;
}

const current = () => { const f = flow(J.getDraft()); return { f, x: f.list.find((y) => y.q.id === cur) }; };
function paint(focus = true) {
  const { f, x } = current();
  const i = f.list.indexOf(x);
  const left = f.list.filter((y, k) => k > i && !y.done && !seen.has(y.q.id)).length;
  // Early on we can't know how many questions will apply, so we don't pretend to.
  const known = ['Your terms', 'Your strengths', 'Your search'].includes(x.q.phase);
  $('phase').textContent = `${x.q.phase}${known && left ? `, about ${left + 1} left` : ''}`;
  $('bar').style.width = `${Math.round(((i + 0.5) / f.list.length) * 100)}%`;
  $('qTitle').textContent = x.q.title(x.before, x.jobs);
  // Count with every other answer in place, so the hint matches the board beside it.
  const rest = { ...f.clean }; delete rest[x.q.id];
  const restBoard = M.board(rest), now = reach(restBoard), fits = !x.q.when || x.q.when(x.before, now);
  let why = x.q.why?.(x.before, fits ? now : x.jobs) || '';
  if (!fits) why = why.replace(/^\d+ jobs? still open to you [^.]*\.\s*/, '');   // a count that's no longer true is left out
  // With nothing open, questions are about the closest jobs instead, so say that.
  if (restBoard.total && !restBoard.open.length) why = why.replace('still open to you', 'closest to you').replace('your open jobs', 'your closest jobs');
  $('qWhy').textContent = why; $('qWhy').hidden = !why;
  $('qBody').innerHTML = body(x);
  $('qErr').textContent = '';
  $('back').hidden = i === 0;
  $('next').hidden = x.q.type === 'one' && !x.done;
  $('skip').hidden = !x.q.optional;
  if (focus) { window.scrollTo({ top: 0 }); $('qTitle').focus({ preventScroll: true }); }
}

// ---------- Answering ----------
// Questions that feed the call sheet or the ranking, not the board. They stay quiet.
const QUIET = ['gap', 'currentCtc', 'result', 'priorities', 'applied', 'calls', 'stop'];
function save(id, v, { quiet } = {}) {
  J.setDraft({ ...J.getDraft(), [id]: v });
  const f = flow(J.getDraft()), x = f.list.find((y) => y.q.id === id);
  // Same board with and without this answer, so the message always agrees with the number above it.
  const without = { ...f.clean }; delete without[id];
  let msg = QUIET.includes(id) || quiet || !x.done ? '' : change(without, f.clean);
  if (id === 'skills') { const o_ = M.board(f.clean).open, n = o_.filter((j) => M.skillsHit(j, f.clean).length).length; msg = o_.length && f.clean.skills?.length ? `${n} of your ${plural(o_.length, 'open job')} ask for something you can do.` : ''; }
  if (id === 'currentCompany' && msg.startsWith('Nothing')) msg = '';
  live(f.clean, msg);
}
function toggle(q, v) {
  const list = [...(J.getDraft()[q.id] || [])];
  if (v === '__none') { save(q.id, []); paint(false); document.querySelector('#qBody [data-v="__none"]')?.focus({ preventScroll: true }); return; }
  const i = list.indexOf(v);
  if (i >= 0) list.splice(i, 1);
  else {
    if (v === 'anywhere') list.length = 0; else if (list.includes('anywhere')) list.splice(list.indexOf('anywhere'), 1);
    if (q.max && list.length >= q.max) { $('qErr').textContent = `Pick up to ${q.max}. Tap one to remove it first.`; return; }
    list.push(v);
  }
  save(q.id, list);
  const y = window.scrollY;
  paint(false);
  window.scrollTo({ top: y });
  document.querySelector(`#qBody [data-v="${CSS.escape(v)}"]`)?.focus({ preventScroll: true });
}

$('qBody').addEventListener('click', (e) => {
  const { x } = current();
  const b = e.target.closest('button');
  if (!b || busy) return;
  if (b.dataset.interest != null) { interest = interest === Number(b.dataset.interest) ? null : Number(b.dataset.interest); search = ''; paint(false); document.querySelector(`[data-interest="${b.dataset.interest}"]`)?.focus({ preventScroll: true }); return; }
  if (b.dataset.all != null) { showAll = true; paint(false); $('find').focus({ preventScroll: true }); return; }
  if (b.dataset.use) { search = ''; toggle(x.q, b.dataset.use); return; }
  if (b.dataset.add != null) { addSkill(); return; }
  if (b.dataset.v == null) return;
  if (x.q.type !== 'one') { toggle(x.q, b.dataset.v); return; }
  // One-tap answers: show the effect on the board for a moment, then move on.
  document.querySelectorAll('#qBody .opt').forEach((n) => n.setAttribute('aria-pressed', String(n === b)));
  save(x.q.id, b.dataset.v);
  busy = true;
  setTimeout(() => { busy = false; advance(); }, 650);
});
function addSkill() {
  const v = $('addSkill').value.trim();
  if (!v) return;
  const known = D.ALL_SKILLS.find((s) => s.toLowerCase() === v.toLowerCase()) || v;
  if ((J.getDraft().skills || []).includes(known)) { $('addSkill').value = ''; return; }
  toggle(current().x.q, known);
  $('addSkill').focus({ preventScroll: true });
}
let timer;
$('qBody').addEventListener('input', (e) => {
  if (e.isComposing && e.target.id === 'find') return;
  const { x } = current();
  clearTimeout(timer);
  if (e.target.id === 'find') { timer = setTimeout(() => { search = e.target.value.trim(); const at = e.target.selectionStart; paint(false); $('find').focus({ preventScroll: true }); $('find').setSelectionRange(at, at); }, 220); return; }
  if (e.target.id !== 'field') return;
  $('qErr').textContent = '';
  if (x.q.type === 'number') timer = setTimeout(() => { const raw = num(e.target.value), n = toLpa(x.q, raw); if (n === undefined || !bad(x.q, n)) { save(x.q.id, n); $('numHint').textContent = (x.q.unit === 'LPA' && readAs(raw, n)) || x.q.hint?.({ ...x.before, [x.q.id]: n }) || ''; } }, 250);
});
$('qBody').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'addSkill') { e.preventDefault(); addSkill(); } if (e.key === 'Enter' && e.target.id === 'find') e.preventDefault(); });

const num = (s) => { const t = String(s).replace(/[,₹\s]/g, ''); return t === '' ? undefined : Number(t); };
// Many people think in monthly pay. 25000 means ₹25,000 a month, which is ₹3 LPA. Above 1 lakh it means a year.
const MONTHLY = 100000;
const toLpa = (q, n) => (q.unit !== 'LPA' || !(n >= 1000) ? n : n <= MONTHLY ? Math.round((n * 12) / 10000) / 10 : Math.round(n / 10000) / 10);
const readAs = (n, v) => (n >= 1000 ? (n <= MONTHLY ? `${M.rupees(n)} a month is ₹${v} LPA. ` : `${M.rupees(n)} a year is ₹${v} LPA. `) : '');
const bad = (q, n) => {
  if (Number.isNaN(n)) return 'Use numbers only, like 6 or 6.5.';
  if (n < (q.min_ ?? 0) || n > q.max_) return `Enter a number from ${q.min_ ?? 0} to ${q.max_.toLocaleString('en-IN')}.`;
  return '';
};

$('q').addEventListener('submit', (e) => {
  e.preventDefault();
  if (busy) return;
  clearTimeout(timer);
  const { x } = current(), f = $('field');
  if (f) {
    const v = x.q.type === 'number' ? toLpa(x.q, num(f.value)) : f.value.trim() || undefined;
    if (v === undefined && !x.q.optional) { $('qErr').textContent = 'Type an answer to continue.'; f.focus(); return; }
    if (x.q.type === 'number' && v !== undefined) { const m = bad(x.q, v); if (m) { $('qErr').textContent = m; f.focus(); return; } }
    // A converted amount is always shown once before moving on.
    const said = x.q.unit === 'LPA' ? readAs(num(f.value), v).trim() : '';
    save(x.q.id, v);
    if (said && !$('numHint').textContent.startsWith(said)) { $('numHint').textContent = `${said} Tap Continue if that’s right.`; return; }
    if (x.q.optional) markSeen(x.q.id);
  } else if (!x.done) { $('qErr').textContent = 'Pick at least one to continue.'; return; }
  advance();
});
$('skip').addEventListener('click', () => { markSeen(cur); save(cur, undefined, { quiet: true }); $('liveMsg').textContent = ''; advance(); });
$('back').addEventListener('click', () => { if (busy) return; const { f, x } = current(); const i = f.list.indexOf(x); if (i > 0) go(`q-${f.list[i - 1].q.id}`); });

// Next question that still needs an answer. Cities from the home page are shown once to confirm.
function advance() {
  const f = flow(J.getDraft());
  if (J.getDraft().fromHome && f.list.some((x) => x.q.id === 'cities') && f.clean.modes) { J.saveDraft({ fromHome: undefined }); go('q-cities'); return; }
  const t = firstTodo(f);
  go(t ? `q-${t.q.id}` : 'result');
}

// ---------- Result ----------
function answerText(x) {
  const { q, before, jobs, value } = x;
  if (!x.done) return 'Skipped';
  if (Array.isArray(value) && !value.length) return q.none;
  const names = q.options ? Object.fromEntries(q.options(before, jobs).map((c) => [c.v, c.l])) : { anywhere: 'Anywhere in India' };
  return Array.isArray(value) ? value.map((v) => names[v] || v).join(', ') : q.type === 'number' ? `${q.unit.startsWith('₹') ? M.rupees(value) : value} ${q.unit.replace('₹ ', '')}` : names[value] || value;
}
function result() {
  const f = flow(J.getDraft()), p = f.clean, n = M.board(p).open.length;
  $('phase').textContent = 'Your result'; $('bar').style.width = '100%';
  const label = editing ? 'Save and see my jobs' : n > 3 ? 'See my best 3 jobs' : n ? `See my ${plural(n, 'job')}` : 'Save my result';
  V.diagnosis($('result'), p, {
    cta: `<button type="button" class="btn btn--sun btn--lg" data-save>${label}</button>${editing ? '<span>This replaces the answers you saved before.</span>' : `<span>${n > 3 ? 'Free shows your best 3 each week.' : 'It’s free.'} We’ll text a code to your mobile to save this.</span>`}`,
    onKeep: (next) => { J.setDraft({ ...J.getDraft(), ...next }); const t = firstTodo(flow(J.getDraft())); if (t) go(`q-${t.q.id}`); else result(); window.scrollTo({ top: 0 }); },
  });
  $('result').insertAdjacentHTML('beforeend', `<div class="wrap diag"><details class="answers"${editing ? ' open' : ''}><summary>Your ${f.list.length} answers</summary><dl>${f.list.map((x) => `<div><dt>${esc(x.q.title(x.before, x.jobs))}</dt><dd>${esc(answerText(x))}</dd><a class="link" href="#q-${x.q.id}" aria-label="Change: ${esc(x.q.title(x.before, x.jobs))}">Change</a></div>`).join('')}</dl></details></div>
    <div class="dock"><div class="wrap dock__in"><p><strong>${n ? `${plural(n, 'job')} open to you.` : 'No jobs open yet.'}</strong> ${n ? 'Free shows your best 3 each week, with your HR call sheet.' : 'Save this and keep working on it.'}</p><button type="button" class="btn btn--blue" data-save>${label}</button></div></div>`);
  $('result').querySelectorAll('[data-save]').forEach((b) => b.addEventListener('click', finish));
  // The bottom bar only shows once the main button has scrolled away.
  const dock = document.querySelector('.dock');
  dock.classList.add('is-away');
  new IntersectionObserver(([en]) => dock.classList.toggle('is-away', en.isIntersecting)).observe(document.querySelector('.verdict__cta'));
  window.scrollTo({ top: 0 }); $('verdictTitle').focus({ preventScroll: true });
}
async function done() {
  const mine = flow(J.getDraft()).clean, old = J.getProfile();
  if (old && !editing && !window.confirm('This number already has saved answers. Use the new ones?')) { J.clearDraft(); location.href = 'app.html#jobs'; return; }
  // Things managed on the dashboard always come from the saved profile.
  const keep = old ? Object.fromEntries(['avoid', 'resumeName', 'resumeId'].filter((k) => old[k] !== undefined).map((k) => [k, old[k]])) : {};
  await J.saveProfile({ ...mine, ...keep });
  sessionStorage.removeItem('j3.seen');
  location.href = 'app.html#jobs';
}
function finish() {
  if (J.getSession() && J.getUser()?.name) { done(); return; }
  const n = M.board(flow(J.getDraft()).clean).open.length;
  J.openAuth({ title: n > 3 ? 'Save this and see your best 3 jobs' : n ? `Save this and see your ${plural(n, 'job')}` : 'Save your result', sub: 'Enter your mobile number. We’ll text you a 6-digit code.', onSuccess: done });
}

// ---------- Routing ----------
function show() {
  const f = flow(J.getDraft());
  if (!location.hash && !firstTodo(f)) history.replaceState(null, '', '#result');   // already finished: straight to the answer
  const h = location.hash.slice(1);
  if (h === 'result') {
    const t = firstTodo(f);
    if (t) { history.replaceState(null, '', `#q-${t.q.id}`); return show(); }
    $('ask').hidden = true; $('result').hidden = false; result(); return;
  }
  const x = f.list.find((y) => `q-${y.q.id}` === h) || firstTodo(f) || f.list[0];
  if (`q-${x.q.id}` !== h) history.replaceState(null, '', `#q-${x.q.id}`);
  if (cur !== x.q.id) { search = ''; interest = null; showAll = false; }
  cur = x.q.id;
  $('ask').hidden = false; $('result').hidden = true;
  live(f.clean); paint();
}
const go = (h) => { if (location.hash === `#${h}`) show(); else location.hash = h; };
window.addEventListener('hashchange', show);

const params = new URLSearchParams(location.search);
if (['student', 'fresher', 'working', 'notworking'].includes(params.get('stage'))) J.saveDraft({ stage: params.get('stage') });
if (['assist', 'autopilot'].includes(params.get('plan'))) sessionStorage.setItem('j3.plan', params.get('plan'));
if (location.search) history.replaceState(null, '', location.pathname + location.hash);
if (J.getSession()) { $('topLink').textContent = editing ? 'Back to my jobs' : 'Log out'; $('topLink').href = editing ? 'app.html#jobs' : 'index.html'; $('topLink').addEventListener('click', () => (editing ? J.clearDraft() : J.logout())); }
if (editing && !Object.keys(J.getDraft()).length) J.setDraft({ ...J.getProfile() });
// From the dashboard's “Keep these changes”: save straight away unless a new question needs an answer.
if (params.get('save') && editing && !firstTodo(flow(J.getDraft()))) done(); else show();
