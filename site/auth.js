// J. sign up and log in: mobile number, a 6-digit SMS code, then your name (first time only).
// No email, no password. Phone sign-up and log-in are the same flow.
//   J.mountAuth(container, { title, sub, onSuccess(result), onCancel })  // inline, e.g. login.html
//   J.openAuth({ title, sub, onSuccess(result), onCancel })              // in a dialog
// onSuccess gets { session, isNew }.
(function () {
  const RESEND_SECONDS = 30;
  const PHONE_ERRORS = {
    invalid: 'Enter a 10-digit Indian mobile number, like 98765 43210.',
    rate_limited: 'Too many codes asked for. Wait a few minutes and try again.',
    network: 'We couldn’t send the code. Check your internet and try again.',
  };
  const CODE_ERRORS = {
    short: 'Enter all 6 digits from the SMS.',
    wrong_code: 'That code doesn’t match. Check the SMS, or resend the code.',
    expired: 'That code has expired. Tap Resend code to get a new one.',
    too_many: 'Too many wrong tries. Wait 10 minutes, then resend the code.',
    network: 'We couldn’t check the code. Check your internet and try again.',
  };
  let uid = 0;

  const html = (id, o) => `${o.top || ''}
    <form class="auth__step" data-step="phone" novalidate>
      <${o.page ? 'h1' : 'h2'} class=\"auth__title\" id="${id}-t1">${o.title || 'Log in or sign up'}</${o.page ? 'h1' : 'h2'}>
      <p class="auth__sub">${o.sub || 'We’ll text you a 6-digit code.'}</p>
      <label class="field__label" for="${id}-phone">Mobile number (+91)</label>
      <div class="phone">
        <span class="phone__cc" aria-hidden="true">+91</span>
        <input id="${id}-phone" name="phone" type="tel" inputmode="numeric" autocomplete="tel-national"
               placeholder="98765 43210" maxlength="16" aria-describedby="${id}-perr" required>
      </div>
      <p class="field__err" id="${id}-perr" aria-live="polite"></p>
      <button class="btn btn--ink btn--lg btn--wide" type="submit">Send code</button>
      <p class="auth__consent">By continuing you agree to our <a href="legal.html#terms" target="_blank" rel="noopener">Terms</a> and <a href="legal.html#privacy" target="_blank" rel="noopener">Privacy Policy</a>.</p>
    </form>

    <form class="auth__step" data-step="code" novalidate hidden>
      <${o.page ? 'h1' : 'h2'} class=\"auth__title\" id="${id}-t2">Enter your code</${o.page ? 'h1' : 'h2'}>
      <p class="auth__sub">Sent to <strong data-sent></strong>. <button type="button" class="linkbtn" data-change>Change number</button></p>
      ${J.IS_PROTOTYPE ? '<p class="auth__demo">This is a demo, so no SMS comes. Type any 6 digits.</p>' : ''}
      <label class="field__label" for="${id}-code">6-digit code</label>
      <input class="code" id="${id}-code" name="code" type="text" inputmode="numeric" autocomplete="one-time-code"
             spellcheck="false" aria-describedby="${id}-cerr ${id}-cstat" required>
      <p class="field__err" id="${id}-cerr" aria-live="polite"></p>
      <button class="btn btn--ink btn--lg btn--wide" type="submit">Verify and continue</button>
      <p class="auth__resend"><button type="button" class="linkbtn" data-resend disabled>Resend code in 30s</button></p>
      <p class="auth__status" id="${id}-cstat" aria-live="polite"></p>
    </form>

    <form class="auth__step" data-step="name" novalidate hidden>
      <${o.page ? 'h1' : 'h2'} class=\"auth__title\" id="${id}-t3">What’s your name?</${o.page ? 'h1' : 'h2'}>
      <p class="auth__sub">As it is on your resume.</p>
      <label class="field__label" for="${id}-name">Full name</label>
      <input id="${id}-name" name="name" type="text" autocomplete="name" maxlength="60" aria-describedby="${id}-nerr" required>
      <p class="field__err" id="${id}-nerr" aria-live="polite"></p>
      <button class="btn btn--ink btn--lg btn--wide" type="submit">Continue</button>
    </form>`;

  const busy = (btn, label) => { btn.dataset.label ??= btn.textContent; btn.disabled = true; btn.textContent = label; btn.setAttribute('aria-busy', 'true'); };
  const idle = (btn) => { btn.disabled = false; if (btn.dataset.label) btn.textContent = btn.dataset.label; btn.removeAttribute('aria-busy'); };
  const setErr = (input, el, msg) => {
    el.textContent = msg || '';
    if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
  };

  J.mountAuth = function (root, o = {}) {
    const id = `auth${++uid}`;
    root.innerHTML = html(id, o);
    const step = (n) => root.querySelector(`[data-step="${n}"]`);
    const phoneIn = root.querySelector(`#${id}-phone`), codeIn = root.querySelector(`#${id}-code`), nameIn = root.querySelector(`#${id}-name`);
    const perr = root.querySelector(`#${id}-perr`), cerr = root.querySelector(`#${id}-cerr`), cstat = root.querySelector(`#${id}-cstat`), nerr = root.querySelector(`#${id}-nerr`);
    const resend = root.querySelector('[data-resend]');
    let phone, timer, webOtp, result;

    const label = (n) => o.onStep?.(`${id}-t${n}`);
    function goStep(n, focusEl) {
      ['phone', 'code', 'name'].forEach((s) => { step(s).hidden = s !== n; });
      label({ phone: 1, code: 2, name: 3 }[n]);
      focusEl?.focus();
    }

    function startResendTimer(seconds) {
      clearInterval(timer);
      let left = seconds;
      if (left <= 0) { resend.disabled = false; resend.textContent = 'Resend code'; return; }
      resend.disabled = true;
      resend.textContent = `Resend code in ${left}s`;
      timer = setInterval(() => {
        left -= 1;
        if (left <= 0) { clearInterval(timer); resend.disabled = false; resend.textContent = 'Resend code'; }
        else resend.textContent = `Resend code in ${left}s`;
      }, 1000);
    }

    // Chrome on Android can read the code from the SMS (the SMS must end with "@<domain> #<code>").
    function listenForSms() {
      if (!('OTPCredential' in window)) return;
      webOtp?.abort();
      webOtp = new AbortController();
      navigator.credentials.get({ otp: { transport: ['sms'] }, signal: webOtp.signal })
        .then((otp) => { if (otp?.code) { codeIn.value = otp.code; step('code').requestSubmit(); } })
        .catch(() => {});
    }

    function showCode(p, resendAfter) {
      phone = p;
      root.querySelector('[data-sent]').textContent = J.formatPhone(p);
      codeIn.value = ''; setErr(codeIn, cerr, ''); cstat.textContent = '';
      goStep('code', codeIn);
      startResendTimer(resendAfter);
      listenForSms();
    }

    const finish = () => { clearInterval(timer); webOtp?.abort(); o.onSuccess?.(result); };

    phoneIn.addEventListener('input', () => { if (perr.textContent) setErr(phoneIn, perr, ''); });
    codeIn.addEventListener('input', () => {
      codeIn.value = codeIn.value.replace(/\D/g, '').slice(0, 6);
      if (cerr.textContent) setErr(codeIn, cerr, '');
      if (codeIn.value.length === 6) step('code').requestSubmit();
    });
    nameIn.addEventListener('input', () => { if (nerr.textContent) setErr(nameIn, nerr, ''); });

    step('phone').addEventListener('submit', async (e) => {
      e.preventDefault();
      const p = J.normalisePhone(phoneIn.value);
      if (!p) { setErr(phoneIn, perr, PHONE_ERRORS.invalid); phoneIn.focus(); return; }
      const btn = e.target.querySelector('[type=submit]');
      busy(btn, 'Sending…');
      try {
        const res = await J.sendOtp(p);
        if (!res.ok) { setErr(phoneIn, perr, PHONE_ERRORS[res.error] || PHONE_ERRORS.network); phoneIn.focus(); return; }
        showCode(p, res.resendAfter || RESEND_SECONDS);
      } catch { setErr(phoneIn, perr, PHONE_ERRORS.network); }
      finally { idle(btn); }
    });

    step('code').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = e.target.querySelector('[type=submit]');
      if (btn.disabled) return;
      if (codeIn.value.length !== 6) { setErr(codeIn, cerr, CODE_ERRORS.short); codeIn.focus(); return; }
      busy(btn, 'Verifying…');
      let res;
      try { res = await J.verifyOtp(phone, codeIn.value); } catch { res = { ok: false, error: 'network' }; }
      finally { idle(btn); }
      if (!res.ok) { setErr(codeIn, cerr, CODE_ERRORS[res.error] || CODE_ERRORS.network); codeIn.focus(); codeIn.select(); return; }
      result = { session: res.session, isNew: res.isNew };
      clearInterval(timer); webOtp?.abort();
      if (res.needsName) goStep('name', nameIn); else finish();
    });

    step('name').addEventListener('submit', async (e) => {
      e.preventDefault();
      const v = nameIn.value.trim();
      if (v.length < 2) { setErr(nameIn, nerr, 'Enter your name as it should appear on applications.'); nameIn.focus(); return; }
      const btn = e.target.querySelector('[type=submit]');
      busy(btn, 'Saving…');
      try { await J.setName(v); finish(); }
      catch { setErr(nameIn, nerr, 'We couldn’t save your name. Try again.'); }
      finally { idle(btn); }
    });

    resend.addEventListener('click', async () => {
      resend.disabled = true; resend.textContent = 'Sending…';
      try {
        const res = await J.sendOtp(phone);
        if (!res.ok) throw new Error(res.error);
        cstat.textContent = `New code sent to ${J.formatPhone(phone)}.`;
        startResendTimer(res.resendAfter || RESEND_SECONDS);
        listenForSms();
      } catch {
        resend.disabled = false; resend.textContent = 'Resend code';
        cstat.textContent = 'We couldn’t resend the code. Try again.';
      }
      codeIn.focus();
    });

    root.querySelector('[data-change]').addEventListener('click', () => { clearInterval(timer); webOtp?.abort(); goStep('phone', phoneIn); });

    // Verified earlier but closed before giving a name: pick up at the name step, no second SMS.
    const recent = J.recentOtp();
    if (J.getSession() && !J.getUser()?.name) {
      result = { session: J.getSession(), isNew: true };
      goStep('name', o.autofocus === false ? null : nameIn);
    } else if (recent) {
      phoneIn.value = `${recent.phone.slice(0, 5)} ${recent.phone.slice(5)}`;
      showCode(recent.phone, Math.max(0, RESEND_SECONDS - Math.round((Date.now() - recent.at) / 1000)));
    } else {
      goStep('phone', o.autofocus === false ? null : phoneIn);
    }

    return {
      isOnFirstStep: () => !step('phone').hidden,
      isOnNameStep: () => !step('name').hidden,
      stop: () => { clearInterval(timer); webOtp?.abort(); },
    };
  };

  // Dialog wrapper, used on the landing page and in the questionnaire.
  let dlg;
  J.openAuth = function (o = {}) {
    if (!dlg) {
      document.body.insertAdjacentHTML('beforeend', `
        <dialog class="auth" id="authDialog">
          <div class="auth__inner">
            <button type="button" class="auth__close" aria-label="Close">
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>
            </button>
            <div class="auth__body"></div>
          </div>
        </dialog>`);
      dlg = document.getElementById('authDialog');
      dlg.querySelector('.auth__close').addEventListener('click', () => dlg.close());
    }
    let done = false;
    const ctrl = J.mountAuth(dlg.querySelector('.auth__body'), {
      ...o,
      onStep: (labelId) => dlg.setAttribute('aria-labelledby', labelId),
      onSuccess: (r) => { done = true; dlg.close(); o.onSuccess?.(r); },
    });
    // Backdrop tap closes only on the first step, so a half-entered code isn't lost.
    dlg.onclick = (e) => { if (e.target === dlg && ctrl.isOnFirstStep()) dlg.close(); };
    dlg.onclose = () => { ctrl.stop(); if (!done) (ctrl.isOnNameStep() && o.onNameCancel ? o.onNameCancel() : o.onCancel?.()); };
    dlg.showModal();
    dlg.querySelector('.auth__step:not([hidden]) input')?.focus();
  };
})();
