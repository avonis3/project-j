// J. the questions. One question per screen, and a small count of the jobs that still fit.
//
// The rule that keeps it relevant: `when(a, jobs)` gets the answers so far and the jobs still
// open. A question only shows if one of those jobs depends on it. A fresher never sees
// experience questions, and nobody is asked about bonds unless an open job has one.
// Every tap on the home page starts a clean form, so answers from another group never leak in.
// Unfinished answers are parked per group, and the first screen offers to continue them.
const params = new URLSearchParams(location.search);
const parked = () => { try { return JSON.parse(localStorage.getItem('j3.parked')) || {}; } catch { return {}; } };
const park = (all) => localStorage.setItem('j3.parked', JSON.stringify(all));
if (sessionStorage.getItem('j3.saved')) { sessionStorage.removeItem('j3.saved'); if (!location.search && J.getProfile()) location.replace('app.html#jobs'); }   // refreshed while the account was being made
{
  const ss = sessionStorage, stage = ['student', 'fresher', 'working', 'notworking'].find((s) => s === params.get('stage')), plan = params.get('plan');
  if (stage || plan) {
    const was = J.getDraft();
    if (was.stage && Object.keys(was).length > 1 && (ss.getItem('j3.fresh') || !J.getProfile())) park({ ...parked(), [was.stage]: { answers: was, seen: JSON.parse(ss.getItem('j3.seen') || '[]') }, last: was.stage });
    ['j3.seen', 'j3.built'].forEach((k) => ss.removeItem(k));
    ss.setItem('j3.fresh', '1');
    if (['assist', 'autopilot'].includes(plan)) ss.setItem('j3.plan', plan); else ss.removeItem('j3.plan');
    J.setDraft(stage ? { stage } : {});
    history.replaceState(null, '', location.pathname);
  }
}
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
const need = (n, text) => (n === 1 ? `One of your jobs ${text.one}` : `Some of your jobs ${text.many}`);

const INTERESTS = [
  ['Coding', ['frontend', 'backend', 'fullstack', 'qa']], ['Numbers and data', ['data', 'business_analyst', 'finance']],
  ['Talking to people', ['sales', 'support', 'hr']], ['Writing and design', ['content', 'design', 'marketing']],
  ['Organising things', ['operations', 'hr', 'business_analyst']], ['Money and accounts', ['finance', 'operations']],
];

