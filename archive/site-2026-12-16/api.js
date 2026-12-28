// J. client API.
// PROTOTYPE: every function below is a mock so the front end can be built and tested before
// the backend exists. The "server" here is localStorage on this device. Replace each body with a
// real fetch() call (SMS OTP provider, user DB, resume parser, matcher) and keep the same names,
// return shapes and error codes.
//
// Error codes the UI understands:
//   sendOtp   -> { ok:false, error:'rate_limited' | 'network' }
//   verifyOtp -> { ok:false, error:'wrong_code' | 'expired' | 'too_many' | 'network' }
//   findJobs / uploadResume throw on failure.
// Add ?fail=otp or ?fail=jobs to the URL to test the error states.
(function () {
  const IS_PROTOTYPE = true;          // set to false once wired to the backend
  const PROTOTYPE_CODE = '123456';    // mock OTP, only used while IS_PROTOTYPE is true
  const KEYS = { users: 'j.users', session: 'j.session', onboarding: 'j.onboarding', otp: 'j.otpSent' };
  const fail = new URLSearchParams(location.search).get('fail');
  const D = window.JOBS_DATA;

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const read = (store, key, fallback) => { try { return JSON.parse(store.getItem(key)) ?? fallback; } catch { return fallback; } };
  const write = (store, key, value) => store.setItem(key, JSON.stringify(value));

  // ---------- Phone ----------
  // Accepts "98765 43210", "+91 98765-43210", "098765...", returns 10 digits or null.
  function normalisePhone(raw) {
    const d = String(raw || '').replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
    return /^[6-9]\d{9}$/.test(d) ? d : null;
  }
  const formatPhone = (d) => `+91 ${d.slice(0, 5)} ${d.slice(5)}`;

  // ---------- Users ("server") ----------
  const users = () => read(localStorage, KEYS.users, {});
  const saveUsers = (u) => write(localStorage, KEYS.users, u);
  const getSession = () => read(localStorage, KEYS.session, null);
  function getUser() {
    const s = getSession();
    return s ? users()[s.phone] || null : null;
  }
  function updateUser(patch) {
    const s = getSession();
    if (!s) return null;
    const all = users();
    all[s.phone] = { ...all[s.phone], ...patch, updatedAt: Date.now() };
    saveUsers(all);
    return all[s.phone];
  }

  // ---------- Auth: phone + OTP only, no email ----------
  async function sendOtp(phone) {
    await wait(700);
    if (fail === 'otp') return { ok: false, error: 'network' };
    write(sessionStorage, KEYS.otp, { phone, at: Date.now() });
    return { ok: true, resendAfter: 30 };
  }

  async function verifyOtp(phone, code) {
    await wait(700);
    if (code !== PROTOTYPE_CODE) return { ok: false, error: 'wrong_code' };
    const all = users();
    const isNew = !all[phone];
    if (isNew) { all[phone] = { phone, createdAt: Date.now(), plan: 'free', jobs: {}, apps: [] }; saveUsers(all); }
    const session = { phone, signedInAt: Date.now() };
    write(localStorage, KEYS.session, session);
    sessionStorage.removeItem(KEYS.otp);
    return { ok: true, session, isNew, needsName: !all[phone].name };
  }

  // A code sent in the last 10 minutes, so reopening the login goes back to the code step.
  function recentOtp() {
    const o = read(sessionStorage, KEYS.otp, null);
    return o && Date.now() - o.at < 10 * 60 * 1000 ? o : null;
  }

  async function setName(name) {
    await wait(300);
    updateUser({ name: name.trim() });
    return { ok: true };
  }

  // Logout also clears unsaved answers on this device (family phones are often shared).
  // TODO: also revoke the session on the server.
  function logout() {
    localStorage.removeItem(KEYS.session);
    localStorage.removeItem(KEYS.onboarding);
    sessionStorage.removeItem(KEYS.otp);
  }

  // TODO: call the backend to delete the account, resume, answers and applications.
  async function deleteAccount() {
    await wait(500);
    const s = getSession();
    if (s) { const all = users(); delete all[s.phone]; saveUsers(all); }
    localStorage.removeItem(KEYS.onboarding);
    logout();
    return { ok: true };
  }

  // ---------- Onboarding answers ----------
  // Before sign-up, answers are kept on this device. Signing up moves them to the account.
  const getAnswers = () => {
    const u = getUser();
    return { ...(u?.profile || {}), ...read(localStorage, KEYS.onboarding, {}) };
  };
  const saveAnswers = (patch) => write(localStorage, KEYS.onboarding, { ...read(localStorage, KEYS.onboarding, {}), ...patch });
  const clearAnswerDraft = () => localStorage.removeItem(KEYS.onboarding);
  const getAnswerDraft = () => read(localStorage, KEYS.onboarding, {});
  // Which companies in the catalog a name would match, so people can see what we'll avoid.
  const companyMatches = (name) => [...new Set(D.JOBS.map((j) => j.company))].filter((c) => companyHit(c, [name]));

  async function saveProfile(profile) {
    await wait(500);
    updateUser({ profile: { ...profile }, profileAt: Date.now() });
    clearAnswerDraft();
    return { ok: true };
  }
  const getProfile = () => getUser()?.profile || null;
  // Save part of the profile straight away (edit mode, resume upload from the dashboard).
  async function patchProfile(patch) {
    await wait(250);
    updateUser({ profile: { ...(getProfile() || {}), ...patch }, profileAt: Date.now() });
    return { ok: true };
  }

  // TODO: upload the file to the backend and parse it.
  async function uploadResume(file) {
    await wait(400);
    if (fail === 'upload') throw new Error('upload_failed');
    return { ok: true, fileId: `mock-${Date.now()}`, fileName: file.name };
  }

  // ---------- Matching ----------
  // Every questionnaire answer is used below: as a hard filter (whySkipped) or to rank and
  // explain a job (scoreJob). Answers to questions the person never saw are absent, so they
  // never filter anything.
  const EXP_YEARS = { fresher: 0, lt1: 0.5, '1-2': 1.5, '3-5': 4, '6-8': 7, '9-12': 10.5, '13+': 14 };
  const EXP_LABEL = { fresher: 'no experience yet', lt1: 'under a year', '1-2': '1 to 2 years', '3-5': '3 to 5 years', '6-8': '6 to 8 years', '9-12': '9 to 12 years', '13+': '13+ years' };
  const LEVEL_RANGE = { internship: [0, 1], entry: [0, 2], mid: [2, 6], senior: [5, 10], lead: [8, 30] };
  const SHIFT_RANK = { day: 0, rotational: 1, night: 2 };
  const ENGLISH_RANK = { basic: 0, conversational: 1, fluent: 2 };
  const TECH_DEGREES = ['B.Tech/B.E.', 'BCA', 'MCA', 'M.Tech/M.E.', 'B.Sc (Computer Science/IT)', 'M.Sc', 'Diploma (Engineering)'];
  const COMMERCE_DEGREES = ['B.Com', 'M.Com', 'MBA/PGDM', 'BBA'];
  const TYPE_LABEL = { startup: 'Startup', midsize: 'Mid-size company', large: 'Large company', government: 'Government/PSU' };

  const SKIP_LABELS = {
    jobType: 'Not a job type you picked',
    level: 'Not the level you picked',
    pay: 'Paid under your minimum',
    exp: 'Need more or less experience than you have',
    mode: 'Not your work setup',
    city: 'Outside your cities',
    shift: 'Shift timings you don’t want',
    sixDay: 'Six-day weeks or weekend shifts',
    bond: 'Ask for a service bond',
    company: 'Companies you want to avoid',
    edu: 'Need a different degree, a higher score or no backlogs',
    batch: 'Only for other pass-out years',
    language: 'Need a language you didn’t list',
    english: 'Need stronger spoken English',
    notice: 'Want people who can join sooner',
    travel: 'Need more travel than you want',
    vehicle: 'Need your own two-wheeler',
    laptop: 'Need your own laptop and broadband',
  };

  const lower = (a) => (a || []).map((x) => String(x).toLowerCase());
  const lpa = (n) => `₹${n} LPA`;
  const monthly = (lakhs) => Math.round((lakhs * 100000) / 12);
  const yrs = (n) => `${n} ${n === 1 ? 'year' : 'years'}`;
  const SUFFIX = /\b(pvt|private|ltd|limited|india|llp|inc|co|company|corp|corporation)\b/g;
  const norm = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(SUFFIX, ' ').replace(/\s+/g, ' ').trim();
  const companyHit = (company, list) => {
    const c = ` ${norm(company)} `;
    return list.some((raw) => { const a = norm(raw); return a.length >= 3 && c.includes(` ${a} `) || norm(company).startsWith(a) && a.length >= 4; });
  };
  const myCities = (p) => [...(p.cities || []), p.currentCity].filter(Boolean);
  const slowJoiner = (p) => (p.stage === 'employed' ? ['60', '90'].includes(p.notice) : ['1m', 'later'].includes(p.joinBy));
  const quickJoiner = (p) => (p.stage === 'employed' ? p.notice === 'immediate' : ['now', '2w'].includes(p.joinBy));

  function whySkipped(j, p, ctx) {
    const types = p.jobTypes?.length ? p.jobTypes : ['fulltime'];
    if (!types.includes(j.jobType)) return 'jobType';
    if (p.level && j.jobType !== 'internship') {
      const [lo, hi] = LEVEL_RANGE[p.level];
      if (j.expMax < lo - 1 || j.expMin > hi + 1) return 'level';
    }
    if (j.jobType === 'internship') { if (p.minStipend && monthly(j.ctcMax) < p.minStipend) return 'pay'; }
    else if (p.minCtc && j.ctcMax < p.minCtc) return 'pay';
    if (ctx.exp < j.expMin - 0.5 || ctx.exp > j.expMax + 2) return 'exp';
    const modes = p.modes?.length ? p.modes : ['office', 'hybrid', 'remote'];
    if (!modes.includes(j.mode)) return 'mode';
    if (j.mode !== 'remote' && p.relocate !== 'anywhere' && !myCities(p).includes(j.city)) return 'city';
    if (SHIFT_RANK[j.shift] > SHIFT_RANK[p.shift || 'day']) return 'shift';
    if (j.sixDay && p.sixDay === 'no') return 'sixDay';
    if (p.bond != null && j.bond > ({ none: 0, '1': 1, '2': 2 }[p.bond] ?? 0)) return 'bond';
    if (companyHit(j.company, [...(p.avoid || []), p.currentCompany].filter(Boolean))) return 'company';
    if (j.edu === 'tech' && !TECH_DEGREES.includes(p.degree) && !TECH_DEGREES.includes(p.pgDegree)) return 'edu';
    if (j.edu === 'masters' && !['masters', 'phd'].includes(p.qualification)) return 'edu';
    if (j.edu === 'commerce' && !COMMERCE_DEGREES.includes(p.degree) && !COMMERCE_DEGREES.includes(p.pgDegree)) return 'edu';
    if (j.cutoff && ctx.pct && ctx.pct < j.cutoff) return 'edu';
    if (j.noBacklogs && p.backlogs === 'yes') return 'edu';
    if (j.batch && j.jobType !== 'internship' && p.gradYear && !j.batch.includes(Number(p.gradYear))) return 'batch';
    if (j.language && !(p.languages || []).includes(j.language)) return 'language';
    if (j.englishMin && p.english && ENGLISH_RANK[p.english] < ENGLISH_RANK[j.englishMin]) return 'english';
    if (j.immediate && slowJoiner(p)) return 'notice';
    if (j.travel === 'field' && p.travel !== 'field') return 'travel';
    if (j.travel === 'some' && p.travel === 'none') return 'travel';
    if (j.vehicle && p.vehicle === 'no') return 'vehicle';
    if (j.laptop && p.laptop === 'no') return 'laptop';
    return null;
  }

  function scoreJob(j, p, ctx) {
    let s = 50;
    const mySkills = lower(p.skills);
    const matched = j.skills.filter((k) => mySkills.includes(k.toLowerCase()));
    const unmatched = j.skills.filter((k) => !mySkills.includes(k.toLowerCase()));
    s += Math.min(25, matched.length * 7);
    if (p.companyTypes?.length) s += p.companyTypes.includes(j.companyType) ? 5 : -6;
    if (p.industries?.includes(j.industry)) s += 4;
    const pr = p.priorities || [];
    if (pr.includes('pay') && p.minCtc && j.ctcMax >= p.minCtc * 1.3) s += 6;
    if (pr.includes('remote')) s += j.mode === 'remote' ? 7 : j.mode === 'hybrid' ? 3 : -3;
    if (pr.includes('balance') && j.shift === 'day' && !j.sixDay && j.mode !== 'office') s += 4;
    if (pr.includes('security') && ['large', 'government'].includes(j.companyType)) s += 5;
    if (pr.includes('brand') && j.companyType === 'large') s += 4;
    if (pr.includes('growth') && j.companyType === 'startup') s += 3;
    if (p.currentCtc && j.ctcMax >= p.currentCtc * 1.2) s += 5;
    if (p.currentCity && j.city === p.currentCity) s += 4;
    if (p.stage === 'returning' && j.returner) s += 8;
    if (ctx.pastFamily && ctx.pastFamily === j.family && p.stage !== 'change') s += 3;
    if (j.postedDays <= 3) s += 3;
    s = Math.max(30, Math.min(98, s));

    const reasons = [];
    if (j.jobType === 'internship') reasons.push(p.minStipend ? `Stipend up to ₹${monthly(j.ctcMax).toLocaleString('en-IN')} a month, above your minimum` : 'Internship, which you picked');
    else if (p.currentCtc && j.ctcMin >= p.currentCtc * 1.2) reasons.push(`Pays at least 20% more than you earn now`);
    else if (p.minCtc && j.ctcMin >= p.minCtc) reasons.push(`All of the pay range is above your ${lpa(p.minCtc)} minimum`);
    else if (p.minCtc) reasons.push(`Pay goes up to ${lpa(j.ctcMax)}, above your minimum`);
    if (j.mode === 'remote') reasons.push('Remote, which you’re open to');
    else if (p.currentCity === j.city) reasons.push(`In ${j.city}, where you live`);
    else if ((p.cities || []).includes(j.city)) reasons.push(`In ${j.city}, one of your cities`);
    if (matched.length) reasons.push(`Uses ${matched.slice(0, 3).join(', ')}, which you know`);
    reasons.push(j.expMin === 0 ? `Open to freshers, up to ${yrs(j.expMax)}` : `Wants ${j.expMin} to ${j.expMax} years; you have ${ctx.expLabel}`);
    if (p.stage === 'returning' && j.returner) reasons.unshift('Has a programme for people returning after a break');
    if (p.companyTypes?.includes(j.companyType)) reasons.push(`${TYPE_LABEL[j.companyType]}, as you prefer`);

    const concerns = [];
    if (p.minCtc && j.jobType !== 'internship' && j.ctcMin < p.minCtc) concerns.push(`Starts under your ${lpa(p.minCtc)} minimum, so ask for the top of the range`);
    if (p.currentCtc && j.jobType !== 'internship' && j.ctcMax < p.currentCtc) concerns.push('Top of the range is below what you earn now');
    if (ctx.exp < j.expMin) concerns.push('Wants a little more experience than you have');
    unmatched.slice(0, 2).forEach((k) => concerns.push(`Asks for ${k}, which you didn’t list`));
    if (j.shift === 'rotational') concerns.push('Rotational shifts');
    if (j.shift === 'night') concerns.push('Night shifts');
    if (j.sixDay) concerns.push('Six-day week or weekend shifts');
    if (j.bond) concerns.push(`${yrs(j.bond)} service bond`);
    if (j.immediate && !quickJoiner(p)) concerns.push('Prefers people who can join quickly');
    if (j.mode !== 'remote' && !myCities(p).includes(j.city)) concerns.push(`You’d need to move to ${j.city}`);
    if (j.vehicle && p.vehicle !== 'yes') concerns.push('Needs your own two-wheeler and licence');
    if (j.laptop && p.laptop !== 'yes') concerns.push('Needs your own laptop and broadband');
    if (p.companyTypes?.length && !p.companyTypes.includes(j.companyType)) concerns.push(`${TYPE_LABEL[j.companyType]}, not a type you picked`);

    return { job: j, score: s, fit: s >= 80 ? 'Strong match' : s >= 65 ? 'Good match' : 'Possible match', reasons, concerns, matched, unmatched };
  }

  function familiesFor(p) {
    return [...new Set((p.roles || []).map(D.familyOf).filter(Boolean))];
  }

  function matchJobs(p) {
    const fams = familiesFor(p);
    const pool = D.JOBS.filter((j) => fams.includes(j.family));
    const ctx = {
      exp: EXP_YEARS[p.stage === 'fresher' ? 'fresher' : p.exp] ?? 0,
      expLabel: EXP_LABEL[p.stage === 'fresher' ? 'fresher' : p.exp] || 'no experience yet',
      pct: p.score && p.scoreType !== 'skip' ? (p.scoreType === 'cgpa' ? Number(p.score) * 9.5 : Number(p.score)) : 0,
      pastFamily: D.familyOf(p.currentTitle || p.lastTitle || ''),
    };
    const skipped = {};
    const matches = [];
    pool.forEach((j) => {
      const why = whySkipped(j, p, ctx);
      if (why) skipped[why] = (skipped[why] || 0) + 1;
      else matches.push(scoreJob(j, p, ctx));
    });
    matches.sort((a, b) => b.score - a.score || a.job.postedDays - b.job.postedDays);
    return {
      scanned: pool.length, catalog: D.JOBS.length, families: fams, matches,
      skipped: Object.entries(skipped).sort((a, b) => b[1] - a[1]).map(([key, count]) => ({ key, count, label: SKIP_LABELS[key] })),
    };
  }

  async function findJobs() {
    await wait(900);
    if (fail === 'jobs') throw new Error('match_failed');
    const p = getProfile();
    if (!p) throw new Error('no_profile');
    return matchJobs(p);
  }

  // ---------- Your decisions on each job ----------
  const getJobStates = () => getUser()?.jobs || {};
  function setJobState(jobId, state, reason) {
    const jobs = { ...getJobStates() };
    if (state) jobs[jobId] = { state, reason: reason || null, at: Date.now() }; else delete jobs[jobId];
    updateUser({ jobs });
  }

  // ---------- Applications ----------
  const USER_STATUSES = ['replied', 'hr_call', 'interview', 'offer', 'rejected'];
  // Steps our team takes. PROTOTYPE: faked on a timer so the timeline can be seen in a demo.
  function teamSteps(app) {
    const steps = [{ status: 'queued', at: app.createdAt, team: true }];
    const now = Date.now();
    if (now - app.createdAt >= 30000) steps.push({ status: 'checked', at: app.createdAt + 30000, team: true });
    if (now - app.createdAt >= 90000) steps.push({ status: 'sent', at: app.createdAt + 90000, team: true });
    return steps;
  }
  function getApplications() {
    return (getUser()?.apps || []).map((a) => {
      const userEvents = a.events.filter((e) => USER_STATUSES.includes(e.status));
      const steps = [...teamSteps(a), ...userEvents];
      return { ...a, steps, userEvents, status: steps[steps.length - 1].status, job: D.JOBS.find((j) => j.id === a.jobId) };
    }).filter((a) => a.job).sort((a, b) => b.createdAt - a.createdAt);
  }
  async function createApplication(jobId, by) {
    await wait(400);
    const apps = [...(getUser()?.apps || [])];
    if (apps.some((a) => a.jobId === jobId)) return { ok: true };
    apps.push({ id: `app-${Date.now()}-${jobId}`, jobId, by, createdAt: Date.now(), events: [] });
    updateUser({ apps });
    return { ok: true };
  }
  async function cancelApplication(jobId) {
    await wait(200);
    updateUser({ apps: (getUser()?.apps || []).filter((a) => a.jobId !== jobId) });
    return { ok: true };
  }
  async function logAppEvent(appId, status) {
    await wait(250);
    updateUser({ apps: (getUser()?.apps || []).map((a) => (a.id === appId ? { ...a, events: [...a.events, { status, at: Date.now() }] } : a)) });
    return { ok: true };
  }
  async function undoAppEvent(appId) {
    await wait(200);
    updateUser({ apps: (getUser()?.apps || []).map((a) => (a.id === appId ? { ...a, events: a.events.slice(0, -1) } : a)) });
    return { ok: true };
  }

  // ---------- Plans ----------
  const getPlan = () => getUser()?.plan || 'free';
  const setPlan = (plan) => updateUser({ plan });             // PROTOTYPE switcher only
  const joinWaitlist = async (plan) => { await wait(300); updateUser({ waitlist: plan }); return { ok: true }; };

  // ---------- Resume check (keyword match for the first target role) ----------
  function resumeCheck(p) {
    const fam = familiesFor(p)[0];
    // Until resume parsing exists, this compares the skills you listed, not the resume file.
    const kw = fam ? D.FAMILIES[fam].skills.slice(0, 6) : ['Results with numbers', 'Tools you used', 'Team size', 'Industry terms', 'Certifications'];
    const mine = lower(p.skills);
    const present = kw.filter((k) => mine.includes(k.toLowerCase()));
    const missing = kw.filter((k) => !mine.includes(k.toLowerCase()));
    const role = (p.roles || [])[0] || 'your target';
    const fixes = [
      p.resumeName
        ? { title: 'Turn duties into results', body: 'Say what changed and by how much. “Raised sign-ups by 30%” beats “Worked on the sign-up page”.' }
        : { title: 'Upload a resume', body: 'Most companies need one to apply. Add it below and we’ll tailor it for each job.' },
      missing.length
        ? { title: `Show the skills ${role} jobs ask for`, body: 'If you have these, add them to your profile and resume:', chips: missing }
        : { title: 'Your skills match well', body: `You listed every skill most ${role} jobs ask for. Now prove each one with a result.` },
      p.stage === 'fresher'
        ? { title: 'Put projects above education', body: 'Lead with 2 projects and what they achieved.' }
        : p.stage === 'change'
          ? { title: 'Link your past work to the new field', body: 'Start with a 2-line summary that connects what you did to this role.' }
          : { title: 'Lead with your latest results', body: 'Open with what you achieved in your last role, not what you were responsible for.' },
    ];
    return { role, present, missing, total: kw.length, fixes };
  }

  window.J = {
    IS_PROTOTYPE, PROTOTYPE_CODE, SKIP_LABELS, EXP_LABEL,
    normalisePhone, formatPhone,
    sendOtp, verifyOtp, recentOtp, setName, getSession, getUser, logout, deleteAccount,
    getAnswers, saveAnswers, clearAnswerDraft, getAnswerDraft, companyMatches, saveProfile, getProfile, patchProfile, uploadResume, familiesFor,
    findJobs, matchJobs, getJobStates, setJobState,
    getApplications, createApplication, cancelApplication, logAppEvent, undoAppEvent,
    getPlan, setPlan, joinWaitlist, resumeCheck,
  };

  // Prototype notice so nobody mistakes the mock for the real thing.
  if (IS_PROTOTYPE) {
    document.addEventListener('DOMContentLoaded', () => {
      const bar = document.createElement('div');
      bar.className = 'proto';
      bar.id = 'protoBar';
      bar.innerHTML = `<p>Prototype: use any Indian mobile number and code ${PROTOTYPE_CODE}. Jobs and companies are sample data.</p>`;
      document.body.prepend(bar);
    });
  }
})();
