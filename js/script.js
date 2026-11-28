// ---------- Year ----------
document.getElementById('year').textContent = new Date().getFullYear();

// ---------- Scroll progress bar ----------
const progressBar = document.getElementById('progressBar');
const nav = document.getElementById('nav');

function onScroll(){
  const scrollTop = window.scrollY;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
  progressBar.style.width = pct + '%';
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
const recsTrack = document.getElementById('recsTrack');
if (recsTrack){
  const controls = document.getElementById('recsControls');
  const prev = document.getElementById('recsPrev');
  const next = document.getElementById('recsNext');
  const dots = document.getElementById('recsDots');
  const cards = Array.from(recsTrack.children);
  const step = () => cards[0].offsetWidth + parseFloat(getComputedStyle(recsTrack).columnGap || 20);
  const smooth = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

  dots.innerHTML = cards.map(() => '<i></i>').join('');
  controls.hidden = false;

  function sync(){
    const max = recsTrack.scrollWidth - recsTrack.clientWidth;
    const atEnd = recsTrack.scrollLeft >= max - 4;
    const i = atEnd ? cards.length - 1 : Math.round(recsTrack.scrollLeft / step());
    Array.from(dots.children).forEach((d, k) => d.classList.toggle('on', k === i));
    prev.disabled = recsTrack.scrollLeft <= 4;
    next.disabled = atEnd;
  }
  prev.addEventListener('click', () => recsTrack.scrollBy({ left: -step(), behavior: smooth() }));
  next.addEventListener('click', () => recsTrack.scrollBy({ left: step(), behavior: smooth() }));
  recsTrack.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight'){ e.preventDefault(); next.click(); }
    if (e.key === 'ArrowLeft'){ e.preventDefault(); prev.click(); }
  });
  recsTrack.addEventListener('scroll', sync, { passive: true });
  window.addEventListener('resize', sync);
  sync();
}