const QUESTIONS = [
  // ---------- The job ----------
  { id: 'roles', phase: 'The job', type: 'roles', max: 3, title: () => 'What job do you want?', why: () => 'Pick up to 3.' },
  { id: 'stage', phase: 'The job', type: 'one', title: () => 'Where are you right now?', options: () => [
    o('student', 'Still studying'), o('fresher', 'Finished studying, no full-time job yet'), o('working', 'Working now'), o('notworking', 'Worked before, not working now')] },
  { id: 'jobTypes', phase: 'The job', type: 'many', title: () => 'What are you looking for?', why: () => 'Pick all that work for you.', options: (a) => (a.stage === 'student'
    ? [o('internship', 'An internship'), o('fulltime', 'A full-time job after college')]
    : a.stage === 'fresher' ? [o('fulltime', 'Full-time job'), o('internship', 'Internship'), o('contract', 'Contract')] : [o('fulltime', 'Full-time job'), o('contract', 'Contract')]) },

  // ---------- You ----------
  { id: 'exp', phase: 'You', type: 'one', when: worked, title: () => 'How long have you worked, in total?', options: () => [
    o('lt1', 'Under 1 year'), o('1-2', '1 to 2 years'), o('3-5', '3 to 5 years'), o('6-8', '6 to 8 years'), o('9-12', '9 to 12 years'), o('13+', '13 years or more')] },
  { id: 'relExp', phase: 'You', type: 'one', when: worked, title: (a) => (a.roles?.length > 1 ? 'How much of it was in the jobs you want?' : `How much of it was ${mainRole(a)} work?`), why: (a) => `You want: ${a.roles?.join(', ')}. HR counts years in the same work.`, options: () => [
    o('all', 'All or most of it'), o('half', 'About half'), o('course', 'None, but I’ve done courses or projects'), o('none', 'None. I’m changing fields')] },
  { id: 'notice', phase: 'You', type: 'one', when: (a) => a.stage === 'working', title: () => 'How soon could you join a new job?',
    why: (a, j) => { const n = count(j, (x) => x.immediate); return `${n ? need(n, { one: 'needs someone within 30 days.', many: 'need someone within 30 days.' }) : 'HR will ask.'} If you’re serving notice, count the days left.`; },
    options: () => [o('immediate', 'Right away', 'No notice left'), o('15', 'In 15 days'), o('30', 'In 1 month'), o('60', 'In 2 months'), o('90', 'In 3 months')] },
  { id: 'currentCompany', phase: 'You', type: 'text', optional: true, when: (a) => a.stage === 'working', title: () => 'Where do you work now?', why: () => 'So we leave its jobs out. Use the full name.', auto: 'organization' },
  { id: 'gap', phase: 'You', type: 'one', when: (a) => a.stage === 'notworking', title: () => 'How long since your last job?', why: () => 'HR will ask.', options: () => [
    o('lt6', 'Under 6 months'), o('6m', '6 to 12 months'), o('1y', '1 to 2 years'), o('2y', 'More than 2 years')] },
  { id: 'joinBy', phase: 'You', type: 'one', when: (a, j) => ['fresher', 'notworking'].includes(a.stage) && some(j, (x) => x.immediate), title: () => 'When could you start?',
    why: (a, j) => need(count(j, (x) => x.immediate), { one: 'needs someone within 30 days.', many: 'need someone within 30 days.' }), options: () => [o('now', 'Right away'), o('1m', 'Within a month'), o('later', 'Later than that')] },
  { id: 'qualification', phase: 'You', type: 'one', other: 'Your degree or course', title: (a) => (a.stage === 'student' ? 'Which degree are you doing?' : 'What’s your highest qualification?'), options: (a) => (a.stage === 'student'
    ? [o('bachelors', 'Bachelor’s degree', 'B.Tech, B.Com, BA, B.Sc'), o('masters', 'Master’s degree or MBA'), o('diploma', 'Diploma'), o('phd', 'PhD'), o('nodegree', 'No degree', 'ITI, a certificate or a short course'), o('other', 'Something else')]
    : [o('10th', '10th or below'), o('iti', 'ITI'), o('12th', '12th'), o('diploma', 'Diploma'), o('bachelors', 'Bachelor’s degree'), o('masters', 'Master’s degree or MBA'), o('phd', 'PhD'), o('other', 'Something else')]) },
  { id: 'fields', phase: 'You', type: 'many', when: (a, j) => !['10th', 'iti', '12th', 'nodegree', 'other'].includes(a.qualification) && some(j, (x) => ['tech', 'commerce'].includes(x.edu)), other: 'Your subject', title: (a) => (a.stage === 'student' ? 'Which subject is it in?' : 'Which subject was it in?'),
    why: (a, j) => `${need(count(j, (x) => ['tech', 'commerce'].includes(x.edu)), { one: 'asks for a certain degree.', many: 'ask for a certain degree.' })} Pick all that apply.`,
    options: () => [o('tech', 'Engineering or computers', 'B.Tech, BCA, MCA, B.Sc IT'), o('commerce', 'Commerce or business', 'B.Com, BBA, MBA'), o('science', 'Science'), o('arts', 'Arts or humanities'), o('design', 'Design'), o('other', 'Something else')] },
  { id: 'gradYear', phase: 'You', type: 'one', when: (a, j) => a.stage === 'student' || (some(j, (x) => x.batch && x.jobType !== 'internship')), title: (a) => (a.stage === 'student' ? 'Which year do you finish?' : 'Which year did you pass out?'),
    why: (a, j) => { const n = count(j, (x) => x.batch && x.jobType !== 'internship'); return n ? need(n, { one: 'only takes certain batches.', many: 'only take certain batches.' }) : ''; },
    options: (a) => (a.stage === 'student' ? [0, 1, 2, 3, 4].map((n) => String(M.YEAR + n + (new Date().getMonth() > 9 ? 1 : 0))).map((y) => o(y, y)) : [...[0, 1, 2, 3].map((n) => String(M.YEAR - n)).map((y) => o(y, y)), o(String(M.YEAR - 9), 'Earlier')]) },
  { id: 'score60', phase: 'You', type: 'one', when: (a, j) => some(j, (x) => x.cutoff), title: (a) => (a.qualification === '10th' ? 'Did you get 60% or more?' : ['iti', '12th', 'nodegree'].includes(a.qualification) ? 'Did you get 60% or more in 10th and after?' : 'Did you get 60% or more in 10th, 12th and college?'), why: (a, j) => `${need(count(j, (x) => x.cutoff), { one: 'has a 60% cut-off.', many: 'have a 60% cut-off.' })}`, options: () => [o('yes', 'Yes, in all'), o('no', 'No, not in all'), o('unsure', 'Not sure yet')] },
  { id: 'backlogs', phase: 'You', type: 'one', when: (a, j) => young(a) && some(j, (x) => x.noBacklogs), title: () => 'Any active backlogs?', why: (a, j) => need(count(j, (x) => x.noBacklogs), { one: 'doesn’t allow them.', many: 'don’t allow them.' }), options: () => [o('no', 'No'), o('yes', 'Yes')] },

  { id: 'proof', phase: 'You', type: 'many', none: 'None yet', when: young, title: () => 'What have you done so far?', why: () => 'Pick all that apply. It adds to your score.', options: () => [
    o('internship', 'An internship'), o('project', 'A project I can show'), o('course', 'An online course or certificate'), o('work', 'Part-time or freelance work')] },

  // ---------- Your terms ----------
  { id: 'modes', phase: 'Your terms', type: 'many', title: () => 'Where would you work?', why: () => 'Pick all that work for you.', options: () => [o('office', 'In an office'), o('hybrid', 'Some days at home'), o('remote', 'Fully from home')] },
  { id: 'cities', phase: 'Your terms', type: 'cities', max: 5, when: (a, j) => some(a.modes || [], (m) => m !== 'remote') && some(j, (x) => x.mode !== 'remote'), title: () => 'Which cities work for you?', why: () => 'Pick up to 5.' },
  { id: 'laptop', phase: 'Your terms', type: 'one', when: (a, j) => some(j, (x) => x.laptop), title: () => 'Do you have a laptop and broadband at home?', why: (a, j) => need(count(j, (x) => x.laptop), { one: 'needs both.', many: 'need both.' }), options: () => yesNo },
  { id: 'currentCtc', phase: 'Your terms', type: 'number', optional: true, unit: 'LPA', max_: 500, when: worked, title: (a) => (a.stage === 'working' ? 'What’s your CTC now?' : 'What was your last CTC?'), why: () => 'Type 4.5 for lakhs a year, or 25000 for a month. We never send this to employers.', hint: () => '' },
  { id: 'minCtc', phase: 'Your terms', type: 'number', unit: 'LPA', min_: 0.5, max_: 500, when: (a) => some(a.jobTypes || [], (t) => t !== 'internship'), title: () => 'What’s the least you’d say yes to?', why: () => 'Type 3.5 for lakhs a year, or 25000 for a month.',
    hint: (a) => (a.minCtc ? `About ${M.rupees(M.monthly(a.minCtc) * 0.9)} a month before income tax.${a.currentCtc && a.minCtc < a.currentCtc ? ' That’s less than you earn now.' : ''}` : a.currentCtc ? `20% more than now is ₹${(a.currentCtc * 1.2).toFixed(1)} LPA.` : '') },
  { id: 'minStipend', phase: 'Your terms', type: 'number', unit: '₹ a month', min_: 0, max_: 200000, when: (a) => (a.jobTypes || []).includes('internship'), title: () => 'What’s the lowest stipend that works?', why: () => 'Per month. Type 0 if any is fine.' },
  { id: 'shift', phase: 'Your terms', type: 'one', when: (a, j) => some(j, (x) => x.shift !== 'day'), title: () => 'Which shifts are OK?', why: (a, j) => need(count(j, (x) => x.shift !== 'day'), { one: 'isn’t day-only.', many: 'aren’t day-only.' }), options: () => [o('day', 'Day only'), o('rotational', 'Day and rotational'), o('night', 'Any, including nights')] },
  { id: 'sixDay', phase: 'Your terms', type: 'one', when: (a, j) => some(j, (x) => x.sixDay), title: () => 'Would you work a six-day week?', why: (a, j) => need(count(j, (x) => x.sixDay), { one: 'runs six days or weekends.', many: 'run six days or weekends.' }), options: () => yesNo },
  { id: 'travel', phase: 'Your terms', type: 'one', when: (a, j) => some(j, (x) => x.travel !== 'none'), title: () => 'How much travel is OK?', why: (a, j) => need(count(j, (x) => x.travel !== 'none'), { one: 'involves travel.', many: 'involve travel.' }), options: () => [o('none', 'None'), o('some', 'Some trips'), o('field', 'Out meeting customers most days')] },
  { id: 'vehicle', phase: 'Your terms', type: 'one', when: (a, j) => some(j, (x) => x.vehicle), title: () => 'Do you have a two-wheeler and a licence?', why: (a, j) => need(count(j, (x) => x.vehicle), { one: 'needs both.', many: 'need both.' }), options: () => yesNo },
  { id: 'bond', phase: 'Your terms', type: 'one', when: (a, j) => some(j, (x) => x.bond), title: () => 'Would you sign a bond?', why: (a, j) => `${need(count(j, (x) => x.bond), { one: 'asks for one.', many: 'ask for one.' })} It means paying a fee if you leave early.`, options: () => [o('0', 'No'), o('1', 'Up to 1 year'), o('2', 'Up to 2 years')] },
  { id: 'languages', phase: 'Your terms', type: 'many', none: 'None of these', when: (a, j) => some(j, (x) => x.language), title: () => 'Which of these do you speak well?', why: (a, j) => need(count(j, (x) => x.language), { one: 'needs a local language.', many: 'need a local language.' }), options: (a, j) => [...new Set(j.map((x) => x.language).filter(Boolean))].sort().map((l) => o(l, l)) },
  { id: 'english', phase: 'Your terms', type: 'one', when: (a, j) => some(j, (x) => x.englishMin && x.englishMin !== 'basic'), title: () => 'How’s your spoken English?', why: (a, j) => need(count(j, (x) => x.englishMin && x.englishMin !== 'basic'), { one: 'checks this on the call.', many: 'check this on the call.' }), options: () => [o('basic', 'I manage simple sentences'), o('conversational', 'I can hold a conversation'), o('fluent', 'I can lead a meeting in it')] },

  // ---------- Your strengths ----------
  { id: 'skills', phase: 'Your strengths', type: 'skills', none: 'None yet', title: () => 'Which of these can you do?', why: () => 'Pick only what you can really do. The number is how many of your jobs ask for it.' },
  { id: 'result', phase: 'Your strengths', type: 'area', optional: true, title: () => 'One thing you’re proud of, with a number', why: () => 'It goes in your resume and your HR call, in your own words.', placeholder: (a) => (young(a) ? 'Built a college fest app used by 1,200 students' : { data: 'Built 12 sales reports the team used every week', sales: 'Closed 18 new customers in 3 months', support: 'Handled about 400 customer tickets a month' }[D.familyOf(a.roles?.[0])] || 'Finished 6 projects in one year, all on time') },
  { id: 'priorities', phase: 'Your strengths', type: 'many', max: 2, when: (a, j) => j.length > 1, title: () => 'If two jobs fit equally, what wins?', why: () => 'Pick up to 2. This sets the order of your jobs.', options: () => [o('pay', 'More pay'), o('growth', 'More to learn'), o('balance', 'Time for life outside work'), o('security', 'A stable company'), o('remote', 'Working from home')] },

  // ---------- Your search ----------
  { id: 'applied', phase: 'Your search', type: 'one', title: () => 'How many jobs did you apply to in the last 30 days?', why: () => 'Last few. So we know where to help.', options: () => [o('0', 'None yet'), o('1-20', '1 to 20'), o('21-100', '21 to 100'), o('100+', 'More than 100')] },
  { id: 'calls', phase: 'Your search', type: 'one', when: (a) => a.applied && a.applied !== '0', title: () => 'How many HR calls came from those?', options: () => [o('0', 'None'), o('1-2', '1 or 2'), o('3+', '3 or more')] },
  { id: 'stop', phase: 'Your search', type: 'one', when: (a) => a.applied !== '0' && a.calls && a.calls !== '0', title: () => 'Where does it usually stop?', options: () => [o('hr', 'After the HR call'), o('test', 'At the test or assignment'), o('interview', 'After an interview'), o('offer', 'At salary or offer'), o('waiting', 'Still waiting to hear')] },
  { id: 'resumeName', phase: 'Your search', type: 'file', optional: true, skip: 'I don’t have one yet', title: () => 'Add your resume', why: () => 'We check it the way HR software does. It’s the biggest part of your score.' },
  { id: 'notes', phase: 'Your search', type: 'area', optional: true, star: true, skip: 'Nothing to add', max: 600, title: () => 'Anything else to keep in mind before we find you a job?', why: () => 'This one is important. The more details you give, the more jobs we can find for you.',
    placeholder: () => 'I want to work with a product company. I can’t travel on Saturdays…', prompts: ['My dream company is ', 'I can’t work ', 'I’m also open to ', 'I can join after '] },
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
    const before = { ...clean }, typed = q.other && [v].flat().includes('other');
    if (answered(q, v)) clean[q.id] = v;
    if (typed && a[`${q.id}Other`]) clean[`${q.id}Other`] = a[`${q.id}Other`];
    list.push({ q, before, jobs, value: v, typed, done: answered(q, v) && (!typed || !!a[`${q.id}Other`]) });
  });
  ['avoid', 'companyTypes', 'resumeName', 'resumeId', 'resumeCheck', 'linkedin', 'notes'].forEach((k) => { if (a[k] !== undefined) clean[k] = a[k]; });
  return { list, clean };
}

