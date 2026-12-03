/**
 * main.js
 * Core UI interactions:
 *  - Navbar shrink + active link highlighting on scroll
 *  - Hamburger mobile menu toggle
 *  - Motion-aware scroll reveals for page sections and cards
 */

(function () {
  'use strict';

  /* ========================================
     1. NAVBAR — shrink on scroll + active link
  ======================================== */
  const navbar   = document.getElementById('navbar');
  const sections = Array.from(document.querySelectorAll('section[id]'));
  const navLinks = Array.from(document.querySelectorAll('.nav-links a'));

  function updateNavbar() {
    // Shrink
    if (navbar) {
      navbar.classList.toggle('scrolled', window.scrollY > 60);
    }

    // Active link
    let current = '';
    sections.forEach(function (sec) {
      if (window.scrollY >= sec.offsetTop - 150) {
        current = sec.id;
      }
    });

    navLinks.forEach(function (a) {
      const target = a.getAttribute('href').replace('#', '');
      a.classList.toggle('active', target === current);
    });
  }

  window.addEventListener('scroll', updateNavbar, { passive: true });
  updateNavbar(); // run once on load

  /* ========================================
     2. MOBILE MENU
  ======================================== */
  const menuBtn    = document.getElementById('menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');

  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener('click', function () {
      menuBtn.classList.toggle('open');
      mobileMenu.classList.toggle('open');
      // Prevent body scroll when menu is open
      document.body.style.overflow =
        mobileMenu.classList.contains('open') ? 'hidden' : '';
    });
  }

  // Close mobile menu when a link is tapped
  window.closeMobileMenu = function () {
    if (menuBtn)    menuBtn.classList.remove('open');
    if (mobileMenu) mobileMenu.classList.remove('open');
    document.body.style.overflow = '';
  };

  /* ========================================
     3. SCROLL REVEALS
  ======================================== */
  const revealSelector = '.reveal, .reveal-left, .reveal-right, .skill-group';
  const motionTargets = Array.from(document.querySelectorAll(revealSelector));
  const reduceMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ========================================
     3a. HERO GREETING + DRAGGABLE PORTRAIT
  ======================================== */
  const greeting = document.getElementById('hero-greeting');
  const greetings = ['Hello', 'नमस्ते', '你好', 'Hola', 'Ciao', 'مرحبا', 'Salut', 'Olá', '안녕', 'Ahoj', 'Hej'];

  if (greeting) {
    let greetingIndex = 0;
    window.setInterval(function () {
      greetingIndex = (greetingIndex + 1) % greetings.length;
      if (reduceMotion) {
        greeting.textContent = greetings[greetingIndex];
        return;
      }
      greeting.classList.add('is-changing');
      window.setTimeout(function () {
        greeting.textContent = greetings[greetingIndex];
        greeting.classList.remove('is-changing');
      }, 180);
    }, 1000);
  }

  const hero = document.querySelector('.hero-inner');
  const photo = document.getElementById('draggable-photo');
  const ropePath = document.getElementById('lanyard-path');

  if (hero && photo && ropePath) {
    const visual = photo.parentElement;
    const dragPosition = { x: 0, y: 0, rotation: 0 };
    const motionVelocity = { x: 0, y: 0, rotation: 0 };
    let pointerStart = null;
    let lastMoveTime = 0;
    let returnFrame = 0;

    function updateRope() {
      const photoBaseTop = parseFloat(window.getComputedStyle(photo).top) || 0;
      const anchorX = visual.clientWidth / 2;
      const targetX = anchorX + dragPosition.x;
      const targetY = photoBaseTop + dragPosition.y - 30;
      const bend = (targetX - anchorX) * 0.38;

      ropePath.setAttribute(
        'd',
        'M' + anchorX + ' 0 C' +
          (anchorX + bend) + ' ' + (targetY * 0.38) + ' ' +
          (targetX - bend) + ' ' + (targetY * 0.72) + ' ' +
          targetX + ' ' + targetY
      );
    }

    function setPhotoPosition(x, y, rotation) {
      dragPosition.x = x;
      dragPosition.y = y;
      dragPosition.rotation = rotation;
      photo.style.setProperty('--drag-x', x + 'px');
      photo.style.setProperty('--drag-y', y + 'px');
      photo.style.setProperty('--card-rotation', rotation + 'deg');
      updateRope();
    }

    function clamp(value, min, max) {
      return Math.min(max, Math.max(min, value));
    }

    function constrainPhotoPosition(x, y) {
      const halfWidth = photo.offsetWidth / 2;
      const photoBaseTop = parseFloat(window.getComputedStyle(photo).top) || 0;
      const baseX = visual.offsetLeft + visual.clientWidth / 2;
      const baseY = visual.offsetTop + photoBaseTop;
      const heroBounds = hero.getBoundingClientRect();

      return {
        x: Math.min(
          window.innerWidth - 12 - halfWidth - heroBounds.left - baseX,
          Math.max(12 + halfWidth - heroBounds.left - baseX, x)
        ),
        y: Math.min(
          window.innerHeight - photo.offsetHeight - 12 - heroBounds.top - baseY,
          Math.max(12 - heroBounds.top - baseY, y)
        )
      };
    }

    function startPhotoReturn() {
      if (returnFrame) window.cancelAnimationFrame(returnFrame);
      let previousTime = performance.now();

      function animateReturn(now) {
        const delta = Math.min((now - previousTime) / 1000, 0.032);
        previousTime = now;

        const spring = 95;
        const damping = 2.8;
        motionVelocity.x += (-spring * dragPosition.x - damping * motionVelocity.x) * delta;
        motionVelocity.y += (-spring * dragPosition.y - damping * motionVelocity.y) * delta;
        motionVelocity.rotation += (-120 * dragPosition.rotation - 2.8 * motionVelocity.rotation) * delta;

        const nextPosition = constrainPhotoPosition(
          dragPosition.x + motionVelocity.x * delta,
          dragPosition.y + motionVelocity.y * delta
        );
        if (nextPosition.x !== dragPosition.x + motionVelocity.x * delta) motionVelocity.x = 0;
        if (nextPosition.y !== dragPosition.y + motionVelocity.y * delta) motionVelocity.y = 0;

        setPhotoPosition(
          nextPosition.x,
          nextPosition.y,
          dragPosition.rotation + motionVelocity.rotation * delta
        );

        if (
          Math.abs(dragPosition.x) < 0.35 &&
          Math.abs(dragPosition.y) < 0.35 &&
          Math.abs(dragPosition.rotation) < 0.2 &&
          Math.abs(motionVelocity.x) < 2 &&
          Math.abs(motionVelocity.y) < 2 &&
          Math.abs(motionVelocity.rotation) < 1
        ) {
          motionVelocity.x = 0;
          motionVelocity.y = 0;
          motionVelocity.rotation = 0;
          setPhotoPosition(0, 0, 0);
          returnFrame = 0;
          return;
        }

        returnFrame = window.requestAnimationFrame(animateReturn);
      }

      returnFrame = window.requestAnimationFrame(animateReturn);
    }

    photo.addEventListener('pointerdown', function (event) {
      if (event.button !== 0) return;
      if (returnFrame) window.cancelAnimationFrame(returnFrame);
      returnFrame = 0;
      motionVelocity.x = 0;
      motionVelocity.y = 0;
      motionVelocity.rotation = 0;
      pointerStart = {
        x: event.clientX - dragPosition.x,
        y: event.clientY - dragPosition.y
      };
      lastMoveTime = performance.now();
      photo.classList.add('is-dragging');
      photo.setPointerCapture(event.pointerId);
      event.preventDefault();
    });

    photo.addEventListener('pointermove', function (event) {
      if (!pointerStart) return;
      const position = constrainPhotoPosition(
        event.clientX - pointerStart.x,
        event.clientY - pointerStart.y
      );
      const now = performance.now();
      const delta = Math.max((now - lastMoveTime) / 1000, 0.001);
      const rotation = clamp(position.x * 0.18 + position.y * 0.08, -30, 30);
      motionVelocity.x = clamp((position.x - dragPosition.x) / delta, -1600, 1600);
      motionVelocity.y = clamp((position.y - dragPosition.y) / delta, -1600, 1600);
      motionVelocity.rotation = clamp((rotation - dragPosition.rotation) / delta, -360, 360);
      lastMoveTime = now;
      setPhotoPosition(position.x, position.y, rotation);
    });

    function stopPhotoDrag() {
      if (!pointerStart) return;
      pointerStart = null;
      motionVelocity.rotation = clamp(motionVelocity.rotation * 1.8, -220, 220);
      photo.classList.remove('is-dragging');
      startPhotoReturn();
    }

    photo.addEventListener('pointerup', stopPhotoDrag);
    photo.addEventListener('pointercancel', stopPhotoDrag);

    photo.addEventListener('keydown', function (event) {
      const step = event.shiftKey ? 40 : 16;
      const moves = {
        ArrowLeft: [-step, 0],
        ArrowRight: [step, 0],
        ArrowUp: [0, -step],
        ArrowDown: [0, step]
      };

      if (event.key === 'Home') {
        if (returnFrame) window.cancelAnimationFrame(returnFrame);
        returnFrame = 0;
        motionVelocity.x = 0;
        motionVelocity.y = 0;
        motionVelocity.rotation = 0;
        setPhotoPosition(0, 0, 0);
        event.preventDefault();
        return;
      }

      if (!moves[event.key]) return;
      const position = constrainPhotoPosition(
        dragPosition.x + moves[event.key][0],
        dragPosition.y + moves[event.key][1]
      );
      setPhotoPosition(position.x, position.y, dragPosition.rotation);
      event.preventDefault();
    });

    window.addEventListener('resize', function () {
      const position = constrainPhotoPosition(dragPosition.x, dragPosition.y);
      setPhotoPosition(position.x, position.y, dragPosition.rotation);
    }, { passive: true });
    updateRope();
  }

  if ('IntersectionObserver' in window && !reduceMotion && motionTargets.length) {
    motionTargets.forEach(function (target) {
      target.classList.add('motion-target');

      const parent = target.parentElement;
      if (parent) {
        const siblings = Array.from(parent.children).filter(function (sibling) {
          return sibling.matches(revealSelector);
        });
        const index = siblings.indexOf(target);
        target.style.setProperty('--motion-delay', Math.min(index * 90, 450) + 'ms');
      }
    });

    document.body.classList.add('motion-ready');

    const revealObserver = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in-view');
          observer.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.12,
      rootMargin: '0px 0px -40px 0px',
    });

    motionTargets.forEach(function (target) {
      revealObserver.observe(target);
    });
  }

  /* ========================================
     4. SKILLS ORBIT
  ======================================== */
  const skillsOrbit = document.getElementById('skills-orbit');

  if (skillsOrbit) {
    const orbitTracks = Array.from(
      skillsOrbit.querySelectorAll('.skills-orbit-track')
    );
    const orbitStart = performance.now();
    let orbitFrame = 0;

    function positionOrbitSkills(now) {
      const elapsed = reduceMotion ? 0 : (now - orbitStart) / 1000;

      orbitTracks.forEach(function (track, trackIndex) {
        const tags = Array.from(track.querySelectorAll('.skills-orbit-tag'));
        const speed = Number(track.dataset.orbitSpeed) || 0;
        const phaseOffset = trackIndex * 0.24;

        tags.forEach(function (tag, index) {
          const angle =
            (Math.PI * 2 * index) / tags.length +
            phaseOffset +
            elapsed * speed;
          const x = Math.cos(angle) * (track.clientWidth / 2);
          const y = Math.sin(angle) * (track.clientHeight / 2);

          tag.style.left = 'calc(50% + ' + x.toFixed(2) + 'px)';
          tag.style.top = 'calc(50% + ' + y.toFixed(2) + 'px)';
        });
      });

      if (!reduceMotion && !document.hidden) {
        orbitFrame = window.requestAnimationFrame(positionOrbitSkills);
      }
    }

    positionOrbitSkills(orbitStart);
    window.addEventListener('resize', function () {
      positionOrbitSkills(reduceMotion ? orbitStart : performance.now());
    }, { passive: true });

    if (!reduceMotion) {
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
          window.cancelAnimationFrame(orbitFrame);
          orbitFrame = 0;
        } else if (!orbitFrame) {
          orbitFrame = window.requestAnimationFrame(positionOrbitSkills);
        }
      });
    }
  }

  /* ========================================
     5. PROJECT CARD FLIPS
  ======================================== */
  document.querySelectorAll('.proj-card-3d').forEach(function (card) {
    const front = card.querySelector('.proj-card-front');
    const back = card.querySelector('.proj-card-back');
    const controls = Array.from(card.querySelectorAll('.project-flip-button'));
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    if (!front || !back || controls.length < 2) return;

    let pointerInside = false;

    function setFlipped(flipped, moveFocus) {
      card.classList.toggle('flipped', flipped);
      front.setAttribute('aria-hidden', String(flipped));
      back.setAttribute('aria-hidden', String(!flipped));
      front.inert = flipped;
      back.inert = !flipped;
      controls.forEach(function (control) {
        control.setAttribute('aria-expanded', String(flipped));
      });

      if (moveFocus) {
        const nextControl = card.querySelector(
          flipped ? '.project-flip-button--back' : '.proj-card-front .project-flip-button'
        );
        if (nextControl) nextControl.focus();
      }
    }

    controls.forEach(function (control) {
      control.addEventListener('click', function () {
        setFlipped(!control.classList.contains('project-flip-button--back'), true);
      });
    });

    if (canHover) {
      card.addEventListener('pointerenter', function (event) {
        if (event.pointerType === 'touch') return;
        pointerInside = true;
        if (!card.matches(':focus-within')) setFlipped(true, false);
      });

      card.addEventListener('pointerleave', function (event) {
        if (event.pointerType === 'touch') return;
        pointerInside = false;
        if (!card.matches(':focus-within')) setFlipped(false, false);
      });

      card.addEventListener('focusout', function () {
        window.setTimeout(function () {
          if (!pointerInside && !card.contains(document.activeElement)) {
            setFlipped(false, false);
          }
        }, 0);
      });
    }

    setFlipped(false, false);
  });

  /* ========================================
     6. CERTIFICATE BOOK
  ======================================== */
  const certificateBook = document.getElementById('certificate-book');
  const bookCover = document.getElementById('book-cover');
  const bookInterior = document.getElementById('book-interior');
  const bookPrevious = document.getElementById('book-previous');
  const bookNext = document.getElementById('book-next');
  const bookClose = document.getElementById('book-close');
  const bookPageCount = document.getElementById('book-page-count');
  const bookCoverCount = document.getElementById('book-cover-count');

  if (
    certificateBook &&
    bookCover &&
    bookInterior &&
    bookPrevious &&
    bookNext &&
    bookClose &&
    bookPageCount &&
    bookCoverCount
  ) {
    const certificatePages = Array.from(
      certificateBook.querySelectorAll('.cert-card-3d')
    );
    let currentPage = certificatePages.findIndex(function (page) {
      return page.classList.contains('is-current');
    });

    if (certificatePages.length) {
      if (currentPage < 0) currentPage = 0;

      function updateBookControls() {
        bookPrevious.disabled = currentPage === 0;
        bookNext.disabled = currentPage === certificatePages.length - 1;
        bookPageCount.textContent =
          String(currentPage + 1).padStart(2, '0') +
          ' / ' +
          String(certificatePages.length).padStart(2, '0');
        bookCoverCount.textContent = certificatePages.length + ' DOCUMENTS';
        bookPageCount.setAttribute(
          'aria-label',
          'Certificate ' + (currentPage + 1) + ' of ' + certificatePages.length
        );

        if (bookPrevious.disabled && document.activeElement === bookPrevious) {
          bookNext.focus();
        } else if (bookNext.disabled && document.activeElement === bookNext) {
          bookPrevious.focus();
        }
      }

      function turnToPage(nextPage, direction) {
        if (
          nextPage < 0 ||
          nextPage >= certificatePages.length ||
          nextPage === currentPage
        ) {
          return;
        }

        const currentCard = certificatePages[currentPage];
        const nextCard = certificatePages[nextPage];
        currentCard.classList.remove('is-current');
        nextCard.classList.add('is-current', 'is-in-view');
        nextCard.classList.toggle('page-enter-previous', direction === 'previous');
        currentPage = nextPage;
        updateBookControls();
      }

      function openBook() {
        certificateBook.classList.add('is-open');
        bookCover.setAttribute('aria-expanded', 'true');
        bookCover.tabIndex = -1;
        bookInterior.removeAttribute('aria-hidden');
        bookInterior.inert = false;
        window.setTimeout(function () {
          (bookNext.disabled ? bookPrevious : bookNext).focus();
        }, reduceMotion ? 0 : 500);
      }

      function closeBook() {
        certificateBook.classList.remove('is-open');
        bookCover.setAttribute('aria-expanded', 'false');
        bookCover.tabIndex = 0;
        bookInterior.setAttribute('aria-hidden', 'true');
        bookInterior.inert = true;
        bookCover.focus();
      }

      bookInterior.setAttribute('aria-hidden', 'true');
      bookInterior.inert = true;
      bookCover.addEventListener('click', openBook);
      bookPrevious.addEventListener('click', function () {
        turnToPage(currentPage - 1, 'previous');
      });
      bookNext.addEventListener('click', function () {
        turnToPage(currentPage + 1, 'next');
      });
      bookClose.addEventListener('click', closeBook);

      certificatePages.forEach(function (page, index) {
        page.classList.toggle('is-current', index === currentPage);
        if (index === currentPage) page.classList.add('is-in-view');
      });
      updateBookControls();
      certificateBook.classList.add('book-ready');
    }
  }

  /* ========================================
     7. CERT CARD — open PDF on click
  ======================================== */
  document.querySelectorAll('.cert-card[data-pdf]').forEach(function (card) {
    card.style.cursor = 'pointer';
    card.addEventListener('click', function (e) {
      // Don't intercept clicks on the download anchor itself
      if (e.target.closest('a')) return;
      var pdf = card.getAttribute('data-pdf');
      if (pdf) window.open(pdf, '_blank');
    });
  });

  /* ========================================
     8. ACTIVE NAV on page load (hash)
  ======================================== */
  if (window.location.hash) {
    var id = window.location.hash.slice(1);
    navLinks.forEach(function (a) {
      a.classList.toggle('active', a.getAttribute('href') === '#' + id);
    });
  }

})();
