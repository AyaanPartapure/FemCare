/**
 * FemCare Motion Engine
 * motion-engine.js — Production-ready JS motion orchestration
 *
 * Exposes window.MotionEngine with:
 *   .revealSection(sectionId)
 *   .triggerStagger(sectionId)
 *   .numberMorph(el, from, to, duration)
 *   .openAccordion(bodyEl)
 *   .closeAccordion(bodyEl)
 *   .successParticles(origin)
 *   .applyTimeAmbience()
 */

(function () {
  'use strict';

  /* ------------------------------------------------------------------ */
  /*  Internal constants / state                                          */
  /* ------------------------------------------------------------------ */
  var IS_TOUCH = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
  var REDUCED  = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------ */
  /*  1. applyTimeAmbience                                                 */
  /*     Reads current hour and applies time class to document.body       */
  /* ------------------------------------------------------------------ */
  function applyTimeAmbience() {
    var hour = new Date().getHours();
    var body = document.body;

    body.classList.remove('time-morning', 'time-afternoon', 'time-evening', 'time-night');

    if (hour >= 5 && hour < 12) {
      body.classList.add('time-morning');
    } else if (hour >= 12 && hour < 18) {
      body.classList.add('time-afternoon');
    } else if (hour >= 18 && hour < 22) {
      body.classList.add('time-evening');
    } else {
      body.classList.add('time-night');
    }
  }

  /* ------------------------------------------------------------------ */
  /*  2. initScrollReveal                                                  */
  /*     IntersectionObserver for .reveal-up / .reveal-fade / .reveal-scale */
  /*     Adds .revealed class when 15% visible, then unobserves           */
  /* ------------------------------------------------------------------ */
  function initScrollReveal() {
    var selector = '.reveal-up, .reveal-fade, .reveal-scale';
    var elements = document.querySelectorAll(selector);

    if (REDUCED) {
      elements.forEach(function (el) { el.classList.add('revealed'); });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });

    elements.forEach(function (el) { observer.observe(el); });
  }

  /* ------------------------------------------------------------------ */
  /*  3. initStaggerGroups                                                 */
  /*     IntersectionObserver for .stagger-group; adds .staggered class   */
  /* ------------------------------------------------------------------ */
  function initStaggerGroups() {
    var elements = document.querySelectorAll('.stagger-group');

    if (REDUCED) {
      elements.forEach(function (el) { el.classList.add('staggered'); });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('staggered');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.10 });

    elements.forEach(function (el) { observer.observe(el); });
  }

  /* ------------------------------------------------------------------ */
  /*  4. initHeaderScroll                                                  */
  /*     Scroll listener on .content-scroll-area; toggles .scrolled on   */
  /*     .top-header                                                       */
  /* ------------------------------------------------------------------ */
  function initHeaderScroll() {
    var header     = document.querySelector('.top-header');
    var scrollArea = document.querySelector('.content-scroll-area');

    if (!header) return;

    var target = scrollArea || window;

    function onScroll() {
      var scrollTop = scrollArea ? scrollArea.scrollTop : window.scrollY;
      if (scrollTop > 10) {
        header.classList.add('scrolled');
      } else {
        header.classList.remove('scrolled');
      }
    }

    target.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ------------------------------------------------------------------ */
  /*  5. initPageVisibility                                                */
  /*     Toggles .tab-hidden on document.body on visibility changes       */
  /* ------------------------------------------------------------------ */
  function initPageVisibility() {
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        document.body.classList.add('tab-hidden');
      } else {
        document.body.classList.remove('tab-hidden');
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /*  6. initMagneticButtons                                               */
  /*     Desktop-only: mousemove / mouseleave with RAF, max 3px movement  */
  /* ------------------------------------------------------------------ */
  function initMagneticButtons() {
    if (IS_TOUCH || REDUCED) return;

    var MAX_MOVE = 3; // px

    document.querySelectorAll('.magnetic-btn').forEach(function (btn) {
      var rafId = null;
      var targetX = 0;
      var targetY = 0;

      btn.addEventListener('mousemove', function (e) {
        var rect   = btn.getBoundingClientRect();
        var cx     = rect.left + rect.width  / 2;
        var cy     = rect.top  + rect.height / 2;
        var dx     = e.clientX - cx;
        var dy     = e.clientY - cy;
        var dist   = Math.sqrt(dx * dx + dy * dy);
        var maxD   = Math.max(rect.width, rect.height);

        var factor = dist > 0 ? Math.min(MAX_MOVE / maxD, 1) * (maxD / dist) : 0;
        targetX = Math.max(-MAX_MOVE, Math.min(MAX_MOVE, dx * factor));
        targetY = Math.max(-MAX_MOVE, Math.min(MAX_MOVE, dy * factor));

        if (rafId) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(function () {
          btn.style.transform = 'translate(' + targetX + 'px, ' + targetY + 'px)';
        });
      }, { passive: true });

      btn.addEventListener('mouseleave', function () {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(function () {
          btn.style.transform = 'translate(0px, 0px)';
        });
      }, { passive: true });
    });
  }

  /* ------------------------------------------------------------------ */
  /*  7. initCardTilt                                                      */
  /*     Desktop-only: mousemove / mouseleave, max 1.5deg tilt           */
  /* ------------------------------------------------------------------ */
  function initCardTilt() {
    if (IS_TOUCH || REDUCED) return;

    var MAX_TILT = 1.5; // degrees

    document.querySelectorAll('.card-tilt').forEach(function (card) {
      var rafId = null;

      card.addEventListener('mousemove', function (e) {
        var rect = card.getBoundingClientRect();
        var cx   = rect.left + rect.width  / 2;
        var cy   = rect.top  + rect.height / 2;
        var dx   = (e.clientX - cx) / (rect.width  / 2);
        var dy   = (e.clientY - cy) / (rect.height / 2);

        var rotX = -dy * MAX_TILT;
        var rotY =  dx * MAX_TILT;

        if (rafId) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(function () {
          card.style.transform =
            'perspective(600px) rotateX(' + rotX + 'deg) rotateY(' + rotY + 'deg)';
        });
      }, { passive: true });

      card.addEventListener('mouseleave', function () {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(function () {
          card.style.transform =
            'perspective(600px) rotateX(0deg) rotateY(0deg)';
        });
      }, { passive: true });
    });
  }

  /* ------------------------------------------------------------------ */
  /*  8. triggerStagger (public)                                           */
  /*     Re-applies stagger to a section's .stagger-group children        */
  /* ------------------------------------------------------------------ */
  function triggerStagger(sectionId) {
    var section = document.getElementById(sectionId);
    if (!section) return;

    section.querySelectorAll('.stagger-group').forEach(function (group) {
      group.classList.remove('staggered');
      // Force reflow so transition restarts
      void group.offsetHeight;
      group.classList.add('staggered');
    });
  }

  /* ------------------------------------------------------------------ */
  /*  9. revealSection (public)                                            */
  /*     Triggers stagger + scroll reveals on a section's direct children */
  /* ------------------------------------------------------------------ */
  function revealSection(sectionId) {
    var section = document.getElementById(sectionId);
    if (!section) return;

    triggerStagger(sectionId);

    var revealEls = section.querySelectorAll('.reveal-up, .reveal-fade, .reveal-scale');
    revealEls.forEach(function (el, i) {
      setTimeout(function () {
        el.classList.add('revealed');
      }, i * 40);
    });
  }

  /* ------------------------------------------------------------------ */
  /*  10. numberMorph (public)                                             */
  /*      Animates a number from `from` to `to` over `duration` ms       */
  /*      Updates el.textContent each frame using easeOutExpo             */
  /* ------------------------------------------------------------------ */
  function numberMorph(el, from, to, duration) {
    if (!el) return;
    if (REDUCED) { el.textContent = to; return; }

    var startTime = null;
    var fromNum   = parseFloat(from) || 0;
    var toNum     = parseFloat(to)   || 0;
    var strTo     = String(to);
    var isFloat   = strTo.indexOf('.') !== -1;
    var decimals  = isFloat ? (strTo.split('.')[1] || '').length : 0;

    function easeOutExpo(t) {
      return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
    }

    function tick(now) {
      if (!startTime) startTime = now;
      var elapsed  = now - startTime;
      var progress = Math.min(elapsed / duration, 1);
      var eased    = easeOutExpo(progress);
      var current  = fromNum + (toNum - fromNum) * eased;

      el.textContent = isFloat
        ? current.toFixed(decimals)
        : Math.round(current).toString();

      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        el.textContent = isFloat
          ? toNum.toFixed(decimals)
          : toNum.toString();
      }
    }

    requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------------------ */
  /*  11. openAccordion (public)                                           */
  /*      Sets max-height to scrollHeight                                  */
  /* ------------------------------------------------------------------ */
  function openAccordion(bodyEl) {
    if (!bodyEl) return;
    bodyEl.style.maxHeight = bodyEl.scrollHeight + 'px';
    bodyEl.classList.add('open');
  }

  /* ------------------------------------------------------------------ */
  /*  12. closeAccordion (public)                                          */
  /*      Animates max-height to 0                                         */
  /* ------------------------------------------------------------------ */
  function closeAccordion(bodyEl) {
    if (!bodyEl) return;
    // Pin current height so transition can animate from it
    bodyEl.style.maxHeight = bodyEl.scrollHeight + 'px';
    // Force reflow
    void bodyEl.offsetHeight;
    bodyEl.style.maxHeight = '0';
    bodyEl.classList.remove('open');
  }

  /* ------------------------------------------------------------------ */
  /*  13. successParticles (public)                                        */
  /*      Creates 5–6 tiny particles from origin element, animates them   */
  /*      outward using Web Animations API, removes after finish           */
  /* ------------------------------------------------------------------ */
  function successParticles(origin) {
    if (!origin || REDUCED) return;

    var rect    = origin.getBoundingClientRect();
    var originX = rect.left + rect.width  / 2;
    var originY = rect.top  + rect.height / 2;
    var COUNT   = 6;
    var COLORS  = ['#e05d8d', '#f0a0c0', '#c0385f', '#f5c2d8', '#e891b4', '#ff6fa0'];

    for (var i = 0; i < COUNT; i++) {
      (function (idx) {
        var particle  = document.createElement('span');
        var color     = COLORS[idx % COLORS.length];
        var angle     = (idx / COUNT) * 2 * Math.PI + (Math.random() - 0.5) * 0.6;
        var dist      = 36 + Math.random() * 28;
        var destDx    = Math.cos(angle) * dist;
        var destDy    = Math.sin(angle) * dist;
        var durMs     = 480 + Math.random() * 220;

        particle.style.cssText = [
          'position:fixed',
          'left:' + originX + 'px',
          'top:'  + originY + 'px',
          'width:7px',
          'height:7px',
          'border-radius:50%',
          'background:' + color,
          'pointer-events:none',
          'z-index:99999',
          'transform:translate(-50%,-50%)',
          'opacity:1',
          'will-change:transform,opacity'
        ].join(';');

        document.body.appendChild(particle);

        if (particle.animate) {
          var anim = particle.animate(
            [
              { transform: 'translate(-50%,-50%) scale(1)',   opacity: '1' },
              {
                transform: 'translate(' + (destDx - 3.5) + 'px,' + (destDy - 3.5) + 'px) scale(0.2)',
                opacity: '0'
              }
            ],
            {
              duration: durMs,
              easing:   'cubic-bezier(0.16, 1, 0.3, 1)',
              fill:     'forwards'
            }
          );

          anim.onfinish = function () {
            if (particle.parentNode) particle.parentNode.removeChild(particle);
          };
        } else {
          // Fallback for browsers without Web Animations API
          setTimeout(function () {
            if (particle.parentNode) particle.parentNode.removeChild(particle);
          }, durMs + 50);
        }
      })(i);
    }
  }

  /* ------------------------------------------------------------------ */
  /*  init — bootstraps all observers and listeners                        */
  /* ------------------------------------------------------------------ */
  function init() {
    applyTimeAmbience();
    initScrollReveal();
    initStaggerGroups();
    initHeaderScroll();
    initPageVisibility();
    initMagneticButtons();
    initCardTilt();
  }

  /* ------------------------------------------------------------------ */
  /*  Boot                                                                 */
  /* ------------------------------------------------------------------ */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  /* ------------------------------------------------------------------ */
  /*  Public API — window.MotionEngine                                    */
  /* ------------------------------------------------------------------ */
  window.MotionEngine = {
    /** Apply time-based ambience class to body */
    applyTimeAmbience: applyTimeAmbience,

    /**
     * Reveal all animated children within a section.
     * @param {string} sectionId - The id of the section element
     */
    revealSection: revealSection,

    /**
     * Re-trigger stagger animation on a section's .stagger-group children.
     * @param {string} sectionId - The id of the section element
     */
    triggerStagger: triggerStagger,

    /**
     * Animate a number from `from` to `to` over `duration` ms.
     * @param {HTMLElement} el       - Target element
     * @param {number}      from     - Start value
     * @param {number}      to       - End value
     * @param {number}      duration - Duration in ms
     */
    numberMorph: numberMorph,

    /**
     * Open an accordion body element (sets max-height to scrollHeight).
     * @param {HTMLElement} bodyEl - The .accordion-body element
     */
    openAccordion: openAccordion,

    /**
     * Close an accordion body element (animates max-height to 0).
     * @param {HTMLElement} bodyEl - The .accordion-body element
     */
    closeAccordion: closeAccordion,

    /**
     * Emit success particle burst from an element.
     * @param {HTMLElement} origin - The element to emit particles from
     */
    successParticles: successParticles,
  };

})();
/* ============================================================
   END — FemCare Motion Engine  |  motion-engine.js
   ============================================================ */
