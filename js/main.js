

const navToggle = document.getElementById('navToggle');
const navMenu = document.querySelector('.nav-menu');

navToggle.addEventListener('click', () => {
  navMenu.classList.toggle('active');
});

navMenu.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    navMenu.classList.remove('active');
  });
});

document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    e.preventDefault();
    const target = document.querySelector(this.getAttribute('href'));
    if (target) {
      target.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
    }
  });
});

const carouselTrack = document.getElementById('carouselTrack');
const carouselPrev = document.getElementById('carouselPrev');
const carouselNext = document.getElementById('carouselNext');
let carouselIndex = 0;
const carouselSlides = document.querySelectorAll('.carousel-slide');
const totalCarouselSlides = carouselSlides.length;

function updateCarousel() {
  const offset = -carouselIndex * 100;
  carouselTrack.style.transform = `translateX(${offset}%)`;
}

carouselNext.addEventListener('click', () => {
  carouselIndex = (carouselIndex + 1) % totalCarouselSlides;
  updateCarousel();
});

carouselPrev.addEventListener('click', () => {
  carouselIndex = (carouselIndex - 1 + totalCarouselSlides) % totalCarouselSlides;
  updateCarousel();
});

setInterval(() => {
  carouselIndex = (carouselIndex + 1) % totalCarouselSlides;
  updateCarousel();
}, 4000);

const feedbacksTrack = document.getElementById('feedbacksTrack');
const feedbackPrev = document.getElementById('feedbackPrev');
const feedbackNext = document.getElementById('feedbackNext');
const feedbackDots = document.getElementById('feedbackDots');
const feedbackCards = document.querySelectorAll('.feedback-card');
let feedbackIndex = 0;
const totalFeedbacks = feedbackCards.length;
const feedbacksPerView = window.innerWidth <= 768 ? 1 : 2;

for (let i = 0; i < Math.ceil(totalFeedbacks / feedbacksPerView); i++) {
  const dot = document.createElement('div');
  dot.classList.add('feedback-dot');
  if (i === 0) dot.classList.add('active');
  dot.addEventListener('click', () => {
    feedbackIndex = i;
    updateFeedbacks();
  });
  feedbackDots.appendChild(dot);
}

function updateFeedbacks() {
  const cardWidth = feedbackCards[0].offsetWidth;
  const gap = 24;
  const offset = -feedbackIndex * (cardWidth + gap) * feedbacksPerView;
  feedbacksTrack.style.transform = `translateX(${offset}px)`;

  document.querySelectorAll('.feedback-dot').forEach((dot, index) => {
    dot.classList.toggle('active', index === feedbackIndex);
  });
}

feedbackNext.addEventListener('click', () => {
  feedbackIndex = (feedbackIndex + 1) % Math.ceil(totalFeedbacks / feedbacksPerView);
  updateFeedbacks();
});

feedbackPrev.addEventListener('click', () => {
  feedbackIndex = (feedbackIndex - 1 + Math.ceil(totalFeedbacks / feedbacksPerView)) % Math.ceil(totalFeedbacks / feedbacksPerView);
  updateFeedbacks();
});

window.addEventListener('resize', () => {
  updateFeedbacks();
});

const observerOptions = {
  threshold: 0.2,
  rootMargin: '0px'
};

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.style.opacity = '1';
      entry.target.style.transform = 'translateY(0)';
    }
  });
}, observerOptions);

document.querySelectorAll('.plano-card, .feedback-card, .sobre-content, .certificado-card').forEach(el => {
  el.style.opacity = '0';
  el.style.transform = 'translateY(20px)';
  el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
  observer.observe(el);
});
