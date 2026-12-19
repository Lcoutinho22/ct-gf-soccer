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

/* ==========================================================================
   1º Aulão — Smart Vertical Video Player (Viewport Autoplay + Custom Controls)
   ========================================================================== */

const aulaoVideo = $('#aulaoVideo');
const aulaoStage = $('#aulaoStage');
const aulaoPlayBtn = $('#aulaoPlayBtn');
const aulaoMuteBtn = $('#aulaoMuteBtn');
const aulaoMuteLabel = $('#aulaoMuteLabel');
const aulaoSoundCta = $('#aulaoSoundCta');
const aulaoFullBtn = $('#aulaoFullBtn');
const aulaoProgress = $('#aulaoProgress');
const aulaoProgressBar = $('#aulaoProgressBar');

if (aulaoVideo && aulaoStage) {
  let userPaused = false;

  function syncVideoUI() {
    const isPaused = aulaoVideo.paused;
    const isUnmuted = !aulaoVideo.muted;

    aulaoStage.classList.toggle('is-paused', isPaused);
    aulaoStage.classList.toggle('is-unmuted', isUnmuted);

    aulaoPlayBtn.setAttribute('aria-label', isPaused ? 'Reproduzir vídeo' : 'Pausar vídeo');
    aulaoMuteBtn.setAttribute('aria-label', isUnmuted ? 'Silenciar vídeo' : 'Ativar som');
    aulaoMuteLabel.textContent = isUnmuted ? 'Mudo' : 'Som';

    if (aulaoSoundCta) {
      const label = $('span', aulaoSoundCta);
      if (label) label.textContent = isUnmuted && !isPaused ? 'Silenciar vídeo' : 'Assistir com som';
    }
  }

  function safePlay() {
    const promise = aulaoVideo.play();
    if (promise && typeof promise.catch === 'function') {
      promise.catch(() => {
        syncVideoUI();
      });
    }
  }

  function togglePlay() {
    if (aulaoVideo.paused) {
      userPaused = false;
      safePlay();
    } else {
      userPaused = true;
      aulaoVideo.pause();
    }
  }

  function toggleMute() {
    aulaoVideo.muted = !aulaoVideo.muted;
    if (!aulaoVideo.muted && aulaoVideo.paused) {
      userPaused = false;
      safePlay();
    }
    syncVideoUI();
  }

  aulaoPlayBtn.addEventListener('click', togglePlay);
  aulaoMuteBtn.addEventListener('click', toggleMute);

  aulaoVideo.addEventListener('click', () => {
    if (!aulaoVideo.paused && aulaoVideo.muted) {
      aulaoVideo.muted = false;
      syncVideoUI();
    } else {
      togglePlay();
    }
  });

  if (aulaoSoundCta) {
    aulaoSoundCta.addEventListener('click', () => {
      if (!aulaoVideo.muted && !aulaoVideo.paused) {
        aulaoVideo.muted = true;
      } else {
        userPaused = false;
        aulaoVideo.muted = false;
        safePlay();
      }
      syncVideoUI();
    });
  }

  aulaoFullBtn.addEventListener('click', () => {
    if (aulaoVideo.requestFullscreen) aulaoVideo.requestFullscreen();
    else if (aulaoVideo.webkitEnterFullscreen) aulaoVideo.webkitEnterFullscreen();
  });

  aulaoVideo.addEventListener('timeupdate', () => {
    if (!aulaoVideo.duration) return;
    const pct = (aulaoVideo.currentTime / aulaoVideo.duration) * 100;
    aulaoProgressBar.style.width = `${pct}%`;
    aulaoProgress.setAttribute('aria-valuenow', String(Math.round(pct)));
  });

  aulaoProgress.addEventListener('click', (e) => {
    if (!aulaoVideo.duration) return;
    const rect = aulaoProgress.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    aulaoVideo.currentTime = ratio * aulaoVideo.duration;
  });

  aulaoProgress.addEventListener('keydown', (e) => {
    if (!aulaoVideo.duration) return;
    if (e.key === 'ArrowRight') aulaoVideo.currentTime = Math.min(aulaoVideo.duration, aulaoVideo.currentTime + 3);
    if (e.key === 'ArrowLeft') aulaoVideo.currentTime = Math.max(0, aulaoVideo.currentTime - 3);
  });

  aulaoVideo.addEventListener('play', syncVideoUI);
  aulaoVideo.addEventListener('pause', syncVideoUI);
  aulaoVideo.addEventListener('volumechange', syncVideoUI);

  if (!prefersReducedMotion.matches && 'IntersectionObserver' in window) {
    const videoObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !userPaused) {
            safePlay();
          } else if (!entry.isIntersecting && !aulaoVideo.paused) {
            aulaoVideo.pause();
          }
        });
      },
      { threshold: 0.35 }
    );
    videoObserver.observe(aulaoStage);
  }

  syncVideoUI();
}

