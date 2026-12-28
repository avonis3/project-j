// J. shared pieces: the profile report, the plans and the "they want, you have" table.
(function () {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many || `${one}s`}`;
  const fits = (n) => `job${n === 1 ? '' : 's'} fit${n === 1 ? 's' : ''} you`;
  const place = (j) => (j.mode === 'remote' ? 'From home' : j.city);

  // One place for what each plan is, so the report, the profile and the dashboard always say the same.
  const PLANS = [
    { id: 'free', name: 'Free', price: '₹0', head: '5 jobs every week', does: ['Picked from your answers', 'Here and on your email', 'You apply yourself'] },
    { id: 'assist', name: 'Assist', price: '₹499', head: '30 to 40 jobs every week', does: ['You say yes or no to each job', 'Yes: we change your resume for that job and apply', 'No: nothing is sent', 'A person checks every one before it goes'] },
    { id: 'autopilot', name: 'Autopilot', price: '₹2,499', head: 'We apply for you', does: ['We pick your best jobs and apply, no yes or no', 'Your resume changed for each job', 'A person checks every one before it goes', 'You just tell us if HR calls'] },
  ];
  const plans = (now, attr, words) => `<div class="offer">${PLANS.map((x) => `<article class="offer__c${x.id === now ? ' is-now' : ''}"><h3>${x.name}</h3><p class="offer__p"><b>${x.price}</b>${x.id === 'free' ? '' : ' a month'}</p><p class="offer__h">${x.head}</p><ul>${x.does.map((d) => `<li>${d}</li>`).join('')}</ul>${x.id === now ? `<p class="offer__now">${words.now}</p>` : `<button type="button" class="btn ${x.id === 'free' ? 'btn--ghost' : 'btn--go'}" ${attr}="${x.id}">${words.go(x)}</button>`}</article>`).join('')}</div>`;

  const summary = (p) => {
    const y = p.stage === 'student' ? `finishing in ${p.gradYear || 'a while'}` : p.stage === 'fresher' ? 'fresher' : M.YEARS_LABEL[p.exp], c = p.cities?.length ? (p.cities.includes('anywhere') ? 'anywhere in India' : p.cities.slice(0, 2).join(' or ')) : p.modes?.length === 1 && p.modes[0] === 'remote' ? 'from home' : '';
    return [p.roles?.[0], y, c].filter(Boolean).join(', ');
  };

  // The report. cta: { label, href? } for the main button (no href = data-save).
  // onKeep(next, look) gets changed answers; look means show the new report before saving.
  function report(root, p, { cta, note = '', edit = '', onKeep, guest = false, plan = 'free', name = '' }) {
    const s = M.score(p), now = M.board(p), open = now.open.length, mk = M.market(p), on = new Set(), choices = M.unlocks(p).filter((u) => u.kind === 'choice').slice(0, 3);
    const others = open < 5 ? M.otherWork(p) : [], shut = !open && !M.fixable(now).length, r = p.resumeCheck, pass = s.checks ? s.checks.filter((c) => c.ok).length : 0;
    const merged = (list) => list.reduce((a, u) => { const patch = { ...u.patch }; ['cities', 'modes', 'jobTypes'].forEach((k) => { if (patch[k]) patch[k] = [...new Set([...(a[k] || []), ...patch[k]])]; }); return { ...a, ...patch }; }, { ...p });
    const go = (cls = '') => (cta.href ? `<a class="btn btn--go ${cls}" href="${cta.href}">${cta.label}</a>` : `<button type="button" class="btn btn--go ${cls}" data-save>${cta.label}</button>`);
    const first = M.ranked(p).slice(0, 5);
    const demand = Object.fromEntries(M.skillDemand(M.alike(now)).map((d) => [d.skill, d.count])), of = M.alike(now).length || 1;
    const skill = (k) => { const inR = r?.read && r.skills.includes(k), know = s.has.includes(k); return know && (inR || !r?.read) ? ['ok', 'You have it'] : know ? ['half', 'Not on your resume'] : inR ? ['half', 'Only on your resume'] : ['no', 'Missing']; };
    const span = mk ? (() => { const lo = Math.min(mk.lo, mk.ask ?? mk.lo) * 0.8, hi = Math.max(mk.hi, mk.ask ?? mk.hi) * 1.1, at = (v) => Math.round((100 * (v - lo)) / (hi - lo)); return { a: at(mk.lo), b: at(mk.hi), me: mk.ask == null ? null : at(mk.ask) }; })() : null;

    root.innerHTML = `<div class="wrap rep">
      <header class="rep__top">
        <div class="rep__score"><div class="dial" aria-hidden="true"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="88" pathLength="100"/><circle class="dial__v" cx="100" cy="100" r="88" pathLength="100" style="--v:${s.total}"/></svg><p><b>${s.total}</b>out of 100</p></div></div>
        <div class="rep__say"><p class="rep__k" id="scoreTitle" tabindex="-1">${name ? `${esc(name)}’s profile score` : 'Your profile score'}<span class="sr">: ${s.total} out of 100</span></p>
          <h1>${s.label}. ${s.cause}.</h1><p class="rep__who">${esc(summary(p))}</p>
          <div class="rep__cta">${go('btn--lg')}${note ? `<p>${note}</p>` : ''}</div></div>
        <ul class="bars" aria-label="Your score, part by part">${s.parts.map((x) => `<li><span>${x.name}</span><i style="--v:${(100 * x.got) / x.max}%"></i><b>${x.got}<small> of ${x.max}</small></b></li>`).join('')}</ul>
      </header>

      ${shut && others.length ? otherBox(others) : ''}
      <div class="rep__two">
        <section class="panel panel--good"><h2>What’s working</h2>${s.good.length ? `<ul>${s.good.map((t) => `<li><i class="mark"></i>${esc(t)}</li>`).join('')}</ul>` : '<p class="soft">Nothing stands out yet. The list beside this shows where to start.</p>'}</section>
        <section class="panel panel--bad"><h2>What to fix first</h2>${s.bad.length ? `<ol>${s.bad.slice(0, open ? 4 : 3).map((x) => `<li><div><strong>${esc(x.text)}</strong>${x.add ? `<button type="button" class="link" data-add="${esc(x.add.join('|'))}">${x.act}</button>` : `<a class="link" href="${edit}#q-${x.q}">${x.act}</a>`}</div>${x.gain ? `<b>${x.more ? 'up to ' : ''}+${x.gain}</b>` : ''}</li>`).join('')}</ol>` : '<p class="soft">Nothing big. You’re ready to apply.</p>'}</section>
      </div>

      ${guest && open ? `<section class="rep__jobs"><div><h2>${open >= 5 ? 'Your first 5 jobs are ready' : open === 1 ? 'Your first job is ready' : `Your first ${open} jobs are ready`}</h2><p>${open >= 5 ? '5 new ones every week, free.' : 'New ones every week, free.'} Company names show after you log in.</p>${go()}</div>
        <ul>${first.map(({ job: j, hit }) => `<li>${K.av(j.title)}<div><strong>${esc(j.title)}</strong><p>${M.payText(j)}, ${esc(place(j))}</p></div><span>${hit.length * 2 >= j.skills.length ? `${hit.length} of ${j.skills.length} skills` : 'Fits your pay and place'}</span></li>`).join('')}</ul></section>` : ''}

      ${guest && open ? `<section class="rep__sec rep__plans" id="plans"><div class="rep__h"><h2>How do you want to apply?</h2><p>You can change this any time.</p></div>
        <div class="demo1"><p><strong>On Assist and Autopilot, we change your resume for every job.</strong> For the first one above, it would open like this:</p><p class="quote">${esc(M.intro(p, first[0].job, true))}</p></div>
        ${plans(null, 'data-pick', { go: (x) => (x.id === 'free' ? 'Start free' : `Start ${x.name}`) })}<p class="soft">This demo charges nothing.</p></section>` : ''}

      <section class="rep__sec"><div class="rep__h"><h2>Your resume, checked</h2>${s.checks ? `<p><strong>${pass} of 10</strong> checks passed</p>` : ''}</div>
        ${s.checks ? `<ul class="checks">${[...s.checks].sort((a, b) => a.ok - b.ok).map((c) => `<li class="${c.ok ? 'is-ok' : 'is-no'}"><i class="mark"></i><div><strong>${c.name}<span class="sr">${c.ok ? ': passed' : ': needs work'}</span></strong>${c.ok ? '' : `<p>${esc(c.fix)}</p>`}</div></li>`).join('')}</ul><p class="soft rep__file">${esc(p.resumeName)}. <a class="link" href="${edit}#q-resumeName">Add a new version</a></p>`
        : `<div class="blank"><p>${!p.resumeName ? 'Add your resume and we’ll run 10 checks that HR software and recruiters care about.' : r?.why === 'scan' ? 'This looks like a photo or a scan. HR software can’t read it either. Save it as a PDF from Word or Google Docs and add it again.' : r?.why === 'network' ? 'We couldn’t check it because the internet dropped. Add it again.' : 'We couldn’t check this one. Add it again as a PDF or .docx file.'}</p><a class="btn btn--go" href="${edit}#q-resumeName">${p.resumeName ? 'Add it again' : 'Add my resume'}</a></div>`}</section>

      ${s.top.length ? `<section class="rep__sec"><div class="rep__h"><h2>Skills jobs like yours ask for</h2></div>
        <ul class="ask4">${s.top.map((k) => { const [c, t] = skill(k), pc = Math.round((100 * (demand[k] || 0)) / of); return `<li class="is-${c}"><strong>${esc(k)}</strong><i style="--v:${pc}%"></i><span>${pc}% of jobs</span><em>${t}</em></li>`; }).join('')}</ul></section>` : ''}

      ${mk ? `<div class="rep__two">
        <section class="panel"><h2>What jobs like yours pay</h2><p class="pay"><b>${mk.loText} to ${mk.hiText}</b> ${mk.unit}</p>
          <div class="range" aria-hidden="true"><i style="left:${span.a}%;right:${100 - span.b}%"></i>${span.me == null ? '' : `<u style="left:${span.me}%"><span style="translate:${-span.me}% 0">You: ${mk.askText}</span></u>`}</div><p>${mk.say}</p>${mk.close ? '<p class="soft">Close matches are counted too.</p>' : ''}</section>
        <section class="panel"><h2>Where jobs like yours are</h2><ul class="where">${mk.places.map(([c, n]) => `<li><span>${esc(c)}</span><i style="--v:${(100 * n) / mk.places[0][1]}%"></i><b>${plural(n, 'job')}</b></li>`).join('')}</ul></section></div>` : ''}

      ${choices.length ? `<section class="rep__sec"><div class="rep__h"><h2>Open up more jobs</h2><p>Turn on only what you’re OK with.</p></div>
        <div class="unlocks">${choices.map((u) => `<button type="button" class="unlock" role="switch" aria-checked="false" data-unlock="${esc(u.id)}"><strong>${esc(u.title)}</strong><span class="unlock__gain">+${plural(u.gain, 'job')}</span><i class="sw"></i><small>${esc(u.note)}</small></button>`).join('')}</div>
        <div class="keep" data-keep hidden><p aria-live="polite" data-keepn></p><button type="button" class="btn btn--sm" data-keepgo>Save</button></div></section>` : ''}
      ${!shut && others.length ? otherBox(others) : ''}

      <div class="folds" data-folds></div>
    </div>`;

    const $ = (q) => root.querySelector(q);
    root.querySelectorAll('[data-unlock]').forEach((btn) => btn.addEventListener('click', () => {
      const id = btn.dataset.unlock;
      on.has(id) ? on.delete(id) : on.add(id);
      btn.setAttribute('aria-checked', String(on.has(id)));
      const n = M.board(merged(choices.filter((u) => on.has(u.id)))).open.length;
      $('[data-keep]').hidden = !on.size;
      $('[data-keepn]').innerHTML = `<strong>${n} ${fits(n)}</strong>, up from ${open}.`;
    }));
    $('[data-add]')?.addEventListener('click', (e) => onKeep?.({ ...p, skills: [...(p.skills || []), ...e.target.dataset.add.split('|')] }, true));
    root.querySelectorAll('[data-other]').forEach((btn) => btn.addEventListener('click', () => onKeep?.({ ...p, ...others[btn.dataset.other].patch }, true)));
    $('[data-keepgo]')?.addEventListener('click', () => onKeep?.(merged(choices.filter((u) => on.has(u.id)))));
  }
  const otherBox = (others) => `<section class="rep__sec" id="other"><div class="rep__h"><h2>Other work that fits you</h2></div><div class="unlocks">${others.map((x, i) => `<button type="button" class="unlock" data-other="${i}"><strong>${esc(x.role)}</strong><span class="unlock__gain">${plural(x.n, 'job')}</span><span class="link">Switch</span></button>`).join('')}</div></section>`;

  const rules = (rows) => `<table class="rules"><thead><tr><td></td><th scope="col">They want</th><th scope="col">You</th></tr></thead><tbody>${rows.map((r) => `<tr class="is-${r.state}"><th scope="row">${esc(r.name)}</th><td>${esc(r.want)}</td><td><span class="sr">${{ ok: 'Fits: ', no: 'Doesn’t fit: ', ask: 'To check: ' }[r.state]}</span>${esc(r.you)}</td></tr>`).join('')}</tbody></table>`;

  window.V = { esc, plural, fits, place, report, rules, plans, PLANS };
})();
