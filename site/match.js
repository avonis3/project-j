// J. matching engine. Pure functions, no DOM, no storage.
// The idea: every job has rules. blocks(job, person) returns every rule the person misses.
// Unanswered questions never block anything, so the same engine powers the live board on the
// landing page, the questionnaire, the diagnosis and the dashboard.
(function () {
  const D = window.JOBS_DATA;
  const YEAR = new Date().getFullYear();
  const YEARS = { lt1: 0.5, '1-2': 1.5, '3-5': 4, '6-8': 7, '9-12': 10.5, '13+': 14 };
  const YEARS_LABEL = { lt1: 'under a year', '1-2': '1 to 2 years', '3-5': '3 to 5 years', '6-8': '6 to 8 years', '9-12': '9 to 12 years', '13+': '13+ years' };
  const SHIFT = { day: 0, rotational: 1, night: 2 };
  const ENGLISH = { basic: 0, conversational: 1, fluent: 2 };
  const QUAL = { '10th': -2, iti: -1, nodegree: 0, '12th': 0, diploma: 1, bachelors: 2, masters: 3, phd: 4 };
  const NOTICE_LABEL = { immediate: 'right away', 15: 'in 15 days', 30: 'in 1 month', 60: 'in 2 months', 90: 'in 3 months' };
  const JOIN_LABEL = { now: 'right away', '1m': 'within a month', later: 'in more than a month' };
  const TYPE = { startup: 'Startup', midsize: 'Mid-size company', large: 'Large company', government: 'Government or PSU' };

  const rupees = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;
  const monthly = (lakh) => (lakh * 100000) / 12;
  const newToWork = (p) => p.stage === 'student' || p.stage === 'fresher';
  const joinLabel = (p) => (p.stage === 'working' ? NOTICE_LABEL[p.notice] : JOIN_LABEL[p.joinBy]);
  const slow = (p) => (p.stage === 'working' ? ['60', '90'].includes(p.notice) : p.joinBy === 'later');
  const round500 = (n) => Math.round(n / 500) * 500;
  const payText = (j) => (j.jobType === 'internship' ? `${rupees(round500(monthly(j.ctcMin)))} to ${rupees(round500(monthly(j.ctcMax)))} a month` : `₹${j.ctcMin} to ${j.ctcMax} LPA`);
  const expText = (j) => (j.expMin === 0 ? `0 to ${j.expMax} ${j.expMax === 1 ? 'year' : 'years'}` : `${j.expMin} to ${j.expMax} years`);

  // Years that count for THIS kind of work. Seven years in support is not seven years in data.
  function relevantYears(p) {
    if (newToWork(p)) return 0;
    const total = YEARS[p.exp];
    if (total == null) return null;
    return { none: 0, course: 0.25, half: total / 2 }[p.relExp] ?? total;
  }

  const SUFFIX = /\b(pvt|private|ltd|limited|india|llp|inc|co|company|corp|corporation)\b/g;
  const norm = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(SUFFIX, ' ').replace(/\s+/g, ' ').trim();
  // Short forms people type for their employer. PROTOTYPE: the real list comes with the company data.
  const ALIAS = { tcs: 'tata consultancy services', hcl: 'hcl technologies', ey: 'ernst young', hp: 'hewlett packard', lti: 'ltimindtree', 'l t': 'larsen toubro', sbi: 'state bank' };
  const companyName = (name) => (ALIAS[norm(name)] ? ALIAS[norm(name)].replace(/\b\w/g, (c) => c.toUpperCase()) : name);
  const sameCompany = (company, name) => { const c = ` ${norm(company)} `, n = norm(name); return n.length >= 2 && (c.includes(` ${n} `) || (ALIAS[n] && c.includes(` ${ALIAS[n]} `))); };

  // ---------- What each rule means, in the words a job seeker would use ----------
  // phrase completes "12 jobs …". kind: can you change it now, does it take work, or is it fixed.
  const RULES = {
    type:     { name: 'Job type', phrase: () => 'are a different job type', kind: 'choice' },
    finish:   { name: 'Finishing college', phrase: () => 'need someone who has finished studying', kind: 'fixed' },
    expLow:   { name: 'Experience', phrase: () => 'want more experience in this work', kind: 'work' },
    expHigh:  { name: 'Experience', phrase: () => 'want someone more junior', kind: 'fixed' },
    pay:      { name: 'Pay', phrase: (p) => `pay under your minimum${p.minCtc ? ` of ₹${p.minCtc} LPA` : ''}`, kind: 'choice' },
    mode:     { name: 'Office or remote', phrase: () => 'don’t offer the setup you want', kind: 'choice' },
    city:     { name: 'City', phrase: () => 'are in cities you didn’t pick', kind: 'choice' },
    notice:   { name: 'Joining date', phrase: () => 'need someone within 30 days', kind: 'work' },
    edu:      { name: 'Education', phrase: () => 'ask for education you don’t have', kind: 'fixed' },
    score:    { name: '60% rule', phrase: () => 'ask for 60% or more', kind: 'fixed' },
    backlogs: { name: 'Backlogs', phrase: () => 'don’t allow active backlogs', kind: 'work' },
    batch:    { name: 'Pass-out year', phrase: () => 'only take other pass-out years', kind: 'fixed' },
    language: { name: 'Local language', phrase: () => 'need a language you don’t speak', kind: 'work' },
    english:  { name: 'Spoken English', phrase: () => 'need stronger spoken English', kind: 'work' },
    shift:    { name: 'Shifts', phrase: () => 'run shifts you said no to', kind: 'choice' },
    sixDay:   { name: 'Six-day week', phrase: () => 'run six-day weeks', kind: 'choice' },
    travel:   { name: 'Travel', phrase: () => 'need more travel than you want', kind: 'choice' },
    vehicle:  { name: 'Two-wheeler', phrase: () => 'need your own two-wheeler and licence', kind: 'work' },
    laptop:   { name: 'Laptop', phrase: () => 'need your own laptop and broadband', kind: 'work' },
    bond:     { name: 'Bond', phrase: () => 'ask you to sign a bond', kind: 'choice' },
    company:  { name: 'Your company', phrase: () => 'are at companies you asked us to avoid', kind: 'choice' },
  };

  // Someone who typed their own course still counts as tech or commerce when the words say so.
  // The live product should read these with AI. This is a stand-in.
  const TECH = /engineer|\b[bm]\.?\s?tech\b|\bb\.?e\b|comput|software|electr|mechan|\b[bm]ca\b|\bit\b|information tech|data sci/i, COMMERCE = /commerce|account|financ|business|\b[bm]ba\b|\b[bm]\.?\s?com\b|\bca\b|chartered/i;
  function studied(p) {
    if (!p.fields && !p.qualificationOther) return null;
    const t = `${(p.fields || []).includes('other') ? p.fieldsOther || '' : ''} ${p.qualification === 'other' ? p.qualificationOther || '' : ''}`;
    return [...(p.fields || []), ...(TECH.test(t) ? ['tech'] : []), ...(COMMERCE.test(t) ? ['commerce'] : [])];
  }
  function blocks(j, p) {
    const b = [];
    const intern = j.jobType === 'internship';
    const y = relevantYears(p);
    if (p.jobTypes?.length && !p.jobTypes.includes(j.jobType)) b.push('type');
    if (p.stage === 'student' && !intern && (Number(p.gradYear) > YEAR + 1 || (j.immediate && Number(p.gradYear) > YEAR))) b.push('finish');
    if (y != null) { if (y < j.expMin - 0.5) b.push('expLow'); else if (y > j.expMax + 2) b.push('expHigh'); }
    if (intern) { if (p.minStipend && monthly(j.ctcMax) < p.minStipend) b.push('pay'); } else if (p.minCtc && j.ctcMax < p.minCtc) b.push('pay');
    if (p.modes?.length && !p.modes.includes(j.mode)) b.push('mode');
    if (j.mode !== 'remote' && p.cities?.length && !p.cities.includes('anywhere') && !p.cities.includes(j.city)) b.push('city');
    if (j.immediate && slow(p)) b.push('notice');
    if (p.qualification && p.qualification !== 'other') {   // a course we can't place is asked about, never ruled out
      const q = QUAL[p.qualification];
      const f = studied(p);
      if ((j.edu === '12th' && q < 0) || (j.edu === 'any' && q < 2) || (j.edu === 'masters' && q < 3)
        || (j.edu === 'tech' && (q < 1 || (f && !f.includes('tech'))))
        || (j.edu === 'commerce' && (q < 2 || (f && !f.includes('commerce'))))) b.push('edu');
    }
    if (j.cutoff && p.score60 === 'no') b.push('score');
    if (j.noBacklogs && p.backlogs === 'yes') b.push('backlogs');
    if (j.batch && !intern && p.gradYear && !j.batch.includes(Number(p.gradYear))) b.push('batch');
    if (j.language && p.languages && !p.languages.includes(j.language)) b.push('language');
    if (j.englishMin && p.english && ENGLISH[p.english] < ENGLISH[j.englishMin]) b.push('english');
    if (p.shift && SHIFT[j.shift] > SHIFT[p.shift]) b.push('shift');
    if (j.sixDay && p.sixDay === 'no') b.push('sixDay');
    if ((j.travel === 'field' && p.travel && p.travel !== 'field') || (j.travel === 'some' && p.travel === 'none')) b.push('travel');
    if (j.vehicle && p.vehicle === 'no') b.push('vehicle');
    if (j.laptop && p.laptop === 'no') b.push('laptop');
    if (p.bond && j.bond > Number(p.bond)) b.push('bond');
    if ([p.currentCompany, ...(p.avoid || [])].filter(Boolean).some((n) => sameCompany(j.company, n))) b.push('company');
    return b;
  }

  // ---------- The board: which jobs are open to this person ----------
  const familiesFor = (p) => [...new Set((p.roles || []).map(D.familyOf).filter(Boolean))];
  function board(p) {
    const fams = familiesFor(p);
    // Only the kinds of job they want go on the board. An intern isn't measured against senior roles.
    const types = p.jobTypes?.length ? p.jobTypes : null;
    const pool = D.JOBS.filter((j) => fams.includes(j.family) && (!types || types.includes(j.jobType)));
    if (types) pool.sort((a, b) => types.indexOf(a.jobType) - types.indexOf(b.jobType));
    const why = new Map(pool.map((j) => [j.id, blocks(j, p)]));
    const open = pool.filter((j) => !why.get(j.id).length);
    const near = pool.filter((j) => why.get(j.id).length === 1);
    const counts = {};
    pool.forEach((j) => why.get(j.id).forEach((k) => { counts[k] = (counts[k] || 0) + 1; }));
    const nearBy = {};
    near.forEach((j) => { const k = why.get(j.id)[0]; nearBy[k] = (nearBy[k] || 0) + 1; });
    const reasons = Object.entries(counts).map(([key, count]) => ({ key, count, near: nearBy[key] || 0, ...RULES[key], phrase: RULES[key].phrase(p) })).sort((a, b) => b.count - a.count);
    return { pool, open, near, why, reasons, total: pool.length };
  }

  // ---------- Skills ----------
  const low = (a) => (a || []).map((x) => x.toLowerCase());
  const skillsHit = (j, p) => j.skills.filter((s) => low(p.skills).includes(s.toLowerCase()));
  const skillsMiss = (j, p) => j.skills.filter((s) => !low(p.skills).includes(s.toLowerCase()));
  function skillDemand(jobs) {
    const c = {};
    jobs.forEach((j) => j.skills.forEach((s) => { c[s] = (c[s] || 0) + 1; }));
    return Object.entries(c).sort((a, b) => b[1] - a[1]).map(([skill, count]) => ({ skill, count }));
  }

  // ---------- Ranking open jobs ----------
  function rank(j, p) {
    let s = 50 + Math.min(28, skillsHit(j, p).length * 7);
    const pr = p.priorities || [];
    if (pr.includes('pay') && p.minCtc && j.ctcMax >= p.minCtc * 1.3) s += 8;
    if (p.currentCtc && j.ctcMin >= p.currentCtc * 1.2) s += 6;
    if (pr.includes('remote')) s += j.mode === 'remote' ? 8 : j.mode === 'hybrid' ? 3 : 0;
    if (pr.includes('balance') && j.shift === 'day' && !j.sixDay) s += 5;
    if (pr.includes('security') && ['large', 'government'].includes(j.companyType)) s += 6;
    if (pr.includes('growth') && j.companyType === 'startup') s += 4;
    if (p.companyTypes?.length) s += p.companyTypes.includes(j.companyType) ? 6 : -4;
    if (['1y', '2y'].includes(p.gap) && j.returner) s += 8;
    if (j.postedDays <= 3) s += 4;
    return Math.min(99, s);
  }
  const ranked = (p) => board(p).open.map((job) => ({ job, score: rank(job, p), hit: skillsHit(job, p), miss: skillsMiss(job, p) })).sort((a, b) => b.score - a.score || a.job.postedDays - b.job.postedDays);
  // The label is about skills only. Preferences change the order, not the label.

  // ---------- "They want / You have", rule by rule ----------
  function ruleTable(j, p) {
    const b = blocks(j, p);
    const rows = [];
    // no = you miss it, ask = we don't know yet (never shown as a pass), ok = you pass
    const add = (keys, name, want, you, free) => rows.push({ name, want, you: you || (free ? 'Any answer is fine' : 'Not answered'), state: keys.some((k) => b.includes(k)) ? 'no' : (!you && !free) || you === 'Not sure yet' ? 'ask' : 'ok' });
    const y = relevantYears(p);
    add(['expLow', 'expHigh', 'finish'], 'Experience', expText(j), y == null ? null : y === 0 ? (p.stage === 'student' ? 'Still studying' : 'New to this work') : p.relExp && p.relExp !== 'all' ? `About ${y < 1 ? 'a few months' : `${y} years`} in this work` : YEARS_LABEL[p.exp]);
    const setup = { office: 'In office', hybrid: 'Hybrid', remote: 'Remote' };
    add(['mode', 'city'], 'Place', j.mode === 'remote' ? 'Remote' : `${setup[j.mode]}, ${j.city}`, !p.modes ? null : b.includes('mode') ? `${{ office: 'Office', hybrid: 'Hybrid', remote: 'Remote' }[j.mode]} not OK` : j.mode === 'remote' ? 'Remote is OK' : b.includes('city') ? `${j.city} not on your list` : `${j.city} is OK`);
    add(['pay'], 'Pay', payText(j), j.jobType === 'internship' ? (p.minStipend ? `${rupees(p.minStipend)} a month or more` : p.minStipend === 0 ? 'Any stipend is OK' : null) : (p.minCtc ? `₹${p.minCtc} LPA or more` : null));
    add(['notice', ...(j.immediate ? ['finish'] : [])], 'Joining', j.immediate ? 'Within 30 days' : 'Flexible', p.stage === 'student' && p.gradYear ? `Finishes in ${p.gradYear}` : joinLabel(p) ? `Can join ${joinLabel(p)}` : null, !j.immediate);
    const eduWant = { '10th': '10th pass or above', '12th': '12th pass or above', any: 'Any graduate', tech: 'Engineering or computer degree', commerce: 'Commerce or business degree', masters: 'Master’s degree' }[j.edu];
    add(['edu'], 'Education', eduWant, { '10th': '10th or below', iti: 'ITI', '12th': '12th pass', nodegree: 'No degree', diploma: 'Diploma', bachelors: 'Bachelor’s', masters: 'Master’s', phd: 'PhD', other: p.qualificationOther }[p.qualification]);
    if (rows.at(-1).state === 'ok' && j.edu !== '10th' && (p.qualification === 'other' || p.qualification === 'nodegree')) rows.at(-1).state = 'ask';
    if (j.cutoff) add(['score'], 'Score', '60% or more throughout', { yes: '60% or more', no: 'Under 60% somewhere', unsure: 'Not sure yet' }[p.score60]);
    if (j.noBacklogs) add(['backlogs'], 'Backlogs', 'None', { no: 'None', yes: 'Active' }[p.backlogs] || (p.exp ? 'Finished studying' : null));
    if (j.batch && j.jobType !== 'internship') add(['batch'], 'Pass-out year', j.batch.join(', '), p.gradYear);
    if (j.language) add(['language'], 'Language', j.language, p.languages ? (p.languages.join(', ') || 'None of the ones asked') : null);
    if (j.englishMin) add(['english'], 'Spoken English', { basic: 'Basic', conversational: 'Good', fluent: 'Fluent' }[j.englishMin], { basic: 'Basic', conversational: 'Good', fluent: 'Fluent' }[p.english]);
    if (j.shift !== 'day' || p.shift) add(['shift'], 'Shifts', { day: 'Day', rotational: 'Rotational', night: 'Night' }[j.shift], { day: 'Day only', rotational: 'Rotational is OK', night: 'Any shift' }[p.shift]);
    if (j.sixDay) add(['sixDay'], 'Week', 'Six days or weekends', { yes: 'OK', no: 'Not OK' }[p.sixDay]);
    if (j.travel !== 'none') add(['travel'], 'Travel', j.travel === 'field' ? 'Field work' : 'Some travel', { none: 'No travel', some: 'Some is OK', field: 'Field work is OK' }[p.travel]);
    if (j.vehicle) add(['vehicle'], 'Two-wheeler', 'Needed, with licence', { yes: 'Yes', no: 'No' }[p.vehicle]);
    if (j.laptop) add(['laptop'], 'Laptop', 'Your own, with broadband', { yes: 'Yes', no: 'No' }[p.laptop]);
    if (j.bond) add(['bond'], 'Bond', `${j.bond} ${j.bond === 1 ? 'year' : 'years'}`, { 0: 'No bond', 1: 'Up to 1 year', 2: 'Up to 2 years' }[p.bond]);
    if (b.includes('type')) add(['type'], 'Job type', { fulltime: 'Full-time', internship: 'Internship', contract: 'Contract' }[j.jobType], 'Not one you picked');
    return rows;
  }

  // ---------- What reopens jobs: re-run the board with one answer changed ----------
  function unlocks(p) {
    const now = board(p);
    const openNow = new Set(now.open.map((j) => j.id));
    const has = (k) => now.reasons.some((r) => r.key === k);
    const tries = [];
    const add = (id, title, patch, note, kind = 'choice') => tries.push({ id, title, patch, note, kind });
    if (has('notice')) p.stage === 'working'
      ? add('notice', 'Get your notice down to 30 days', { notice: '30' }, 'Ask HR about an early release or buying out the rest.', 'work')
      : add('notice', 'Be ready to join within a month', { joinBy: '1m' }, 'Many teams fill a seat with whoever can start first.');
    if (has('city')) {
      D.CITIES.filter((c) => !(p.cities || []).includes(c)).map((c) => ({ c, n: board({ ...p, cities: [...p.cities, c] }).open.length })).sort((a, b) => b.n - a.n).slice(0, 2)
        .forEach(({ c }) => add(`city-${c}`, `Add ${c}`, { cities: [...p.cities, c] }, 'Only if you’d really move or travel there.'));
    }
    if (has('mode')) ['remote', 'hybrid', 'office'].filter((m) => !p.modes.includes(m)).forEach((m) => add(`mode-${m}`, `Say yes to ${{ remote: 'remote', hybrid: 'hybrid', office: 'office' }[m]} jobs`, { modes: [...p.modes, m] }, 'Your call. Keep it off if it won’t work for you.'));
    if (has('shift')) add('shift', p.shift === 'day' ? 'Say yes to rotational shifts' : 'Say yes to night shifts', { shift: p.shift === 'day' ? 'rotational' : 'night' }, 'Check cab and allowance before you agree.');
    if (has('sixDay')) add('sixDay', 'Accept six-day weeks', { sixDay: 'yes' }, 'Ask if alternate Saturdays are off.');
    if (has('bond') && p.bond !== '2') add('bond', `Accept a bond of up to ${Number(p.bond) + 1} ${p.bond === '0' ? 'year' : 'years'}`, { bond: String(Number(p.bond) + 1) }, 'Read the exit fee before you sign.');
    if (has('english')) add('english', 'Improve your spoken English', { english: p.english === 'basic' ? 'conversational' : 'fluent' }, 'Practise the HR call out loud for 15 minutes a day.', 'work');
    if (has('backlogs')) add('backlogs', 'Clear your backlogs', { backlogs: 'no' }, 'These jobs reopen the day your result changes.', 'work');
    if (has('laptop')) add('laptop', 'Get a laptop and broadband', { laptop: 'yes' }, 'Some companies lend one. Ask before you buy.', 'work');
    if (has('vehicle')) add('vehicle', 'Get a two-wheeler and a licence', { vehicle: 'yes' }, 'Ask first if a rented one is OK.', 'work');
    if (p.jobTypes?.length) ['fulltime', 'contract', 'internship'].filter((t) => !p.jobTypes.includes(t) && (t !== 'internship' || newToWork(p))).forEach((t) => add(`type-${t}`, `Look at ${{ fulltime: 'full-time jobs', contract: 'contract jobs', internship: 'internships' }[t]} too`, { jobTypes: [...p.jobTypes, t] }, t === 'contract' ? 'Contracts can turn permanent. Ask how often they do.' : t === 'internship' ? 'A way in when full-time jobs want experience.' : ''));
    if (has('pay') && p.minCtc) {
      const lower = [0.85, 0.7].map((f) => Math.max(1, Math.round(p.minCtc * f * 2) / 2)).find((c) => c < p.minCtc && board({ ...p, minCtc: c }).open.length > now.open.length);
      if (lower) add('pay', `Look at jobs from ₹${lower} LPA`, { minCtc: lower }, p.currentCtc && lower < p.currentCtc ? 'This is less than you earn now.' : 'Only if the role is worth it to you.');
    }
    // Easy choices first. Less pay comes after them, and a bond is always the last thing we suggest.
    const late = (t) => (t.id === 'bond' ? 2 : t.id === 'pay' ? 1 : 0);
    const all = tries.map((t) => {
      const next = board({ ...p, ...t.patch }).open.filter((j) => !openNow.has(j.id));
      return { ...t, gain: next.length, ids: next.map((j) => j.id) };
    }).filter((t) => t.gain > 0).sort((a, b) => late(a) - late(b) || b.gain - a.gain);
    return [...all.filter((t) => t.kind === 'choice').slice(0, 4), ...all.filter((t) => t.kind === 'work').slice(0, 2)];
  }

  // ---------- A way out when few jobs are open: other kinds of work, same answers ----------
  function otherWork(p) {
    const mine = familiesFor(p);
    const exp = p.exp ? { relExp: 'none' } : {};   // years in the old work don't count in the new one
    const tech = (studied(p) || []).includes('tech');
    return Object.keys(D.FAMILIES).filter((f) => !mine.includes(f) && (tech || !D.FAMILIES[f].tech)).map((f) => {
      const role = (D.FAMILIES[f].juniorTitles || D.FAMILIES[f].titles)[0];
      const patch = { roles: [role], ...exp };
      return { role, patch, hits: D.FAMILIES[f].skills.filter((s) => low(p.skills).includes(s.toLowerCase())).length, n: D.familyOf(role) === f ? board({ ...p, ...patch }).open.length : 0 };
    }).filter((x) => x.n > 0).sort((a, b) => b.hits - a.hits || b.n - a.n).slice(0, 3);
  }

  // ---------- The resume, checked ----------
  // Ten plain checks on what resume.js found. Null when there is nothing we could read.
  // Jobs to learn from: the open ones, plus near misses when only a few are open.
  const alike = (b) => (b.open.length >= 5 ? b.open : b.open.length + b.near.length ? [...b.open, ...b.near] : b.pool);
  const wanted = (p, b = board(p)) => skillDemand(alike(b)).slice(0, 5).map((s) => s.skill);
  function resumeChecks(p, top = wanted(p)) {
    const r = p.resumeCheck;
    if (!p.resumeName || !r?.read) return null;
    const on = top.filter((s) => r.skills.includes(s)), known = top.filter((s) => !on.includes(s) && low(p.skills).includes(s.toLowerCase()));
    const gone = [!r.sections.work && (newToWork(p) ? 'Projects' : 'Experience'), !r.sections.study && 'Education', !r.sections.skills && 'Skills'].filter(Boolean);
    return [
      { name: 'Phone and email', ok: r.phone && r.email, fix: r.phone ? 'Add your email at the top.' : r.email ? 'Add your mobile number at the top.' : 'Add your mobile number and email at the top.' },
      { name: 'The job title you want', ok: familiesFor(p).some((f) => r.families.includes(f)), fix: `Write “${(p.roles || ['your job title'])[0]}” under your name.` },
      { name: 'Skills HR searches for', ok: on.length >= Math.min(3, top.length), fix: known.length ? `You know ${list.format(known)}. Your resume doesn’t say so.` : `It shows ${on.length} of the ${top.length} skills these jobs ask for most.` },
      { name: 'Results with numbers', ok: r.numbers >= 3, fix: r.numbers ? `Only ${r.numbers} ${r.numbers === 1 ? 'line has' : 'lines have'} a number. Get to 3.` : 'No line has a number. Say how many, how much or how fast.' },
      { name: 'Strong action words', ok: r.verbs >= 5, fix: 'Start lines with words like built, led, improved or sold.' },
      { name: 'Clear sections', ok: !gone.length, fix: `Add a heading for ${list.format(gone)}.` },
      { name: 'Right length', ok: r.words >= 180 && r.words <= 1000 && r.pages <= 2, fix: r.words < 180 ? `Only ${r.words} words. Add what you did, line by line.` : 'Cut it down to 2 pages.' },
      { name: 'A link to your work', ok: r.link, fix: 'Add your LinkedIn or portfolio link.' },
      { name: 'No private details', ok: !r.personal, fix: 'Remove birth date, marital status and parents’ names.' },
      { name: 'Software can read it', ok: true, fix: '' },
    ];
  }

  // ---------- Profile score, out of 100 ----------
  // Resume 30, skills 25, jobs open 20, experience 15, your story 10. Every point is something the person can see.
  // Rules a person can change by picking differently, and the question that changes each.
  const ASKS = { type: () => 'jobTypes', pay: (p) => (p.minCtc ? 'minCtc' : 'minStipend'), mode: () => 'modes', city: () => 'cities', shift: () => 'shift', sixDay: () => 'sixDay', travel: () => 'travel', bond: () => 'bond' };
  const fixable = (b) => b.pool.filter((j) => { const w = b.why.get(j.id); return w.length && w.every((k) => ASKS[k]); });
  function score(p) {
    const b = board(p), top = wanted(p, b), mine = low(p.skills), has = top.filter((s) => mine.includes(s.toLowerCase())), miss = top.filter((s) => !has.includes(s));
    const checks = resumeChecks(p, top), did = (p.proof || []).length, young = newToWork(p);
    const work = young ? [3, 9, 15][Math.min(2, did)] : { all: 15, half: 10, course: 7, none: 4 }[p.relExp] || 4;
    const block = b.reasons.find((r) => r.kind === 'choice' && ASKS[r.key] && fixable(b).some((j) => b.why.get(j.id).includes(r.key)));
    const payJobs = alike(b).filter((j) => (j.jobType === 'internship') === !p.minCtc).map((j) => (p.minCtc ? j.ctcMax : monthly(j.ctcMax))).sort((x, y) => x - y);
    const blockText = !block ? '' : block.key === 'pay' && payJobs.length ? (p.minCtc ? `Your lowest pay is ₹${p.minCtc} LPA. Most of these jobs pay up to ₹${payJobs[Math.floor(payJobs.length * 0.75)]} LPA` : `Your lowest stipend is ${rupees(p.minStipend)}. Most of these pay up to ${rupees(round500(payJobs[Math.floor(payJobs.length * 0.75)]))}`) : `${block.name} blocks the most jobs`;
    const parts = [
      { id: 'resume', name: 'Resume', got: checks ? checks.filter((c) => c.ok).length * 3 : p.resumeName ? 6 : 0, max: 30 },
      { id: 'skills', name: 'Skills', got: top.length ? Math.round((25 * has.length) / top.length) : 0, max: 25 },
      { id: 'jobs', name: 'Jobs open to you', got: 2 * Math.min(10, b.open.length), max: 20 },
      { id: 'work', name: young ? 'What you’ve done' : 'Experience', got: work, max: 15 },
      { id: 'story', name: 'Your story', got: (p.result ? 5 : 0) + ((p.notes || '').length > 14 ? 5 : 0), max: 10 },
    ];
    const total = parts.reduce((n, x) => n + x.got, 0), at = (id) => parts.find((x) => x.id === id);

    const onR = p.resumeCheck?.read ? p.resumeCheck.skills : [], found = miss.filter((s) => onR.includes(s)).slice(0, 3), ask = miss.filter((s) => !onR.includes(s)).slice(0, 2);
    const gainOf = (n) => Math.round((25 * (has.length + n)) / top.length) - Math.round((25 * has.length) / top.length), wall = b.reasons.find((r) => r.kind === 'fixed');
    // What helps and what costs points, biggest first. gain is the exact number of points.
    const good = [
      checks && at('resume').got >= 21 && `Your resume passes ${at('resume').got / 3} of 10 checks`,
      has.length >= 2 && `You know ${list.format(has.slice(0, 3))}, which these jobs ask for`,
      !young && p.relExp === 'all' && `Your ${YEARS_LABEL[p.exp]} are all in this kind of work`,
      young && did && `You’ve already done ${list.format(p.proof.slice(0, 2).map((x) => ({ internship: 'an internship', project: 'a project', course: 'a course', work: 'part-time work' })[x]))}`,
      b.open.length >= 5 && `${b.open.length} jobs fit your answers today`,
      ['immediate', '15', '30'].includes(p.notice) || ['now', '1m'].includes(p.joinBy) ? 'You can join quickly' : false,
      p.english === 'fluent' && 'You speak fluent English',
      p.result && 'You have a result to talk about',
    ].filter(Boolean).slice(0, 4);
    const bad = [
      !p.resumeName && { text: 'There’s no resume yet', gain: 30, more: 'up to ', q: 'resumeName', act: 'Add it' },
      p.resumeName && !checks && { text: p.resumeCheck?.why === 'scan' ? 'Your resume is a photo or scan, so software can’t read it' : 'We couldn’t check your resume', gain: 24, more: 'up to ', q: 'resumeName', act: 'Add it again' },
      ...(checks || []).filter((c) => !c.ok).map((c) => ({ text: c.fix.replace(/\.$/, ''), gain: 3, q: 'resumeName', act: 'Fix and add again' })),
      found.length && { text: `Your resume shows ${list.format(found)}, your answers don’t`, gain: gainOf(found.length), add: found, q: 'skills', act: found.length > 1 ? 'Add them' : 'Add it' },
      ask.length && { text: `These jobs ask for ${list.format(ask)}`, gain: gainOf(ask.length), q: 'skills', act: ask.length > 1 ? 'I know these' : 'I know this' },
      !b.open.length && wall && { text: `${wall.count * 2 >= b.pool.length ? 'Most' : 'Many'} of these jobs ${wall.phrase}`, gain: 0, top: !block, q: 'roles', act: 'Try another kind of job' },
      young && did < 2 && { text: did ? 'One more project or course would help' : 'You haven’t shown any work yet', gain: 6, q: 'proof', act: 'Add one' },
      block && b.open.length < 10 && { text: blockText, gain: 0, top: !b.open.length, q: ASKS[block.key](p), act: 'Change it' },
      slow(p) && b.reasons.some((r) => r.key === 'notice') && { text: 'Some companies need you sooner than you can join', gain: 0, q: p.stage === 'working' ? 'notice' : 'joinBy', act: 'Change it' },
      !p.result && { text: 'Add one thing you’re proud of', gain: 5, q: 'result', act: 'Add it' },
      (p.notes || '').length <= 14 && { text: 'Tell us what to keep in mind', gain: 5, q: 'notes', act: 'Add it' },
    ].filter(Boolean).sort((x, y) => !!y.top - !!x.top || y.gain - x.gain);

    const weak = [...parts].sort((x, y) => (y.max - y.got) - (x.max - x.got))[0];
    const label = total >= 80 ? 'Strong profile' : total >= 60 ? 'Good profile' : total >= 40 ? 'A fair start' : 'Early days';
    const cause = !b.open.length ? 'No open job fits yet' : weak.max - weak.got <= 6 ? 'Only small things are left to fix' : { resume: !p.resumeName ? 'Your resume is missing' : checks ? 'Your resume is holding it back' : 'We couldn’t read your resume', skills: 'A few skills are holding it back', jobs: b.open.length ? 'Few jobs are open to you yet' : 'No open job fits yet', work: young ? 'Show some work to go higher' : 'You’re new to this kind of work', story: 'Tell us a little more' }[weak.id];
    return { total, parts, label, cause, checks, top, has, miss, good, bad };
  }

  // ---------- What jobs like yours pay, and where they are ----------
  function market(p) {
    const b = board(p), jobs = alike(b), intern = p.jobTypes?.length === 1 && p.jobTypes[0] === 'internship';
    const paid = jobs.filter((j) => (j.jobType === 'internship') === intern);
    if (paid.length < 4) return null;
    const cut = (a, q) => a.sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * q))];
    const lo = cut(paid.map((j) => j.ctcMin), 0.25), hi = cut(paid.map((j) => j.ctcMax), 0.75), ask = intern ? (p.minStipend != null ? (p.minStipend * 12) / 100000 : null) : p.minCtc ?? null;
    const c = {}; jobs.forEach((j) => { const k = j.mode === 'remote' ? 'From home' : j.city; c[k] = (c[k] || 0) + 1; });
    const text = (n) => (intern ? `${rupees(Math.round(monthly(n) / 500) * 500)}` : `₹${Math.round(n * 10) / 10}`);
    return { lo, hi, ask, loText: text(lo), hiText: text(hi), askText: ask == null ? '' : text(ask), unit: intern ? 'a month' : 'LPA', places: Object.entries(c).sort((x, y) => y[1] - x[1]).slice(0, 5), n: jobs.length, close: b.open.length < 5,
      say: ask == null ? '' : ask < lo * 0.92 ? 'You asked for less than most of these pay. You can ask for more.' : ask > hi ? b.open.length ? 'You asked for more than most of these pay. Expect fewer jobs.' : 'You asked for more than these jobs pay.' : 'Your lowest pay fits this work.' };
  }

  // ---------- Where the search is stuck, from what already happened ----------
  function stuck(p) {
    if (!p.applied) return null;
    if (p.applied === '0') return null;
    if (p.calls === '0') return p.applied === '1-20'
      ? { title: 'It’s still early', body: 'We’ll pick only jobs that fit, so each one counts.' }
      : { title: 'That’s a lot of effort for no calls', body: 'Let us take it from here. We’ll start with the jobs that fit you best.' };
    return {
      hr: { title: 'It stops at the HR call', body: 'We’ll get your answers ready for joining date, pay and place.' },
      test: { title: 'It stops at the test', body: 'We’ll show you which skills each job asks for, so you know what to practise.' },
      interview: { title: 'It stops at the interview', body: 'Keep two stories with numbers ready. We’ll help you with the first one.' },
      offer: { title: 'It stops at the offer', body: 'We’ll get your pay and joining date answers ready before you talk.' },
      waiting: { title: 'You’re in the running', body: 'We’ll keep finding jobs while you wait. Follow up after 5 working days.' },
    }[p.stop] || null;
  }

  // ---------- The HR call sheet, filled from the person's own answers ----------
  function who(p) {
    const study = { tech: 'engineering or computers', commerce: 'commerce', science: 'science', arts: 'arts', design: 'design' };
    const f = p.qualification === 'other' ? p.qualificationOther : (p.fields || []).map((x) => (x === 'other' ? p.fieldsOther : study[x])).filter(Boolean)[0];
    const did = (p.proof || []).map((x) => ({ internship: 'an internship', project: 'a project', course: 'a course', work: 'part-time work' })[x]), also = did.length ? `. I’ve done ${list.format(did)}` : '';
    if (p.stage === 'student') return `I’m studying${f ? ` ${f}` : ''} and finish in ${p.gradYear || '[year]'}${also}`;
    if (p.stage === 'fresher') return `I’ve finished my studies${f ? ` in ${f}` : ''}${also}`;
    if (p.relExp === 'none' || p.relExp === 'course') return `I have ${YEARS_LABEL[p.exp] || 'some years'} of work experience and I’m moving into ${(p.roles || ['this'])[0]} work`;
    if (p.relExp === 'half') return `I have ${YEARS_LABEL[p.exp]} of work experience, about half of it in ${(p.roles || ['this'])[0]} work`;
    return `I have ${YEARS_LABEL[p.exp] || 'some years'} of experience`;
  }
  const list = new Intl.ListFormat('en-GB');
  const skillLine = (s) => (s?.length ? ` My main skill${s.length > 1 ? 's are' : ' is'} ${list.format(s.slice(0, 3))}.` : '');
  function callSheet(p) {
    const rows = [];
    rows.push({ q: 'Tell me about yourself', a: `${who(p)}.${skillLine(p.skills)}${p.result ? ` One thing I’m proud of: ${p.result.replace(/\.$/, '')}.` : ''}`, tip: `${newToWork(p) ? '' : 'Say your exact years. '}${p.result ? '' : 'Add one result with a number. It’s easy to remember.'}`.trim() });
    if (p.stage === 'working') rows.push({ q: 'What’s your notice period?', a: p.notice === 'immediate' ? 'I can join right away.' : `${{ 15: '15 days', 30: '1 month', 60: '2 months', 90: '3 months' }[p.notice] || '[your notice]'}.`, tip: slow(p) ? 'Ask your company about leaving early. If they agree, tell HR the new date.' : '' });
    else rows.push({ q: 'When can you join?', a: p.stage === 'student' ? `I finish in ${p.gradYear || '[year]'}. I can intern before that.` : `${({ now: 'Right away', '1m': 'Within a month', later: 'In more than a month' })[p.joinBy] || '[your date]'}.`, tip: '' });
    if (!newToWork(p)) rows.push({ q: p.stage === 'notworking' ? 'What was your last CTC?' : 'What’s your current CTC?', a: p.currentCtc ? (p.stage === 'notworking' ? `My last CTC was ₹${p.currentCtc} LPA.` : `₹${p.currentCtc} LPA.`) : '[Your number, fixed and variable]', tip: 'Say fixed and variable separately. They will ask for payslips.' });
    if (p.minCtc) rows.push({ q: 'What are you expecting?', a: `₹${(p.minCtc * 1.15).toFixed(1)} to ${(p.minCtc * 1.3).toFixed(1)} LPA, depending on the role.`, tip: `Don’t tell them your lowest, ₹${p.minCtc} LPA.` });
    else if (p.minStipend) rows.push({ q: 'What stipend do you expect?', a: `Around ${rupees(p.minStipend * 1.2)} a month.`, tip: '' });
    if (p.cities?.length) rows.push({ q: 'Are you OK with the location?', a: p.cities.includes('anywhere') ? 'Yes, I can move anywhere in India.' : `Yes for ${p.cities.join(', ')}.`, tip: '' });
    if (p.stage === 'notworking') rows.push({ q: 'Why the gap?', a: 'I left in [month] because [one honest line]. I’m ready to start now.', tip: 'One line, then move on. Don’t apologise for it.' });
    if (p.stage === 'working') rows.push({ q: 'Why are you leaving?', a: p.relExp === 'course' ? `I want to move into ${(p.roles || ['this'])[0]} work, and I’ve been learning it.` : p.relExp === 'none' ? `I want to move into ${(p.roles || ['this'])[0]} work. [What you’ve done so far to prepare]` : 'I want [bigger work, better pay or a new city].', tip: 'Never complain about your manager.' });
    return { rows, ask: ['What are the shift timings and working days?', 'How much of the CTC is fixed?', 'What’s the next round, and when?'] };
  }

  // The opening line of a resume or a call. No company name while it is hidden.
  const an = (t) => (/^([aeiou]|MIS|HR|SEO|SQL|MR\b)/i.test(t) ? 'an' : 'a');
  const intro = (p, j, hide) => `${who(p)}.${skillLine(skillsHit(j, p))}${p.result ? ` ${p.result.replace(/\.$/, '')}.` : ''} I’d like to join ${hide ? '' : `${j.company} `}as ${an(j.title)} ${j.title}.`;
  // Can we send this resume? Not if software can't read it.
  const canSend = (p) => !!p.resumeName && !['scan', 'broken'].includes(p.resumeCheck?.why);

  window.M = { intro, canSend, YEAR, RULES, TYPE, YEARS_LABEL, rupees, monthly, payText, expText, newToWork, relevantYears, blocks, board, ranked, rank, skillDemand, skillsHit, skillsMiss, ruleTable, unlocks, otherWork, stuck, callSheet, score, alike, resumeChecks, market, ASKS, fixable, skillLine, who, familiesFor, sameCompany, companyName, joinLabel };
})();
