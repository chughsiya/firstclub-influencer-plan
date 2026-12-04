/* Influencer plan for FirstClub · Siya Chugh
   Plain JS, no dependencies. Works from file:// and any static host. */
(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.add('js');
  window.addEventListener('load', function () { setTimeout(function () { root.classList.add('js-ok'); }, 300); });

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
     Slides, counter, active link. Native scrolling only: nothing here
     moves the page except an explicit key press or link click.
     ------------------------------------------------------------------ */
  var slides = $$('.slide');
  var total = slides.length;
  var curEl = $('[data-current]');
  var totEl = $('[data-total]');
  var countEl = $('.topbar__count');
  var bar = $('.progress__bar');
  var menuBtn = $('.topbar__menu');
  var menu = $('#slide-menu');
  var menuLinks = $$('.slide-menu__list a');
  var topbar = $('.topbar');
  var groupLinks = $$('.topbar__links a');
  // slide index -> top-bar group (the cover belongs to none)
  var GROUP_OF = [0, 1, 2, 2, 2, 2, 3, 3, 4, 5, 6, 6, 7];
  function barH() { return topbar ? topbar.getBoundingClientRect().height : 0; }

  totEl.textContent = pad(total - 1);   // the cover is unnumbered: 01 / 12 to 12 / 12

  var current = -1;
  function setCurrent(idx) {
    if (idx === current) return;
    current = idx;
    curEl.textContent = idx === 0 ? '' : pad(idx);
    countEl.classList.toggle('is-cover', idx === 0);
    menuLinks.forEach(function (a, i) {
      if (i === idx - 1) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    groupLinks.forEach(function (a) {
      if (+a.dataset.group === GROUP_OF[idx]) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    bar.style.transform = 'scaleX(' + (idx / (total - 1)) + ')';
  }
  if ('IntersectionObserver' in window) {
    // the slide crossing a thin line 40% down the window is the current one
    var currentIO = new IntersectionObserver(function (entries) {
      var hit = entries.filter(function (en) { return en.isIntersecting; }).pop();
      if (hit) setCurrent(slides.indexOf(hit.target));
    }, { rootMargin: '-40% 0px -59% 0px', threshold: 0 });
    slides.forEach(function (s) { currentIO.observe(s); });
  }
  setCurrent(0);

  var lastTarget = 0, lastNav = 0;
  function goTo(i) {
    i = Math.max(0, Math.min(total - 1, i));
    var s = slides[i];
    lastTarget = i; lastNav = Date.now();
    s.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    s.focus({ preventScroll: true });
    if (history.replaceState) history.replaceState(null, '', '#' + s.id);
  }
  // a second key press during the glide steps from where the glide is heading
  function base() { return Date.now() - lastNav < 700 ? lastTarget : Math.max(current, 0); }
  function next() { goTo(base() + 1); }
  function prev() { goTo(base() - 1); }

  /* In-page links to a slide (top bar, menu, reel links) */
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
     Slide menu (phones)
     ------------------------------------------------------------------ */
  function openMenu() {
    menu.hidden = false;
    menuBtn.setAttribute('aria-expanded', 'true');
    (menuLinks[current - 1] || menuLinks[0]).focus();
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
    if (!menu.hidden && !e.target.closest('.topbar')) closeMenu(false);
  });
  menu.addEventListener('keydown', function (e) {
    var i = menuLinks.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      menuLinks[(i + (e.key === 'ArrowDown' ? 1 : -1) + menuLinks.length) % menuLinks.length].focus();
    } else if (e.key === 'Tab') {
      var first = menuLinks[0], last = menuLinks[menuLinks.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ------------------------------------------------------------------
     Keyboard: arrows, Page Up / Page Down, Home, End move one slide.
     Ignored inside tables, sliders, tabs, expandables and link lists.
     ------------------------------------------------------------------ */
  var NEXT_KEYS = ['ArrowDown', 'ArrowRight', 'PageDown'];
  var PREV_KEYS = ['ArrowUp', 'ArrowLeft', 'PageUp'];
  function ownsArrows(t) {
    if (!t || !t.closest) return false;
    return !!t.closest('input, textarea, select, [contenteditable], [role="slider"], [role="tab"], [role="tablist"], ' +
      'table, .table-wrap, details, summary, .topbar__links, .slide-menu, .sbar, .weeks');
  }
  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    var k = e.key, isNext = NEXT_KEYS.indexOf(k) > -1, isPrev = PREV_KEYS.indexOf(k) > -1;
    if (!isNext && !isPrev && k !== 'Home' && k !== 'End') return;
    if (e.shiftKey || printState) return;
    if (proc && !proc.hidden) return;
    if (vid && !vid.hidden) return;
    if (ownsArrows(e.target)) return;
    if (!menu.hidden) return;
    e.preventDefault();
    if (isNext) next(); else if (isPrev) prev(); else if (k === 'Home') goTo(0); else goTo(total - 1);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !menu.hidden) { e.preventDefault(); closeMenu(true); }
  });

  /* Format slides: size the large phone to the room under the heading */
  var roomMQ = window.matchMedia('screen and (min-width: 1025px)');
  function sizePhones() {
    var vh = window.innerHeight - barH();
    $$('.fslide').forEach(function (sl) {
      var ph = $('.fslide__phone .reel', sl);
      if (!ph) return;
      if (!roomMQ.matches) { ph.style.removeProperty('zoom'); return; }
      ph.style.zoom = 1;
      var head = $('.slide__head', sl).getBoundingClientRect().height;
      var body = $('.fslide__body', sl).getBoundingClientRect().height;
      var cs = getComputedStyle(sl);
      var room = vh - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 16;
      var want = Math.min(body, room) - head - 24;   // phone column as tall as the right column
      var z = Math.max(1.2, Math.min(1.6, want / ph.getBoundingClientRect().height));
      ph.style.zoom = z.toFixed(3);
    });
  }
  sizePhones();
  window.addEventListener('resize', sizePhones);
  window.addEventListener('load', sizePhones);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(sizePhones);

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
     Reel cards on the cover: "Play" opens the reel's video, "See details"
     turns the card over. Tilt on fine pointers.
     ------------------------------------------------------------------ */
  /* Reel video overlay: a 9:16 player over the page. The iframe exists only while it is open. */
  var vid = $('#video');
  var vidFrame = vid ? $('[data-video-frame]', vid) : null;
  var vidDrive = vid ? $('[data-video-drive]', vid) : null;
  var vidClose = vid ? $('[data-video-close]', vid) : null;
  var vidOpener = null;
  function lockPage(on) {
    root.style.overflow = on ? 'hidden' : '';
    document.body.style.overflow = on ? 'hidden' : '';
    $('main').inert = on;
    topbar.inert = on;
  }
  function openVideo(id, opener, title) {
    if (!vid) return;
    vidOpener = opener;
    var f = document.createElement('iframe');
    f.src = 'https://drive.google.com/file/d/' + id + '/preview';
    f.title = title;
    f.allow = 'autoplay; fullscreen; encrypted-media';
    f.setAttribute('allowfullscreen', '');
    f.setAttribute('referrerpolicy', 'no-referrer');
    vidFrame.appendChild(f);
    vidDrive.href = 'https://drive.google.com/file/d/' + id + '/view';
    vid.hidden = false;
    lockPage(true);
    vidClose.focus();
  }
  function closeVideo() {
    if (!vid || vid.hidden) return;
    vid.hidden = true;
    vidFrame.textContent = '';        // removing the iframe stops the video
    lockPage(false);
    if (vidOpener) vidOpener.focus({ preventScroll: true });
  }
  if (vid) {
    vidClose.addEventListener('click', closeVideo);
    vid.addEventListener('click', function (e) { if (e.target === vid || e.target.classList.contains('video__stack')) closeVideo(); });
    document.addEventListener('keydown', function (e) {
      if (vid.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); closeVideo(); return; }
      if (e.key === 'Tab') {
        var f = [vidClose, vidDrive];
        var i = f.indexOf(document.activeElement);
        if (i < 0) { e.preventDefault(); f[0].focus(); }
        else if (e.shiftKey && i === 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
  }

  $$('.reel').forEach(function (reel) {
    var flipBtn = $('.reel__btn--flip', reel);
    var playBtn = $('.reel__btn--play', reel);
    var back = $('.reel__back', reel);
    var frontFace = $('.reel__face--front', reel);
    var backFace = $('.reel__face--back', reel);
    function stopPlay() {}
    playBtn.addEventListener('click', function () {
      openVideo(playBtn.getAttribute('data-video'), playBtn, playBtn.getAttribute('aria-label').replace(/^Play the /, ''));
    });
    if (!flipBtn) return;   // the phone on a format slide has no back

    function set(flipped, focusTarget) {
      if (flipped) stopPlay();
      reel.classList.remove('is-peek');
      reel.classList.toggle('is-flipped', flipped);
      flipBtn.setAttribute('aria-expanded', String(flipped));
      // the face turned away can't take focus or clicks; both faces stay painted, so the flip never blanks
      frontFace.inert = flipped;
      backFace.inert = !flipped;
      if (focusTarget) focusTarget.focus({ preventScroll: true });
    }
    flipBtn.addEventListener('click', function () { set(true, back); });
    back.addEventListener('click', function () { set(false, flipBtn); });
    // Enter or Space on the focused card itself turns it
    reel.addEventListener('keydown', function (e) {
      if (e.target !== reel || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault();
      var flipped = reel.classList.contains('is-flipped');
      set(!flipped, flipped ? flipBtn : back);
      if (!flipped) back.focus({ preventScroll: true }); else reel.focus({ preventScroll: true });
    });
    backFace.addEventListener('click', function (e) {
      if (e.target.closest('a, button')) return;
      set(false);
    });
    reel._set = set;
  });

  // Once, when the page first loads: the first card turns a little and back, to show that the cards flip
  var peekReel = $('.reel--1');
  var peeked = false;
  function peek() {
    if (peeked || reduce || !peekReel) return;
    peeked = true;
    if (peekReel.classList.contains('is-flipped') || peekReel.matches(':hover') || peekReel.contains(document.activeElement)) return;
    peekReel.classList.add('is-peek');
    setTimeout(function () { peekReel.classList.remove('is-peek'); }, 800);
  }
  if (peekReel) {
    if (document.readyState === 'complete') setTimeout(peek, 900);
    else window.addEventListener('load', function () { setTimeout(peek, 900); });
  }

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
  $$('.tilt').forEach(function (p) { if (!p.querySelector('.ba')) addTilt(p, p, 8); });

  /* ------------------------------------------------------------------
     The Switch: drag the divider between Day 1 and Day 7
     ------------------------------------------------------------------ */
  $$('.ba').forEach(function (ba) {
    var handle = $('.ba__handle', ba);
    var dragging = false;
    function setPos(v) {
      v = Math.max(0, Math.min(100, v));
      ba.style.setProperty('--pos', v);
      handle.setAttribute('aria-valuenow', String(Math.round(v)));
      handle.setAttribute('aria-valuetext', v <= 2 ? 'All Day 7' : v >= 98 ? 'All Day 1' : Math.round(v) + '% Day 1, ' + Math.round(100 - v) + '% Day 7');
    }
    function fromEvent(e) {
      var r = ba.getBoundingClientRect();
      setPos(((e.clientX - r.left) / r.width) * 100);
    }
    ba.addEventListener('pointerdown', function (e) {
      dragging = true; ba.classList.add('is-dragging');
      try { ba.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ }
      fromEvent(e); handle.focus({ preventScroll: true });
      e.preventDefault();
    });
    ba.addEventListener('pointermove', function (e) { if (dragging) fromEvent(e); });
    var end = function () { dragging = false; ba.classList.remove('is-dragging'); };
    ba.addEventListener('pointerup', end);
    ba.addEventListener('pointercancel', end);
    handle.addEventListener('keydown', function (e) {
      var v = parseFloat(ba.style.getPropertyValue('--pos')) || 50, nv = null;
      if (e.key === 'ArrowLeft') nv = v - 5;
      else if (e.key === 'ArrowRight') nv = v + 5;
      else if (e.key === 'Home') nv = 0;
      else if (e.key === 'End') nv = 100;
      if (nv !== null) { e.preventDefault(); e.stopPropagation(); setPos(nv); }
    });
  });

  /* ------------------------------------------------------------------
     Scorecard demo: six sliders, a live total, "Shortlisted" at 70 or more
     ------------------------------------------------------------------ */
  var demo = $('#score-demo');
  if (demo) {
    var inputs = $$('input[type="range"]', demo);
    var totalEl = $('[data-demo-total]', demo);
    var tagEl = $('[data-demo-tag]', demo);
    var update = function () {
      var sum = 0;
      inputs.forEach(function (inp) {
        sum += +inp.value;
        inp.nextElementSibling.textContent = inp.value + ' / ' + inp.dataset.max;
      });
      totalEl.textContent = sum;
      tagEl.hidden = sum < 70;
    };
    inputs.forEach(function (inp) { inp.addEventListener('input', update); });
    update();
  }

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

  var weeks = $$('.week');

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
      flipped: $$('.reel:not(.reel--solo)').map(function (r) { return r.classList.contains('is-flipped'); })
    };
    details.forEach(function (d) { d.open = false; });
    weeks.forEach(function (w) { w.classList.remove('is-focus'); });
    $$('.reel:not(.reel--solo)').forEach(function (r) { r.classList.remove('is-flipped'); });
    $$('.reel__face--back').forEach(function (f) { f.inert = false; });
    budgetLinks.clear(); scoreLinks.clear();
  }
  function afterPrint() {
    if (!printState) return;
    $$('details').forEach(function (d, i) { d.open = printState.details[i]; });
    weeks.forEach(function (w, i) { w.classList.toggle('is-focus', printState.weeks[i]); });
    $$('.reel:not(.reel--solo)').forEach(function (r, i) {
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

  /* ------------------------------------------------------------------
     Progressive disclosure (slides 09 to 12): labelled buttons, keyboard
     friendly, gentle animation, none under reduced motion
     ------------------------------------------------------------------ */
  function setPanel(btn, open) {
    var panel = document.getElementById(btn.getAttribute('aria-controls'));
    if (!panel) return;
    btn.setAttribute('aria-expanded', String(open));
    panel.classList.toggle('is-open', open);
    if (open) panel.removeAttribute('inert'); else panel.setAttribute('inert', '');
  }
  $$('.disc__btn[aria-controls]').forEach(function (btn) {
    if (btn.classList.contains('grp__btn')) return;
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      var acc = btn.closest('[data-accordion]');
      if (acc) {
        if (!open) return;                       // one step always stays open
        $$('.disc__btn[aria-controls]', acc).forEach(function (b) { if (b !== btn) setPanel(b, false); });
      }
      setPanel(btn, open);
    });
  });

  var grpBtns = $$('.grp__btn');
  var openAllBtn = $('[data-open-all]');
  function syncAll() {
    if (!openAllBtn) return;
    var allOpen = grpBtns.every(function (b) { return b.getAttribute('aria-expanded') === 'true'; });
    openAllBtn.setAttribute('aria-pressed', String(allOpen));
    $('.disc__all-label', openAllBtn).textContent = allOpen ? 'Close all' : 'Open all';
  }
  function setGrp(btn, open) {
    btn.setAttribute('aria-expanded', String(open));
    $('.grp__btn-label', btn).textContent = open ? 'Hide creators' : 'Show creators';
    btn.getAttribute('aria-controls').split(' ').forEach(function (id) {
      var r = document.getElementById(id);
      if (!r) return;
      clearTimeout(r._t);
      if (open) {
        r.hidden = false; r.classList.remove('is-leaving');
        if (!reduce) { r.classList.add('is-entering'); r._t = setTimeout(function () { r.classList.remove('is-entering'); }, 320); }
      } else if (reduce) {
        r.hidden = true;
      } else {
        r.classList.remove('is-entering'); r.classList.add('is-leaving');
        r._t = setTimeout(function () { r.hidden = true; r.classList.remove('is-leaving'); }, 240);
      }
    });
    syncAll();
  }
  grpBtns.forEach(function (btn) {
    btn.addEventListener('click', function () { setGrp(btn, btn.getAttribute('aria-expanded') !== 'true'); });
  });
  if (openAllBtn) {
    openAllBtn.addEventListener('click', function () {
      var open = openAllBtn.getAttribute('aria-pressed') !== 'true';
      grpBtns.forEach(function (b) { setGrp(b, open); });
    });
  }

  /* ------------------------------------------------------------------
     "My process": full-screen panel over the cover (not a numbered slide)
     ------------------------------------------------------------------ */
  var proc = $('#process');
  var procOpenBtn = $('[data-process-open]');
  var procCloseBtn = $('[data-process-close]');
  var photoBtn = proc ? $('.note-photo__btn', proc) : null;
  var photoFig = proc ? $('.note-photo', proc) : null;
  var procGo = proc ? $('[data-process-go]', proc) : null;
  function setZoom(on) {
    photoFig.classList.toggle('is-zoomed', on);
    photoBtn.setAttribute('aria-pressed', String(on));
    photoBtn.setAttribute('aria-label', on ? 'Shrink the notes photo' : 'Zoom the notes photo to full size');
    var hintEl = $('[data-photo-hint]', proc);
    if (hintEl) hintEl.textContent = on ? 'Click to shrink' : 'Click to zoom';
    if (!on) $('.process__scroll', proc).scrollTop = 0;
  }
  function lockPage(on) {
    root.style.overflow = on ? 'hidden' : '';
    document.body.style.overflow = on ? 'hidden' : '';
    $('main').inert = on;
    topbar.inert = on;
  }
  function openProcess() {
    proc.hidden = false;
    if (!reduce) { proc.classList.add('is-opening'); setTimeout(function () { proc.classList.remove('is-opening'); }, 400); }
    lockPage(true);
    procOpenBtn.setAttribute('aria-expanded', 'true');
    procCloseBtn.focus();
  }
  function closeProcess(returnFocus) {
    if (proc.hidden) return;
    proc.hidden = true;
    setZoom(false);
    lockPage(false);
    procOpenBtn.setAttribute('aria-expanded', 'false');
    if (returnFocus) procOpenBtn.focus({ preventScroll: true });
  }
  if (proc && procOpenBtn) {
    procOpenBtn.addEventListener('click', openProcess);
    procCloseBtn.addEventListener('click', function () { closeProcess(true); });
    photoBtn.addEventListener('click', function () { setZoom(!photoFig.classList.contains('is-zoomed')); });
    procGo.addEventListener('click', function () { closeProcess(false); });   // the link itself then moves to slide 01
    document.addEventListener('keydown', function (e) {
      if (proc.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); closeProcess(true); return; }
      if (e.key === 'Tab') {
        var f = [procCloseBtn, photoBtn, procGo];
        var i = f.indexOf(document.activeElement);
        if (i < 0) { e.preventDefault(); f[0].focus(); }
        else if (e.shiftKey && i === 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
  }

  /* ------------------------------------------------------------------
     Appendix for the PDF: every "Details" block, headed by its slide number
     and title. Hidden on screen, shown by the print stylesheet.
     ------------------------------------------------------------------ */
  (function buildAppendix() {
    var host = $('main');
    var sec = document.createElement('section');
    sec.className = 'appendix';
    sec.setAttribute('aria-hidden', 'true');
    sec.innerHTML = '<h2 class="appendix__title">Appendix: details</h2>';
    slides.forEach(function (slide) {
      var d = $('.more__d', slide);
      if (!d) return;
      var num = $('.eyebrow__num', slide), h = $('h2', slide);
      var art = document.createElement('article');
      art.className = 'appendix__item';
      var head = document.createElement('h3');
      var hc = h ? h.cloneNode(true) : null;
      if (hc) $$('[aria-hidden]', hc).forEach(function (n) { n.parentNode.removeChild(n); });
      head.textContent = (num ? num.textContent + ' · ' : '') + (hc ? hc.textContent.replace(/\s+/g, ' ').trim() : slide.id);
      art.appendChild(head);
      var body = $('.more__body', d).cloneNode(true);
      $$('[id]', body).forEach(function (el) { el.removeAttribute('id'); });
      $$('[data-key],[data-link]', body).forEach(function (el) { el.removeAttribute('data-key'); el.removeAttribute('data-link'); });
      $$('details', body).forEach(function (x) { x.open = true; });
      $$('[tabindex]', body).forEach(function (el) { el.removeAttribute('tabindex'); });
      art.appendChild(body);
      sec.appendChild(art);
    });
    host.appendChild(sec);
  })();
})();
