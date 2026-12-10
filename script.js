const $ = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => [...root.querySelectorAll(selector)];
const prefersReducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

/* ==========================================================================
   Header Scroll State & Mobile Menu
   ========================================================================== */

const header = $('#header');
const nav = $('#nav');
const menuBtn = $('#menu');
const navLinks = all('a[href^="#"]', nav);
const navIndicator = $('.nav-indicator', nav);

function updateHeaderState() {
  header.classList.toggle('is-scrolled', window.scrollY > 24);
}
window.addEventListener('scroll', updateHeaderState, { passive: true });
updateHeaderState();

function setMenu(open) {
  nav.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
}

menuBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  setMenu(menuBtn.getAttribute('aria-expanded') === 'false');
});

document.addEventListener('click', (e) => {
  if (nav.classList.contains('open') && !nav.contains(e.target) && !menuBtn.contains(e.target)) {
    setMenu(false);
  }
});

navLinks.forEach((link) => {
  link.addEventListener('click', () => {
    if (nav.classList.contains('open')) setMenu(false);
  });
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menuBtn.focus();
  }
});

/* ==========================================================================
   ScrollSpy via IntersectionObserver + Sliding Nav Indicator
   ========================================================================== */

let activeLink = navLinks[0];

function moveIndicator(target) {
  if (!navIndicator || !target || matchMedia('(max-width: 920px)').matches) return;
  const x = target.offsetLeft;
  const w = target.offsetWidth;
  navIndicator.style.transform = `translate3d(${x}px, 0, 0) scaleX(${w})`;
  navIndicator.classList.add('is-ready');
}

function setActiveNav(link) {
  if (!link) return;
  activeLink = link;
  navLinks.forEach((a) => {
    const isCurrent = a === link;
    a.classList.toggle('active', isCurrent);
    if (isCurrent) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  });
  moveIndicator(link);
}

const observedSections = navLinks
  .map((link) => ({ link, el: $(link.getAttribute('href')) }))
  .filter((item) => item.el);

if ('IntersectionObserver' in window && observedSections.length) {
  const visibleMap = new Map();
  const spyObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        visibleMap.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
      });

      if (window.scrollY < 140) {
        setActiveNav(navLinks[0]);
        return;
      }

      let best = null;
      let bestScore = 0;
      observedSections.forEach(({ link, el }) => {
        const ratio = visibleMap.get(el.id) || 0;
        if (ratio > bestScore) {
          bestScore = ratio;
          best = link;
        }
      });

      if (best) setActiveNav(best);
    },
    {
      rootMargin: '-22% 0px -52% 0px',
      threshold: [0, 0.15, 0.35, 0.6],
    }
  );

  observedSections.forEach(({ el }) => spyObserver.observe(el));
}

window.addEventListener('resize', () => moveIndicator(activeLink), { passive: true });
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => moveIndicator(activeLink));
} else {
  moveIndicator(activeLink);
}

/* ==========================================================================
   Hero Carousel (Synchronized Text + Media Transitions, Interruptible)
   ========================================================================== */

const slides = [
  {
    caption: 'Treinamento funcional',
    summary: 'Treinamento funcional e preparação física com Gabriel Mineiro, do iniciante ao atleta.',
    mode: '',
  },
  {
    caption: 'Funcional Soccer',
    summary: 'Ganhe potência nas arrancadas e agilidade nas mudanças de direção. Segundas e quartas, às 17h.',
    mode: '2',
  },
  {
    caption: 'Preparação para corrida',
    summary: 'Prepare as pernas e o tronco para sustentar o ritmo da primeira passada até a linha de chegada.',
    mode: '5',
  },
];

const heroShots = all('.hero-shot');
const summaryEl = $('#summary');
const captionEl = $('#caption');
const indexEl = $('#index');
const trackBar = $('#trackBar');
const heroBookBtn = $('#heroBook');

let currentSlide = 0;
let textSwapTimer = null;

