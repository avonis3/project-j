// J. shared pieces: the result (what fits, what's in the way) and the HR call answers.
(function () {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many || `${one}s`}`;
  const fits = (n) => `job${n === 1 ? '' : 's'} fit${n === 1 ? 's' : ''} you`;

  // The result: one number, what would add jobs, and the rest folded away.
  // onKeep(next, look) gets the changed answers; `look` means show the new result before saving.
  function diagnosis(root, p, { onKeep, cta = '', edit = '', peek = false } = {}) {
    const sc = M.score(p), now = M.board(p), ups = M.unlocks(p), st = M.stuck(p), on = new Set(), choices = ups.filter((u) => u.kind === 'choice'), work = ups.filter((u) => u.kind === 'work');
    const others = now.open.length < 5 ? M.otherWork(p) : [];
    const learn = M.skillDemand([...now.open, ...now.near]).filter((s) => !(p.skills || []).some((x) => x.toLowerCase() === s.skill.toLowerCase())).slice(0, 5);
    const merged = (list) => list.reduce((a, u) => {
      const patch = { ...u.patch };
      ['cities', 'modes', 'jobTypes'].forEach((k) => { if (patch[k]) patch[k] = [...new Set([...(a[k] || []), ...patch[k]])]; });
      return { ...a, ...patch };
    }, { ...p });
    const add = choices.length ? M.board(merged(choices)).open.length - now.open.length : 0;
    const sub = !now.open.length ? (choices.length ? 'A small change could fix that.' : 'Change one or two things and look again.') : now.open.length === now.total ? 'That’s all of them.' : add > 0 ? `Small changes below could add ${add} more.` : 'We’ll start with these.';
    // Nothing is one step away: offer the choices that block the most jobs, and another kind of work.
    const LABEL = { type: 'Type of job', pay: 'Lowest pay', mode: 'Office or remote', city: 'Cities', shift: 'Shifts', sixDay: 'Six-day week', travel: 'Travel', bond: 'Bond' };
    const can = M.fixable(now), inCan = (k) => can.some((j) => now.why.get(j.id).includes(k));
    const ways = [...now.reasons.filter((r) => LABEL[r.key] && inCan(r.key)).slice(0, 3).map((r) => ({ q: M.ASKS[r.key](p), title: LABEL[r.key], count: r.count })), { q: 'roles', title: 'Try another kind of job' }];
    const shut = !now.open.length && !can.length;   // nothing they pick differently would open these jobs
    const main = shut && others.length ? 'other' : ways[0].q;
    const otherBox = others.length ? `<section class="block" data-otherbox><h2 tabindex="-1">Other work that fits you</h2>
        <div class="unlocks">${others.map((x, i) => `<button type="button" class="unlock" data-other="${i}"><strong>${esc(x.role)}</strong><span class="unlock__gain">${plural(x.n, 'job')}</span><span class="link">Switch</span></button>`).join('')}</div></section>` : '';
    root.innerHTML = `<div class="wrap res">
      <section class="verdict">${K.sky(now.open.length)}
        <p class="verdict__k" id="scoreTitle" tabindex="-1">Your profile score<span class="sr">, ${sc.total} out of 100</span></p>
        <div class="dial" aria-hidden="true"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="86" pathLength="100"/><circle class="dial__v" cx="100" cy="100" r="86" pathLength="100" style="--v:${sc.total}"/></svg><p><b>${sc.total}</b>out of 100</p></div>
        <h1 id="verdictTitle" tabindex="-1">${now.open.length ? `<span class="verdict__n" data-open>${now.open.length}</span> <span data-fits>${fits(now.open.length)}</span>` : 'No jobs fit you yet'}</h1>
        <p class="verdict__sub">${shut ? (others.length ? 'These jobs ask for something you don’t have yet. Other work fits you today.' : 'These jobs ask for something you don’t have yet. Try another kind.') : `${sc.label}. ${sub}`}</p>
        <div class="verdict__cta">${typeof cta === 'function' ? cta(main, now.open.length) : cta}</div>
      </section>
      ${shut ? otherBox : ''}
      ${peek && now.open.length ? peekJobs(p, now.open.length) : ''}
      <section class="block"><h2>What makes your score</h2><ul class="parts">${sc.parts.map((x) => `<li><strong>${esc(x.name)}</strong><span class="parts__n">${x.got}<small> of ${x.max}</small></span><i style="--v:${(100 * x.got) / x.max}%"></i>${x.got < x.max && x.tip ? `<a class="link" href="${edit}#q-${x.q}">${esc(x.tip)}</a>` : ''}</li>`).join('')}</ul></section>
      ${st && now.open.length ? `<section class="stuck"><h2>${esc(st.title)}</h2><p>${esc(st.body)}</p></section>` : ''}
      ${choices.length ? `<section class="block">
        <h2>What would add more jobs</h2>
        <div class="unlocks">${choices.map((u) => `<button type="button" class="unlock" role="switch" aria-checked="false" data-unlock="${esc(u.id)}"><strong>${esc(u.title)}</strong><span class="unlock__gain">+${plural(u.gain, 'job')}</span><i class="sw"></i><small>${esc(u.note)}</small></button>`).join('')}</div>
        <div class="keep" data-keep hidden><p aria-live="polite" data-keepn></p><button type="button" class="btn btn--sm" data-keepgo>Save</button></div>
      </section>` : now.open.length < now.total && !others.length && !shut ? `<section class="block">
        <h2>${now.open.length ? 'What you could change' : 'Let’s find a way in'}</h2>
        <div class="unlocks">${ways.map((r) => `<a class="unlock" href="${edit}#q-${r.q}"><strong>${esc(r.title)}</strong><span class="unlock__gain">${r.count ? `Blocks ${plural(r.count, 'job')}` : ''}</span><span class="link">${r.count ? 'Change' : 'Pick'}</span></a>`).join('')}</div>
      </section>` : ''}
      ${work.length ? `<section class="block"><h2>Worth working on</h2><ul class="tips">${work.map((u) => `<li><strong>${esc(u.title)}</strong><span class="unlock__gain">+${plural(u.gain, 'job')}</span><p>${esc(u.note)}</p></li>`).join('')}</ul></section>` : ''}
      ${shut ? '' : otherBox}
      ${learn.length ? `<section class="block"><h2>Skills to learn next</h2><ul class="tags">${learn.map((d) => `<li>${esc(d.skill)}</li>`).join('')}</ul></section>` : ''}
      <div class="folds" data-folds>${now.reasons.length ? `<details class="fold"><summary>Why the other jobs don’t fit</summary><ul class="why-list">${now.reasons.map((r) => `<li><b>${r.count}</b><span>${esc(r.phrase)}</span></li>`).join('')}</ul></details>` : ''}</div>
    </div>`;

    const $ = (s) => root.querySelector(s);
    $('[data-toother]')?.addEventListener('click', () => { const b = $('[data-otherbox]'); b.scrollIntoView({ block: 'start' }); b.querySelector('h2').focus({ preventScroll: true }); });
    root.querySelectorAll('[data-unlock]').forEach((btn) => btn.addEventListener('click', () => {
      const id = btn.dataset.unlock;
      on.has(id) ? on.delete(id) : on.add(id);
      btn.setAttribute('aria-checked', String(on.has(id)));
      const n = M.board(merged(choices.filter((u) => on.has(u.id)))).open.length;
      $('[data-keep]').hidden = !on.size;
      $('[data-keepn]').innerHTML = `<strong>${n} ${fits(n)}</strong>, up from ${now.open.length}.`;
    }));
    root.querySelectorAll('[data-other]').forEach((btn) => btn.addEventListener('click', () => onKeep?.({ ...p, ...others[btn.dataset.other].patch }, true)));
    $('[data-keepgo]')?.addEventListener('click', () => onKeep?.(merged(choices.filter((u) => on.has(u.id)))));
  }

  // A look at the best jobs before logging in. The company name comes after.
  function peekJobs(p, n) {
    const top = M.ranked(p).slice(0, 3), more = Math.min(10, n) - top.length, where = (j) => (j.mode === 'remote' ? 'Remote' : j.city);
    return `<section class="block"><h2>${n > 1 ? `Your top ${Math.min(10, n)} jobs` : 'Your job'}</h2><ul class="peek">${top.map(({ job: j }) => `<li>${K.av(j.title)}<div><strong>${esc(j.title)}</strong><p>${M.payText(j)}, ${esc(where(j))}</p></div><span>Company hidden</span></li>`).join('')}</ul>
      <button type="button" class="btn btn--ghost" data-save>${J.getSession() ? (n > 1 ? `See all ${Math.min(10, n)}` : 'See it') : more > 0 ? `Log in to see ${more} more` : 'Log in to see them'}</button></section>`;
  }

  // They ask, you say.
  function callSheet(p) {
    const s = M.callSheet(p);
    return `<dl class="talk">${s.rows.map((r) => `<div><dt>${esc(r.q)}</dt><dd>${esc(r.a)}</dd>${r.tip ? `<small>${esc(r.tip)}</small>` : ''}</div>`).join('')}</dl>
      <p class="warn">Never pay a fee or share an OTP. Real employers don’t ask.</p>
      <section class="askthem"><h2>Ask them</h2><ul>${s.ask.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></section>`;
  }

  const rules = (rows) => `<table class="rules"><thead><tr><td></td><th scope="col">They want</th><th scope="col">You</th></tr></thead><tbody>${rows.map((r) => `<tr class="is-${r.state}"><th scope="row">${esc(r.name)}</th><td>${esc(r.want)}</td><td><span class="sr">${{ ok: 'Fits: ', no: 'Doesn’t fit: ', ask: 'To check: ' }[r.state]}</span>${esc(r.you)}</td></tr>`).join('')}</tbody></table>`;

  window.V = { esc, plural, fits, diagnosis, callSheet, rules };
})();