const seen = new Set(JSON.parse(sessionStorage.getItem('j3.seen') || '[]'));     // optional questions already offered
const markSeen = (id) => { seen.add(id); sessionStorage.setItem('j3.seen', JSON.stringify([...seen])); };
const editing = !!J.getProfile() && !sessionStorage.getItem('j3.fresh');   // changing saved answers, not starting over
const firstTodo = (f) => f.list.find((x) => !x.done && !(x.q.optional && (editing || seen.has(x.q.id))));
let cur = null, interest = null, search = '', showAll = false, busy = false;

// ---------- How many jobs fit, once there's enough to go on. It never counts down in someone's face. ----------
const CALM = ['Your strengths', 'Your search'];
function live(p) {
  const b = M.board(p), n = b.open.length;
  document.querySelector('.live').classList.toggle('is-empty', !n || !CALM.includes(current().x?.q.phase));
  $('liveN').textContent = n;
  $('liveT').textContent = n === 1 ? 'job fits' : 'jobs fit';
}
// ---------- Rendering a question ----------
const choice = (x, on) => `<button type="button" class="opt" data-v="${esc(x.v)}" aria-pressed="${on}"><span>${esc(x.l)}${x.s ? `<small>${esc(x.s)}</small>` : ''}</span></button>`;
const PLAN = { assist: 'Assist', autopilot: 'Autopilot' }, PRICE = { assist: '₹499', autopilot: '₹2,499' };
const chip = (v, on, n) => `<button type="button" class="chip" data-v="${esc(v)}" aria-pressed="${on}">${esc(v === 'anywhere' ? 'Anywhere in India' : v)}${n != null ? `<b>${n}</b>` : ''}</button>`;

