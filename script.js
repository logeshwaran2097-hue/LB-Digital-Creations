// Do not gate the visible page on image, font or window.load completion.
const isMobile = matchMedia('(pointer: coarse)').matches || innerWidth <= 768;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const motionAllowed = () => !reducedMotion.matches && !document.hidden;

// ===== CUSTOM CURSOR (Desktop only) =====
const dot = document.querySelector('.cursor-dot');
const ring = document.querySelector('.cursor-ring');

if (!isMobile && !reducedMotion.matches && dot && ring) {
  let mouseX = 0, mouseY = 0;
  let ringX = 0, ringY = 0;
  let cursorActive = false;
  let cursorFrame = 0;
  const trails = [];
  const TRAIL_COUNT = 8;

  for (let i = 0; i < TRAIL_COUNT; i++) {
    const trail = document.createElement('div');
    trail.classList.add('cursor-trail');
    document.body.appendChild(trail);
    trails.push({ el: trail, x: 0, y: 0 });
  }

  document.addEventListener('mousemove', (e) => {
    if (!cursorActive) {
      document.body.classList.add('custom-cursor-active');
      cursorActive = true;
    }
    mouseX = e.clientX;
    mouseY = e.clientY;
    dot.style.left = mouseX - 4 + 'px';
    dot.style.top = mouseY - 4 + 'px';
    if (!cursorFrame && motionAllowed()) cursorFrame = requestAnimationFrame(animateCursor);
  }, { passive: true });

  function animateCursor() {
    cursorFrame = 0;
    if (!motionAllowed()) return;
    ringX += (mouseX - ringX) * 0.15;
    ringY += (mouseY - ringY) * 0.15;
    ring.style.left = ringX - 20 + 'px';
    ring.style.top = ringY - 20 + 'px';

    let prevX = mouseX, prevY = mouseY;
    trails.forEach((t, i) => {
      t.x += (prevX - t.x) * (0.3 - i * 0.025);
      t.y += (prevY - t.y) * (0.3 - i * 0.025);
      t.el.style.left = t.x - 2.5 + 'px';
      t.el.style.top = t.y - 2.5 + 'px';
      t.el.style.opacity = (1 - i / TRAIL_COUNT) * 0.5;
      t.el.style.transform = `scale(${1 - i / TRAIL_COUNT})`;
      prevX = t.x;
      prevY = t.y;
    });

    if (Math.abs(mouseX-ringX) + Math.abs(mouseY-ringY) > .5 || trails.some(t => Math.abs(mouseX-t.x)+Math.abs(mouseY-t.y) > .8)) cursorFrame = requestAnimationFrame(animateCursor);
  }
  document.addEventListener('visibilitychange', () => { if(document.hidden && cursorFrame){cancelAnimationFrame(cursorFrame);cursorFrame=0;} });
  reducedMotion.addEventListener?.('change', () => { if(reducedMotion.matches){if(cursorFrame)cancelAnimationFrame(cursorFrame);cursorFrame=0;cursorActive=false;document.body.classList.remove('custom-cursor-active');} });

  // Cursor hover effect on interactive elements
  document.querySelectorAll('a, button, .service-card, .stat-card, .contact-link').forEach(el => {
    el.addEventListener('mouseenter', () => ring.classList.add('hover'));
    el.addEventListener('mouseleave', () => ring.classList.remove('hover'));
  });
}

