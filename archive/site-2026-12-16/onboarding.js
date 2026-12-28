// J. questionnaire. Every answer is used by the matcher in api.js (whySkipped / scoreJob), either
// to filter jobs out or to rank and explain them. Only answers to questions the person actually
// saw are saved, so a hidden answer never filters anything.
// Steps and questions are plain config below. Each step has its own URL hash (#s-you, #s-pay…).
const D = window.JOBS_DATA;
const $ = (id) => document.getElementById(id);
const A = () => J.getAnswers();
const editing = !!J.getProfile();

const opt = (v, l, help) => ({ v, l, help });
const isEmployed = (a) => a.stage === 'employed';
const isFresher = (a) => a.stage === 'fresher';
const earlyCareer = (a) => isFresher(a) || ['lt1', '1-2'].includes(a.exp);
const onlyRemote = (a) => (a.modes || []).length === 1 && a.modes[0] === 'remote';
const roleFamilies = (a) => [...new Set((a.roles || []).map(D.familyOf).filter(Boolean))];
const hasFamily = (a, list) => roleFamilies(a).some((f) => list.includes(f));
const wantsSalary = (a) => (a.jobTypes || []).some((t) => t !== 'internship');
const wantsInternship = (a) => (a.jobTypes || []).includes('internship');

const UG_DEGREES = ['B.Tech/B.E.', 'BCA', 'B.Sc (Computer Science/IT)', 'B.Sc', 'B.Com', 'BBA', 'BA', 'B.Des', 'B.Pharm', 'Diploma (Engineering)', 'Other'];
const PG_DEGREES = ['MBA/PGDM', 'MCA', 'M.Tech/M.E.', 'M.Sc', 'M.Com', 'MA', 'Other'];
const YEARS = Array.from({ length: 41 }, (_, i) => String(2030 - i));
const COMPANY_NAMES = [...new Set(D.JOBS.map((j) => j.company))].sort();
const LANGS = ['English', 'Hindi', 'Tamil', 'Telugu', 'Kannada', 'Malayalam', 'Marathi', 'Bengali', 'Gujarati', 'Punjabi', 'Odia', 'Urdu', 'Assamese'];
const LEVELS = [opt('internship', 'Internship'), opt('entry', 'Entry level', '0 to 2 years'), opt('mid', 'Mid level', '2 to 6 years'), opt('senior', 'Senior', '5 to 10 years'), opt('lead', 'Lead or manager', '8+ years')];
// Levels that make sense for each amount of experience.
const LEVELS_FOR = { fresher: ['internship', 'entry'], lt1: ['internship', 'entry'], '1-2': ['entry', 'mid'], '3-5': ['entry', 'mid', 'senior'], '6-8': ['mid', 'senior', 'lead'], '9-12': ['senior', 'lead'], '13+': ['senior', 'lead'] };

// Role suggestions: start from the field of your current or last job.
function roleSuggestions(a) {
  const fam = D.familyOf(a.currentTitle || a.lastTitle || '');
  const first = fam ? D.FAMILIES[fam].titles : [];
  const popular = ['Data Analyst', 'Frontend Developer', 'Customer Support Executive', 'Sales Executive', 'Digital Marketing Executive', 'HR Recruiter', 'Business Analyst', 'UI/UX Designer'];
  return [...new Set([...first, ...popular, ...D.ROLE_SUGGESTIONS])].map((x) => opt(x, x));
}

