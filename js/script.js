// ---------- Year ----------
document.getElementById('year').textContent = new Date().getFullYear();

// ---------- Scroll progress bar ----------
const progressBar = document.getElementById('progressBar');
const nav = document.getElementById('nav');
const brand = document.getElementById('brand');
const brandRing = document.getElementById('brandRing');

function onScroll(){
  const scrollTop = window.scrollY;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
  progressBar.style.width = pct + '%';
  if (brandRing){
    brandRing.style.strokeDashoffset = 100 - pct;
    brand.title = Math.round(100 - pct) + '% left to scroll';
  }
  nav.classList.toggle('scrolled', scrollTop > 10);
}
document.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// ---------- Mobile nav toggle ----------
const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');

navToggle.addEventListener('click', () => {
  navLinks.classList.toggle('open');
});
navLinks.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => navLinks.classList.remove('open'));
});

// ---------- Reveal on scroll ----------
const revealEls = document.querySelectorAll('.reveal');
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting){
      entry.target.classList.add('in-view');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.15 });
revealEls.forEach(el => revealObserver.observe(el));

// ---------- Animated counters ----------
const counters = document.querySelectorAll('.stat-num');
const counterObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    const el = entry.target;
    const target = parseInt(el.getAttribute('data-count'), 10);
    const suffix = el.getAttribute('data-suffix') || '';
    const duration = 1200;
    const start = performance.now();

    function tick(now){
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = Math.round(target * eased);
      el.textContent = value + suffix;
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    counterObserver.unobserve(el);
  });
}, { threshold: 0.5 });
counters.forEach(el => counterObserver.observe(el));

// ---------- Collapsible "earlier experience" ----------
const earlier = document.getElementById('earlierExperience');
if (earlier){
  const list = earlier.querySelector('.earlier-list');
  const items = Array.from(list.children);
  items.slice(1).forEach(li => li.style.display = 'none');

  const toggle = document.createElement('button');
  toggle.textContent = 'View earlier experience (2016 – 2020)';
  toggle.className = 'btn btn-ghost';
  toggle.style.marginTop = '16px';
  toggle.style.fontSize = '0.85rem';
  toggle.style.padding = '10px 18px';
  earlier.querySelector('.timeline-content').appendChild(toggle);

  items[0].style.display = 'none';
  let expanded = false;

  toggle.addEventListener('click', () => {
    expanded = !expanded;
    items.forEach(li => li.style.display = expanded ? '' : 'none');
    toggle.textContent = expanded
      ? 'Hide earlier experience'
      : 'View earlier experience (2016 – 2020)';
  });
}

// ---------- Email: assembled at runtime so scrapers don't read it from the HTML ----------
document.querySelectorAll('.js-mail').forEach(a => {
  const addr = a.dataset.u + '@' + a.dataset.d;
  a.href = 'mailto:' + addr;
  const v = a.querySelector('.contact-value');
  if (v) v.textContent = addr;
});