// Picked 'Something else': a box to type it in.
const otherBox = (x) => (x.typed ? `<div class="other"><label for="otherIn">${esc(x.q.other)}</label><input class="input" id="otherIn" type="text" autocomplete="off" maxlength="60" aria-describedby="qErr" value="${esc(J.getDraft()[`${x.q.id}Other`] || '')}"></div>` : '');
function body(x) {
  const { q, before, jobs, value } = x;
  if (q.type === 'one') return `<div class="opts" role="group" aria-labelledby="qTitle">${q.options(before, jobs).map((c) => choice(c, c.v === value)).join('')}</div>${otherBox(x)}`;
  if (q.type === 'many') {
    const v = value || [];
    return `<div class="opts opts--many" role="group" aria-labelledby="qTitle">${q.options(before, jobs).map((c) => choice(c, v.includes(c.v))).join('')}${q.none ? choice(o('__none', q.none), Array.isArray(value) && !value.length) : ''}</div>${otherBox(x)}`;
  }
  if (q.type === 'roles') {
    const v = value || [];
    const fams = interest != null ? INTERESTS[interest][1] : null;
    let list = fams ? fams.flatMap((f) => D.FAMILIES[f].titles) : D.ROLE_SUGGESTIONS;
    if (search) list = D.ROLE_SUGGESTIONS.filter((r) => r.toLowerCase().includes(search.toLowerCase()));
    else if (!fams && !showAll) list = ['Data Analyst', 'Customer Support Executive', 'Full Stack Developer', 'Sales Executive', 'Frontend Developer', 'Digital Marketing Executive', 'HR Recruiter', 'UI/UX Designer', 'Accounts Executive', 'Operations Executive'];
    if (!fams && !search && !showAll && matchMedia('(max-width: 600px)').matches) list = list.slice(0, 6);
    const shown = [...new Set([...v, ...list])];
    return `<label class="sr" for="find">Search job titles</label><input id="find" class="input" type="search" autocomplete="off" placeholder="Search job titles…" value="${esc(search)}">
      <div class="chips" data-chips>${shown.map((r) => chip(r, v.includes(r))).join('')}${!search && !fams && !showAll ? '<button type="button" class="chip chip--more" data-all>All jobs</button>' : ''}</div>
      ${search && !list.length ? `<p class="note">${D.familyOf(search) ? `<button type="button" class="link" data-use="${esc(search)}">Use “${esc(search)}”</button>` : `We don’t cover “${esc(search)}” yet. Try a close title.`}</p>` : ''}
      ${v.length ? '' : `<div class="unsure"><p>Not sure? What do you enjoy?</p><div class="chips">${INTERESTS.map(([l], i) => `<button type="button" class="chip chip--soft" data-interest="${i}" aria-pressed="${interest === i}">${l}</button>`).join('')}</div></div>`}`;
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
  if (q.type === 'file') return `<div class="file">${value ? `<p><i class="mark"></i><strong>${esc(value)}</strong></p>` : ''}<label class="btn ${value ? 'btn--ghost' : 'btn--go btn--lg'} up">${value ? 'Change it' : 'Choose my resume'}<input type="file" id="resumeIn" accept=".pdf,.docx"></label><p class="file__h">${value && J.getDraft().resumeCheck && !J.getDraft().resumeCheck.read ? (J.getDraft().resumeCheck.why === 'scan' ? 'This looks like a photo or scan, and HR software can’t read those. Try a PDF saved from Word or Google Docs.' : 'We couldn’t read this one. You can add it again, or continue.') : value ? 'We’ve read it. It counts in your score.' : 'PDF or Word (.docx), up to 5 MB. It’s read on your phone or laptop.'}</p></div>`;
  if (q.type === 'area') return `<textarea class="input" id="field" rows="${q.star ? 5 : 3}" maxlength="${q.max || 160}" aria-labelledby="qTitle" placeholder="${esc(q.placeholder(before))}">${esc(value || '')}</textarea>${q.prompts ? `<div class="chips">${q.prompts.map((t) => `<button type="button" class="chip chip--soft" data-put="${esc(t)}">${esc(t.trim())}…</button>`).join('')}</div>` : ''}`;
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
  $('bar').style.width = `${Math.max(16, Math.round(((i + 0.5) / f.list.length) * 100))}%`;
  $('qTitle').textContent = x.q.title(x.before, x.jobs);
  if (x.q.star) $('qTitle').insertAdjacentHTML('beforeend', ' <span class="star" aria-hidden="true">*</span><span class="sr"> Important</span>');
  // Count with every other answer in place, so the hint matches the board beside it.
  const rest = { ...f.clean }; delete rest[x.q.id];
  const restBoard = M.board(rest), now = reach(restBoard), fits = !x.q.when || x.q.when(x.before, now);
  let why = x.q.why?.(x.before, fits ? now : x.jobs) || '';
  if (!fits) why = why.replace(/^(One|Some) of your jobs [^.]*\.\s*/, '');   // a count that's no longer true is left out
  // With nothing open, questions are about the closest jobs instead, so say that.
  if (restBoard.total && !restBoard.open.length) why = why.replace('of your jobs', 'of your closest jobs');
  $('qWhy').textContent = why; $('qWhy').hidden = !why;
  $('qBody').innerHTML = body(x); $('q').classList.toggle('q--long', x.done && ['roles', 'cities', 'skills'].includes(x.q.type));
  $('qErr').textContent = '';
  $('back').hidden = i === 0;
  $('next').hidden = (x.q.type === 'one' && !x.done && !x.typed) || (x.q.type === 'file' && !x.done);
  $('skip').hidden = !x.q.optional || (!!x.q.skip && x.done); $('skip').textContent = x.q.skip || 'Skip';
  if (focus) { window.scrollTo({ top: 0 }); $('qTitle').focus({ preventScroll: true }); }
}

// ---------- Answering ----------
function save(id, v) {
  J.setDraft({ ...J.getDraft(), [id]: v });
  live(flow(J.getDraft()).clean);
}
const typeIt = () => { $('otherIn').focus({ preventScroll: true }); document.querySelector('.other').scrollIntoView({ block: 'center', behavior: 'instant' }); };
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
  if (v === 'other' && i < 0 && $('otherIn')) { typeIt(); return; }
  document.querySelector(`#qBody [data-v="${CSS.escape(v)}"]`)?.focus({ preventScroll: true });
}

