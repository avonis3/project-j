// J. shared pieces: the job board (one tile per job) and the diagnosis.
(function () {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many || `${one}s`}`;
  const roleText = (p) => (p.roles?.length === 1 ? `${p.roles[0]} ` : '');

  // One tile per job. Lit = open to you. Tiles never move, so you see which ones go out.
  function board(el, b, extra = new Set()) {
    const key = b.pool.map((j) => j.id).join();
    if (el.dataset.key !== key) {
      el.style.setProperty('--mcols', b.pool.length <= 120 ? 30 : b.pool.length <= 200 ? 40 : 60);
      el.dataset.key = key;
      el.style.setProperty('--cols', b.pool.length <= 40 ? 8 : b.pool.length <= 60 ? 10 : b.pool.length <= 100 ? 12 : b.pool.length <= 170 ? 15 : 20);
      el.innerHTML = b.pool.map((j, i) => `<i class="tile" style="--i:${i}" data-id="${j.id}"></i>`).join('');
      void el.offsetWidth;
    }
    const open = new Set(b.open.map((j) => j.id));
    el.querySelectorAll('.tile').forEach((t) => {
      t.classList.toggle('is-open', open.has(t.dataset.id));
      t.classList.toggle('is-extra', extra.has(t.dataset.id));
    });
  }

  // Tap a tile to read which job it is and what closed it. Extra detail: the lists say the same.
  function boardTips(el, out, getState) {
    const show = (e) => {
      const t = e.target.closest('.tile');
      if (!t) return;
      const { b, p } = getState();
      const j = b.pool.find((x) => x.id === t.dataset.id);
      if (!j) return;
      const why = b.why.get(j.id);
      el.querySelectorAll('.is-picked').forEach((x) => x.classList.remove('is-picked'));
      t.classList.add('is-picked');
      out.textContent = `${j.title}, ${j.city}, ${M.payText(j)}. ${why.length ? `Closed: ${why.map((k) => M.RULES[k].name.toLowerCase()).join(', ')}.` : 'Open to you.'}`;
    };
    el.addEventListener('click', show);
    el.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') show(e); });
  }

  const KIND = { choice: 'Your choice', work: 'Takes some work' };

  // The diagnosis: how many jobs are open, what closed the rest, what would reopen them.
  function diagnosis(root, start, { onKeep, cta = '' } = {}) {
    const p = start;
    const now = M.board(p);
    const ups = M.unlocks(p);
    const on = new Set();
    const st = M.stuck(p);
    const max = now.reasons[0]?.count || 1;
    const demand = M.skillDemand([...now.open, ...now.near]).filter((s) => !(p.skills || []).some((x) => x.toLowerCase() === s.skill.toLowerCase())).slice(0, 4);
    const base = now.open.length + now.near.length;
    const others = now.open.length < 5 ? M.otherWork(p) : [];
    const nearText = now.near.length ? `You miss another <strong>${now.near.length}</strong> by just one rule.` : now.open.length === now.total ? 'You pass every rule on all of them.' : 'Every other job closes on more than one rule.';
    const hard = now.reasons.filter((r) => r.near).map((r) => r.name.toLowerCase()).slice(0, 3).join(', ');
    root.innerHTML = `
      <section class="verdict">
        <div class="wrap verdict__grid">
          <div>
            <h1 id="verdictTitle" tabindex="-1"><span class="verdict__n" data-open>${now.open.length}</span> of <span data-total>${now.total}</span> sample ${esc(roleText(p))}${p.jobTypes?.length === 1 && p.jobTypes[0] === 'internship' ? 'internships' : 'jobs'} ${now.open.length === 1 ? 'is' : 'are'} open to you${now.open.length ? '' : ' yet'}.</h1>
            <p class="verdict__sub" data-near>${nearText}</p>
            <div class="verdict__cta">${cta}</div>
          </div>
          <div class="boardbox">
            <div class="board board--big" data-board aria-hidden="true"></div>
            <p class="boardbox__tip" data-tip>Each tile is one sample job. Lit means none of your answers closes it. Tap one to see why.</p>
          </div>
        </div>
      </section>
      <div class="wrap diag">
        ${st ? `<section class="stuck"><h2>${esc(st.title)}</h2><p>${esc(st.body)}</p></section>` : ''}
        ${ups.length ? `<section class="diag__block">
          <h2>What would reopen jobs</h2>
          <p class="diag__lead">Tap one to try it. You can combine them.</p>
          <div class="unlocks">${ups.map((u) => `<button type="button" class="unlock" aria-pressed="false" data-unlock="${esc(u.id)}">
            <span class="unlock__gain">+${u.gain}</span><span class="unlock__body"><strong>${esc(u.title)}</strong><small>${esc(u.note)}</small></span><span class="unlock__kind">${KIND[u.kind]}</span></button>`).join('')}</div>
          <div class="keep" data-keep hidden><div class="board board--mini" data-mini aria-hidden="true"></div><p aria-live="polite" data-keepn></p><button type="button" class="btn btn--sun btn--sm" data-keepgo>Save my choices</button></div>
        </section>` : now.open.length < now.total ? `<section class="diag__block"><h2>No quick change reopens a job</h2><p class="diag__lead">${hard ? `The closest ${plural(now.near.length, 'job')} miss on something you can’t change today: ${esc(hard)}.` : 'Every closed job misses two rules or more. The biggest one is first in the list below.'}</p></section>` : ''}
        ${others.length ? `<section class="diag__block">
          <h2>Other work with jobs open to you</h2>
          <p class="diag__lead">Same answers, different work. You can switch back any time.</p>
          <div class="unlocks">${others.map((o, i) => `<button type="button" class="unlock" data-other="${i}"><span class="unlock__gain">${o.n}</span><span class="unlock__body"><strong>${esc(o.role)}</strong><small>${plural(o.n, 'sample job')} open so far</small></span><span class="unlock__kind">Switch to this</span></button>`).join('')}</div>
        </section>` : ''}
        ${now.reasons.length ? `<section class="diag__block">
          <h2>What closed the others</h2>
          <p class="diag__lead">One job can close for more than one reason.</p>
          <ul class="bars">${now.reasons.slice(0, 8).map((r) => `<li><span class="bars__n">${r.count}</span><span class="bars__t">${esc(r.phrase)}</span><span class="bars__bar" aria-hidden="true"><i style="width:${(r.count / max) * 100}%"></i></span>${r.near ? `<span class="bars__near">${r.near} only for this</span>` : '<span></span>'}</li>`).join('')}</ul>
        </section>` : ''}
        ${demand.length && base ? `<section class="diag__block">
          <h2>Skills to learn next</h2>
          <p class="diag__lead">Asked for most by the ${plural(base, 'job')} ${!now.near.length ? 'open to you' : now.open.length ? 'open to you or one rule away' : 'closest to you'}, and not on your list.</p>
          <ul class="demand">${demand.map((d) => `<li><strong>${esc(d.skill)}</strong><span>${d.count} of ${base} jobs</span></li>`).join('')}</ul>
        </section>` : ''}
      </div>`;

    const boardEl = root.querySelector('[data-board]');
    let state = { b: now, p };
    board(boardEl, now);
    boardTips(boardEl, root.querySelector('[data-tip]'), () => state);
    const merged = (list) => list.reduce((a, u) => {
      const patch = { ...u.patch };
      ['cities', 'modes', 'jobTypes'].forEach((k) => { if (patch[k]) patch[k] = [...new Set([...(a[k] || []), ...patch[k]])]; });
      return { ...a, ...patch };
    }, { ...p });
    root.querySelectorAll('[data-unlock]').forEach((btn) => btn.addEventListener('click', () => {
      const id = btn.dataset.unlock;
      on.has(id) ? on.delete(id) : on.add(id);
      btn.setAttribute('aria-pressed', String(on.has(id)));
      const picked = ups.filter((u) => on.has(u.id)), later = picked.filter((u) => u.kind === 'work');
      const trial = merged(picked);
      const b = M.board(trial);
      const was = new Set(now.open.map((j) => j.id));
      state = { b, p: trial };
      const extra = new Set(b.open.filter((j) => !was.has(j.id)).map((j) => j.id));
      board(boardEl, b, extra);
      board(root.querySelector('[data-mini]'), b, extra);
      root.querySelector('[data-open]').textContent = b.open.length;
      root.querySelector('[data-total]').textContent = b.total;
      root.querySelector('[data-near]').innerHTML = on.size ? `That’s <strong>${b.open.length - now.open.length} more</strong> with what you’re trying out.` : nearText;
      root.querySelector('[data-keep]').hidden = !on.size;
      // Choices can be saved now. Things that take work can't: they'd make the answers untrue.
      root.querySelector('[data-keepgo]').hidden = later.length === picked.length;
      root.querySelector('[data-keepn]').innerHTML = `<strong>${plural(b.open.length, 'job')} open, up from ${now.open.length}.</strong>${later.length ? ' Update your answer once the work part is done.' : ''}`;
    }));
    root.querySelectorAll('[data-other]').forEach((btn) => btn.addEventListener('click', () => onKeep?.({ ...p, ...others[btn.dataset.other].patch }, true)));
    root.querySelector('[data-keepgo]')?.addEventListener('click', () => onKeep?.(merged(ups.filter((u) => on.has(u.id) && u.kind === 'choice'))));
  }

  function callSheet(p) {
    const s = M.callSheet(p);
    return `<div class="paper">
      <p class="paper__title">HR call sheet</p>
      <dl class="qa">${s.rows.map((r) => `<div><dt>${esc(r.q)}</dt><dd>${esc(r.a)}${r.tip ? `<small>${esc(r.tip)}</small>` : ''}</dd></div>`).join('')}</dl>
      <p class="paper__h">Ask them</p>
      <ul class="paper__ask">${s.ask.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>
      <p class="paper__warn">If they ask for a fee, a deposit or an OTP, hang up. Real employers don’t.</p>
    </div>`;
  }

  const rules = (rows) => `<table class="rules"><thead><tr><td></td><th scope="col">They want</th><th scope="col">You</th></tr></thead><tbody>${rows.map((r) => `<tr class="is-${r.state}"><th scope="row">${esc(r.name)}</th><td>${esc(r.want)}</td><td><span class="sr">${{ ok: 'Pass: ', no: 'Miss: ', ask: 'To check: ' }[r.state]}</span>${esc(r.you)}</td></tr>`).join('')}</tbody></table>`;

  window.V = { esc, plural, board, boardTips, diagnosis, callSheet, rules };
})();