function changeSlide(step) {
  currentSlide = (currentSlide + step + slides.length) % slides.length;
  const slide = slides[currentSlide];

  heroShots.forEach((shot, i) => shot.classList.toggle('is-active', i === currentSlide));
  indexEl.textContent = String(currentSlide + 1).padStart(2, '0');
  trackBar.style.transform = `translateX(${currentSlide * 100}%)`;
  heroBookBtn.dataset.book = slide.mode;

  clearTimeout(textSwapTimer);

  if (prefersReducedMotion.matches) {
    summaryEl.textContent = slide.summary;
    captionEl.textContent = slide.caption;
    return;
  }

  summaryEl.classList.add('is-switching');
  captionEl.classList.add('is-switching');

  textSwapTimer = setTimeout(() => {
    summaryEl.textContent = slide.summary;
    captionEl.textContent = slide.caption;
    summaryEl.classList.remove('is-switching');
    captionEl.classList.remove('is-switching');
  }, 150);
}

$('#prev').addEventListener('click', () => changeSlide(-1));
$('#next').addEventListener('click', () => changeSlide(1));

let touchStart = null;
const heroSection = $('.hero');
heroSection.addEventListener(
  'touchstart',
  (e) => {
    touchStart = e.touches[0];
  },
  { passive: true }
);
heroSection.addEventListener('touchend', (e) => {
  if (!touchStart) return;
  const end = e.changedTouches[0];
  const dx = end.clientX - touchStart.clientX;
  const dy = end.clientY - touchStart.clientY;
  if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) {
    changeSlide(dx < 0 ? 1 : -1);
  }
  touchStart = null;
});

/* ==========================================================================
   Modalidades — Fluid Accordion + Layered Image Crossfade
   ========================================================================== */

const accItems = all('.acc-item');
const modeImgs = all('.mode-img');
const modeCode = $('#modeCode');
const modeLabel = $('#modeLabel');
const modeTag = $('#modeTag');

function openAccordionItem(targetItem) {
  const index = Number(targetItem.dataset.index);
  const photoKey = targetItem.dataset.photo;
  const tagText = targetItem.dataset.tag;
  const titleText = $('.acc-title', targetItem).textContent;

  accItems.forEach((item) => {
    const isTarget = item === targetItem;
    item.classList.toggle('is-open', isTarget);
    $('.acc-trigger', item).setAttribute('aria-expanded', String(isTarget));
  });

  modeImgs.forEach((img) => {
    img.classList.toggle('is-active', img.dataset.key === photoKey);
  });

  modeCode.textContent = `MOD // ${String(index + 1).padStart(2, '0')}`;
  modeLabel.textContent = titleText;
  modeTag.textContent = tagText;
}

accItems.forEach((item) => {
  const trigger = $('.acc-trigger', item);
  trigger.addEventListener('click', () => {
    if (item.classList.contains('is-open')) return;
    openAccordionItem(item);
  });
});

/* ==========================================================================
   Scroll Reveals (Progressive Enhancement, Once)
   ========================================================================== */

const revealNodes = all('[data-reveal]');
if (!prefersReducedMotion.matches && 'IntersectionObserver' in window && revealNodes.length) {
  document.documentElement.classList.add('has-reveal');

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      });
    },
    {
      rootMargin: '0px 0px -8% 0px',
      threshold: 0.06,
    }
  );

  revealNodes.forEach((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.94) {
      el.classList.add('is-visible');
    } else {
      revealObserver.observe(el);
    }
  });
}

/* ==========================================================================
   Accessible Dialog Helpers (Smooth Enter & Exit)
   ========================================================================== */

function closeDialogAnimated(dialogEl) {
  if (!dialogEl.open || dialogEl.classList.contains('is-closing')) return;
  if (prefersReducedMotion.matches) {
    dialogEl.close();
    return;
  }
  dialogEl.classList.add('is-closing');
  setTimeout(() => {
    dialogEl.classList.remove('is-closing');
    if (dialogEl.open) dialogEl.close();
  }, 160);
}