const STEPS = [
  { id: 'you', title: 'What’s your situation?', intro: 'This decides which questions we ask next.', questions: [
    { id: 'stage', type: 'radio', label: 'Pick the one closest to you', review: 'Your situation', required: true, options: [
      opt('fresher', 'I’m a fresher', 'Still studying, or graduated with no full-time job yet'),
      opt('employed', 'I have a job and want to switch'),
      opt('between', 'I’m between jobs'),
      opt('change', 'I want to change fields'),
      opt('returning', 'I’m coming back after a break'),
    ] },
    { id: 'currentCompany', type: 'text', label: 'Where do you work now?', help: 'We’ll never apply there or show you its jobs.', required: true, show: isEmployed, autocomplete: 'organization', list: 'companyList',
      hint: (a) => { const m = a.currentCompany && a.currentCompany.trim().length >= 3 ? J.companyMatches(a.currentCompany) : []; return m.length ? `We’ll avoid: ${m.join(', ')}` : ''; } },
    { id: 'currentTitle', type: 'text', label: 'Your current job title', help: 'We suggest roles in the same field.', required: true, show: isEmployed, placeholder: 'Customer Support Executive…' },
    { id: 'notice', type: 'radio', label: 'Your notice period', help: 'Some companies only hire people who can join within a month.', required: true, show: isEmployed, options: [
      opt('immediate', 'I can join right away', 'Already serving notice, or none'), opt('15', '15 days'), opt('30', '1 month'), opt('60', '2 months'), opt('90', '3 months'),
    ] },
    { id: 'joinBy', type: 'radio', label: 'When can you start?', help: 'Some companies only hire people who can join soon.', required: true, show: (a) => !!a.stage && !isEmployed(a), options: [
      opt('now', 'Right away'), opt('2w', 'Within 2 weeks'), opt('1m', 'Within a month'), opt('later', 'In more than a month'),
    ] },
  ] },

  { id: 'experience', title: 'Your work experience', intro: 'Jobs ask for a range of years. We skip ones that don’t fit.', show: (a) => a.stage && !isFresher(a), questions: [
    { id: 'exp', type: 'select', label: 'Total full-time experience', required: true, options: [
      opt('lt1', 'Under 1 year'), opt('1-2', '1 to 2 years'), opt('3-5', '3 to 5 years'), opt('6-8', '6 to 8 years'), opt('9-12', '9 to 12 years'), opt('13+', '13 years or more'),
    ] },
    { id: 'lastTitle', type: 'text', label: 'Your last job title', help: 'We suggest roles in the same field.', required: true, show: (a) => !isEmployed(a), placeholder: 'Sales Executive…' },
  ] },

  { id: 'education', title: 'Your education', intro: 'Some jobs need a specific degree, a minimum score, a pass-out year or no backlogs.', questions: [
    { id: 'qualification', type: 'radio', label: 'Highest qualification', required: true, options: [
      opt('12th', '12th pass'), opt('diploma', 'Diploma'), opt('bachelors', 'Bachelor’s degree'), opt('masters', 'Master’s degree'), opt('phd', 'PhD'),
    ] },
    { id: 'degree', type: 'select', label: (a) => (a.qualification === 'diploma' ? 'Your diploma' : 'Your bachelor’s degree'), review: 'Degree', required: true, show: (a) => a.qualification && a.qualification !== '12th', options: (a) => (a.qualification === 'diploma' ? [opt('Diploma (Engineering)', 'Diploma (Engineering)'), opt('Other', 'Other diploma')] : UG_DEGREES.map((d) => opt(d, d))) },
    { id: 'pgDegree', type: 'select', label: 'Your master’s degree', review: 'Master’s degree', required: true, show: (a) => ['masters', 'phd'].includes(a.qualification), options: PG_DEGREES.map((d) => opt(d, d)) },
    { id: 'gradYear', type: 'select', label: 'Year you passed out, or will', review: 'Pass-out year', help: 'Many fresher jobs only take recent batches.', required: true, show: (a) => a.qualification && a.qualification !== '12th', options: YEARS.map((y) => opt(y, y)) },
    { id: 'scoreType', type: 'radio', label: 'Your final score', hideInReview: true, help: 'Many fresher jobs ask for 60% or more.', show: earlyCareer, inline: true, options: [opt('percent', 'Percentage'), opt('cgpa', 'CGPA (out of 10)'), opt('skip', 'Rather not say')] },
    { id: 'score', type: 'number', label: 'Score', review: 'Final score', required: true, show: (a) => earlyCareer(a) && ['percent', 'cgpa'].includes(a.scoreType), min: 0, max: (a) => (a.scoreType === 'cgpa' ? 10 : 100), step: 0.01, suffix: (a) => (a.scoreType === 'cgpa' ? 'CGPA' : '%') },
    { id: 'backlogs', type: 'radio', label: 'Any active backlogs?', help: 'Some companies only hire people with none.', required: true, show: isFresher, inline: true, options: [opt('no', 'No'), opt('yes', 'Yes')] },
  ] },

  { id: 'target', title: 'The job you want', intro: 'We only show you jobs for these roles.', questions: [
    { id: 'roles', type: 'chips', label: 'Which roles do you want?', help: 'Pick up to 3. Type to search.', required: true, max: 3, allowCustom: true, searchable: true, limit: 8, customLabel: 'Search roles', options: roleSuggestions,
      validateCustom: (v) => (D.familyOf(v) ? '' : `We don’t have jobs for “${v}” yet. Pick the closest role from the list.`) },
    { id: 'level', type: 'radio', label: 'What level of job?', required: true, options: (a) => LEVELS.filter((l) => (LEVELS_FOR[isFresher(a) ? 'fresher' : a.exp] || LEVELS.map((x) => x.v)).includes(l.v)) },
    { id: 'jobTypes', type: 'checks', label: 'Job type', help: 'Pick all that work for you.', required: true, inline: true, options: [
      opt('fulltime', 'Full-time'), opt('internship', 'Internship'), opt('contract', 'Contract'),
    ] },
  ] },

  { id: 'place', title: 'Where and how you’ll work', questions: [
    { id: 'currentCity', type: 'select', label: 'Where do you live now?', help: 'Jobs in your own city rank higher.', required: true, options: [...D.CITIES.map((c) => opt(c, c)), opt('other', 'Another city')] },
    { id: 'modes', type: 'checks', label: 'Work setup', help: 'Pick all that work for you.', required: true, inline: true, options: [opt('office', 'In office'), opt('hybrid', 'Hybrid'), opt('remote', 'Remote')] },
    { id: 'cities', type: 'chips', label: 'Cities that work for you', help: 'Pick up to 5.', required: true, max: 5, show: (a) => (a.modes || []).length && !onlyRemote(a), options: () => D.CITIES.map((x) => opt(x, x)) },
    { id: 'relocate', type: 'radio', label: 'Would you move for the right job?', required: true, show: (a) => (a.modes || []).length && !onlyRemote(a), options: [
      opt('listed', 'No, only the cities I picked'), opt('anywhere', 'Yes, anywhere in India'),
    ] },
    { id: 'laptop', type: 'radio', label: 'Do you have your own laptop and broadband?', help: 'Many remote jobs need them.', required: true, inline: true, show: (a) => (a.modes || []).includes('remote'), options: [opt('yes', 'Yes'), opt('no', 'No')] },
    { id: 'shift', type: 'radio', label: 'Shift timings', help: 'Support and some IT jobs run in shifts.', required: true, options: [
      opt('day', 'Day shifts only'), opt('rotational', 'Rotational shifts are fine'), opt('night', 'Night shifts are fine too'),
    ] },
    { id: 'sixDay', type: 'radio', label: 'Are six-day weeks or weekend shifts OK?', required: true, inline: true, show: (a) => hasFamily(a, ['support', 'sales', 'operations']), options: [opt('yes', 'Yes'), opt('no', 'No')] },
    { id: 'travel', type: 'radio', label: 'How much travel is OK?', required: true, options: [
      opt('none', 'No travel'), opt('some', 'Some travel'), opt('field', 'Field work is fine', 'Out meeting customers most of the day'),
    ] },
    { id: 'vehicle', type: 'radio', label: 'Do you have a two-wheeler and a driving licence?', help: 'Most field sales and operations jobs need both.', required: true, inline: true, show: (a) => hasFamily(a, ['sales', 'operations']), options: [opt('yes', 'Yes'), opt('no', 'No')] },
  ] },

  { id: 'pay', title: 'Pay', intro: 'CTC is your total yearly pay, in lakh rupees (LPA).', questions: [
    { id: 'currentCtc', type: 'number', label: 'Your current or last CTC', help: 'Optional. Jobs that pay at least 20% more rank higher. Never shared with employers.', show: (a) => a.stage && !isFresher(a) && wantsSalary(a), min: 0, max: 500, step: 0.1, suffix: 'LPA' },
    { id: 'minCtc', type: 'number', label: 'The lowest CTC you’d accept', help: 'We hide jobs that pay less than this.', required: true, show: wantsSalary, min: 0.5, max: 500, step: 0.1, suffix: 'LPA',
      hint: (a) => {
        if (a.currentCtc && !a.minCtc) return `Many switchers aim for 20 to 30% more than now, about ${(a.currentCtc * 1.2).toFixed(1)} to ${(a.currentCtc * 1.3).toFixed(1)} LPA.`;
        if (a.minCtc) return `That’s about ₹${Math.round((a.minCtc * 100000 * 0.88) / 12).toLocaleString('en-IN')} a month in hand.`;
        return '';
      } },
    { id: 'minStipend', type: 'number', label: 'The lowest monthly stipend you’d accept', help: 'For internships. We hide ones that pay less.', required: true, show: wantsInternship, min: 0, max: 200000, step: 500, suffix: '₹/month' },
    { id: 'bond', type: 'radio', label: 'Would you sign a service bond?', help: 'Some companies ask freshers to stay 1 to 2 years.', required: true, show: earlyCareer, options: [
      opt('none', 'No bond'), opt('1', 'Up to 1 year is OK'), opt('2', 'Up to 2 years is OK'),
    ] },
  ] },

  { id: 'skills', title: 'Skills and languages', questions: [
    { id: 'skills', type: 'chips', label: 'Your skills', help: 'Pick at least 3. We match these against what each job asks for.', required: true, min: 3, max: 12, allowCustom: true, limit: 10, customLabel: 'Add a skill',
      options: (a) => { const fams = roleFamilies(a); return (fams.length ? D.SKILLS_FOR(fams) : D.ALL_SKILLS.slice(0, 24)).map((x) => opt(x, x)); } },
    { id: 'result', type: 'textarea', label: 'Your best result, with a number', review: 'Best result', help: 'Optional. We use your own words in tailored resumes, so we never make anything up.', placeholder: 'For example: handled about 400 customer tickets a month', maxlength: 160 },
    { id: 'languages', type: 'chips', label: 'Languages you speak well', help: 'Many sales and support jobs need the local language.', required: true, max: 13, options: () => LANGS.map((x) => opt(x, x)) },
    { id: 'english', type: 'radio', label: 'Your spoken English', help: 'Some support, sales and HR jobs need fluent English.', required: true, inline: true, options: [opt('basic', 'Basic'), opt('conversational', 'Conversational'), opt('fluent', 'Fluent')] },
  ] },

  { id: 'companies', title: 'Companies', intro: 'All optional. Skip if any company is fine.', questions: [
    { id: 'companyTypes', type: 'checks', label: 'Kind of company', options: [
      opt('startup', 'Startup'), opt('midsize', 'Mid-size company'), opt('large', 'Large company or MNC'), opt('government', 'Government or PSU'),
    ] },
    { id: 'industries', type: 'chips', label: 'Industries you’d like', help: 'Pick up to 5.', max: 5, limit: 10, options: () => D.INDUSTRIES.map((x) => opt(x, x)) },
    { id: 'avoid', type: 'chips', label: 'Companies to avoid', help: 'We’ll never apply to these. Use the full company name.', max: 20, allowCustom: true, customLabel: 'Add a company', options: () => [],
      validateCustom: (v) => (v.length < 3 ? 'Type at least 3 letters of the company name.' : ''),
      hint: (a) => { const m = [...new Set((a.avoid || []).flatMap((x) => J.companyMatches(x)))]; return m.length ? `Companies in our list we’ll avoid: ${m.join(', ')}` : ''; } },
  ] },

  { id: 'priorities', title: 'What matters most to you?', questions: [
    { id: 'priorities', type: 'checks', label: 'Pick your top 2', review: 'Top priorities', required: true, max: 2, options: [
      opt('pay', 'Higher pay'), opt('growth', 'Learning and growth'), opt('balance', 'Work-life balance'), opt('security', 'Job security'), opt('remote', 'Working from home'), opt('brand', 'A well-known company'),
    ] },
    { id: 'notes', type: 'textarea', label: 'Anything else we should know?', help: 'Optional. A person on our team reads this before applying for you.', placeholder: 'For example: no sales targets, or I need a company cab for night shifts.', maxlength: 300 },
  ] },

  { id: 'resume', title: 'Your resume', intro: 'Optional for now. You need one before we can apply for you.', questions: [
    { id: 'resumeName', type: 'file', label: 'Resume', help: 'PDF or Word, up to 5 MB.' },
    { id: 'linkedin', type: 'url', label: 'LinkedIn profile', placeholder: 'linkedin.com/in/…' },
    { id: 'portfolio', type: 'url', label: 'GitHub, portfolio or Behance', placeholder: 'github.com/…' },
  ] },

  { id: 'review', title: 'Check your answers', intro: '', questions: [] },
];

