/* Influencer plan for FirstClub · Siya Chugh
   Plain JS, no dependencies. Works from file:// and any static host. */
(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.add('js');

  var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduce = reduceMQ.matches;
  var onReduceChange = function (e) { reduce = e.matches; if (reduce) finishAllCounters(); };
  if (reduceMQ.addEventListener) reduceMQ.addEventListener('change', onReduceChange);
  else if (reduceMQ.addListener) reduceMQ.addListener(onReduceChange);

  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var pad = function (n) { return String(n).padStart(2, '0'); };

  /* ------------------------------------------------------------------
     Slides, counter, progress
     ------------------------------------------------------------------ */
  var slides = $$('.slide');
  var total = slides.length;
  var curEl = $('[data-current]');
  var totEl = $('[data-total]');
  var bar = $('.progress__bar');
  var prevBtn = $('[data-nav="prev"]');
  var nextBtn = $('[data-nav="next"]');
  var menuBtn = $('.deck-nav__menu');
  var menu = $('#slide-menu');
  var menuLinks = $$('.slide-menu__list a');

  totEl.textContent = pad(total);

  var current = -1;
  var navTarget = null;      // index we are scrolling to, so quick key presses stack up
  var navTimer = null;

  function computeCurrent() {
    var line = window.innerHeight * 0.4;
    var idx = 0;
    for (var i = 0; i < total; i++) {
      if (slides[i].getBoundingClientRect().top <= line) idx = i;
    }
    if (window.innerHeight + window.scrollY >= root.scrollHeight - 2) idx = total - 1;
    return idx;
  }

  function update() {
    var idx = computeCurrent();
    if (idx !== current) {
      current = idx;
      curEl.textContent = pad(current + 1);
      prevBtn.disabled = current === 0;
      nextBtn.disabled = current === total - 1;
      menuLinks.forEach(function (a, i) {
        if (i === current) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    }
    var max = root.scrollHeight - window.innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, window.scrollY / max) : 0) + ')';
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () { ticking = false; update(); });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  var settleMQ = window.matchMedia('screen and (min-width: 901px) and (min-height: 600px)');
  var settleTimer = null;
  function slideTop(s) { return s.getBoundingClientRect().top + window.scrollY; }
  function settle() {
    if (!settleMQ.matches || navTarget !== null || printState) return;
    var y = window.scrollY, vh = window.innerHeight, points = [];
    for (var i = 0; i < total; i++) {
      var top = slideTop(slides[i]), h = slides[i].offsetHeight;
      // inside a section taller than the screen: let the reader stop anywhere
      if (h > vh + 2 && y > top + 2 && y < top + h - vh - 2) return;
      points.push(top);
      if (h > vh + 2) points.push(top + h - vh);
    }
    var best = points[0];
    points.forEach(function (p) { if (Math.abs(p - y) < Math.abs(best - y)) best = p; });
    if (Math.abs(best - y) > 2) window.scrollTo({ top: best, behavior: reduce ? 'auto' : 'smooth' });
  }
  if ('onscrollend' in window) {
    window.addEventListener('scrollend', function () { navTarget = null; settle(); });
  } else {
    window.addEventListener('scroll', function () {
      clearTimeout(settleTimer);
      settleTimer = setTimeout(function () { navTarget = null; settle(); }, 160);
    }, { passive: true });
  }

  function goTo(i, opts) {
    opts = opts || {};
    i = Math.max(0, Math.min(total - 1, i));
    var s = slides[i];
    navTarget = i;
    clearTimeout(navTimer);
    navTimer = setTimeout(function () { navTarget = null; }, 1500);
    s.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    if (opts.focus !== false) s.focus({ preventScroll: true });
    if (history.replaceState) history.replaceState(null, '', '#' + s.id);
  }
  function base() { return navTarget !== null ? navTarget : current; }
  function next() { goTo(base() + 1); }
  function prev() { goTo(base() - 1); }

  prevBtn.addEventListener('click', prev);
  nextBtn.addEventListener('click', next);

  /* ------------------------------------------------------------------
     Fit each section to the screen (laptop and desktop). A section a few
     pixels taller than the window would make the first scroll move inside
     it instead of to the next section, so shrink it until it fits.
     Print uses its own zoom (--pz), so this is screen-only.
     ------------------------------------------------------------------ */
  var FIT_MIN = 0.75;
  function fitSlides() {
    if (printState) return;
    var vh = window.innerHeight;
    function shrink(s, inner, z) {
      inner.style.setProperty('--fit', z);
      while (s.getBoundingClientRect().height > vh + 0.5 && z > FIT_MIN) {
        z = Math.max(FIT_MIN, Math.round((z - 0.02) * 100) / 100);
        inner.style.setProperty('--fit', z);
      }
      return z;
    }
    slides.forEach(function (s) {
      var inner = s.querySelector('.slide__inner');
      if (!inner) return;
      inner.style.removeProperty('--fit');
      if (!settleMQ.matches) return;
      // a slide with tabs is fitted to its tallest tab, so switching tabs keeps the scale
      var panels = Array.prototype.slice.call(s.querySelectorAll('[role="tabpanel"]'));
      if (!panels.length) { shrink(s, inner, 1); return; }
      var was = panels.map(function (p) { return p.hidden; });
      var z = 1;
      panels.forEach(function (p) {
        panels.forEach(function (q) { q.hidden = q !== p; });
        z = shrink(s, inner, z);
      });
      panels.forEach(function (p, i) { p.hidden = was[i]; });
      inner.style.setProperty('--fit', z);
    });
    update();
  }
  var fitTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(fitTimer);
    fitTimer = setTimeout(fitSlides, 120);
  });
  fitSlides();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitSlides);
  window.addEventListener('load', fitSlides);

  /* ------------------------------------------------------------------
     One scroll gesture = one section (laptop and desktop screens).
     A trackpad flick keeps sending wheel events (momentum) for a second
     or more, slowly fading; the whole run counts as one gesture. A new
     gesture is recognised by a quiet gap (a mouse wheel's next notch),
     by a fresh push that makes the fading deltas grow again, or by a
     change of direction.
     ------------------------------------------------------------------ */
  var WHEEL_QUIET = 180;      // ms without wheel events = gesture over
  var WHEEL_MIN = 24;         // px of intent before we move
  var WHEEL_GUARD = 450;      // ms after a step before a fresh push can step again
  var wheelLocked = false, wheelAcc = 0, lastWheel = 0, lastStep = 0;
  var wheelDir = 0, tailMin = 0, prevMag = 0, rises = 0, falls = 0, faded = false;

  // In a section taller than the screen, scroll inside it first; step only at its edge.
  function roomInside(dir) {
    var r = (slides[current] || slides[0]).getBoundingClientRect();
    return dir > 0 ? r.bottom > window.innerHeight + 2 : r.top < -2;
  }

  function freshPush(now, mag, dir) {
    if (now - lastStep < WHEEL_GUARD) return false;
    if (dir !== wheelDir && mag >= 8) return true;                 // momentum never reverses
    // trackpad: a momentum tail had been fading steadily, and now grows again
    return faded && rises >= 2 && mag >= 10 && mag >= tailMin * 2;
  }

  window.addEventListener('wheel', function (e) {
    if (!settleMQ.matches || e.ctrlKey || printState) return;      // pinch-zoom, small screens
    if (!menu.hidden && menu.contains(e.target)) return;
    var unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1;
    var dy = e.deltaY * unit, dx = e.deltaX * unit;
    if (Math.abs(dx) > Math.abs(dy) || dy === 0) return;           // sideways: tables scroll
    var now = performance.now(), gap = now - lastWheel;
    var mag = Math.abs(dy), dir = dy > 0 ? 1 : -1;
    lastWheel = now;

    if (gap > WHEEL_QUIET) { wheelLocked = false; wheelAcc = 0; }
    if (wheelLocked) {
      if (mag > prevMag + 1) { rises++; falls = 0; } else { falls++; rises = 0; }
      if (falls >= 6) faded = true;                                // a steady, smooth fade = momentum
      if (!faded) tailMin = mag; else tailMin = Math.min(tailMin, mag);
      if (freshPush(now, mag, dir)) { wheelLocked = false; wheelAcc = 0; }
    }
    prevMag = mag;

    if (!wheelLocked && navTarget === null && roomInside(dir)) return; // native scroll inside a tall section
    e.preventDefault();
    if (wheelLocked) return;
    if (wheelAcc && (wheelAcc > 0) !== (dir > 0)) wheelAcc = 0;
    wheelAcc += dy;
    if (Math.abs(wheelAcc) < WHEEL_MIN) return;
    wheelLocked = true;
    wheelAcc = 0;
    wheelDir = dir; tailMin = mag; rises = 0; falls = 0; faded = false;
    lastStep = now;
    if (dir > 0) next(); else prev();
  }, { passive: false });

  /* Touch screens wide enough for the slide layout: one swipe = one section */
  var touchY = null, touchX = null, touchMoved = false;
  window.addEventListener('touchstart', function (e) {
    if (!settleMQ.matches || e.touches.length !== 1) { touchY = null; return; }
    touchY = e.touches[0].clientY; touchX = e.touches[0].clientX; touchMoved = false;
  }, { passive: true });
  window.addEventListener('touchmove', function (e) {
    if (touchY === null) return;
    var dy = touchY - e.touches[0].clientY, dx = touchX - e.touches[0].clientX;
    if (Math.abs(dx) > Math.abs(dy)) return;                       // sideways: tables scroll
    var dir = dy > 0 ? 1 : -1;
    if (!touchMoved && roomInside(dir) && navTarget === null) { touchY = null; return; }
    touchMoved = true;
    e.preventDefault();
  }, { passive: false });
  window.addEventListener('touchend', function (e) {
    if (touchY === null || !touchMoved) { touchY = null; return; }
    var dy = touchY - e.changedTouches[0].clientY;
    touchY = null;
    if (Math.abs(dy) < 40) return;
    if (dy > 0) next(); else prev();
  }, { passive: true });

  /* In-page links to a slide (menu, reel "Format" links) use the same navigation */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href').slice(1);
    var idx = slides.findIndex(function (s) { return s.id === id; });
    if (idx < 0) return;
    e.preventDefault();
    closeMenu(false);
    goTo(idx);
  });

  /* ------------------------------------------------------------------
     Section menu
     ------------------------------------------------------------------ */
  function openMenu() {
    menu.hidden = false;
    menuBtn.setAttribute('aria-expanded', 'true');
    var active = menuLinks[current] || menuLinks[0];
    active.focus();
  }
  function closeMenu(returnFocus) {
    if (menu.hidden) return;
    menu.hidden = true;
    menuBtn.setAttribute('aria-expanded', 'false');
    if (returnFocus) menuBtn.focus();
  }
  menuBtn.addEventListener('click', function () {
    if (menu.hidden) openMenu(); else closeMenu(true);
  });
  document.addEventListener('pointerdown', function (e) {
    if (!menu.hidden && !e.target.closest('.deck-nav')) closeMenu(false);
  });
  menu.addEventListener('keydown', function (e) {
    var i = menuLinks.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      var n = (i + (e.key === 'ArrowDown' ? 1 : -1) + menuLinks.length) % menuLinks.length;
      menuLinks[n].focus();
    } else if (e.key === 'Tab') {
      // keep Tab inside the open menu
      var first = menuLinks[0], last = menuLinks[menuLinks.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ------------------------------------------------------------------
     Keyboard navigation
     ------------------------------------------------------------------ */
  var DOWN = ['ArrowDown', 'PageDown', ' '];
  var UP = ['ArrowUp', 'PageUp'];

  function isTyping(el) {
    return el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
  }
  function scrollsSideways(el) {
    var wrap = el && el.closest && el.closest('.table-wrap');
    return wrap && wrap.scrollWidth > wrap.clientWidth + 1;
  }

  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    var t = e.target;

    if (e.key === 'Escape') {
      if (!menu.hidden) { e.preventDefault(); closeMenu(true); }
      return;
    }
    if (!menu.hidden && menu.contains(t)) return;
    if (isTyping(t)) return;
    if (t.getAttribute && t.getAttribute('role') === 'tab') return;
    if (e.key === ' ' && t.closest && t.closest('button, a, summary, [role="button"]')) return;
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && scrollsSideways(t)) return;

    var slide = slides[current] || slides[0];
    var rect = slide.getBoundingClientRect();
    var vh = window.innerHeight;

    if (e.key === 'ArrowRight' || (DOWN.indexOf(e.key) > -1 && !e.shiftKey)) {
      // On a slide taller than the screen, down keys scroll inside it first
      if (DOWN.indexOf(e.key) > -1 && navTarget === null && rect.bottom > vh + 40) return;
      e.preventDefault(); next();
    } else if (e.key === 'ArrowLeft' || UP.indexOf(e.key) > -1 || (e.key === ' ' && e.shiftKey)) {
      if (UP.indexOf(e.key) > -1 && navTarget === null && rect.top < -40) return;
      e.preventDefault(); prev();
    } else if (e.key === 'Home') {
      e.preventDefault(); goTo(0);
    } else if (e.key === 'End') {
      e.preventDefault(); goTo(total - 1);
    }
  });

  /* ------------------------------------------------------------------
     Count-up numbers (once per section). The real value is always in
     the DOM for screen readers and print; only a visual copy animates.
     ------------------------------------------------------------------ */
  var counters = [];
  $$('[data-count]').forEach(function (el) {
    var final = el.textContent.trim();
    var m = final.match(/^(\D*?)(\d[\d,]*(?:\.\d+)?)(.*)$/);
    if (!m) return;
    var numStr = m[2];
    var decimals = (numStr.split('.')[1] || '').length;
    var grouping = numStr.indexOf(',') > -1;
    el.textContent = '';
    var vis = document.createElement('span');
    vis.setAttribute('aria-hidden', 'true');
    vis.textContent = final;
    var sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = final;
    el.appendChild(vis);
    el.appendChild(sr);
    counters.push({
      el: el, vis: vis, final: final, prefix: m[1], suffix: m[3],
      target: parseFloat(numStr.replace(/,/g, '')), decimals: decimals, grouping: grouping,
      slide: el.closest('.slide'), raf: null, done: false
    });
  });

  function fmt(c, v) {
    return c.prefix + v.toLocaleString('en-IN', {
      minimumFractionDigits: c.decimals, maximumFractionDigits: c.decimals, useGrouping: c.grouping
    }) + c.suffix;
  }
  function runCounter(c) {
    if (c.done) return;
    c.done = true;
    if (reduce) { c.vis.textContent = c.final; return; }
    var dur = 1100, start = null;
    var step = function (ts) {
      if (start === null) start = ts;
      var p = Math.min(1, (ts - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      c.vis.textContent = p < 1 ? fmt(c, c.target * eased) : c.final;
      if (p < 1) c.raf = requestAnimationFrame(step);
    };
    c.vis.textContent = fmt(c, 0);
    c.raf = requestAnimationFrame(step);
  }
  function finishAllCounters() {
    counters.forEach(function (c) {
      if (c.raf) cancelAnimationFrame(c.raf);
      c.vis.textContent = c.final;
    });
  }

  /* ------------------------------------------------------------------
     Section enter: reveal + count-up
     ------------------------------------------------------------------ */
  slides.forEach(function (s) {
    $$('.reveal', s).forEach(function (el, i) { el.style.setProperty('--rd', Math.min(i * 70, 420) + 'ms'); });
  });
  function enter(s) {
    if (s.classList.contains('is-inview')) return;
    s.classList.add('is-inview');
    counters.forEach(function (c) { if (c.slide === s) runCounter(c); });
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { enter(en.target); io.unobserve(en.target); } });
    }, { threshold: 0.2 });
    slides.forEach(function (s) { io.observe(s); });
  } else {
    slides.forEach(enter);
  }

  /* ------------------------------------------------------------------
     Reel cards: flip on the cover, tilt everywhere (fine pointers only)
     ------------------------------------------------------------------ */
  $$('.reel').forEach(function (reel) {
    var toggle = $('.reel__toggle', reel);
    var back = $('.reel__back', reel);
    var frontFace = $('.reel__face--front', reel);
    var backFace = $('.reel__face--back', reel);
    var label = $('.sr-only', toggle);
    function set(flipped, focusTarget) {
      reel.classList.toggle('is-flipped', flipped);
      toggle.setAttribute('aria-expanded', String(flipped));
      // the face turned away can't take focus or clicks; both faces stay painted, so the flip never blanks
      frontFace.inert = flipped;
      backFace.inert = !flipped;
      if (focusTarget) focusTarget.focus({ preventScroll: true });
    }
    toggle.addEventListener('click', function (e) { set(true, back); });
    back.addEventListener('click', function (e) { set(false, toggle); });
    // clicking anywhere on the back (not a link or button) flips it back too
    backFace.addEventListener('click', function (e) {
      if (e.target.closest('a, button')) return;
      set(false);
    });
  });

  function addTilt(el, target, max) {
    if (!finePointer) return;
    target = target || el;
    el.addEventListener('pointermove', function (e) {
      if (reduce) return;
      var r = el.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      target.style.setProperty('--ry', (x * max * 2).toFixed(2) + 'deg');
      target.style.setProperty('--rx', (-y * max * 2).toFixed(2) + 'deg');
    });
    el.addEventListener('pointerleave', function () {
      target.style.setProperty('--ry', '0deg');
      target.style.setProperty('--rx', '0deg');
    });
  }
  $$('.reel').forEach(function (r) { addTilt(r, r, 7); });
  $$('.tilt').forEach(function (p) { addTilt(p, p, 8); });

  /* ------------------------------------------------------------------
     Linked chart ↔ table highlighting (budget bar, scorecard bar)
     ------------------------------------------------------------------ */
  function linkGroup(scope, segSel, isToggle) {
    var segs = $$(segSel, scope);
    var rows = $$('[data-key]', scope);
    var pinned = null;
    function show(key) {
      segs.forEach(function (s) { s.classList.toggle('is-active', s.dataset.link === key); });
      rows.forEach(function (r) { r.classList.toggle('is-active', r.dataset.key === key); });
    }
    segs.forEach(function (s) {
      s.addEventListener('mouseenter', function () { show(s.dataset.link); });
      s.addEventListener('mouseleave', function () { show(pinned); });
      if (isToggle) {
        s.addEventListener('focus', function () { show(s.dataset.link); });
        s.addEventListener('blur', function () { show(pinned); });
        s.addEventListener('click', function () {
          pinned = pinned === s.dataset.link ? null : s.dataset.link;
          segs.forEach(function (x) { x.setAttribute('aria-pressed', String(x.dataset.link === pinned)); });
          show(pinned);
        });
      }
    });
    rows.forEach(function (r) {
      r.addEventListener('mouseenter', function () { show(r.dataset.key); });
      r.addEventListener('mouseleave', function () { show(pinned); });
    });
    return {
      clear: function () { show(null); },
      restore: function () { show(pinned); }
    };
  }
  var budgetLinks = linkGroup($('#budget'), '.sbar__seg', true);
  var scoreLinks = linkGroup($('#creators-scoring'), '.wbar__seg', false);

  /* ------------------------------------------------------------------
     Week timeline: click a week to focus it
     ------------------------------------------------------------------ */
  var weeks = $$('.week');
  weeks.forEach(function (w) {
    var btn = $('.week__head', w);
    btn.addEventListener('click', function () {
      var on = !w.classList.contains('is-focus');
      weeks.forEach(function (x) {
        x.classList.remove('is-focus');
        $('.week__head', x).setAttribute('aria-pressed', 'false');
      });
      if (on) { w.classList.add('is-focus'); btn.setAttribute('aria-pressed', 'true'); }
    });
  });

  /* ------------------------------------------------------------------
     Tabs (creators slide)
     ------------------------------------------------------------------ */
  var tabs = $$('[role="tab"]');
  function selectTab(tab, focus) {
    tabs.forEach(function (t) {
      var sel = t === tab;
      t.setAttribute('aria-selected', String(sel));
      t.tabIndex = sel ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !sel;
    });
    if (focus) tab.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { selectTab(t, false); });
    t.addEventListener('keydown', function (e) {
      var n = null;
      if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') n = 0;
      else if (e.key === 'End') n = tabs.length - 1;
      if (n !== null) { e.preventDefault(); selectTab(tabs[n], true); }
    });
  });

  /* ------------------------------------------------------------------
     Print: final numbers, everything expanded, no focus states
     ------------------------------------------------------------------ */
  var printState = null;
  function beforePrint() {
    if (printState) return;
    finishAllCounters();
    slides.forEach(function (s) { s.classList.add('is-inview'); });
    var details = $$('details');
    printState = {
      details: details.map(function (d) { return d.open; }),
      weeks: weeks.map(function (w) { return w.classList.contains('is-focus'); }),
      flipped: $$('.reel').map(function (r) { return r.classList.contains('is-flipped'); })
    };
    details.forEach(function (d) { d.open = true; });
    weeks.forEach(function (w) { w.classList.remove('is-focus'); });
    $$('.reel').forEach(function (r) { r.classList.remove('is-flipped'); });
    $$('.reel__face--back').forEach(function (f) { f.inert = false; });
    budgetLinks.clear(); scoreLinks.clear();
  }
  function afterPrint() {
    if (!printState) return;
    $$('details').forEach(function (d, i) { d.open = printState.details[i]; });
    weeks.forEach(function (w, i) { w.classList.toggle('is-focus', printState.weeks[i]); });
    $$('.reel').forEach(function (r, i) {
      r.classList.toggle('is-flipped', printState.flipped[i]);
      $('.reel__face--front', r).inert = printState.flipped[i];
      $('.reel__face--back', r).inert = !printState.flipped[i];
    });
    budgetLinks.restore();
    printState = null;
  }
  window.addEventListener('beforeprint', beforePrint);
  window.addEventListener('afterprint', afterPrint);
  var printMQ = window.matchMedia('print');
  var onPrintChange = function (e) { if (e.matches) beforePrint(); else afterPrint(); };
  if (printMQ.addEventListener) printMQ.addEventListener('change', onPrintChange);
  else if (printMQ.addListener) printMQ.addListener(onPrintChange);

  /* Start */
  update();
})();