$('qBody').addEventListener('click', (e) => {
  const { x } = current();
  const b = e.target.closest('button');
  if (!b || busy) return;
  clearTimeout(timer);
  if (b.dataset.interest != null) { interest = interest === Number(b.dataset.interest) ? null : Number(b.dataset.interest); search = ''; paint(false); document.querySelector(`[data-interest="${b.dataset.interest}"]`)?.focus({ preventScroll: true }); return; }
  if (b.dataset.all != null) { showAll = true; paint(false); $('find').focus({ preventScroll: true }); return; }
  if (b.dataset.use) { search = ''; toggle(x.q, b.dataset.use); return; }
  if (b.dataset.add != null) { addSkill(); return; }
  if (b.dataset.put) { const t = $('field'), v = t.value.trimEnd(); t.value = `${v ? `${v}${/[.!?]$/.test(v) ? '' : '.'} ` : ''}${b.dataset.put}`.slice(0, 600); $('qErr').textContent = ''; save('notes', t.value.trim()); t.focus(); t.setSelectionRange(t.value.length, t.value.length); return; }
  if (b.dataset.v == null) return;
  if (x.q.type !== 'one') { toggle(x.q, b.dataset.v); return; }
  // One-tap answers: show the effect on the board for a moment, then move on.
  document.querySelectorAll('#qBody .opt').forEach((n) => n.setAttribute('aria-pressed', String(n === b)));
  save(x.q.id, b.dataset.v);
  if (x.q.other && b.dataset.v === 'other') { paint(false); typeIt(); return; }
  busy = true;
  setTimeout(() => { busy = false; advance(); }, 650);
});
$('qBody').addEventListener('change', async (e) => {
  if (e.target.id !== 'resumeIn') return;
  const f = e.target.files[0]; if (!f || busy) return;
  if (R.bad(f)) { $('qErr').textContent = R.bad(f); return; }
  busy = true; $('qErr').textContent = ''; const l = e.target.parentElement; l.firstChild.textContent = 'Reading it…';
  try { const [r, check] = await Promise.all([J.uploadResume(f), R.read(f)]); J.saveDraft({ resumeId: r.fileId, resumeCheck: check }); save('resumeName', r.fileName); busy = false; paint(false); $('next').focus({ preventScroll: true }); }
  catch { busy = false; paint(false); $('qErr').textContent = 'Upload failed. Check your internet and try again.'; }
});
function addSkill() {
  const v = $('addSkill').value.trim();
  if (!v) return;
  const known = D.ALL_SKILLS.find((s) => s.toLowerCase() === v.toLowerCase()) || v;
  if ((J.getDraft().skills || []).includes(known)) { $('addSkill').value = ''; return; }
  toggle(current().x.q, known);
  $('addSkill').focus({ preventScroll: true });
}
// Only the list under the box is redrawn: phone keyboards lose the word being typed if the box itself is.
function results() {
  const t = document.createElement('div'), box = $('find');
  if (!box) return;
  t.innerHTML = body(current().x);
  while (box.nextSibling) box.nextSibling.remove();
  const fresh = t.querySelector('#find');
  while (fresh.nextSibling) box.parentNode.append(fresh.nextSibling);
  const none = $('qBody').querySelector('.note'); $('findMsg').textContent = none ? none.textContent : '';
}
let timer;
$('qBody').addEventListener('input', (e) => {
  const { x } = current();
  clearTimeout(timer);
  if (e.target.id === 'find') { timer = setTimeout(() => { search = e.target.value.trim(); results(); }, 150); return; }
  if (e.target.id === 'otherIn') { $('qErr').textContent = ''; save(`${x.q.id}Other`, e.target.value.trim() || undefined); return; }
  if (e.target.id !== 'field') return;
  $('qErr').textContent = '';
  if (x.q.type === 'text' || x.q.type === 'area') { save(x.q.id, e.target.value.trim() || undefined); return; }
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
    if (v === undefined && x.q.star) { $('qErr').textContent = 'Type a line, or tap Nothing to add.'; f.focus(); return; }
    if (v && x.q.prompts?.some((t) => v.endsWith(t.trim()))) { $('qErr').textContent = 'Finish the last line, or delete it.'; f.focus(); return; }
    if (v === undefined && !x.q.optional) { $('qErr').textContent = 'Type an answer to continue.'; f.focus(); return; }
    if (x.q.type === 'number' && v !== undefined) { const m = bad(x.q, v); if (m) { $('qErr').textContent = m; f.focus(); return; } }
    // A converted amount is always shown once before moving on.
    const said = x.q.unit === 'LPA' ? readAs(num(f.value), v).trim() : '';
    save(x.q.id, v);
    if (said && !$('numHint').textContent.startsWith(said)) { $('numHint').textContent = `${said} Tap Continue if that’s right.`; return; }
    if (x.q.optional) markSeen(x.q.id);
  } else if (x.typed && !x.done) { $('qErr').textContent = 'Type it in to continue.'; $('otherIn').focus(); return;
  } else if (!x.done) { $('qErr').textContent = 'Pick at least one to continue.'; return; }
  advance();
});
$('skip').addEventListener('click', () => { markSeen(cur); save(cur, undefined); advance(); });
$('back').addEventListener('click', () => { if (busy) return; const { f, x } = current(); const i = f.list.indexOf(x); if (i > 0) go(`q-${f.list[i - 1].q.id}`); });