// ---------- Helpers ----------
const visibleSteps = (a) => STEPS.filter((s) => !s.show || s.show(a));
const visibleQs = (s, a) => s.questions.filter((q) => !q.show || q.show(a));
const optionsOf = (q, a) => (typeof q.options === 'function' ? q.options(a) : q.options || []);
const val = (x, a) => (typeof x === 'function' ? x(a) : x);
const isEmpty = (v) => v == null || v === '' || (Array.isArray(v) && !v.length);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEEP = ['resumeId', 'planIntent'];

// Only answers to questions the person can see right now, so hidden answers never filter jobs.
function cleanAnswers(a) {
  const out = {};
  visibleSteps(a).forEach((s) => visibleQs(s, a).forEach((q) => { if (!isEmpty(a[q.id])) out[q.id] = a[q.id]; }));
  KEEP.forEach((k) => { if (a[k]) out[k] = a[k]; });
  return out;
}

function problemFor(q, v, a) {
  if (q.type === 'radio' && !isEmpty(v) && !optionsOf(q, a).some((o) => o.v === v)) return 'Choose one of these options.';
  if (q.required && isEmpty(v)) {
    if (q.type === 'chips' || q.type === 'checks') return q.min ? `Pick at least ${q.min}.` : 'Pick at least one.';
    if (q.type === 'radio' || q.type === 'select') return 'Choose one option.';
    return 'This one’s needed.';
  }
  if (!isEmpty(v) && q.min && Array.isArray(v) && v.length < q.min) return `Pick at least ${q.min}.`;
  if (q.type === 'number' && !isEmpty(v)) {
    const n = Number(v), max = val(q.max, a);
    if (Number.isNaN(n) || n < q.min || n > max) return `Enter a number from ${q.min} to ${max.toLocaleString('en-IN')}.`;
  }
  if (q.type === 'url' && !isEmpty(v) && !/^https?:\/\/\S+\.\S+/.test(v)) return 'That doesn’t look like a link. Try linkedin.com/in/your-name';
  return '';
}