// ===== PARTICLES: bounded, visibility-aware decorative motion =====
const canvas = document.getElementById('particles-canvas');
const ctx = canvas?.getContext('2d');
const hero = document.getElementById('home');
if (ctx && hero) {
  const particleCount = isMobile ? 20 : 55;
  const frameInterval = 1000 / (isMobile ? 24 : 30);
  let particles = [], frame = 0, lastPaint = 0, heroVisible = true;
  function resizeCanvas() {
    canvas.width = innerWidth; canvas.height = innerHeight;
    particles = Array.from({length: particleCount}, () => ({
      x: Math.random() * canvas.width, y: Math.random() * canvas.height,
      size: Math.random() * 2 + .5, dx: (Math.random()-.5)*.5,
      dy: (Math.random()-.5)*.5, opacity: Math.random()*.5+.1
    }));
    paint(false);
  }
  function paint(advance) {
    ctx.clearRect(0,0,canvas.width,canvas.height);
    for (const p of particles) {
      if (advance) { p.x += p.dx; p.y += p.dy; if (p.x<0 || p.x>canvas.width) p.dx *= -1; if (p.y<0 || p.y>canvas.height) p.dy *= -1; }
      ctx.beginPath(); ctx.arc(p.x,p.y,p.size,0,Math.PI*2);
      ctx.fillStyle = `rgba(201,168,76,${p.opacity})`; ctx.fill();
    }
    for (let i=0;i<particles.length;i++) for(let j=i+1;j<particles.length;j++) {
      const a=particles[i],b=particles[j],dx=a.x-b.x,dy=a.y-b.y,d2=dx*dx+dy*dy;
      if(d2<14400){ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle=`rgba(201,168,76,${.06*(1-Math.sqrt(d2)/120)})`;ctx.lineWidth=.5;ctx.stroke();}
    }
  }
  function tick(now) {
    frame=0; if(!motionAllowed() || !heroVisible) return;
    if(now-lastPaint>=frameInterval){paint(true);lastPaint=now;}
    frame=requestAnimationFrame(tick);
  }
  function syncMotion(){
    const active=motionAllowed() && heroVisible;
    hero.classList.toggle('motion-paused',!active);
    if(active&&!frame){lastPaint=0;frame=requestAnimationFrame(tick);}
    if(!active&&frame){cancelAnimationFrame(frame);frame=0;}
  }
  resizeCanvas();
  let resizePending=0;
  window.addEventListener('resize',()=>{if(!resizePending)resizePending=requestAnimationFrame(()=>{resizePending=0;resizeCanvas();});},{passive:true});
  if ('IntersectionObserver' in window) new IntersectionObserver(entries=>{heroVisible=entries[0].isIntersecting;syncMotion();},{threshold:0}).observe(hero);
  document.addEventListener('visibilitychange',syncMotion);
  reducedMotion.addEventListener?.('change',syncMotion);
  syncMotion();
}

// ===== NAVBAR SCROLL =====
const navbar = document.querySelector('.navbar');
let lastScroll = 0;

let scrollFrame = 0;
window.addEventListener('scroll', () => {
  if (scrollFrame) return;
  scrollFrame = requestAnimationFrame(() => {
  scrollFrame = 0;
  const curr = window.scrollY;
  navbar.classList.toggle('scrolled', curr > 50);
  // Only auto-hide navbar on desktop — on mobile it's confusing
  if (!isMobile) {
    if (curr > lastScroll && curr > 200) {
      navbar.style.transform = 'translateY(-100%)';
    } else {
      navbar.style.transform = 'translateY(0)';
    }
  }
  lastScroll = curr;
  });
}, {passive:true});

// ===== HAMBURGER MENU =====
const hamburger = document.querySelector('.hamburger');
const navLinks = document.querySelector('.nav-links');

hamburger.addEventListener('click', () => {
  navLinks.classList.toggle('open');
  const spans = hamburger.querySelectorAll('span');
  if (navLinks.classList.contains('open')) {
    spans[0].style.transform = 'rotate(45deg) translate(5px, 5px)';
    spans[1].style.opacity = '0';
    spans[2].style.transform = 'rotate(-45deg) translate(5px, -5px)';
  } else {
    spans[0].style.transform = '';
    spans[1].style.opacity = '';
    spans[2].style.transform = '';
  }
});

// ===== SCROLL REVEAL — progressive enhancement, never hide initial content =====
const revealElements=document.querySelectorAll('.reveal');
if (!reducedMotion.matches && 'IntersectionObserver' in window) {
  const observer=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){entry.target.classList.add('active');entry.target.classList.remove('reveal-pending');observer.unobserve(entry.target);}}},{rootMargin:'140px 0px',threshold:0.01});
  for (const element of revealElements) {
    // Do not hide content already near the viewport or nested under the visible hero.
    if (element.getBoundingClientRect().top > innerHeight+140) {element.classList.add('reveal-pending');observer.observe(element);}
  }
}

