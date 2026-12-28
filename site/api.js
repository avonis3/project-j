// J. client API.
// PROTOTYPE: every function here is a mock. The "server" is localStorage on this device.
// Replace each body with a real fetch() call and keep the names, return shapes and error codes.
//   sendOtp   -> { ok, resendAfter } or { ok:false, error:'rate_limited' | 'network' }
//   verifyOtp -> { ok, session, isNew, needsName } or { ok:false, error:'wrong_code' | 'expired' | 'too_many' | 'network' }
// Test error states with ?fail=otp, ?fail=jobs or ?fail=upload.
(function () {
  const IS_PROTOTYPE = true;          // false once wired to the backend
  const PROTOTYPE_CODE = '123456';
  const KEYS = { users: 'j3.users', session: 'j3.session', answers: 'j3.answers', otp: 'j3.otp' };
  const fail = new URLSearchParams(location.search).get('fail');
  const D = window.JOBS_DATA;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const read = (store, key, fallback) => { try { return JSON.parse(store.getItem(key)) ?? fallback; } catch { return fallback; } };
  const write = (store, key, value) => store.setItem(key, JSON.stringify(value));

  function normalisePhone(raw) {
    const d = String(raw || '').replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
    return /^[6-9]\d{9}$/.test(d) ? d : null;
  }
  const formatPhone = (d) => `+91\u00A0${d.slice(0, 5)}\u00A0${d.slice(5)}`;

  // ---------- Users ----------
  const users = () => read(localStorage, KEYS.users, {});
  const getSession = () => read(localStorage, KEYS.session, null);
  const getUser = () => { const s = getSession(); return s ? users()[s.phone] || null : null; };
  function updateUser(patch) {
    const s = getSession();
    if (!s) return null;
    const all = users();
    all[s.phone] = { ...all[s.phone], ...patch };
    write(localStorage, KEYS.users, all);
    return all[s.phone];
  }

  // ---------- Auth: phone + SMS code only ----------
  async function sendOtp(phone) {
    await wait(600);
    if (fail === 'otp') return { ok: false, error: 'network' };
    write(sessionStorage, KEYS.otp, { phone, at: Date.now() });
    return { ok: true, resendAfter: 30 };
  }
  async function verifyOtp(phone, code) {
    await wait(600);
    if (!/^\d{6}$/.test(code) || code === '000000') return { ok: false, error: 'wrong_code' };
    const all = users();
    const isNew = !all[phone];
    if (isNew) { all[phone] = { phone, createdAt: Date.now(), plan: 'free', jobs: {}, apps: [] }; write(localStorage, KEYS.users, all); }
    const session = { phone, signedInAt: Date.now() };
    write(localStorage, KEYS.session, session);
    sessionStorage.removeItem(KEYS.otp);
    return { ok: true, session, isNew, needsName: !all[phone].name };
  }
  const recentOtp = () => { const o = read(sessionStorage, KEYS.otp, null); return o && Date.now() - o.at < 600000 ? o : null; };
  async function setName(name) { await wait(250); updateUser({ name: name.trim() }); return { ok: true }; }
  // Log out also clears answers on this device: family phones are often shared.
  function logout() { localStorage.removeItem(KEYS.session); localStorage.removeItem(KEYS.answers); localStorage.removeItem('j3.parked'); sessionStorage.clear(); }
  async function deleteAccount() {
    await wait(400);
    const s = getSession();
    if (s) { const all = users(); delete all[s.phone]; write(localStorage, KEYS.users, all); }
    logout();
    return { ok: true };
  }

  // ---------- Answers: on this device before sign-up, on the account after ----------
  const getDraft = () => read(localStorage, KEYS.answers, {});
  const saveDraft = (patch) => write(localStorage, KEYS.answers, { ...getDraft(), ...patch });
  const setDraft = (answers) => write(localStorage, KEYS.answers, answers);
  const clearDraft = () => localStorage.removeItem(KEYS.answers);
  const getProfile = () => getUser()?.profile || null;
  async function saveProfile(profile) { await wait(300); updateUser({ profile, profileAt: Date.now() }); clearDraft(); return { ok: true }; }
  async function patchProfile(patch) { await wait(150); updateUser({ profile: { ...(getProfile() || {}), ...patch } }); return { ok: true }; }
  async function uploadResume(file) { await wait(500); if (fail === 'upload') throw new Error('upload_failed'); return { ok: true, fileId: `mock-${Date.now()}`, fileName: file.name }; }

  // ---------- Jobs ----------
  async function findJobs() { await wait(500); if (fail === 'jobs') throw new Error('jobs_failed'); return { board: M.board(getProfile()), ranked: M.ranked(getProfile()) }; }
  const getJobStates = () => getUser()?.jobs || {};
  function setJobState(id, state, reason) {
    const jobs = { ...getJobStates() };
    if (state) jobs[id] = { state, reason: reason || null, at: Date.now() }; else delete jobs[id];
    updateUser({ jobs });
  }

  // Free plan: the same few jobs for 7 days, then new ones. A job you applied to or skipped still counts.
  function weekJobs(ranked, size) {
    const w = getUser()?.week, live = w && Date.now() - w.at < 7 * 864e5, states = getJobStates();
    const kept = live ? w.ids.filter((id) => states[id] || ranked.some((m) => m.job.id === id)) : [];
    const ids = [...kept, ...ranked.map((m) => m.job.id).filter((id) => !kept.includes(id) && !states[id])].slice(0, size);
    updateUser({ week: { at: live ? w.at : Date.now(), ids } });
    return ids;
  }

  // ---------- Applications ----------
  const LOGGED = ['replied', 'hr_call', 'interview', 'offer', 'rejected'];
  // PROTOTYPE: our team's steps are faked on a timer so the timeline can be shown in a demo.
  function steps(app) {
    if (app.by === 'self') return [{ status: 'self', at: app.createdAt }];
    const age = Date.now() - app.createdAt;
    const s = [{ status: 'queued', at: app.createdAt }];
    if (age > 30000) s.push({ status: 'checked', at: app.createdAt + 30000 });
    if (age > 75000) s.push({ status: 'sent', at: app.createdAt + 75000 });
    return s;
  }
  const getApplications = () => (getUser()?.apps || []).map((a) => {
    const all = [...steps(a), ...a.events];
    return { ...a, steps: all, status: all[all.length - 1].status, job: D.JOBS.find((j) => j.id === a.jobId) };
  }).filter((a) => a.job).sort((a, b) => b.createdAt - a.createdAt);
  async function createApplication(jobId, by) {
    await wait(300);
    const apps = [...(getUser()?.apps || [])];
    if (!apps.some((a) => a.jobId === jobId)) apps.push({ id: `a${Date.now()}-${jobId}`, jobId, by, createdAt: Date.now(), events: [] });
    updateUser({ apps });
    setJobState(jobId, 'applied');
    return { ok: true };
  }
  async function cancelApplication(jobId) { await wait(100); updateUser({ apps: (getUser()?.apps || []).filter((a) => a.jobId !== jobId) }); setJobState(jobId, null); return { ok: true }; }
  async function logEvent(appId, status) { if (!LOGGED.includes(status)) return { ok: false }; await wait(150); updateUser({ apps: getUser().apps.map((a) => (a.id === appId ? { ...a, events: [...a.events, { status, at: Date.now() }] } : a)) }); return { ok: true }; }
  async function undoEvent(appId) { await wait(100); updateUser({ apps: getUser().apps.map((a) => (a.id === appId ? { ...a, events: a.events.slice(0, -1) } : a)) }); return { ok: true }; }

  // ---------- Plans ----------
  const getPlan = () => getUser()?.plan || 'free';
  const setPlan = (plan) => updateUser({ plan });       // PROTOTYPE: no payment step yet
  const setPaused = (paused) => updateUser({ paused });
  const setNoCall = (at) => updateUser({ noCall: at });
  const setEmail = (patch) => updateUser(patch);        // { email, mail }: where the weekly jobs go. Never used to log in.
  // Autopilot needs no yes from you: once a day it takes the best jobs left and sends them for checking.
  // PROTOTYPE: this runs in the browser. The live one runs on our side, whether the site is open or not.
  function runAutopilot(ranked, size = 3) {
    const u = getUser(), day = new Date().toDateString();
    if (u.plan !== 'autopilot' || u.paused || !M.canSend(u.profile || {}) || u.autoDay === day) return [];
    const ids = ranked.map((m) => m.job.id).filter((id) => !(u.jobs || {})[id]).slice(0, size), at = Date.now();
    updateUser({ autoDay: day, apps: [...(u.apps || []), ...ids.map((jobId, i) => ({ id: `a${at}-${jobId}`, jobId, by: 'autopilot', createdAt: at - i * 9000, events: [] }))], jobs: { ...u.jobs, ...Object.fromEntries(ids.map((id) => [id, { state: 'applied', reason: null, at }])) } });
    return ids;
  }

  window.J = {
    IS_PROTOTYPE, PROTOTYPE_CODE, normalisePhone, formatPhone,
    sendOtp, verifyOtp, recentOtp, setName, getSession, getUser, logout, deleteAccount,
    getDraft, saveDraft, setDraft, clearDraft, getProfile, saveProfile, patchProfile, uploadResume,
    findJobs, getJobStates, setJobState, weekJobs, getApplications, createApplication, cancelApplication, logEvent, undoEvent,
    getPlan, setPlan, setPaused, setNoCall, setEmail, runAutopilot,
  };

  if (IS_PROTOTYPE) document.addEventListener('DOMContentLoaded', () => {
    const bar = document.createElement('div');
    bar.className = 'proto'; bar.id = 'protoBar';
    bar.innerHTML = '<p>Demo with sample jobs. To log in, type any mobile number and any 6 digits.</p>';
    document.body.prepend(bar);
  });
})();