function labelFor(q, v, a) {
  if (isEmpty(v)) return 'Skipped';
  const opts = optionsOf(q, a);
  const name = (x) => (opts.find((o) => o.v === x) || { l: x }).l;
  if (Array.isArray(v)) return v.map(name).join(', ');
  if (q.type === 'number') {
    const s = val(q.suffix, a) || '';
    if (s === '%') return `${v}%`;
    if (s.startsWith('₹')) return `₹${Number(v).toLocaleString('en-IN')} a month`;
    return `${v} ${s}`.trim();
  }
  return name(v);
}

// ---------- Rendering ----------
const showAll = new Set();

function chipCountText(q, n) {
  if (q.min && n < q.min) return `${n} picked. Pick at least ${q.min}.`;
  if (q.max && q.max < 13) return `${n} of ${q.max} picked`;
  return n ? `${n} picked` : '';
}

// Chips keep their place when tapped: options stay in a fixed order, and picks that aren't in
// the visible part of the list show first so they can be removed.
function chipListHTML(q, a, search) {
  const picked = a[q.id] || [];
  const opts = optionsOf(q, a).map((o) => o.v);
  let pool = search ? opts.filter((x) => x.toLowerCase().includes(search)) : opts;
  const expanded = showAll.has(q.id) || !!search;
  const visible = q.limit && !expanded ? pool.slice(0, q.limit) : pool;
  const more = q.limit && !expanded && pool.length > q.limit ? pool.length - q.limit : 0;
  const extra = picked.filter((x) => !visible.includes(x));
  const chip = (x) => `<button type="button" class="chip" aria-pressed="${picked.includes(x)}" data-value="${esc(x)}">${esc(x)}</button>`;
  return `<div class="chipset" data-chips="${q.id}">
      ${extra.map(chip).join('')}${visible.map(chip).join('')}
      ${more ? `<button type="button" class="chip chip--more" data-more="${q.id}">Show ${more} more</button>` : ''}
    </div>
    ${search && !visible.length ? `<p class="q__help">No matches in the list.${q.allowCustom ? ' Tap Add to use what you typed.' : ''}</p>` : ''}`;
}

