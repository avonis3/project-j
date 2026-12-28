// J. shared pieces: the result (what fits, what's in the way) and the HR call answers.
(function () {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many || `${one}s`}`;
  const fits = (n) => `job${n === 1 ? '' : 's'} fit${n === 1 ? 's' : ''} you`;

  // The result: one number, what would add jobs, and the rest folded away.
  // onKeep(next, look) gets the changed answers; `look` means show the new result before saving.
  function diagnosis(root, p, { onKeep, cta = '' } = {}) {
    const now = M.board(p), ups = M.unlocks(p), st = M.stuck(p), on = new Set();
    const others = now.open.length < 5 ? M.otherWork(p) : [];
    const learn = M.skillDemand([...now.open, ...now.near]).filter((s) => !(p.skills || []).some((x) => x.toLowerCase() === s.skill.toLowerCase())).slice(0, 5);
        const sub = now.near.length ? `${plural(now.near.length, 'more job')} missed by just one thing.` : now.open.length === now.total ? 'That’s all of them.' : 'The rest miss on more than one thing.';
    const hard = now.reasons.filter((r) => r.near).map((r) => r.name.toLowerCase()).slice(0, 2).join(' and ');
    root.innerHTML = `<div class="wrap res">
      <section class="verdict">
        <h1 id="verdictTitle" tabindex="-1">${now.open.length ? `<span class="verdict__n" data-open>${now.open.length}</span> <span data-fits>${fits(now.open.length)}</span>` : 'No jobs fit you yet'}</h1>
        <p class="verdict__sub">${sub}</p>
        <div class="verdict__cta">${cta}</div>
      </section>
      ${st ? `<section class="stuck"><h2>${esc(st.title)}</h2><p>${esc(st.body)}</p></section>` : ''}
      ${ups.length ? `<section class="block">
        <h2>What would add more jobs</h2>
        <div class="unlocks">${ups.map((u) => `<button type="button" class="unlock" role="switch" aria-checked="false" data-unlock="${esc(u.id)}"><strong>${esc(u.title)}</strong><span class="unlock__gain">+${plural(u.gain, 'job')}</span><i class="sw"></i><small>${esc(u.note)}</small></button>`).join('')}</div>
        <div class="keep" data-keep hidden><p aria-live="polite" data-keepn></p><button type="button" class="btn btn--sm" data-keepgo>Save</button></div>
      </section>` : now.open.length < now.total && !others.length ? `<section class="block"><h2>No quick fix here</h2><p class="block__lead">${hard ? `The closest jobs miss on ${esc(hard)}.` : 'Each job misses on two things or more.'} See all the reasons below.</p></section>` : ''}
      ${others.length ? `<section class="block"><h2>Other work that fits you</h2>
        <div class="unlocks">${others.map((x, i) => `<button type="button" class="unlock" data-other="${i}"><strong>${esc(x.role)}</strong><span class="unlock__gain">${plural(x.n, 'job')}</span><span class="link">Switch</span></button>`).join('')}</div></section>` : ''}
      ${learn.length ? `<section class="block"><h2>Skills to learn next</h2><ul class="tags">${learn.map((d) => `<li>${esc(d.skill)}</li>`).join('')}</ul></section>` : ''}
      <div class="folds" data-folds>${now.reasons.length ? `<details class="fold"><summary>Why the other jobs don’t fit</summary><ul class="why-list">${now.reasons.map((r) => `<li><b>${r.count}</b><span>${esc(r.phrase)}</span></li>`).join('')}</ul></details>` : ''}</div>
    </div>`;

    const merged = (list) => list.reduce((a, u) => {
      const patch = { ...u.patch };
      ['cities', 'modes', 'jobTypes'].forEach((k) => { if (patch[k]) patch[k] = [...new Set([...(a[k] || []), ...patch[k]])]; });
      return { ...a, ...patch };
    }, { ...p });
    const $ = (s) => root.querySelector(s);
    root.querySelectorAll('[data-unlock]').forEach((btn) => btn.addEventListener('click', () => {
      const id = btn.dataset.unlock;
      on.has(id) ? on.delete(id) : on.add(id);
      btn.setAttribute('aria-checked', String(on.has(id)));
      const picked = ups.filter((u) => on.has(u.id)), later = picked.filter((u) => u.kind === 'work');
      const n = M.board(merged(picked)).open.length;
      $('[data-keep]').hidden = !on.size;
      // Choices can be saved now. Things that take work can't: they'd make the answers untrue.
      $('[data-keepgo]').hidden = later.length === picked.length;
      $('[data-keepn]').innerHTML = `<strong>${n} ${fits(n)}</strong>, up from ${now.open.length}.${!later.length ? '' : later.length === picked.length ? ' Update your answer once it’s done.' : ` Saves only: ${esc(picked.filter((u) => u.kind === 'choice').map((u) => u.title).join(', '))}.`}`;
    }));
    root.querySelectorAll('[data-other]').forEach((btn) => btn.addEventListener('click', () => onKeep?.({ ...p, ...others[btn.dataset.other].patch }, true)));
    $('[data-keepgo]')?.addEventListener('click', () => onKeep?.(merged(ups.filter((u) => on.has(u.id) && u.kind === 'choice'))));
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