// Next question that still needs an answer.
function advance() {
  const f = flow(J.getDraft());
  const t = firstTodo(f);
  if (t || editing || sessionStorage.getItem('j3.built')) { go(t ? `q-${t.q.id}` : 'result'); return; }
  const n = f.list.filter((x) => x.done).length;
  busy = true; sessionStorage.setItem('j3.built', '1');   // once: later changes go straight to the new score
  working('Building your profile', [`Reading your ${n} answers`, ...(f.clean.resumeName ? ['Running 10 checks on your resume'] : []), 'Matching you with open jobs', 'Working out your score']).then(() => { busy = false; go('result'); });
}

// ---------- J at work: ticks off real steps, one by one ----------
const view = (id) => ['start', 'ask', 'work', 'result'].forEach((x) => { $(x).hidden = x !== id; });
async function working(title, steps) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, wait = (ms) => new Promise((r) => setTimeout(r, calm ? ms / 3 : ms));
  document.querySelector('.live').classList.add('is-empty'); $('bar').style.width = '100%';
  view('work'); window.scrollTo({ top: 0 });
  $('work').innerHTML = `<i class="ring2" aria-hidden="true"></i><h1 tabindex="-1">${esc(title)}</h1><ul>${steps.map((s) => `<li>${esc(s)}<i></i></li>`).join('')}</ul>`;
  $('work').querySelector('h1').focus({ preventScroll: true });
  for (const li of $('work').querySelectorAll('li')) { li.className = 'is-now'; await wait(750); li.className = 'is-done'; }
  await wait(350);
}