function renderQuestion(q, a) {
  const v = a[q.id];
  const id = `q-${q.id}`;
  const help = q.help ? `<p class="q__help" id="${id}-help">${esc(q.help)}</p>` : '';
  const hint = q.hint ? `<p class="q__hint" id="${id}-hint">${esc(q.hint(a))}</p>` : '';
  const err = `<p class="field__err" id="${id}-err" aria-live="polite"></p>`;
  const desc = [q.help && `${id}-help`, `${id}-err`].filter(Boolean).join(' ');
  const opts = optionsOf(q, a);
  const optional = q.required ? '' : ' <span class="q__opt">Optional</span>';

  if (q.type === 'radio' || q.type === 'checks') {
    const kind = q.type === 'radio' ? 'radio' : 'checkbox';
    const picked = q.type === 'radio' ? [v] : v || [];
    return `<fieldset class="q" data-q="${q.id}" aria-describedby="${desc}" ${q.type === 'radio' ? 'role="radiogroup"' : ''}>
      <legend class="field__label">${esc(q.label)}${optional}</legend>${help}
      <div class="choices${q.inline ? ' choices--inline' : ''}">
        ${opts.map((o) => `<label class="choice"><input type="${kind}" name="${q.id}" value="${esc(o.v)}" ${picked.includes(o.v) ? 'checked' : ''}><span>${esc(o.l)}${o.help ? `<small>${esc(o.help)}</small>` : ''}</span></label>`).join('')}
      </div>${q.max && kind === 'checkbox' ? `<p class="q__count" data-count="${q.id}" aria-live="polite"></p>` : ''}${err}
    </fieldset>`;
  }

  if (q.type === 'chips') {
    return `<fieldset class="q" data-q="${q.id}" aria-describedby="${desc}">
      <legend class="field__label">${esc(q.label)}${optional}</legend>${help}
      ${q.allowCustom ? `<div class="chipadd"><label class="visually-hidden" for="${id}-add">${esc(q.customLabel)}</label>
        <input id="${id}-add" type="text" autocomplete="off" placeholder="${esc(q.customLabel)}…" data-add="${q.id}" maxlength="40" ${q.id === 'avoid' ? 'list="companyList"' : ''}>
        <button type="button" class="btn btn--line btn--sm" data-addbtn="${q.id}">Add</button></div>` : ''}
      <div data-chiplist="${q.id}">${chipListHTML(q, a, '')}</div>
      ${hint}<p class="q__count" data-count="${q.id}" aria-live="polite"></p>${err}
    </fieldset>`;
  }

  const label = `<label class="field__label" for="${id}">${esc(val(q.label, a))}${optional}</label>`;
  if (q.type === 'select') {
    return `<div class="q" data-q="${q.id}">${label}${help}
      <select id="${id}" name="${q.id}" aria-describedby="${desc}"><option value="">Choose…</option>
        ${opts.map((o) => `<option value="${esc(o.v)}" ${o.v === v ? 'selected' : ''}>${esc(o.l)}</option>`).join('')}
      </select>${err}</div>`;
  }
  if (q.type === 'number') {
    return `<div class="q" data-q="${q.id}">${label}${help}
      <div class="suffix"><input id="${id}" name="${q.id}" type="number" inputmode="decimal" min="${q.min}" max="${val(q.max, a)}" step="${q.step}" value="${esc(v ?? '')}" aria-describedby="${desc}${q.hint ? ` ${id}-hint` : ''}"><span aria-hidden="true">${esc(val(q.suffix, a))}</span></div>
      ${hint}${err}</div>`;
  }
  if (q.type === 'textarea') {
    return `<div class="q" data-q="${q.id}">${label}${help}
      <textarea id="${id}" name="${q.id}" rows="3" maxlength="${q.maxlength}" placeholder="${esc(q.placeholder || '')}" aria-describedby="${desc}">${esc(v || '')}</textarea>${err}</div>`;
  }
  if (q.type === 'file') {
    return `<div class="q" data-q="${q.id}">
      <label class="drop ${v ? 'has-file' : ''}" for="${id}">
        <input class="visually-hidden" type="file" id="${id}" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" aria-describedby="${desc}">
        <svg class="drop__icon" viewBox="0 0 24 24" width="32" height="32" aria-hidden="true"><path d="M12 16V4m0 0l-5 5m5-5l5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
        <span class="drop__main" data-filename>${esc(v || 'Choose your resume')}</span>
        <span class="drop__help">${v ? 'Tap to choose a different file' : esc(q.help)}</span>
      </label>
      <p class="field__status" data-filestatus aria-live="polite"></p>${err}
      <p class="flow__note">By uploading, you agree to our <a href="legal.html#privacy" target="_blank" rel="noopener">Privacy Policy</a>.</p></div>`;
  }
  return `<div class="q" data-q="${q.id}">${label}${help}
    <input id="${id}" name="${q.id}" type="${q.type === 'url' ? 'url' : 'text'}" ${q.type === 'url' ? 'inputmode="url" spellcheck="false"' : ''} ${q.list ? `list="${q.list}"` : ''} autocomplete="${q.autocomplete || 'off'}" placeholder="${esc(q.placeholder || '')}" value="${esc(v || '')}" maxlength="120" aria-describedby="${desc}${q.hint ? ` ${id}-hint` : ''}">${hint}${err}</div>`;
}

function renderReview(a) {
  const steps = visibleSteps(a).filter((s) => s.id !== 'review');
  return steps.map((s) => `
    <section class="review">
      <div class="review__head"><h2>${esc(s.title)}</h2><a class="linkbtn" href="#s-${s.id}" data-change>Change</a></div>
      <dl>${visibleQs(s, a).filter((q) => !q.hideInReview).map((q) => {
        const bad = problemFor(q, a[q.id], a);
        return `<div class="${bad ? 'is-missing' : ''}"><dt>${esc(q.review || val(q.label, a))}</dt><dd>${bad ? `<strong>${esc(bad)}</strong>` : esc(labelFor(q, a[q.id], a))}</dd></div>`;
      }).join('')}</dl>
    </section>`).join('');
}

let current = null;
let reviewTip = '';
const fromReview = () => sessionStorage.getItem('j.fromReview') === '1';