// ===== COUNTER ANIMATION =====
function animateCounter(el) {
  const target = parseInt(el.getAttribute('data-target'));
  if (reducedMotion.matches) {el.textContent=target+(el.getAttribute('data-suffix')||'');return;}
  const suffix = el.getAttribute('data-suffix') || '';
  const duration = 2000;
  const start = performance.now();

  function step(now) {
    const progress = Math.min((now - start) / duration, 1);
    const ease = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.floor(target * ease) + suffix;
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

const counters = document.querySelectorAll('.counter');
const counterObserver = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      animateCounter(entry.target);
      counterObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.5 }) : null;

counters.forEach(c => counterObserver ? counterObserver.observe(c) : animateCounter(c));

// ===== MAGNETIC BUTTONS (Desktop only) =====
if (!isMobile && !reducedMotion.matches) {
  document.querySelectorAll('.btn-primary, .btn-outline, .nav-cta').forEach(btn => {
    btn.addEventListener('mousemove', (e) => {
      const rect = btn.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      btn.style.transform = `translate(${x * 0.15}px, ${y * 0.15}px)`;
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.transform = '';
    });
  });
}

// ===== TILT EFFECT ON SERVICE CARDS (Desktop only) =====
if (!isMobile && !reducedMotion.matches) {
  document.querySelectorAll('.service-card').forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `perspective(800px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg) translateY(-8px)`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });
  });
}

// ===== SMOOTH SCROLL FOR NAV LINKS =====
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    const href = this.getAttribute('href');
    // Don't block plain "#" links (logo/home)
    if (href === '#') return;
    e.preventDefault();
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
    }
    // Close mobile menu and reset hamburger icon
    if (navLinks.classList.contains('open')) {
      navLinks.classList.remove('open');
      const spans = hamburger.querySelectorAll('span');
      spans[0].style.transform = '';
      spans[1].style.opacity = '';
      spans[2].style.transform = '';
    }
  });
});

// ===== TEXT TYPING EFFECT =====
const typingEl = document.getElementById('typing-text');
if (typingEl && !reducedMotion.matches) {
  const words = [
    'Celebration Websites',
    'Royal Wedding Portals',
    'Milestone Birthday Sites',
    'Golden Anniversary Tributes',
    'Interactive VIP Invitations',
    'Digital Moment Heirlooms'
  ];
  let wordIndex = 0, charIndex = 0, isDeleting = false;

  function typeEffect() {
    const current = words[wordIndex];
    if (isDeleting) {
      typingEl.textContent = current.substring(0, charIndex--);
      if (charIndex < 0) {
        isDeleting = false;
        wordIndex = (wordIndex + 1) % words.length;
      }
      setTimeout(typeEffect, 40);
    } else {
      typingEl.textContent = current.substring(0, charIndex++);
      if (charIndex > current.length) {
        isDeleting = true;
        setTimeout(typeEffect, 1800);
      } else {
        setTimeout(typeEffect, 90);
      }
    }
  }
  typeEffect();
}

// ===== FAQ ACCORDION =====
document.querySelectorAll('.faq-question').forEach(btn => {
  btn.addEventListener('click', () => {
    const item = btn.closest('.faq-item');
    const wasActive = item.classList.contains('active');
    
    // Close all other items for clean single-accordion experience
    document.querySelectorAll('.faq-item').forEach(i => i.classList.remove('active'));
    
    if (!wasActive) {
      item.classList.add('active');
    }
  });
});

// ===== LUXURY TOAST HELPER =====
function showLuxuryToast(message) {
  const toast = document.getElementById('luxury-toast');
  const toastText = document.getElementById('toast-text');
  if (!toast || !toastText) return;
  toastText.textContent = message;
  toast.classList.add('show');
  setTimeout(() => {
    toast.classList.remove('show');
  }, 3200);
}


// ===== SERVICE CARD NAVIGATION =====
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.service-card[data-service-url]').forEach(card => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('a')) return;
      const url = card.getAttribute('data-service-url');
      if (url) {
        window.location.href = url;
      }
    });
  });
});