// ---------- Result ----------
function answerText(x) {
  const { q, before, jobs, value } = x;
  if (!x.done) return 'Skipped';
  if (Array.isArray(value) && !value.length) return q.none;
  const names = q.options ? { ...Object.fromEntries(q.options(before, jobs).map((c) => [c.v, c.l])), ...(x.typed ? { other: J.getDraft()[`${q.id}Other`] } : {}) } : { anywhere: 'Anywhere in India' };
  return Array.isArray(value) ? value.map((v) => names[v] || v).join(', ') : q.type === 'number' ? `${q.unit.startsWith('₹') ? M.rupees(value) : value} ${q.unit.replace('₹ ', '')}` : names[value] || value;
}
function result() {
  document.querySelector('.live').classList.add('is-empty');   // the report has its own count
  const f = flow(J.getDraft()), p = f.clean, n = M.board(p).open.length, plan = PLAN[sessionStorage.getItem('j3.plan')];
  const shut = !n && !M.fixable(M.board(p)).length, other = shut && M.otherWork(p).length, way = !n && !shut ? M.score(p).bad.find((x) => x.act === 'Change it')?.q || 'roles' : 'roles';
  $('phase').textContent = 'Your result'; $('bar').style.width = '100%';
  const cta = editing ? { label: 'Save and see my jobs' } : n && plan ? { label: `Start ${plan}` } : n ? { label: n >= 5 ? 'Get my 5 free jobs' : n === 1 ? 'Get my free job' : `Get my ${n} free jobs` } : other ? { label: 'See work that fits you', href: '#other' } : { label: way === 'roles' ? 'Try another kind of job' : 'Change my answers', href: `#q-${way}` };
  V.report($('result'), p, {
    cta, guest: !editing, name: J.getUser()?.name?.split(' ')[0] || '',
    note: editing ? 'This replaces your saved answers.' : !n ? 'No open job fits these answers yet. <button type="button" class="link" data-save>Save my score</button>' : plan ? `${PRICE[sessionStorage.getItem('j3.plan')]} a month. This demo charges nothing.` : n >= 5 ? '5 new jobs every week. No card needed.' : 'New jobs every week. No card needed.',
    onKeep: (next) => { J.setDraft({ ...J.getDraft(), ...next }); const t = firstTodo(flow(J.getDraft())); if (t) go(`q-${t.q.id}`); else result(); window.scrollTo({ top: 0 }); },
  });
  $('result').querySelector('[data-folds]').innerHTML = `<details class="fold"${editing ? ' open' : ''}><summary>Your answers</summary><dl class="answers">${f.list.map((x) => `<div><dt>${esc(x.q.title(x.before, x.jobs))}</dt><dd>${esc(answerText(x))}</dd><a class="link" href="#q-${x.q.id}" aria-label="Change: ${esc(x.q.title(x.before, x.jobs))}">Change</a></div>`).join('')}</dl></details>`;
  if (n) $('result').insertAdjacentHTML('beforeend', `<div class="dock"><div class="wrap dock__in"><button type="button" class="btn btn--go" data-save>${cta.label}</button></div></div>`);
  // A plan card opened and then closed must not follow the person to the free button.
  const way0 = plan ? sessionStorage.getItem('j3.plan') : null;
  $('result').querySelectorAll('[data-save]').forEach((b) => b.addEventListener('click', () => { if (way0) sessionStorage.setItem('j3.plan', way0); else sessionStorage.removeItem('j3.plan'); finish(); }));
  $('result').querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.pick === 'free') sessionStorage.removeItem('j3.plan'); else sessionStorage.setItem('j3.plan', b.dataset.pick); finish(); }));
  $('result').querySelector('a[href="#other"]')?.addEventListener('click', (e) => { e.preventDefault(); const h = $('other'); h.scrollIntoView({ block: 'start' }); h.querySelector('button').focus({ preventScroll: true }); });
  // The bottom bar only shows once the main button has scrolled away.
  const dock = document.querySelector('.dock');
  if (dock) { dock.classList.add('is-away'); const see = new Set(), io = new IntersectionObserver((all) => { all.forEach((en) => (en.isIntersecting ? see.add(en.target) : see.delete(en.target))); dock.classList.toggle('is-away', see.size > 0); }); document.querySelectorAll('.rep__cta .btn, .rep__jobs .btn, .rep__plans .btn').forEach((x) => io.observe(x)); }
  window.scrollTo({ top: 0 }); $('scoreTitle').focus({ preventScroll: true });
}
// This number already has answers: ask which ones to keep.
const useNew = () => new Promise((ok) => {
  document.body.insertAdjacentHTML('beforeend', '<dialog class="sheet" id="which" aria-labelledby="whichT"><div class="sheet__in"><h2 id="whichT">Welcome back</h2><p class="sheet__sub">You already have saved answers. Which ones should we use?</p><div class="sheet__act"><button type="button" class="btn btn--go" value="new">The new ones</button><button type="button" class="btn btn--ghost" value="old">My saved ones</button></div></div></dialog>');
  const d = $('which'), end = (v) => { d.remove(); ok(v); };
  d.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) end(b.value === 'new'); });
  d.addEventListener('cancel', (e) => { e.preventDefault(); end(null); });
  d.showModal();
});
async function done() {
  const mine = flow(J.getDraft()).clean, old = J.getProfile();
  if (old && !editing) {
    const pick = await useNew();
    if (pick === null) { result(); return; }   // closed: stay on the score
    if (!pick) { J.clearDraft(); localStorage.removeItem('j3.parked'); location.href = 'app.html#jobs'; return; }
  }
  // Things managed on the dashboard always come from the saved profile.
  const keep = old ? Object.fromEntries(['avoid', ...(mine.resumeName && !editing ? [] : ['resumeName', 'resumeId', 'resumeCheck'])].filter((k) => old[k] !== undefined).map((k) => [k, old[k]])) : {};
  const f = flow(J.getDraft()), n = Math.min(5, M.board(f.clean).open.length);
  if (!n) sessionStorage.removeItem('j3.plan');   // nothing to apply to yet, so don't start a paid plan
  const clean = () => { ['j3.seen', 'j3.built', 'j3.fresh'].forEach((k) => sessionStorage.removeItem(k)); localStorage.removeItem('j3.parked'); sessionStorage.setItem('j3.saved', '1'); };
  await Promise.all([J.saveProfile({ ...mine, ...keep }).then(clean), editing ? null : working(old ? 'Updating your account' : 'Creating your account', [`Saving your ${f.list.filter((x) => x.done).length} answers`, ...(mine.resumeName ? ['Adding your resume'] : []), n ? `Getting your first ${n === 1 ? 'job' : `${n} jobs`}` : 'Saving your score'])]);
  location.href = 'app.html#jobs';
}
function finish() {
  if (J.getSession() && J.getUser()?.name) { done(); return; }
  const f = flow(J.getDraft()), n = Math.min(5, M.board(f.clean).open.length), k = f.list.filter((x) => x.done).length, total = M.score(f.clean).total, id = n ? sessionStorage.getItem('j3.plan') : null, plan = PLAN[id];
  J.openAuth({
    top: `<ol class="steps" aria-label="Your progress"><li class="is-done">Answers</li><li class="is-done">Score</li><li class="is-now" aria-current="step">Account</li><li>${plan || (n > 1 ? `${n} jobs` : 'Jobs')}</li></ol>`,
    title: plan ? `Start ${plan}` : n && total >= 40 ? `Don’t lose your score of ${total}` : 'Don’t lose your answers',
    sub: plan ? `${PRICE[id]} a month. This demo charges nothing. Log in to save your ${k} answers${total >= 40 ? ` and your score of ${total}` : ''}.` : `Your ${k} answers aren’t in an account yet, so you could lose them. ${n ? `Log in to keep them and see your first ${n === 1 ? 'job' : `${n} jobs`}.` : 'Log in to keep them.'}`, onSuccess: done });
}