function render(stepId) {
  const a = A();
  const steps = visibleSteps(a);
  const step = steps.find((s) => s.id === stepId) || steps[0];
  current = step;
  if (step.id === 'review') sessionStorage.removeItem('j.fromReview');
  const i = steps.indexOf(step);
  $('obCount').textContent = step.id === 'review' ? 'Last step' : `Step ${i + 1} of ${steps.length - 1}`;
  $('progressBar').style.width = `${Math.round((i / (steps.length - 1)) * 100)}%`;
  $('obTitle').textContent = step.title;

  let intro = step.intro || '';
  if (step.id === 'review') {
    const r = J.matchJobs(cleanAnswers(a));
    intro = r.scanned
      ? `${r.matches.length} of ${r.scanned} sample jobs fit these answers. Change anything before we save them.`
      : 'Change anything before we save your answers.';
    reviewTip = '';
    const top = r.skipped.find((x) => x.key !== 'jobType') || r.skipped[0];
    if (r.scanned && r.matches.length < 3 && top) {
      const k = top.key;
      const stepFor = { pay: 'pay', bond: 'pay', city: 'place', mode: 'place', shift: 'place', sixDay: 'place', travel: 'place', vehicle: 'place', laptop: 'place', exp: 'target', level: 'target', jobType: 'target', edu: 'education', batch: 'education', language: 'skills', english: 'skills', notice: 'you', company: 'companies' }[k] || 'review';
      reviewTip = `<p class="banner">Only ${r.matches.length} ${r.matches.length === 1 ? 'job fits' : 'jobs fit'}. The biggest reason we skipped jobs: “${esc(top.label)}” (${top.count}). <a href="#s-${stepFor}" data-change>Change that answer</a></p>`;
    }
  }
  $('obIntro').textContent = intro;
  $('obIntro').hidden = !intro;
  $('obErr').textContent = '';
  $('obBack').hidden = i === 0;
  const last = steps[i + 1]?.id === 'review';
  $('obNext').textContent = step.id === 'review'
    ? (editing ? 'Save changes' : 'Save and see my jobs')
    : fromReview() ? 'Save and back to review' : last ? 'Review my answers' : 'Continue';
  $('obQuestions').innerHTML = step.id === 'review' ? reviewTip + renderReview(a) : visibleQs(step, a).map((q) => renderQuestion(q, a)).join('');
  $('obSaved').textContent = editing
    ? 'Changes save when you tap the button above.'
    : step.id === 'review'
      ? (J.getSession() ? 'Your answers will be saved to your account.' : 'Next, confirm your mobile number to save them.')
      : 'Your answers save on this device as you go. About 6 minutes in total.';
  updateCounts(a);
  window.scrollTo({ top: 0 });
  $('obTitle').focus({ preventScroll: true });
}

function updateCounts(a) {
  document.querySelectorAll('[data-count]').forEach((el) => {
    const q = current.questions.find((x) => x.id === el.dataset.count);
    if (!q) return;
    const n = (a[q.id] || []).length;
    el.textContent = chipCountText(q, n);
    // At the limit, unpicked options are marked unavailable (still focusable, so the reason is heard).
    const full = q.max && n >= q.max;
    document.querySelectorAll(`[data-q="${q.id}"] .chip[aria-pressed="false"]:not(.chip--more), [data-q="${q.id}"] input[type=checkbox]:not(:checked)`).forEach((b) => {
      if (full) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled');
      b.closest('.choice')?.classList.toggle('is-off', !!full);
    });
  });
}

// ---------- Answer changes ----------
function rerender(focusSelector) {
  const y = window.scrollY;
  const a = A();
  $('obQuestions').innerHTML = visibleQs(current, a).map((q) => renderQuestion(q, a)).join('');
  updateCounts(a);
  window.scrollTo({ top: y });
  if (focusSelector) document.querySelector(focusSelector)?.focus();
}

function setAnswer(id, value, focusSelector) {
  const shape = () => visibleQs(current, A()).map((q) => `${q.id}:${optionsOf(q, A()).length}`).join();
  const before = shape();
  const patch = { [id]: value };
  // Picking "Internship" as the level also ticks the Internship job type.
  if (id === 'level' && value === 'internship') patch.jobTypes = [...new Set([...(A().jobTypes || []), 'internship'])];
  J.saveAnswers(patch);
  const errEl = $(`q-${id}-err`);
  if (errEl) errEl.textContent = '';
  if (before !== shape() || patch.jobTypes) rerender(focusSelector);
  else updateCounts(A());
}