// ---------- Recommendations carousel ----------
const recsCarousel = document.getElementById('recsCarousel');
if (recsCarousel){
  const track = document.getElementById('recsTrack');
  const prev = document.getElementById('recsPrev');
  const next = document.getElementById('recsNext');
  const bar = document.getElementById('recsBar');
  const progress = document.getElementById('recsProgress');
  const current = document.getElementById('recsCurrent');
  const cards = Array.from(track.querySelectorAll('.rec-card'));
  const pad = n => String(n).padStart(2, '0');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  recsCarousel.classList.add('js');
  document.getElementById('recsTotal').textContent = pad(cards.length);
  progress.innerHTML = cards.map((c, i) =>
    `<button type="button" aria-label="Go to recommendation ${i + 1}"></button>`).join('');
  const segs = Array.from(progress.children);
  prev.hidden = next.hidden = bar.hidden = false;

  // --- "Read more" on long cards ---
  function setupClamp(){
    cards.forEach(card => {
      const body = card.querySelector('.rec-body');
      const btn = card.querySelector('.rec-more');
      if (body.classList.contains('is-open')) return;
      body.classList.remove('is-clamped');
      const limit = parseFloat(getComputedStyle(recsCarousel).getPropertyValue('--rec-clamp'));
      const long = body.scrollHeight > limit + 24;
      body.classList.toggle('is-clamped', long);
      btn.hidden = !long;
    });
  }
  function setOpen(card, open){
    const body = card.querySelector('.rec-body');
    const btn = card.querySelector('.rec-more');
    btn.setAttribute('aria-expanded', open);
    btn.querySelector('.rec-more-label').textContent = open ? 'Show less' : 'Read more';
    body.classList.toggle('is-open', open);
    body.style.maxHeight = open ? body.scrollHeight + 'px' : '';
    if (open) body.addEventListener('transitionend', () => {
      if (body.classList.contains('is-open')) body.style.maxHeight = 'none';
    }, { once: true });
  }
  cards.forEach(card => {
    const body = card.querySelector('.rec-body');
    const btn = card.querySelector('.rec-more');
    btn.addEventListener('click', () => setOpen(card, btn.getAttribute('aria-expanded') !== 'true'));
    // the original-language <details> changes height while open
    const det = card.querySelector('details');
    if (det) det.addEventListener('toggle', () => {
      if (body.classList.contains('is-open')) body.style.maxHeight = 'none';
    });
  });

  // --- Position, arrows, counter ---
  const step = () => cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : track.clientWidth;
  const index = () => Math.round(track.scrollLeft / step());
  function goTo(i){
    i = Math.max(0, Math.min(cards.length - 1, i));
    track.scrollTo({ left: cards[i].offsetLeft - cards[0].offsetLeft, behavior: reduced ? 'auto' : 'smooth' });
  }
  function sync(){
    const max = track.scrollWidth - track.clientWidth;
    const atStart = track.scrollLeft <= 4;
    const atEnd = track.scrollLeft >= max - 4;
    const i = atEnd ? cards.length - 1 : index();
    recsCarousel.classList.toggle('at-start', atStart);
    recsCarousel.classList.toggle('at-end', atEnd);
    prev.disabled = atStart;
    next.disabled = atEnd;
    current.textContent = pad(i + 1);
    segs.forEach((s, k) => { s.classList.toggle('on', k <= i); s.setAttribute('aria-current', k === i ? 'true' : 'false'); });
    const view = track.getBoundingClientRect();
    cards.forEach((c, k) => {
      const r = c.getBoundingClientRect();
      c.classList.toggle('is-active', k === i);
      const inView = r.right > view.left + 40 && r.left < view.right - 40;
      c.classList.toggle('is-visible', r.left >= view.left - 4 && r.right <= view.right + 4);
      // an expanded card that leaves the view folds back so it doesn't leave a tall gap
      if (!inView && c.querySelector('.rec-body.is-open')) setOpen(c, false);
    });
  }
  prev.addEventListener('click', () => goTo(index() - 1));
  next.addEventListener('click', () => goTo(index() + 1));
  segs.forEach((s, k) => s.addEventListener('click', () => goTo(k)));
  track.addEventListener('keydown', e => {
    if (e.target !== track) return;
    if (e.key === 'ArrowRight'){ e.preventDefault(); goTo(index() + 1); }
    if (e.key === 'ArrowLeft'){ e.preventDefault(); goTo(index() - 1); }
  });
  let ticking = false;
  track.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { sync(); ticking = false; });
  }, { passive: true });

  // --- Mouse drag (touch already swipes natively) ---
  if (window.matchMedia('(pointer: fine)').matches){
    track.classList.add('draggable');
    let startX = 0, startScroll = 0, moved = false, down = false;
    track.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('button, summary, a')) return;
      down = true; moved = false; startX = e.clientX; startScroll = track.scrollLeft;
    });
    window.addEventListener('pointermove', e => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) > 6){ moved = true; track.classList.add('dragging'); }
      if (moved) track.scrollLeft = startScroll - dx;
    });
    window.addEventListener('pointerup', e => {
      if (!down) return;
      down = false;
      if (!moved) return;
      track.classList.remove('dragging');
      const dx = e.clientX - startX;
      const from = Math.round(startScroll / step());
      goTo(Math.abs(dx) > 60 ? from + (dx < 0 ? 1 : -1) : from);
    });
    track.addEventListener('click', e => { if (moved){ e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  }

  window.addEventListener('resize', () => { setupClamp(); sync(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { setupClamp(); sync(); });
  setupClamp();
  sync();
}

// ---------- Show more: long sections start trimmed ----------
function trimSection(items, keep, after, noun){
  const extra = items.slice(keep);
  if (!extra.length) return;
  const more = `Show ${extra.length} more ${noun}`;
  extra.forEach(el => el.classList.add('is-trimmed'));
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'show-more';
  btn.setAttribute('aria-expanded', 'false');
  btn.textContent = '+ ' + more;
  after.insertAdjacentElement('afterend', btn);
  btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') !== 'true';
    extra.forEach(el => {
      el.classList.toggle('is-trimmed', !open);
      if (open) el.classList.add('in-view');
    });
    btn.setAttribute('aria-expanded', open);
    btn.textContent = open ? '− Show less' : '+ ' + more;
  });
}
const timeline = document.querySelector('#experience .timeline');
if (timeline) trimSection(Array.from(timeline.querySelectorAll(':scope > .timeline-item')), 2, timeline, 'roles');
const skillsGrid = document.querySelector('#skills .skills-grid');
if (skillsGrid) trimSection(Array.from(skillsGrid.querySelectorAll(':scope > .skill-card:not(.skill-card-wide)')), 3, skillsGrid, 'skill groups');

// ---------- Workspace: on laptops, a side index and one section at a time ----------
const ws = document.getElementById('ws');
if (ws){
  const names = { about: 'about', lead: 'leadership', products: 'products', experience: 'experience',
    recommendations: 'recommendations', postmortem: 'postmortem', skills: 'skills', contact: 'contact' };
  const panels = Array.from(document.querySelectorAll('#wsPanels > section[id]'));
  const ids = panels.map(p => p.id);
  const wsNav = document.getElementById('wsNav');
  const pad2 = n => String(n).padStart(2, '0');
  const mq = window.matchMedia('(min-width: 1100px)');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let paged = false;
  let current = null;

  wsNav.innerHTML = '<p>career.spec.ts</p>' +
    ids.map((id, i) => `<a href="#${id}">${names[id] || id}<span>${pad2(i + 1)}</span></a>`).join('') +
    '<div class="ws-progress"><i></i></div>';
  const progressFill = wsNav.querySelector('.ws-progress i');

  panels.forEach((panel, i) => {
    const pager = document.createElement('nav');
    pager.className = 'ws-pager';
    pager.setAttribute('aria-label', 'Section navigation');
    const prevId = ids[i - 1], nextId = ids[i + 1];
    pager.innerHTML =
      (prevId ? `<a href="#${prevId}">← ./${names[prevId]}</a>` : '') +
      (nextId ? `<a class="next" href="#${nextId}">Next: ./${names[nextId]} →</a>` : '');
    (panel.querySelector(':scope > .container') || panel).appendChild(pager);
  });

  function show(id, scroll){
    if (!ids.includes(id)) id = ids[0];
    current = id;
    panels.forEach(p => p.classList.toggle('is-current', p.id === id));
    wsNav.querySelectorAll('a').forEach(a => a.setAttribute('aria-current', a.getAttribute('href') === '#' + id));
    document.querySelectorAll('#navLinks a').forEach(a => a.setAttribute('aria-current', a.hash === '#' + id));
    progressFill.style.width = ((ids.indexOf(id) + 1) / ids.length * 100) + '%';
    document.getElementById(id).querySelectorAll('.reveal').forEach(el => el.classList.add('in-view'));
    // the recommendations carousel measures its cards, so it needs a nudge once visible
    window.dispatchEvent(new Event('resize'));
    onScroll();
    if (scroll){
      const top = ws.getBoundingClientRect().top + window.scrollY - 72;
      window.scrollTo({ top, behavior: reducedMotion ? 'auto' : 'smooth' });
      if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
    }
  }

  function setMode(){
    paged = mq.matches;
    document.body.classList.toggle('paged', paged);
    if (paged) show(current || location.hash.slice(1), false);
    else {
      document.querySelectorAll('[aria-current]').forEach(a => a.removeAttribute('aria-current'));
    }
  }

  document.addEventListener('click', e => {
    if (!paged) return;
    const a = e.target.closest('a[href*="#"]');
    if (!a) return;
    const url = new URL(a.href, location.href);
    if (url.pathname !== location.pathname) return;
    const id = url.hash.slice(1);
    if (!ids.includes(id)) return;
    e.preventDefault();
    navLinks.classList.remove('open');
    show(id, true);
  });
  window.addEventListener('hashchange', () => {
    const id = location.hash.slice(1);
    if (paged && ids.includes(id) && id !== current) show(id, true);
  });
  mq.addEventListener('change', setMode);
  setMode();
  if (paged && ids.includes(location.hash.slice(1))) window.addEventListener('load', () => show(location.hash.slice(1), true));
}