function wireDialogDismiss(dialogEl, closeBtn) {
  if (closeBtn) {
    closeBtn.addEventListener('click', () => closeDialogAnimated(dialogEl));
  }
  dialogEl.addEventListener('cancel', (e) => {
    e.preventDefault();
    closeDialogAnimated(dialogEl);
  });
  dialogEl.addEventListener('click', (e) => {
    if (e.target === dialogEl) closeDialogAnimated(dialogEl);
  });
}

/* ==========================================================================
   Booking Dialog + Interactive Time Chips + WhatsApp Message Builder
   ========================================================================== */

const bookingDialog = $('#bookingDialog');
const modeSelect = $('#mode');
const timeSelect = $('#time');
const timeChips = $('#timeChips');
const sendLink = $('#send');
const scheduleTimes = all('.schedule-time').map((node) => node.textContent.trim());

function updateMessage() {
  const interest =
    modeSelect.selectedIndex === 7
      ? 'Gostaria de consultar o treino VIP.'
      : 'Gostaria de agendar uma aula experimental.';

  const message = [
    'Olá, equipe CT GF Tubarão!',
    interest,
    `Modalidade — ${modeSelect.value}`,
    `Horário — ${timeSelect.value}`,
    'Podem confirmar a disponibilidade e os valores?',
  ].join('\n');

  sendLink.href = `https://wa.me/5532999688766?text=${encodeURIComponent(message)}`;
}

function renderTimeChips(options, activeValue) {
  timeChips.replaceChildren(
    ...options.map((value) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'time-chip';
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(value === activeValue));
      btn.textContent = value;
      btn.addEventListener('click', () => {
        timeSelect.value = value;
        all('.time-chip', timeChips).forEach((chip) => {
          chip.setAttribute('aria-checked', String(chip === btn));
        });
        updateMessage();
      });
      return btn;
    })
  );
}

function updateTimes(preference) {
  const selected = modeSelect.selectedIndex;
  const options =
    selected === 3
      ? [scheduleTimes[3]]
      : selected === 7
        ? [scheduleTimes[4]]
        : [...scheduleTimes.slice(0, 3), 'A combinar'];

  timeSelect.replaceChildren(...options.map((value) => new Option(value, value)));

  let activeValue = options[0];
  if (preference && options.includes(preference)) {
    activeValue = preference;
  } else if (options.includes('A combinar')) {
    activeValue = 'A combinar';
  }

  timeSelect.value = activeValue;
  renderTimeChips(options, activeValue);
  updateMessage();
}

modeSelect.addEventListener('change', () => updateTimes(timeSelect.value));
timeSelect.addEventListener('change', updateMessage);

all('[data-book]').forEach((button) => {
  button.addEventListener('click', () => {
    const raw = button.dataset.book;
    modeSelect.selectedIndex = raw === '' || raw === undefined ? 0 : Number(raw) + 1;
    updateTimes(button.dataset.time);
    bookingDialog.showModal();
  });
});

wireDialogDismiss(bookingDialog, $('#close'));

/* ==========================================================================
   Athletes Lightbox
   ========================================================================== */

const lightboxDialog = $('#lightboxDialog');
const lightboxImg = $('#lightboxImg');
const lightboxCaption = $('#lightboxCaption');

function openLightbox(src, caption) {
  lightboxImg.src = src;
  lightboxImg.alt = caption || 'Atleta do CT GF Tubarão';
  lightboxCaption.textContent = caption || '';
  lightboxDialog.showModal();
}

all('[data-lightbox]').forEach((btn) => {
  btn.addEventListener('click', () => {
    openLightbox(btn.dataset.lightbox, btn.dataset.lightboxCaption);
  });
});

all('.athlete-media img').forEach((img) => {
  img.style.cursor = 'zoom-in';
  img.addEventListener('click', () => {
    const btn = $('[data-lightbox]', img.closest('.athlete-media'));
    if (btn) openLightbox(btn.dataset.lightbox, btn.dataset.lightboxCaption);
  });
});

wireDialogDismiss(lightboxDialog, $('#closeLightbox'));