$('obQuestions').addEventListener('change', async (e) => {
  const t = e.target;
  const qEl = t.closest('[data-q]');
  if (!qEl || t.dataset.add != null) return;
  const q = current.questions.find((x) => x.id === qEl.dataset.q);
  if (q.type === 'radio') setAnswer(q.id, t.value, `[name="${q.id}"][value="${CSS.escape(t.value)}"]`);
  else if (q.type === 'checks') {
    if (t.checked && t.getAttribute('aria-disabled') === 'true') {
      t.checked = false;
      $(`q-${q.id}-err`).textContent = `You can pick up to ${q.max}. Untick one first.`;
      return;
    }
    const vals = [...qEl.querySelectorAll('input:checked')].map((x) => x.value);
    setAnswer(q.id, vals, `[name="${q.id}"][value="${CSS.escape(t.value)}"]`);
  } else if (q.type === 'select') setAnswer(q.id, t.value, `#${t.id}`);
  else if (q.type === 'url') {
    // Add https:// for links pasted without it.
    if (t.value && !/^https?:\/\//i.test(t.value) && /\S+\.\S+/.test(t.value)) { t.value = `https://${t.value.trim()}`; J.saveAnswers({ [q.id]: t.value }); }
  } else if (q.type === 'file') {
    const file = t.files[0];
    const status = qEl.querySelector('[data-filestatus]');
    const err = $(`q-${q.id}-err`);
    err.textContent = '';
    if (!file) return;
    if (!/\.(pdf|docx?)$/i.test(file.name)) { err.textContent = 'That file type won’t work. Upload a PDF or Word file.'; return; }
    if (file.size > 5 * 1024 * 1024) { err.textContent = 'That file is over 5 MB. Save a smaller PDF and try again.'; return; }
    status.textContent = `Uploading ${file.name}…`;
    $('obNext').disabled = true;
    try {
      const res = await J.uploadResume(file);
      J.saveAnswers({ resumeName: res.fileName, resumeId: res.fileId });
      if (editing) await J.patchProfile({ resumeName: res.fileName, resumeId: res.fileId });
      rerender();
      document.querySelector('[data-filestatus]').textContent = `${res.fileName} uploaded.`;
    } catch {
      status.textContent = '';
      err.textContent = 'Upload failed. Check your internet and try again.';
    } finally { $('obNext').disabled = false; }
  }
});

let searchTimer;
function refreshChips(qid, typed) {
  const q = current.questions.find((x) => x.id === qid);
  const box = document.querySelector(`[data-chiplist="${qid}"]`);
  if (box) box.innerHTML = chipListHTML(q, A(), (typed || '').trim().toLowerCase());
  updateCounts(A());
}
$('obQuestions').addEventListener('compositionend', (e) => { if (e.target.dataset.add != null) refreshChips(e.target.dataset.add, e.target.value); });

$('obQuestions').addEventListener('input', (e) => {
  const t = e.target;
  const qEl = t.closest('[data-q]');
  if (!qEl) return;
  if (t.dataset.add != null) {
    // Search box above chips: refresh only the chip list (never the input), after typing pauses.
    const q = current.questions.find((x) => x.id === t.dataset.add);
    if (!q.searchable || e.isComposing) return;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => refreshChips(q.id, t.value), 150);
    return;
  }
  const q = current.questions.find((x) => x.id === qEl.dataset.q);
  if (['text', 'url', 'number', 'textarea'].includes(q.type)) {
    const v = q.type === 'number' ? (t.value === '' ? null : Number(t.value)) : t.value;
    J.saveAnswers({ [q.id]: v });
    const errEl = $(`q-${q.id}-err`); if (errEl) errEl.textContent = '';
    current.questions.filter((x) => x.hint).forEach((hq) => { const h = $(`q-${hq.id}-hint`); if (h) h.textContent = hq.hint(A()); });
  }
});

function toggleChip(qid, value) {
  const q = current.questions.find((x) => x.id === qid);
  const list = [...(A()[qid] || [])];
  const i = list.indexOf(value);
  const err = $(`q-${qid}-err`);
  if (i >= 0) list.splice(i, 1);
  else {
    if (q.max && list.length >= q.max) { err.textContent = `You can pick up to ${q.max}. Remove one first.`; return; }
    list.push(value);
  }
  err.textContent = '';
  const before = visibleQs(current, A()).map((x) => x.id).join();
  J.saveAnswers({ [qid]: list });
  // Picking roles can change which questions appear later in this step's flow; re-render if so.
  if (before !== visibleQs(current, A()).map((x) => x.id).join()) { rerender(`[data-chips="${qid}"] .chip[data-value="${CSS.escape(value)}"]`); return; }
  const search = document.querySelector(`[data-add="${qid}"]`);
  refreshChips(qid, q.searchable && search ? search.value : '');
  const h = $(`q-${qid}-hint`); if (h && q.hint) h.textContent = q.hint(A());
  document.querySelector(`[data-chips="${qid}"] .chip[data-value="${CSS.escape(value)}"]`)?.focus();
}

function addCustom(qid) {
  const input = document.querySelector(`[data-add="${qid}"]`);
  const v = input.value.trim().replace(/\s+/g, ' ');
  if (!v) return;
  const q = current.questions.find((x) => x.id === qid);
  const list = [...(A()[qid] || [])];
  const err = $(`q-${qid}-err`);
  const match = optionsOf(q, A()).find((o) => o.v.toLowerCase() === v.toLowerCase());
  const value = match ? match.v : v;
  if (list.some((x) => x.toLowerCase() === value.toLowerCase())) { input.value = ''; rerender(`[data-add="${qid}"]`); return; }
  if (q.max && list.length >= q.max) { err.textContent = `You can pick up to ${q.max}. Remove one first.`; return; }
  const bad = !match && q.validateCustom ? q.validateCustom(value) : '';
  if (bad) {
    err.innerHTML = `${esc(bad)}${qid === 'roles' ? ` <button type="button" class="linkbtn" data-note="${esc(value)}">Tell our team anyway</button>` : ''}`;
    input.focus();
    return;
  }
  list.push(value);
  J.saveAnswers({ [qid]: list });
  input.value = '';
  rerender(`[data-add="${qid}"]`);
}

$('obQuestions').addEventListener('click', (e) => {
  const more = e.target.closest('[data-more]');
  if (more) { showAll.add(more.dataset.more); rerender(`[data-chips="${more.dataset.more}"] .chip[aria-pressed="false"]`); return; }
  const chip = e.target.closest('.chip');
  if (chip) { toggleChip(chip.closest('[data-chips]').dataset.chips, chip.dataset.value); return; }
  const add = e.target.closest('[data-addbtn]');
  if (add) { addCustom(add.dataset.addbtn); return; }
  if (e.target.closest('[data-change]')) sessionStorage.setItem('j.fromReview', '1');
  const note = e.target.closest('[data-note]');
  if (note) {
    const notes = A().notes ? `${A().notes}\n` : '';
    J.saveAnswers({ notes: `${notes}Also interested in: ${note.dataset.note}`.slice(0, 300) });
    $('q-roles-err').textContent = `Added “${note.dataset.note}” to your notes. A person on our team reads them. Pick the closest role from the list too.`;
  }
});
$('obQuestions').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.dataset.add != null) { e.preventDefault(); addCustom(e.target.dataset.add); }
});

