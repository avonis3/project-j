// J. landing page behaviour.

// Sticky nav gets a rule once you scroll.
const nav = document.querySelector('.nav');
const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 8);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Signed in: buttons go to the dashboard instead of the questionnaire.
if (J.getSession() && J.getProfile()) {
  document.querySelectorAll('[data-signed-in-text]').forEach((a) => {
    a.textContent = a.dataset.signedInText;
    if (a.dataset.signedInHref) a.href = a.dataset.signedInHref;
    a.classList.add('is-signed');
  });
  document.querySelectorAll('.nav__cta').forEach((a) => { a.hidden = true; });
}

// Signed in: "Join the … list" joins straight away instead of reopening the questionnaire.
document.querySelectorAll('[data-plan]').forEach((btn) => {
  btn.addEventListener('click', async (e) => {
    if (!J.getSession() || !J.getProfile()) return;
    e.preventDefault();
    await J.joinWaitlist(btn.dataset.plan);
    window.location.href = 'app.html#profile';
  });
});

// After "Delete my account" the dashboard sends people here with ?deleted=1.
if (new URLSearchParams(location.search).get('deleted')) {
  const t = document.getElementById('toast');
  t.textContent = 'Your account was deleted and you’re logged out.';
  t.hidden = false;
  t.classList.add('is-on');
  history.replaceState(null, '', location.pathname);
  setTimeout(() => { t.classList.remove('is-on'); }, 6000);
}

// Resume version tabs (WAI-ARIA tabs pattern, arrow keys).
document.querySelectorAll('[role="tablist"]').forEach((list) => {
  const tabs = Array.from(list.querySelectorAll('[role="tab"]'));
  const select = (tab, focus) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', (e) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (step) { e.preventDefault(); select(tabs[(i + step + tabs.length) % tabs.length], true); }
      else if (e.key === 'Home') { e.preventDefault(); select(tabs[0], true); }
      else if (e.key === 'End') { e.preventDefault(); select(tabs[tabs.length - 1], true); }
    });
  });
});