/* ==========================================================================
   Patrocinadores Master — Subtle Cursor Spotlight (Pointer Devices Only)
   ========================================================================== */

if (matchMedia('(hover: hover)').matches && !prefersReducedMotion.matches) {
  all('[data-spotlight]').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      card.style.setProperty('--my', `${e.clientY - rect.top}px`);
    });
  });
}

/* ==========================================================================
   Patrocinadores — Cinematic Infinite Carousel (Depth of Field + Drag + HUD)
   ========================================================================== */

const cinemaCarousel = $('#sponsorsCarousel');
const cinemaViewport = $('#cinemaViewport');
const cinemaTrack = $('#cinemaTrack');
const cinemaPrev = $('#cinemaPrev');
const cinemaNext = $('#cinemaNext');
const cinemaIndexEl = $('#cinemaIndex');
const cinemaTotalEl = $('#cinemaTotal');
const cinemaProgressEl = $('#cinemaProgress');
const cinemaActiveName = $('#cinemaActiveName');
const cinemaActiveRole = $('#cinemaActiveRole');
const cinemaActiveInfo = $('.cinema-active-info', cinemaCarousel || document);
const cinemaDotsWrap = $('#cinemaDots');

if (cinemaCarousel && cinemaViewport && cinemaTrack) {
  const originals = all('.cinema-slide', cinemaTrack);
  const total = originals.length;
  const CLONES = Math.min(3, total);
  const AUTOPLAY_MS = 4200;

  if (cinemaTotalEl) cinemaTotalEl.textContent = String(total).padStart(2, '0');

  // Build clones before and after for seamless infinite looping without edge gaps
  const beforeClones = originals.slice(-CLONES).map((node) => {
    const clone = node.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    clone.dataset.clone = 'true';
    return clone;
  });
  const afterClones = originals.slice(0, CLONES).map((node) => {
    const clone = node.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    clone.dataset.clone = 'true';
    return clone;
  });

  beforeClones.reverse().forEach((clone) => cinemaTrack.prepend(clone));
  afterClones.forEach((clone) => cinemaTrack.append(clone));

  const slidesAll = all('.cinema-slide', cinemaTrack);
  let pos = CLONES; // Active index inside slidesAll
  let isPaused = false;
  let isInView = false;
  let elapsed = 0;
  let lastFrame = 0;
  let hudTimer = null;
  let rafId = null;

  // Build timeline dots
  const dotButtons = originals.map((slide, idx) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'cinema-dot';
    dot.setAttribute('role', 'tab');
    dot.setAttribute('aria-label', `Ver patrocinador ${slide.dataset.name || idx + 1}`);
    dot.setAttribute('aria-selected', String(idx === 0));
    dot.addEventListener('click', () => goToReal(idx));
    return dot;
  });
  cinemaDotsWrap.replaceChildren(...dotButtons);

  function getRealIndex(p = pos) {
    return ((p - CLONES) % total + total) % total;
  }

  function getOffsetFor(targetPos) {
    const slide = slidesAll[targetPos];
    if (!slide) return 0;
    return cinemaViewport.clientWidth / 2 - (slide.offsetLeft + slide.offsetWidth / 2);
  }

  function applyDepthClasses(targetPos) {
    slidesAll.forEach((slide, i) => {
      const dist = Math.abs(i - targetPos);
      slide.classList.toggle('is-active', dist === 0);
      slide.classList.toggle('is-near', dist === 1);
    });
  }

  function updateHud(instant = false) {
    const realIdx = getRealIndex(pos);
    const activeSlide = originals[realIdx];

    cinemaIndexEl.textContent = String(realIdx + 1).padStart(2, '0');
    dotButtons.forEach((dot, i) => dot.setAttribute('aria-selected', String(i === realIdx)));

    if (!activeSlide || !cinemaActiveInfo) return;
    const name = activeSlide.dataset.name || '';
    const role = activeSlide.dataset.role || '';

    clearTimeout(hudTimer);
    if (instant || prefersReducedMotion.matches) {
      cinemaActiveName.textContent = name;
      cinemaActiveRole.textContent = role;
      cinemaActiveInfo.classList.remove('is-switching');
      return;
    }

    cinemaActiveInfo.classList.add('is-switching');
    hudTimer = setTimeout(() => {
      cinemaActiveName.textContent = name;
      cinemaActiveRole.textContent = role;
      cinemaActiveInfo.classList.remove('is-switching');
    }, 130);
  }

  function renderPosition(instant = false, extraPx = 0) {
    if (instant) cinemaTrack.classList.add('no-transition');
    else cinemaTrack.classList.remove('no-transition');

    applyDepthClasses(pos);
    const offset = getOffsetFor(pos) + extraPx;
    cinemaTrack.style.transform = `translate3d(${offset}px, 0, 0)`;

    if (instant) {
      // Force layout flush before re-enabling transitions
      void cinemaTrack.offsetWidth;
      cinemaTrack.classList.remove('no-transition');
    }
  }

  function normalizeIfClone() {
    if (pos >= CLONES + total) {
      pos -= total;
      renderPosition(true);
    } else if (pos < CLONES) {
      pos += total;
      renderPosition(true);
    }
  }

  function resetProgress() {
    elapsed = 0;
    if (cinemaProgressEl) cinemaProgressEl.style.transform = 'scaleX(0)';
  }

  function stepTo(delta) {
    normalizeIfClone();
    const clamped = Math.max(-CLONES, Math.min(CLONES, delta));
    pos += clamped;
    renderPosition(false);
    updateHud(false);
    resetProgress();
  }

  function goToReal(realIdx) {
    normalizeIfClone();
    pos = CLONES + realIdx;
    renderPosition(false);
    updateHud(false);
    resetProgress();
  }

  cinemaTrack.addEventListener('transitionend', (e) => {
    if (e.target !== cinemaTrack || e.propertyName !== 'transform') return;
    normalizeIfClone();
  });

  cinemaPrev.addEventListener('click', () => stepTo(-1));
  cinemaNext.addEventListener('click', () => stepTo(1));

  // Click side card to center it smoothly
  slidesAll.forEach((slide, idx) => {
    slide.addEventListener('click', () => {
      if (wasDragged) return;
      if (idx === pos) return;
      const diff = idx - pos;
      stepTo(diff);
    });
  });

  // Keyboard navigation when carousel viewport is focused
  cinemaViewport.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepTo(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepTo(-1);
    }
  });

  // Pointer drag / swipe with 1:1 tracking
  let dragging = false;
  let wasDragged = false;
  let startX = 0;
  let deltaX = 0;

  cinemaViewport.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    normalizeIfClone();
    dragging = true;
    wasDragged = false;
    startX = e.clientX;
    deltaX = 0;
    cinemaViewport.classList.add('is-dragging');
    cinemaTrack.classList.add('no-transition');
    if (cinemaViewport.setPointerCapture) {
      try {
        cinemaViewport.setPointerCapture(e.pointerId);
      } catch (_) {}
    }
  });

  cinemaViewport.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    deltaX = e.clientX - startX;
    if (Math.abs(deltaX) > 6) wasDragged = true;
    const offset = getOffsetFor(pos) + deltaX;
    cinemaTrack.style.transform = `translate3d(${offset}px, 0, 0)`;
  });

  function finishDrag() {
    if (!dragging) return;
    dragging = false;
    cinemaViewport.classList.remove('is-dragging');
    cinemaTrack.classList.remove('no-transition');

    if (Math.abs(deltaX) > 52) {
      stepTo(deltaX < 0 ? 1 : -1);
    } else {
      renderPosition(false);
    }

    setTimeout(() => {
      wasDragged = false;
    }, 40);
  }

  cinemaViewport.addEventListener('pointerup', finishDrag);
  cinemaViewport.addEventListener('pointercancel', finishDrag);

  // Autoplay loop paused cleanly on hover, focus, drag, off-screen or reduced motion
  cinemaCarousel.addEventListener('pointerenter', () => {
    isPaused = true;
  });
  cinemaCarousel.addEventListener('pointerleave', () => {
    isPaused = false;
  });
  cinemaCarousel.addEventListener('focusin', () => {
    isPaused = true;
  });
  cinemaCarousel.addEventListener('focusout', () => {
    isPaused = false;
  });

  function tick(now) {
    if (!lastFrame) lastFrame = now;
    const dt = Math.min(now - lastFrame, 100);
    lastFrame = now;

    if (!prefersReducedMotion.matches && isInView && !isPaused && !dragging) {
      elapsed += dt;
      const ratio = Math.min(1, elapsed / AUTOPLAY_MS);
      if (cinemaProgressEl) cinemaProgressEl.style.transform = `scaleX(${ratio})`;
      if (elapsed >= AUTOPLAY_MS) {
        stepTo(1);
      }
    }

    rafId = requestAnimationFrame(tick);
  }

  if ('IntersectionObserver' in window) {
    const cinemaObserver = new IntersectionObserver(
      (entries) => {
        isInView = entries[0].isIntersecting;
      },
      { threshold: 0.25 }
    );
    cinemaObserver.observe(cinemaCarousel);
  } else {
    isInView = true;
  }

  window.addEventListener('resize', () => renderPosition(true), { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => renderPosition(true));
  }

  renderPosition(true);
  updateHud(true);
  if (!prefersReducedMotion.matches) {
    rafId = requestAnimationFrame(tick);
  } else if (cinemaProgressEl) {
    cinemaProgressEl.style.transform = 'scaleX(1)';
  }
}