// ---------- Navigation ----------
function go(stepId, replace) {
  const url = `${location.pathname}#s-${stepId}`;
  if (replace) history.replaceState(null, '', url); else history.pushState(null, '', url);
  render(stepId);
}
const hashStep = () => (location.hash.startsWith('#s-') ? location.hash.slice(3) : null);
window.addEventListener('popstate', () => render(hashStep()));
window.addEventListener('hashchange', () => { if (hashStep() !== current?.id) render(hashStep()); });

$('obBack').addEventListener('click', () => {
  const steps = visibleSteps(A());
  const i = steps.indexOf(current);
  if (i > 0) go(steps[i - 1].id);
});

function validateStep(step, a) {
  let first = null;
  visibleQs(step, a).forEach((q) => {
    const msg = problemFor(q, a[q.id], a);
    const el = $(`q-${q.id}-err`);
    if (el) el.textContent = msg;
    const qEl = document.querySelector(`[data-q="${q.id}"]`);
    qEl?.querySelectorAll('input:not([type=file]):not([data-add]), select, textarea').forEach((x) => { if (msg) x.setAttribute('aria-invalid', 'true'); else x.removeAttribute('aria-invalid'); });
    if (msg && !first) first = qEl?.querySelector('input, select, textarea, button.chip');
  });
  return first;
}

// In edit mode, each step is saved to the account when you continue, but only if the whole
// profile is complete (a changed answer can make new questions required).
const firstIncomplete = (a) => visibleSteps(a).find((s) => s.id !== 'review' && visibleQs(s, a).some((q) => problemFor(q, a[q.id], a)));
async function saveIfEditing() {
  if (!editing || firstIncomplete(A())) return false;
  await J.saveProfile(cleanAnswers(A()));
  return true;
}
const returnToApp = () => sessionStorage.getItem('j.returnApp') === '1';

$('obForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const a = A();
  const steps = visibleSteps(a);
  if (current.id !== 'review') {
    const bad = validateStep(current, a);
    if (bad) { $('obErr').textContent = 'Answer the questions marked above to continue.'; bad.focus(); return; }
    const saved = await saveIfEditing();
    if (saved && returnToApp()) { sessionStorage.removeItem('j.returnApp'); location.href = 'app.html#jobs'; return; }
    go(fromReview() ? 'review' : steps[steps.indexOf(current) + 1].id);
    return;
  }
  const missing = steps.find((s) => visibleQs(s, a).some((q) => problemFor(q, a[q.id], a)));
  if (missing) { $('obErr').textContent = `Some answers are missing in “${missing.title}”. Tap Change next to it.`; return; }
  if (J.getSession() && J.getUser()?.name) { finish(); return; }
  J.openAuth({
    title: 'Save your answers',
    sub: 'Last step. Enter your mobile number and we’ll text you a 6-digit code.',
    onSuccess: finish,
    onCancel: () => { $('obErr').textContent = 'Confirm your mobile number to see your jobs. Your answers are saved on this device.'; },
    onNameCancel: () => { $('obErr').textContent = 'Your number is confirmed. Add your name to finish.'; },
  });
});

$('obExit').addEventListener('click', async (e) => {
  e.preventDefault();
  const missing = firstIncomplete(A());
  if (missing) {
    if (window.confirm(`Some answers in “${missing.title}” are missing, so we can’t save. Leave and discard your changes?`)) {
      J.clearAnswerDraft(); location.href = 'app.html#profile';
    } else go(missing.id);
    return;
  }
  await saveIfEditing();
  location.href = 'app.html#profile';
});

async function finish() {
  const btn = $('obNext');
  // A returning user who answered again while logged out: ask before replacing saved answers.
  const replacing = !editing && J.getProfile();
  if (replacing && !window.confirm('You already have saved answers on this account. Use these new answers instead? Tap Cancel to keep your old ones.')) {
    location.href = 'app.html#jobs';
    return;
  }
  btn.disabled = true;
  // A returning user who logged in at the end: use only what they just answered, not old leftovers.
  const answers = cleanAnswers(replacing ? J.getAnswerDraft() : A());
  try {
    await J.saveProfile(answers);
    if (answers.planIntent) await J.joinWaitlist(answers.planIntent);
  } catch {
    btn.disabled = false;
    $('obErr').textContent = 'We couldn’t save your answers. Check your internet and try again.';
    return;
  }
  $('obForm').hidden = true;
  $('obLoading').hidden = false;
  $('obLoadingText').focus({ preventScroll: true });
  const res = J.matchJobs(J.getProfile());
  $('obLoadingText').textContent = `Checking ${res.scanned} jobs against your answers…`;
  setTimeout(() => { window.location.href = 'app.html#jobs'; }, 1400);
}

// ---------- Start ----------
sessionStorage.removeItem('j.fromReview');
const params = new URLSearchParams(location.search);
if (params.get('return') === 'app') sessionStorage.setItem('j.returnApp', '1');
if (['fresher', 'employed', 'between', 'change', 'returning'].includes(params.get('stage'))) J.saveAnswers({ stage: params.get('stage') });
if (['assist', 'autopilot'].includes(params.get('plan'))) J.saveAnswers({ planIntent: params.get('plan') });
if (location.search) history.replaceState(null, '', location.pathname + location.hash);
if (J.getSession()) {
  $('obLogin').hidden = true;
  if (editing) $('obExit').hidden = false;
}
document.getElementById('companyList').innerHTML = COMPANY_NAMES.map((c) => `<option value="${esc(c)}">`).join('');
render(hashStep());
if (!hashStep()) history.replaceState(null, '', `${location.pathname}#s-${current.id}`);