// ---------- First screen: why it's worth answering properly ----------
function start() {
  const plan = PLAN[sessionStorage.getItem('j3.plan')], key = J.getDraft().stage || parked().last, was = parked()[key];
  document.querySelector('.live').classList.add('is-empty'); $('bar').style.width = '6%'; $('phase').textContent = 'Before you start';
  view('start');
  $('start').innerHTML = `${plan ? `<p class="q__plan">You picked ${plan}.</p>` : ''}<h1 class="q__title" tabindex="-1">The more you tell us, the more jobs we can find</h1>
    <ol class="plan3"><li><b>Answer carefully</b><span>About 5 minutes. Keep your resume ready.</span></li><li><b>Get your profile score</b><span>See what’s strong and what to fix.</span></li><li><b>Get 5 jobs every week</b><span>Free, picked for you.</span></li></ol>
    <div class="q__nav">${was ? '<button type="button" class="btn btn--go btn--lg" data-cont>Continue where I stopped</button><button type="button" class="link" data-begin>Start again</button>' : '<button type="button" class="btn btn--go btn--lg" data-begin>Let’s start</button>'}</div>`;
  $('start').querySelector('[data-begin]').onclick = () => { if (was) { const all = parked(); delete all[key]; park(all); } const f = flow(J.getDraft()); go(`q-${(firstTodo(f) || f.list[0]).q.id}`); };
  if (was) $('start').querySelector('[data-cont]').onclick = () => { J.setDraft(was.answers); was.seen.forEach(markSeen); const t = firstTodo(flow(J.getDraft())); if (!t) sessionStorage.setItem('j3.built', '1'); go(t ? `q-${t.q.id}` : 'result'); };
  window.scrollTo({ top: 0 }); $('start').querySelector('h1').focus({ preventScroll: true });
}

// ---------- Routing ----------
function show() {
  const f = flow(J.getDraft());
  if (!location.hash && !firstTodo(f)) history.replaceState(null, '', '#result');   // already finished: straight to the answer
  let h = location.hash.slice(1);
  if (!h && !editing && Object.keys(J.getDraft()).length < 2) history.replaceState(null, '', '#start'), h = 'start';
  document.title = h === 'start' ? 'Before you start. J.' : h === 'result' ? 'Your profile score. J.' : 'Your answers. J.';
  if (h === 'start') { start(); return; }
  if (h === 'result') {
    const t = firstTodo(f);
    if (t) { history.replaceState(null, '', `#q-${t.q.id}`); return show(); }
    view('result'); result(); return;
  }
  const x = f.list.find((y) => `q-${y.q.id}` === h) || firstTodo(f) || f.list[0];
  if (`q-${x.q.id}` !== h) history.replaceState(null, '', `#q-${x.q.id}`);
  if (cur !== x.q.id) { search = ''; interest = null; showAll = false; }
  cur = x.q.id;
  view('ask');
  live(f.clean); paint();
}
const go = (h) => { if (location.hash === `#${h}`) show(); else location.hash = h; };
window.addEventListener('hashchange', show);

if (location.search) history.replaceState(null, '', location.pathname + location.hash);
if (J.getSession()) { const saved = !!J.getProfile(); $('topLink').textContent = saved ? 'My jobs' : 'Log out'; $('topLink').href = saved ? 'app.html#jobs' : 'index.html'; $('topLink').addEventListener('click', () => (saved ? J.clearDraft() : J.logout())); }
if (editing && !Object.keys(J.getDraft()).length) J.setDraft({ ...J.getProfile() });
// From the dashboard's Save button: save straight away unless a new question needs an answer.
if (params.get('save') && editing && !firstTodo(flow(J.getDraft()))) done(); else show();
