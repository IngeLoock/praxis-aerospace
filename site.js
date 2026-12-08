/* Praxis Aerospace site behaviour. No dependencies. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var framed = false; try { framed = window.self !== window.top; } catch (e) { framed = true; }
  if (reduce) document.documentElement.classList.add('no-motion');
  var cleanups = [];
  var head = $('.site-head');

  /* ---------- Header: hides on the way down, returns on the way up, follows the section theme ---------- */
  var lastY = 0;
  function headTick() {
    var y = window.scrollY;
    head.classList.toggle('scrolled', y > 30);
    lastY = y;
    var dark = false, secs = $$('main [data-tone], footer[data-tone]'), probe = Math.max(40, head.getBoundingClientRect().top + 38);
    for (var i = 0; i < secs.length; i++) {
      var r = secs[i].getBoundingClientRect();
      if (r.top <= probe && r.bottom > probe) { var t = secs[i].getAttribute('data-tone'); dark = (t === 'dark' || t === 'navy' || t === 'blue'); }
    }
    head.classList.toggle('on-dark', true); head.classList.toggle('over-dark', dark);
  }
  window.addEventListener('scroll', headTick, { passive: true });

  /* ---------- Menu overlay ---------- */
  var overlay = $('.overlay');
  // the ruler pointer in the menu rests on the current page and follows the finger or pointer
  function menuMark(a) {
    var nav = $('.overlay nav'), r = $('.ov-ruler'); if (!nav || !r) return;
    a = a || $('.overlay nav a[aria-current="page"]') || $('.overlay nav a');
    r.style.setProperty('--my', (a.offsetTop - nav.offsetTop + a.offsetHeight / 2) + 'px');
  }
  $$('.overlay nav a').forEach(function (a) { ['pointerenter', 'touchstart', 'focus'].forEach(function (ev) { a.addEventListener(ev, function () { menuMark(a); }, { passive: true }); }); });
  function setMenu(open) {
    if (open) menuMark();
    overlay.classList.toggle('open', open);
    document.body.style.overflow = open ? 'hidden' : '';
    $('.menu-btn').setAttribute('aria-expanded', open ? 'true' : 'false');
    head.classList.toggle('menu-open', open);
  }
  $('.menu-btn').addEventListener('click', function () { setMenu(!overlay.classList.contains('open')); });
  window.addEventListener('resize', function () { if (window.innerWidth > 980) setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  /* ---------- Announcement ---------- */
  var ann = $('.announce');
  try { if (sessionStorage.getItem('px_ann') === '1') ann.hidden = true; } catch (e) {}
  // the bar pushes the home intro down, so the intro reserves its height to keep its last line on screen
  function annH() { document.documentElement.style.setProperty('--ann', (ann.hidden ? 0 : ann.offsetHeight) + 'px'); }
  // footer link groups: always open on larger screens, tap to open on phones
  var ftAcc = $$('.ft-acc'), ftMq = window.matchMedia('(max-width:700px)');
  /* the footer's planet arc rises from just below the slogan, whatever the screen size */
  function ftArc() {
    var f = $('.site-foot'), l = f && $('.ft-line', f); if (!l) return;
    f.style.setProperty('--arc', Math.round(l.getBoundingClientRect().bottom - f.getBoundingClientRect().top + Math.min(60, window.innerWidth * 0.05)) + 'px');
  }
  window.addEventListener('resize', ftArc); window.addEventListener('load', ftArc); if (document.fonts) document.fonts.ready.then(ftArc); ftArc();
  function ftSet() { ftAcc.forEach(function (d) { d.open = !ftMq.matches; }); }
  ftAcc.forEach(function (d) { $('summary', d).addEventListener('click', function (e) { if (!ftMq.matches) e.preventDefault(); }); });
  if (ftMq.addEventListener) ftMq.addEventListener('change', ftSet); ftSet();
  $('.announce button').addEventListener('click', function () { ann.hidden = true; try { sessionStorage.setItem('px_ann', '1'); } catch (e) {} annH(); });
  annH(); window.addEventListener('resize', annH);

  /* ---------- Brisbane clock ---------- */
  function clock() {
    var t;
    try { t = new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Brisbane', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date()); } catch (e) { return; }
    $$('[data-clock]').forEach(function (el) { el.textContent = 'Brisbane ' + t + ' AEST'; });
  }
  clock(); setInterval(clock, 20000);

  /* ---------- Router: smooth page changes. Hash routes inside a frame, real URLs outside ---------- */
  var shutter = $('.shutter');
  var busy = false, ignoreHash = false;
  function fileOf(name) { return name === 'home' ? 'index.html' : name + '.html'; }
  function nameOf(file) { file = (file || '').split('/').pop().split('#')[0].split('?')[0]; return (!file || file === 'index.html') ? 'home' : file.replace(/\.html$/, ''); }
  function current() { return $('main').getAttribute('data-page'); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  /* Page prefetch: pages and their hero images load ahead of the click, so navigation feels instant */
  var pageCache = {};
  function getPage(f) {
    if (!pageCache[f]) pageCache[f] = fetch(f).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).catch(function (e) { delete pageCache[f]; throw e; });
    return pageCache[f];
  }
  var portrait = window.matchMedia('(max-aspect-ratio:4/5)');
  function warm(f) {
    if (!/^[a-z0-9-]+\.html$/.test(f)) return;
    getPage(f).then(function (html) {
      var m = html.match(portrait.matches ? /--mimg:url\(([^)]+)\)/ : /--img:url\(([^)]+)\)/) || html.match(/--img:url\(([^)]+)\)/);
      if (m) { var im = new Image(); im.decoding = 'async'; im.src = m[1]; }
    }).catch(function () {});
  }
  document.addEventListener('pointerover', function (e) { var a = e.target.closest && e.target.closest('a[href$=".html"]'); if (a) warm(a.getAttribute('href')); }, { passive: true });
  document.addEventListener('touchstart', function (e) { var a = e.target.closest && e.target.closest('a[href$=".html"]'); if (a) warm(a.getAttribute('href')); }, { passive: true });
  // once the current page has settled, quietly warm the main pages
  function idle(fn) { (window.requestIdleCallback || function (f) { return setTimeout(f, 1200); })(fn); }
  window.addEventListener('load', function () { idle(function () { ['services.html', 'space.html', 'astra.html', 'projects.html', 'about.html', 'careers.html', 'contact.html', 'index.html'].forEach(function (f, i) { setTimeout(function () { warm(f); }, i * 250); }); }); });

  function go(name, jump, opts) {
    opts = opts || {};
    if (busy) return;
    if (name === current()) { if (jump) jumpTo(jump); else window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); return; }
    busy = true; setMenu(false);
    var anim = !reduce && !opts.instant;
    if (anim) { shutter.classList.remove('out'); shutter.classList.add('in'); }
    Promise.all([getPage(fileOf(name)), wait(anim ? 480 : 0)])
      .then(function (res) {
        var doc = new DOMParser().parseFromString(res[0], 'text/html');
        var next = doc.querySelector('main');
        if (!next) throw new Error('no main');
        cleanups.forEach(function (f) { try { f(); } catch (e) {} }); cleanups = [];
        $('main').replaceWith(document.importNode(next, true));
        document.title = doc.title;
        if (!opts.pop) {
          if (framed) { ignoreHash = true; location.hash = name; setTimeout(function () { ignoreHash = false; }, 60); }
          else { try { history.pushState({ p: name }, '', fileOf(name)); } catch (e) {} }
        }
        window.scrollTo(0, 0);
        init();
        if (jump) setTimeout(function () { jumpTo(jump, true); }, 60);
        if (anim) { shutter.classList.remove('in'); shutter.classList.add('out'); }
        busy = false;
      })
      .catch(function () { busy = false; window.location.href = fileOf(name); });
  }
  function jumpTo(id, instant) { var el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: (reduce || instant) ? 'auto' : 'smooth', block: 'start' }); }
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a') : null;
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
    var href = a.getAttribute('href') || '';
    var jump = a.getAttribute('data-jump');
    if (href.charAt(0) === '#') { e.preventDefault(); if (jump || href.length > 1) jumpTo(jump || href.slice(1)); return; }
    if (/^[a-z0-9-]+\.html$/.test(href)) { e.preventDefault(); go(nameOf(href), jump); }
  });
  window.addEventListener('hashchange', function () { if (ignoreHash || !framed) return; var n = location.hash.slice(1); if (n && /^[a-z0-9-]+$/.test(n)) go(n, null, { pop: true }); });
  window.addEventListener('popstate', function () { if (!framed) go(nameOf(location.pathname), null, { pop: true, instant: true }); });

  /* ---------- Per page setup ---------- */
  function init() {
    var main = $('main'), page = current();
    $$('.nav a, .overlay nav a').forEach(function (a) {
      var n = nameOf(a.getAttribute('href'));
      if (n === page || (n === 'projects' && page.indexOf('project-') === 0)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    clock(); orphans(main); tabs(main); rails(main); mrails(main); autoRails(main); refit(); fx(main); markers(main); storyPics(main); autoplay(main); more(main); filters(main); forms(main); sharpen(main);
    if ($('.ascent', main)) ascent($('.ascent', main));
    if ($('.astra-hero canvas', main)) sim($('.astra-hero canvas', main));
    headTick();
  }

  /* No single word left alone on a last line */
  function orphans(root) {
    $$('h1,h2,h3,h4,p,li,dd,figcaption b,summary', root).forEach(function (el) {
      if (el.children.length && el.querySelector('p,ul,ol,div,h3,h4,details')) return;
      var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), n, last = null;
      while ((n = w.nextNode())) if (/\S/.test(n.nodeValue)) last = n;
      if (!last || el.textContent.trim().split(/\s+/).length < 4) return;
      var before = last.nodeValue; last.nodeValue = last.nodeValue.replace(/\s+(\S+)\s*$/, ' $1'); el.style.overflowWrap = 'normal'; if (el.scrollWidth > el.clientWidth + 1) last.nodeValue = before; el.style.overflowWrap = '';
    });
  }

  // once the webfont has loaded, undo any join that no longer fits its box
  function refit() {
    $$('main h1,main h2,main h3,main h4,main p,main li,main dd,main figcaption b,main summary').forEach(function (el) {
      el.style.overflowWrap = 'normal'; var fits = el.scrollWidth <= el.clientWidth + 1; el.style.overflowWrap = ''; if (fits) return;
      var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), n, last = null;
      while ((n = w.nextNode())) if (/\S/.test(n.nodeValue)) last = n;
      if (last && last.nodeValue.indexOf('\u00a0') > -1) last.nodeValue = last.nodeValue.replace(/\u00a0(\S+)\s*$/, ' $1');
    });
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);
  var rft = 0; window.addEventListener('resize', function () { clearTimeout(rft); rft = setTimeout(refit, 200); });

  /* Tabs, lifecycle and stepper share one behaviour */
  function tabs(root) {
    $$('[data-tabs]', root).forEach(function (box) {
      var btns = $$('[role="tab"]', box), panels = $$('[data-panel]', box);
      function show(id, focus) {
        btns.forEach(function (b, i) { var on = b.getAttribute('data-show') === id; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; if (on) box.style.setProperty('--i', i); if (on && focus) b.focus(); });
        panels.forEach(function (p) { p.hidden = p.getAttribute('data-panel') !== id; });
      }
      btns.forEach(function (b, i) {
        b.addEventListener('click', function () { show(b.getAttribute('data-show')); });
        b.addEventListener('keydown', function (e) {
          var d = (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1 : (e.key === 'ArrowLeft' || e.key === 'ArrowUp') ? -1 : 0;
          if (!d) return; e.preventDefault(); show(btns[(i + d + btns.length) % btns.length].getAttribute('data-show'), true);
        });
      });
      // lifecycle: hovering a phase moves the ruler marker and opens it, as on an instrument scale
      if (box.classList.contains('lifecycle') && window.matchMedia('(hover:hover) and (pointer:fine)').matches) {
        btns.forEach(function (b) { var t = 0;
          b.addEventListener('mouseenter', function () { t = setTimeout(function () { if (b.getAttribute('aria-selected') !== 'true') show(b.getAttribute('data-show')); }, 90); });
          b.addEventListener('mouseleave', function () { clearTimeout(t); });
        });
      }
      if (btns[0]) show(btns[0].getAttribute('data-show'));
    });
  }

  function rails(root) {
    $$('[data-rail]', root).forEach(function (ctl) {
      var rail = document.getElementById(ctl.getAttribute('data-rail'));
      if (!rail) return;
      function step(d) { var c = rail.children[0]; var w = c ? c.getBoundingClientRect().width + 20 : 320; rail.scrollBy({ left: d * w, behavior: reduce ? 'auto' : 'smooth' }); }
      $('.prev', ctl).addEventListener('click', function () { step(-1); });
      $('.next', ctl).addEventListener('click', function () { step(1); });
      rail.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); } });
    });
  }

  /* On phones, grids marked data-mrail become swipe carousels with buttons, a counter and arrow keys */
  function mrails(root) {
    $$('[data-mrail]', root).forEach(function (el) {
      if (el.nextElementSibling && el.nextElementSibling.classList.contains('mrail-ctl')) return;
      el.setAttribute('tabindex', '0'); el.setAttribute('role', 'region'); el.setAttribute('aria-label', el.getAttribute('data-mrail'));
      var ctl = document.createElement('div'); ctl.className = 'mrail-ctl';
      ctl.innerHTML = '<span class="count" aria-hidden="true"></span><button class="prev" type="button" aria-label="Previous"><i class="chev"></i></button><button class="next" type="button" aria-label="Next"><i class="chev"></i></button>';
      el.parentNode.insertBefore(ctl, el.nextSibling);
      var count = $('.count', ctl);
      function items() { return [].filter.call(el.children, function (c) { return !c.hidden && c.offsetParent !== null; }); }
      function idx() { var its = items(), x = el.scrollLeft, best = 0, bd = 1e9; its.forEach(function (c, i) { var d = Math.abs(c.offsetLeft - its[0].offsetLeft - x); if (d < bd) { bd = d; best = i; } }); return best; }
      function upd() { var n = items().length, i = idx(); count.textContent = (i + 1) + ' / ' + n; $('.prev', ctl).disabled = i === 0; $('.next', ctl).disabled = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4; }
      function step(d) { var its = items(), i = clamp(idx() + d, 0, its.length - 1); if (its[i]) el.scrollTo({ left: its[i].offsetLeft - its[0].offsetLeft, behavior: reduce ? 'auto' : 'smooth' }); }
      $('.prev', ctl).addEventListener('click', function () { step(-1); });
      $('.next', ctl).addEventListener('click', function () { step(1); });
      el.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); } });
      var t = 0; el.addEventListener('scroll', function () { cancelAnimationFrame(t); t = requestAnimationFrame(upd); }, { passive: true });
      el.addEventListener('mrail:update', function () { el.scrollLeft = 0; upd(); });
      window.addEventListener('resize', upd); cleanups.push(function () { window.removeEventListener('resize', upd); });
      upd();
    });
  }

  /* Logo carousel: drifts on its own, pauses when touched or hovered, and a marker tracks progress on the scale above */
  function autoRails(root) {
    $$('[data-auto]', root).forEach(function (el) {
      var ruler = null, hold = false, vis = false, raf = 0, back = false, pos = 0;
      function mark() { var max = el.scrollWidth - el.clientWidth; if (ruler) ruler.style.setProperty('--p', max > 0 ? clamp(el.scrollLeft / max, 0, 1) : 0); }
      function tick() {
        raf = 0; if (!vis) return;
        var max = el.scrollWidth - el.clientWidth;
        if (!hold && !reduce && max > 4) {
          if (Math.abs(el.scrollLeft - pos) > 2) pos = el.scrollLeft;
          pos += back ? -6 : 0.6;
          if (pos >= max) { pos = max; back = true; } if (pos <= 0) { pos = 0; back = false; }
          el.scrollLeft = pos;
        }
        mark(); raf = requestAnimationFrame(tick);
      }
      var resume = 0;
      function pause() { hold = true; clearTimeout(resume); }
      function play(ms) { clearTimeout(resume); resume = setTimeout(function () { hold = false; pos = el.scrollLeft; back = false; }, ms || 0); }
      el.addEventListener('mouseenter', pause); el.addEventListener('mouseleave', function () { play(300); });
      el.addEventListener('touchstart', pause, { passive: true }); el.addEventListener('touchend', function () { play(2500); }, { passive: true });
      el.addEventListener('focusin', pause); el.addEventListener('focusout', function () { play(300); });
      var ctl = $('[data-rail="' + el.id + '"]', root); if (ctl) ctl.addEventListener('click', function () { pause(); play(3500); });
      el.addEventListener('scroll', mark, { passive: true });
      var io = new IntersectionObserver(function (en) { vis = en[0].isIntersecting; if (vis && !raf) raf = requestAnimationFrame(tick); }, { threshold: 0.1 });
      io.observe(el); cleanups.push(function () { io.disconnect(); cancelAnimationFrame(raf); vis = false; clearTimeout(resume); });
      mark();
    });
  }

  /* ---------- Scroll effects shared by every page ---------- */
  var tape = document.createElement('div'); tape.className = 'tape'; tape.setAttribute('aria-hidden', 'true'); tape.innerHTML = '<i></i><b>000</b>'; document.body.appendChild(tape);
  function fx(root) {
    // images fade in once decoded instead of popping in line by line
    $$('img', root).forEach(function (im) {
      if (im.closest('.site-head,.overlay,.shutter')) return;
      if (im.complete && im.naturalWidth) return;
      im.classList.add('img-in');
      var done = function () { im.classList.add('ld'); };
      im.addEventListener('load', done, { once: true }); im.addEventListener('error', done, { once: true });
    });
    var hero = $('.p-hero', root), bg = hero && $('.ph-bg', hero), inn = hero && $('.ph-in', hero), hud = hero && $('.ph-hud', hero);
    var bands = $$('.band', root), drifts = $$('.drift span', root), tl = $$('.timeline:not([data-pics])', root), asc = $('.ascent', root), tb = $('b', tape);
    var par = reduce ? [] : $$('.frame', root).filter(function (f) { var im = $('img', f); return im && !f.classList.contains('full') && !f.classList.contains('tl-pics') && !f.closest('.stepper,[data-panel],.feature-astra') && !/astra-/.test(im.getAttribute('src')); });
    par.forEach(function (f) { f.classList.add('px'); });
    // reveal on arrival
    if (!reduce && 'IntersectionObserver' in window) {
      var skip = function (e) { return e.closest('[data-panel],.ascent,.p-hero,.astra-hero,.drift'); };
      var hs = $$('.band h2', root).filter(function (e) { return !skip(e); });
      var ups = $$('.lc-stage,.two-way,.panel,.proj-meta,.form,.lifecycle,.stepper,.chips,.tabs,.band .grid > .stack,.band .grid > .lede,.band .grid > .body,.head-row > .body,.head-row > .btns,.cap', root).filter(function (e) { return !skip(e); });
      var kids = $$('.accred,.values,.kv,.plates,.team,.timeline,.archive,.list,.faq,.specs,.grid[data-mrail],.rail', root).filter(function (e) { return !skip(e); });
      hs.forEach(function (e) { e.classList.add('fx-h'); }); ups.forEach(function (e) { e.classList.add('fx-up'); });
      // photos wipe up into their frames, section rulers draw across, the logo strip and tabs rise in
      var wipes = $$('.frame', root).filter(function (e) { return !skip(e) && !e.closest('.fx-kids,.rail,[data-mrail]'); });
      var rules = $$('.head-row,.ft-ruler', root).filter(function (e) { return !skip(e); });
      var extra = $$('.logos,.life,.tabs,.tag,.lc-ruler,.btns', root).filter(function (e) { return !skip(e) && !e.closest('.fx-up,.fx-kids'); });
      wipes.forEach(function (e) { e.classList.add('fx-wipe'); }); rules.forEach(function (e) { e.classList.add('fx-rule'); }); extra.forEach(function (e) { e.classList.add('fx-up'); });
      ups = ups.concat(rules, extra);
      // clipped frames can't be seen by the observer, so watch a box around each one instead
      var wio = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target._ws.forEach(function (w) { w.classList.add('in'); }); wio.unobserve(en.target); } }); }, { threshold: 0.05, rootMargin: '0px 0px -6% 0px' });
      wipes.forEach(function (e) { var box = e.parentNode; if (!box._ws) { box._ws = []; wio.observe(box); } box._ws.push(e); });
      cleanups.push(function () { wio.disconnect(); });
      kids.forEach(function (e) { e.classList.add('fx-kids'); [].forEach.call(e.children, function (c, i) { c.style.setProperty('--d', Math.min(i, 9) * 0.07 + 's'); }); });
      var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }); }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
      ups.concat(kids).forEach(function (e) { io.observe(e); });
      // headings start fully clipped, which hides them from the observer, so watch each heading's parent instead
      var hio = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { [].forEach.call(en.target.children, function (c) { if (c.classList.contains('fx-h')) c.classList.add('in'); }); hio.unobserve(en.target); } }); }, { threshold: 0, rootMargin: '0px 0px -12% 0px' });
      hs.forEach(function (e) { hio.observe(e.parentNode); }); cleanups.push(function () { hio.disconnect(); });
      // once a staggered group has finished arriving, hand its children back their own transitions
      cleanups.push(function () { io.disconnect(); });
    }
    var raf = 0;
    function frame() {
      raf = 0; var vh = window.innerHeight, y = window.scrollY, doc = document.documentElement.scrollHeight - vh;
      if (hero && !reduce) {
        var hp = clamp(y / (hero.offsetHeight * 0.9), 0, 1);
        if (hp < 1.01) { bg.style.scale = 1 + hp * 0.16; bg.style.translate = '0 ' + (hp * 5) + '%'; inn.style.transform = 'translateY(' + (-hp * 90) + 'px)'; inn.style.opacity = clamp(1 - hp * 1.5, 0, 1); hud.style.opacity = clamp(1 - hp * 1.3, 0, 1) * 0.9; hero.style.setProperty('--hp', (hp * 0.75).toFixed(3)); }
      }
      for (var d = 0; d < drifts.length; d++) { var rd = drifts[d].parentNode.getBoundingClientRect(); if (rd.bottom < 0 || rd.top > vh) continue; drifts[d].style.setProperty('--dx', (clamp((vh - rd.top) / (vh + rd.height), 0, 1) * 38).toFixed(2)); }
      for (var t = 0; t < tl.length; t++) { var rt = tl[t].getBoundingClientRect(); tl[t].style.setProperty('--tp', clamp((vh * 0.62 - rt.top) / rt.height, 0, 1).toFixed(4)); }
      for (var k = 0; k < par.length; k++) { var rp = par[k].getBoundingClientRect(); if (rp.bottom < 0 || rp.top > vh) continue; $('img', par[k]).style.translate = '0 ' + (((rp.top + rp.height / 2) / vh - 0.5) * -9).toFixed(2) + '%'; }
      var p = doc > 0 ? clamp(y / doc, 0, 1) : 0; tape.style.setProperty('--p', p.toFixed(4)); tb.textContent = ('00' + Math.round(p * 100)).slice(-3);
      tape.classList.toggle('on', y > 120 && !(asc && asc.getBoundingClientRect().bottom > vh * 0.6));
    }
    function on() { if (!raf) raf = requestAnimationFrame(frame); }
    window.addEventListener('scroll', on, { passive: true }); window.addEventListener('resize', on);
    cleanups.push(function () { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); if (raf) cancelAnimationFrame(raf); });
    frame();
    // ASTRA: pinned stages
    var pin = $('.pin', root);
    if (pin && !reduce && window.innerHeight >= (window.innerWidth > 980 ? 700 : 600)) {
      pin.classList.add('pin-on'); var btns = $$('[role="tab"]', pin), cur = 0, lock = 0;
      function pinTick() { if (Date.now() < lock) return; var r = pin.getBoundingClientRect(), span = pin.offsetHeight - window.innerHeight; if (r.top > 0 || r.bottom < window.innerHeight) return; var i = Math.min(btns.length - 1, Math.floor(clamp(-r.top / span, 0, 0.999) * btns.length)); if (i !== cur) { cur = i; btns[i].click(); } }
      btns.forEach(function (b, i) { b.addEventListener('click', function (e) { if (!e.isTrusted) return; cur = i; lock = Date.now() + 900; var span = pin.offsetHeight - window.innerHeight; window.scrollTo({ top: pin.getBoundingClientRect().top + window.scrollY + (i + 0.5) / btns.length * span, behavior: 'smooth' }); }); });
      window.addEventListener('scroll', pinTick, { passive: true }); cleanups.push(function () { window.removeEventListener('scroll', pinTick); });
    }
  }

  /* Ruler markers point at what is selected in their section: the active tab, or the current
     carousel position. They only move when the visitor clicks, taps or swipes, never on page scroll. */
  /* About story: the photo beside the timeline changes with the milestone in view */
  /* About story. Desktop: the section pins and each year holds for a stretch of scrolling while its photo crossfades in.
     Phones: the year nearest the middle of the screen is the active one. */
  function storyPics(root) {
    var pinMq = window.matchMedia('(min-width:901px)');
    $$('.timeline[data-pics]', root).forEach(function (tl) {
      var sec = tl.closest('section'), box = sec.querySelector('.tl-pics');
      var caps = $$('.tl-cap > div', sec), pics = box ? $$('img', box) : [], items = $$('li', tl), cur = -1, raf = 0;
      function pick() {
        raf = 0; var vh = window.innerHeight, best = 0, fill;
        if (pinMq.matches && !reduce) {
          var r = sec.getBoundingClientRect(), p = clamp(-r.top / Math.max(1, r.height - vh), 0, 1);
          best = Math.min(items.length - 1, Math.floor(p * items.length));
          var li = items[best], within = p * items.length - best;
          fill = (li.offsetTop + li.offsetHeight * within) / tl.offsetHeight;
        } else {
          var mid = vh * 0.5, bd = 1e9;
          items.forEach(function (li, i) { var q = li.getBoundingClientRect(), d = Math.abs(q.top + q.height / 2 - mid); if (d < bd) { bd = d; best = i; } });
          var rt = tl.getBoundingClientRect(); fill = (vh * 0.62 - rt.top) / rt.height;
        }
        tl.style.setProperty('--tp', clamp(fill, 0, 1).toFixed(4));
        var b = Math.min(best, Math.max(pics.length, caps.length, 1) - 1);
        if (b !== cur) { cur = b; pics.forEach(function (p, j) { p.classList.toggle('on', j === b); }); caps.forEach(function (c, j) { c.classList.toggle('on', j === b); }); items.forEach(function (li, j) { li.classList.toggle('now', j === b); }); }
      }
      function on() { if (!raf) raf = requestAnimationFrame(pick); }
      window.addEventListener('scroll', on, { passive: true }); window.addEventListener('resize', on); pick();
      cleanups.push(function () { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); });
    });
  }
  function markers(root) {
    $$('.head-row', root).forEach(function (head) {
      var sec = head.closest('section') || head.parentNode;
      head.style.setProperty('--sp', 0);
      var tabs = [].filter.call(sec.querySelectorAll('[data-tabs]'), function (t) { return !t.classList.contains('lifecycle'); })[0];
      if (tabs) {
        var list = $('[role="tablist"]', tabs) || tabs, vertical = tabs.classList.contains('stepper');
        var place = function () {
          var on = $('[role="tab"][aria-selected="true"]', tabs), btns = $$('[role="tab"]', tabs); if (!on) return;
          if (vertical) { head.style.setProperty('--sp', ((btns.indexOf(on) + 0.5) / btns.length).toFixed(4)); return; }
          var h = head.getBoundingClientRect(), b = on.getBoundingClientRect();
          head.style.setProperty('--sp', clamp((b.left + b.width / 2 - h.left) / h.width, 0, 1).toFixed(4));
        };
        var mo = new MutationObserver(place); mo.observe(list, { attributes: true, subtree: true, attributeFilter: ['aria-selected'] });
        window.addEventListener('resize', place); cleanups.push(function () { mo.disconnect(); window.removeEventListener('resize', place); });
        place(); return;
      }
      // the drifting logo row is left out: its marker stays still
      var rail = [].filter.call(sec.querySelectorAll('.rail, [data-mrail]'), function (r) { return !r.hasAttribute('data-auto'); })[0];
      if (rail) {
        var upd = function () { var max = rail.scrollWidth - rail.clientWidth; head.style.setProperty('--sp', max > 4 ? clamp(rail.scrollLeft / max, 0, 1).toFixed(4) : 0); };
        rail.addEventListener('scroll', upd, { passive: true }); window.addEventListener('resize', upd);
        cleanups.push(function () { window.removeEventListener('resize', upd); }); upd();
      }
    });
  }

  /* Card carousels advance on their own, one card every few seconds, looping back to the start.
     They pause while hovered, touched or focused, wait a moment after the visitor scrolls them, and stop when off screen */
  function autoplay(root) {
    var rails = $$('.rail, [data-mrail]', root).filter(function (r) { return !r.hasAttribute('data-auto'); });
    rails.forEach(function (el) {
      var hold = 0, vis = false, timer = 0, mine = false;
      function items() { return [].filter.call(el.children, function (c) { return !c.hidden && c.offsetParent !== null; }); }
      function step() {
        timer = 0; if (!vis) return;
        var max = el.scrollWidth - el.clientWidth;
        if (max > 8 && Date.now() > hold && !document.hidden) {
          var its = items(), x = el.scrollLeft, next = null;
          for (var i = 0; i < its.length; i++) { var off = its[i].offsetLeft - its[0].offsetLeft; if (off > x + 8) { next = off; break; } }
          if (next === null || x >= max - 4) next = 0;
          mine = true; el.scrollTo({ left: Math.min(next, max), behavior: 'smooth' }); setTimeout(function () { mine = false; }, 900);
        }
        timer = setTimeout(step, 3800);
      }
      function pause(ms) { hold = Date.now() + (ms || 6000); }
      el.addEventListener('mouseenter', function () { pause(1e9); }); el.addEventListener('mouseleave', function () { pause(1500); });
      el.addEventListener('touchstart', function () { pause(7000); }, { passive: true });
      el.addEventListener('focusin', function () { pause(1e9); }); el.addEventListener('focusout', function () { pause(1500); });
      el.addEventListener('wheel', function () { pause(7000); }, { passive: true });
      el.addEventListener('scroll', function () { if (!mine) pause(7000); }, { passive: true });
      var ctl = el.id ? $('[data-rail="' + el.id + '"]', root) : null; if (!ctl && el.nextElementSibling && el.nextElementSibling.classList.contains('mrail-ctl')) ctl = el.nextElementSibling;
      if (ctl) ctl.addEventListener('click', function () { pause(7000); });
      var io = new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis && !timer) timer = setTimeout(step, 3000); }, { threshold: 0.35 });
      io.observe(el); cleanups.push(function () { io.disconnect(); clearTimeout(timer); vis = false; });
    });
  }

  /* Projects on phones: show four at a time with a Load more button, instead of a carousel */
  function more(root) {
    var mq = window.matchMedia('(max-width:700px)');
    $$('[data-more]', root).forEach(function (g) {
      var step = +g.getAttribute('data-more') || 4, n = step, wrap = g.nextElementSibling, btn = wrap && $('.more-btn', wrap);
      function apply(reveal) {
        var items = [].filter.call(g.children, function (c) { return !c.hidden; }), shown = 0;
        [].forEach.call(g.children, function (c) { c.classList.remove('more-hide'); });
        if (mq.matches) items.forEach(function (c, i) {
          if (i >= n) c.classList.add('more-hide');
          else if (reveal && i >= n - step) { c.classList.remove('more-in'); void c.offsetWidth; c.style.setProperty('--md', ((i - (n - step)) * 0.09) + 's'); c.classList.add('more-in'); }
        });
        shown = Math.min(n, items.length);
        if (wrap) wrap.hidden = !mq.matches || shown >= items.length;
      }
      if (btn) btn.addEventListener('click', function () { n += step; apply(true); });
      g.addEventListener('more:reset', function () { n = step; apply(false); });
      var onMq = function () { apply(false); };
      if (mq.addEventListener) mq.addEventListener('change', onMq); cleanups.push(function () { if (mq.removeEventListener) mq.removeEventListener('change', onMq); });
      apply(false);
    });
  }
  /* ---------- Gated downloads: name, a valid email and a phone number before the PDF downloads ---------- */
  (function gate() {
    var dlg = document.getElementById('gate'); if (!dlg || dlg._on) return; dlg._on = 1;
    var form = $('.gate-f', dlg), ok = $('.gate-ok', dlg), pending = null, KEY = 'pxLead';
    function lead() { try { return JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
    function fire(file) {
      var a = document.createElement('a'); a.href = file; a.download = ''; a.rel = 'noopener';
      document.body.appendChild(a); a.click(); a.remove();
    }
    function send(data) {
      var url = dlg.getAttribute('data-endpoint');
      if (!url) return;  // set on launch: the form handler emails the lead to Praxis
      try { fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), keepalive: true }); } catch (e) {}
    }
    function open(file, title) {
      pending = { file: file, title: title };
      $('[data-doc]', dlg).textContent = title;
      form.hidden = false; ok.hidden = true; form.reset();
      $$('.err', form).forEach(function (e) { e.textContent = ''; });
      $$('input', form).forEach(function (i) { i.removeAttribute('aria-invalid'); });
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
      setTimeout(function () { var n = $('#g-name', dlg); if (n) n.focus(); }, 60);
    }
    function close() { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); }
    function check(input, okay, msg) {
      var e = input.parentNode.querySelector('.err');
      input.setAttribute('aria-invalid', okay ? 'false' : 'true'); if (e) e.textContent = okay ? '' : msg; return okay;
    }
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-dl]'); if (!b) return;
      e.preventDefault();
      var file = b.getAttribute('data-dl'), title = b.getAttribute('data-title') || 'document', who = lead();
      if (who && !dlg.hasAttribute('data-preview')) { fire(file); send({ name: who.name, email: who.email, phone: who.phone, organisation: who.organisation, document: title, page: location.pathname }); return; }
      open(file, title);
    });
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg || (e.target.closest && e.target.closest('[data-close]'))) close();
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.website.value) return;  // honeypot
      var n = form.name, m = form.email, ph = form.phone, digits = ph.value.replace(/[^\d]/g, '');
      var good = check(n, n.value.trim().length >= 2, 'Please enter your name.');
      good = check(m, /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(m.value.trim()), 'Please enter a valid email address.') && good;
      good = check(ph, /^[+\d\s()-]+$/.test(ph.value.trim()) && digits.length >= 8 && digits.length <= 15, 'Please enter a valid phone number.') && good;
      if (!good) { var bad = $('[aria-invalid="true"]', form); if (bad) bad.focus(); return; }
      var data = { name: n.value.trim(), email: m.value.trim(), phone: ph.value.trim(), organisation: form.organisation.value.trim(), document: pending.title, page: location.pathname };
      try { sessionStorage.setItem(KEY, JSON.stringify(data)); } catch (err) {}
      var prev = dlg.hasAttribute('data-preview');
      $('[data-live]', ok).hidden = prev; $('[data-prev]', ok).hidden = !prev;
      $('.gate-h', ok).textContent = prev ? 'Thank you.' : 'Your download has started.';
      if (!prev) { send(data); fire(pending.file); }
      $$('[data-who]', ok).forEach(function (w) { w.textContent = data.name.split(' ')[0]; });
      $('[data-again]', ok).href = pending.file;
      form.hidden = true; ok.hidden = false;
      var c = $('[data-close].btn', ok); if (c) c.focus();
    });
  })();

  function filters(root) {
    var chips = $$('[data-filter]', root); if (!chips.length) return;
    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        var f = c.getAttribute('data-filter');
        chips.forEach(function (x) { x.setAttribute('aria-pressed', x === c ? 'true' : 'false'); });
        $$('[data-cat]', root).forEach(function (p) { p.hidden = !(f === 'all' || p.getAttribute('data-cat').split(' ').indexOf(f) > -1); });
        $$('[data-mrail]', root).forEach(function (m) { m.dispatchEvent(new Event('mrail:update')); });
        $$('[data-more]', root).forEach(function (m) { m.dispatchEvent(new Event('more:reset')); });
      });
    });
  }

  function forms(root) {
    $$('form[data-form]', root).forEach(function (f) {
      var pre = new URLSearchParams(location.search).get('type');
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!f.checkValidity()) { f.reportValidity(); return; }
        var d = document.createElement('p'); d.className = 'done'; d.setAttribute('role', 'status');
        d.textContent = 'Thank you. This is a design preview, so the form is not connected yet and nothing was sent. On the live site this goes straight to the Praxis team.';
        var b = $('[type="submit"]', f); b.parentNode.replaceChild(d, b);
      });
      if (pre) { var r = $('input[value="' + pre + '"]', f); if (r) r.checked = true; }
    });
  }

  function sharpen(root) {
    var els = $$('.sharpen', root); if (!els.length) return;
    if (!('IntersectionObserver' in window) || reduce) { els.forEach(function (e) { e.classList.add('seen'); }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); } }); }, { threshold: 0.2 });
    els.forEach(function (e) { io.observe(e); });
    cleanups.push(function () { io.disconnect(); });
  }

  /* ---------- Home: the ascent. Helicopter window, open sky, then orbit ---------- */
  function ascent(sec) {
    if (reduce) return;
    var cabin = $('.a-cabin', sec), copy = $('.a-copy', sec), rotor = $('.a-rotor', sec), photo = $('.a-photo', sec), grad = $('.a-grad', sec),
        stars = $('.a-stars', sec), limb = $('.a-limb', sec), alt = $('.a-alt', sec), num = $('.num', alt), unit = $('.unit', alt), mark = $('.tape i', alt),
        arc = $('.a-arc path', sec), bands = $$('.a-band', sec), hud = $('.a-hud', sec);
    var ranges = [[0.15, 0.30], [0.30, 0.44], [0.44, 0.58], [0.58, 0.72], [0.75, 1.01]];
    var labels = ['Climbing out', 'Rotary wing', 'Unmanned aerial systems', 'Fixed wing', 'Low Earth orbit'];
    var altPts = [[0.15, 300], [0.30, 1500], [0.44, 10000], [0.58, 25000], [0.72, 40000], [0.78, 110000], [0.86, 328084], [1, 1640420]];
    var cols = [[0, [127, 182, 224]], [0.3, [93, 159, 211]], [0.5, [47, 111, 174]], [0.64, [23, 63, 110]], [0.78, [11, 31, 56]], [0.9, [5, 10, 17]]];
    function lerp(pts, p) {
      if (p <= pts[0][0]) return pts[0][1]; var last = pts[pts.length - 1]; if (p >= last[0]) return last[1];
      for (var i = 1; i < pts.length; i++) if (p <= pts[i][0]) { var a = pts[i - 1], b = pts[i], t = (p - a[0]) / (b[0] - a[0]);
        return (typeof a[1] === 'number') ? a[1] + (b[1] - a[1]) * t : a[1].map(function (v, k) { return Math.round(v + (b[1][k] - v) * t); }); }
    }
    // stars, drawn once
    var ctx = stars.getContext('2d');
    function drawStars() {
      var w = stars.width = sec.clientWidth, h = stars.height = window.innerHeight; ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < 260; i++) { var r = Math.random(); ctx.fillStyle = 'rgba(255,255,255,' + (0.25 + r * 0.75) + ')'; ctx.beginPath(); ctx.arc(Math.random() * w, Math.random() * h * 0.86, r > 0.93 ? 1.5 : r > 0.6 ? 1 : 0.6, 0, 7); ctx.fill(); }
    }
    drawStars();
    var raf = 0;
    function frame() {
      raf = 0;
      var r = sec.getBoundingClientRect(), span = sec.offsetHeight - window.innerHeight, p = clamp(-r.top / span, 0, 1);
      var z = clamp(p / 0.17, 0, 1), s = 1 + Math.pow(z, 2.3) * 10;
      if (z < 1) { var vw = sec.clientWidth, vh = window.innerHeight, ar = vw / vh, tall = ar < 0.8, bw, bh, vy;
        if (gap && gap.h > 120) {
          // the window and its moulded bay (about 730 units tall) sit wholly in the space between the two slogan lines, centred in it, so both lines rest on the cabin wall
          var k = (gap.hw ? gap.hw / 730 : Math.min(Math.max(gap.h * 1.18, vh * 0.78) / 730, vw * 0.86 / 640)) * s; bw = vw / k; bh = vh / k; vy = 431 - (gap.c / vh) * bh;
        } else {
          var f = clamp(0.27 + (1.2 - ar) * 0.5, 0.27, 0.6), W0 = Math.max(428 / f, 730 * ar / 0.7); bw = W0 / s; bh = bw / ar; vy = 431 - bh * 0.55;
        }
        cabin.style.display = ''; cabin.setAttribute('viewBox', (800 - bw / 2) + ' ' + vy + ' ' + bw + ' ' + bh); cabin.style.opacity = clamp((1 - z) / 0.12, 0, 1); }
      else cabin.style.display = 'none';
      copy.style.opacity = clamp(1 - p / 0.06, 0, 1); copy.style.transform = 'scale(' + (1 + z * 0.5) + ')'; copy.style.visibility = p > 0.07 ? 'hidden' : 'visible';
      rotor.style.opacity = clamp(1 - (p - 0.08) / 0.14, 0, 1); rotor.style.display = p > 0.24 ? 'none' : '';
      photo.style.opacity = clamp(1 - (p - 0.4) / 0.3, 0, 1); photo.style.transform = 'translateY(' + (p * 30) + '%) scale(' + (1.14 + z * 0.08) + ')';
      var c = lerp(cols, p); grad.style.background = 'rgb(' + c.join(',') + ')';
      stars.style.opacity = clamp((p - 0.66) / 0.14, 0, 1);
      var l = clamp((p - 0.72) / 0.18, 0, 1); limb.style.transform = 'translateY(' + ((1 - l * l * (3 - 2 * l)) * 45) + 'vh)';
      arc.style.strokeDashoffset = 1 - clamp((p - 0.8) / 0.17, 0, 1);
      var active = 0;
      bands.forEach(function (b, i) {
        var a = ranges[i][0], e = ranges[i][1], o = clamp((p - a) / 0.035, 0, 1) * (i === bands.length - 1 ? 1 : clamp((e - p) / 0.035, 0, 1));
        b.style.opacity = o; b.style.visibility = o > 0.01 ? 'visible' : 'hidden'; b.style.transform = 'translateY(' + (((a + e) / 2 - p) * 260) + 'px)';
        if (p >= a) active = i;
      });
      alt.style.opacity = clamp((p - 0.15) / 0.04, 0, 1); if (hud) hud.style.opacity = clamp((p - 0.13) / 0.05, 0, 1);
      var ft = lerp(altPts, p);
      if (ft < 100000) { num.textContent = (Math.round(ft / 100) * 100).toLocaleString('en-AU'); unit.textContent = 'feet. ' + (ft > 45000 ? 'Upper atmosphere' : labels[active]); }
      else { num.textContent = Math.round(ft * 0.0003048).toLocaleString('en-AU'); unit.textContent = 'kilometres. ' + (ft < 328084 ? 'Approaching the Kármán line' : labels[4]); }
      mark.style.bottom = (clamp((p - 0.15) / 0.85, 0, 1) * 100) + '%';
    }
    function on() { if (!raf) raf = requestAnimationFrame(frame); }
    // depth: the sky shifts a little against the window as the pointer moves
    function onMove(e) { var x = (e.clientX / window.innerWidth - 0.5), y = (e.clientY / window.innerHeight - 0.5); photo.style.translate = (-x * 26) + 'px ' + (-y * 18) + 'px'; }
    if (window.matchMedia('(pointer:fine)').matches) { sec.addEventListener('pointermove', onMove); cleanups.push(function () { sec.removeEventListener('pointermove', onMove); }); }
    // the space between the two slogan lines, measured while the copy is at rest
    var gap = null;
    function measure() {
      var sp = $$('.a-copy h1 span', sec); if (sp.length < 2) { gap = null; return; }
      var t = copy.style.transform; copy.style.transform = 'none'; sp[0].style.translate = sp[1].style.translate = '';
      var a1 = sp[0].getBoundingClientRect(), b1 = sp[1].getBoundingClientRect(), st = $('.ascent-stick', sec).getBoundingClientRect();
      copy.style.transform = t;
      gap = { c: (a1.bottom + b1.top) / 2 - st.top, h: b1.top - a1.bottom };
      // portrait: stack header, slogan line one, window, line two, body copy with equal space around each slogan line
      var vw0 = sec.clientWidth;
      if (vw0 / window.innerHeight < 0.8) {
        var hd = $('.site-head .wrap'), sub = $('.a-copy .sub', sec);
        var T = (hd ? hd.getBoundingClientRect().bottom : st.top + 80), B = sub ? sub.getBoundingClientRect().top : b1.bottom + 40;
        var h1 = a1.height, h2 = b1.height, room = B - T - h1 - h2;
        var hw = Math.min(room - 4 * 18, vw0 * 0.86 / 640 * 730), g = (room - hw) / 4;
        var top1 = T + g, wTop = top1 + h1 + g, top2 = wTop + hw + g;
        sp[0].style.translate = '0 ' + (top1 - a1.top) + 'px'; sp[1].style.translate = '0 ' + (top2 - b1.top) + 'px';
        gap = { c: wTop + hw / 2 - st.top, h: hw / 0.82, hw: hw };
      }
      // on tall phones the window is limited by the screen width, so the two lines move in to overlap its top and bottom edges
      var vw = sec.clientWidth;

    }
    measure(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); on(); });
    function onResize() { measure(); drawStars(); on(); }
    window.addEventListener('scroll', on, { passive: true }); window.addEventListener('resize', onResize);
    cleanups.push(function () { window.removeEventListener('scroll', on); window.removeEventListener('resize', onResize); });
    frame();
  }

  /* ---------- ASTRA hero: an illustrative Monte Carlo debris simulation ---------- */
  function sim(cv) {
    /* Illustrative ASTRA style scene: one salvo of about sixty malfunction cases leaves the launch point,
       arcs up and falls downrange into the hazard area, then the scene clears and runs again.
       Drawn in true perspective over a curved horizon so it reads as a landscape. */
    var ctx = cv.getContext('2d'), W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2), run = true, raf = 0, last = 0;
    var N = 60, cases = [], clock = 0, CYCLE = 11, note = $('.sim-note', cv.parentNode);
    var cam = [0.35, -2.9, 0.95], tgt = [0.88, 0.12, 0.28], R, U, F, K = 1, OX = 0, OY = 0;
    function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
    function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
    function crs(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
    function nrm(a) { var l = Math.sqrt(dot(a, a)); return [a[0] / l, a[1] / l, a[2] / l]; }
    F = nrm(sub(tgt, cam)); R = nrm(crs(F, [0, 0, 1])); U = crs(R, F);
    function raw(x, y, z) { var v = sub([x, y, z], cam), zc = dot(v, F); return [dot(v, R) / zc, -dot(v, U) / zc, zc]; }
    function P(x, y, z) { var q = raw(x, y, z); return [OX + q[0] * K, OY + q[1] * K, q[2]]; }
    function nom(x) { return 1.18 * (1 - Math.pow(1 - x, 2.2)); }
    function gauss() { return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; }
    function fit() {
      var m = W < 800, top = 0;
      if (note) { var nr = note.getBoundingClientRect(), cr = cv.getBoundingClientRect(); top = nr.bottom - cr.top + (m ? 26 : 22); }
      var box = m ? [W * 0.05, Math.max(top, H * 0.15), W * 0.97, H * 0.5] : [W * 0.36, Math.max(top, H * 0.14), W * 0.97, H * 0.68];
      var pts = [[0, 0, 0], [1.75, -0.78, 0], [1.75, 0.78, 0], [0.85, 0, 1.02], [1.3, 0, nom(1)], [0.2, 0.7, 0], [0.2, -0.7, 0]], x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      pts.forEach(function (p) { var q = raw(p[0], p[1], p[2]); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); });
      K = Math.min((box[2] - box[0]) / (x1 - x0), (box[3] - box[1]) / (y1 - y0));
      OX = box[0] + ((box[2] - box[0]) - (x1 - x0) * K) / 2 - x0 * K; OY = box[1] + ((box[3] - box[1]) - (y1 - y0) * K) / 2 - y0 * K;
    }
    var stars = [];
    function size() {
      W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); fit();
      // a fixed star field for the sky above the horizon, denser along a faint galactic band
      stars = []; var n = Math.round(W * H / 2600);
      for (var i = 0; i < n; i++) {
        var band = Math.random() < 0.45, x = Math.random() * W, y = band ? (0.12 + 0.5 * (x / W)) * H * 0.6 + gauss() * H * 0.06 : Math.random() * H;
        stars.push({ x: x, y: y, r: Math.random() < 0.08 ? 1.3 + Math.random() * 0.6 : 0.4 + Math.random() * 0.7, a: 0.25 + Math.random() * 0.6, tw: Math.random() * 6.28, sp: 0.6 + Math.random() * 1.6 });
      }
    }
    function salvo() {
      cases = [];
      for (var i = 0; i < N; i++) {
        var lx = clamp(1.12 + gauss() * 0.42, 0.55, 1.75), ly = gauss() * 0.5;
        cases.push({ lx: lx, ly: ly, h: 0.42 + Math.random() * 0.36 + lx * 0.1, start: (i / N) * 3.6 + Math.random() * 0.25, dur: 1.5 + Math.random() * 0.6 });
      }
    }
    function at(c, t) { return P(c.lx * t, c.ly * t, c.h * 4 * t * (1 - t)); }
    function ground() {
      // sky glow above the horizon, ground falling away below it
      var hz = P(40, 0, 0)[1];
      // deep space above the horizon: near black overhead, warming to blue at the limb
      var sky = ctx.createLinearGradient(0, 0, 0, hz);
      sky.addColorStop(0, '#04080F'); sky.addColorStop(0.55, '#07111E'); sky.addColorStop(0.86, '#0C2034'); sky.addColorStop(1, '#173A5A');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, hz);
      // a faint galactic glow running across the sky
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, hz); ctx.clip();
      ctx.translate(W * 0.5, hz * 0.42); ctx.rotate(0.32); ctx.scale(1, 0.16);
      var mw = ctx.createRadialGradient(0, 0, 0, 0, 0, W * 0.62); mw.addColorStop(0, 'rgba(120,160,220,.11)'); mw.addColorStop(0.5, 'rgba(90,130,200,.05)'); mw.addColorStop(1, 'rgba(60,100,170,0)');
      ctx.fillStyle = mw; ctx.beginPath(); ctx.arc(0, 0, W * 0.62, 0, 7); ctx.fill(); ctx.restore();
      // stars, twinkling gently, fading out into the atmosphere near the horizon
      var tnow = performance.now() / 1000;
      for (var si = 0; si < stars.length; si++) {
        var st = stars[si]; if (st.y > hz - 6) continue;
        var fadeH = clamp((hz - st.y) / (H * 0.18), 0, 1), tw = reduce ? 1 : 0.75 + 0.25 * Math.sin(tnow * st.sp + st.tw);
        ctx.fillStyle = 'rgba(225,238,255,' + (st.a * fadeH * tw).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, 7); ctx.fill();
      }
      // thin bright atmosphere hugging the horizon
      var g = ctx.createLinearGradient(0, hz - H * 0.14, 0, hz);
      g.addColorStop(0, 'rgba(43,176,245,0)'); g.addColorStop(0.75, 'rgba(70,170,230,.1)'); g.addColorStop(1, 'rgba(150,215,255,.32)');
      ctx.fillStyle = g; ctx.fillRect(0, hz - H * 0.14, W, H * 0.14);
      var g2 = ctx.createLinearGradient(0, hz, 0, H);
      g2.addColorStop(0, 'rgba(32,74,110,.35)'); g2.addColorStop(0.35, 'rgba(18,42,66,.3)'); g2.addColorStop(1, 'rgba(8,18,29,0)');
      ctx.fillStyle = g2; ctx.fillRect(0, hz, W, H - hz);
      // perspective grid, fading with distance
      ctx.lineWidth = 1;
      for (var gx = -6; gx <= 30; gx++) {
        var x = gx * 0.15, a = P(x, -2.4, 0), b = P(x, 2.4, 0); if (a[2] < 0.05 || b[2] < 0.05) continue;
        ctx.strokeStyle = 'rgba(124,200,240,' + clamp(0.16 - x * 0.03, 0.02, 0.16) + ')'; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }
      for (var gy = -8; gy <= 8; gy++) {
        var y = gy * 0.3, c0 = P(-0.9, y, 0), c1 = P(4.5, y, 0); if (c0[2] < 0.05) c0 = P(-0.2, y, 0);
        var lg = ctx.createLinearGradient(c0[0], c0[1], c1[0], c1[1]); lg.addColorStop(0, 'rgba(124,200,240,.14)'); lg.addColorStop(1, 'rgba(124,200,240,0)');
        ctx.strokeStyle = lg; ctx.beginPath(); ctx.moveTo(c0[0], c0[1]); ctx.lineTo(c1[0], c1[1]); ctx.stroke();
      }
      // hazard area on the ground, with risk contours inside it
      function ell(cx, cy, rx, ry) { ctx.beginPath(); for (var k = 0; k <= 64; k++) { var th = k / 64 * 6.2832, q = P(cx + Math.cos(th) * rx, cy + Math.sin(th) * ry, 0); if (k) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); } ctx.closePath(); }
      ell(1.1, 0, 0.62, 0.72); ctx.fillStyle = 'rgba(232,70,90,.12)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,120,130,.45)'; ctx.setLineDash([6, 5]); ctx.stroke(); ctx.setLineDash([]);
      ell(1.1, 0, 0.4, 0.47); ctx.strokeStyle = 'rgba(255,120,130,.3)'; ctx.stroke();
      ell(1.1, 0, 0.2, 0.24); ctx.strokeStyle = 'rgba(255,120,130,.22)'; ctx.stroke();
    }
    function draw() {
      ctx.clearRect(0, 0, W, H); ground();
      var t = clock, fade = t > CYCLE - 1.6 ? clamp((CYCLE - 0.4 - t) / 1.2, 0, 1) : 1;
      // launch site
      var ls = P(0, 0, 0); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ls[0], ls[1], 4.5, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(ls[0], ls[1], 10, 0, 7); ctx.stroke();
      // ground tracks first, then arcs, then impact markers on top
      var live = cases.map(function (c) { return { c: c, p: clamp((t - c.start) / c.dur, 0, 1) }; }).filter(function (o) { return o.p > 0; });
      live.forEach(function (o) { var a = P(0, 0, 0), b = P(o.c.lx * o.p, o.c.ly * o.p, 0); ctx.strokeStyle = 'rgba(255,60,50,' + 0.12 * fade + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); });
      ctx.lineWidth = 1.15; ctx.lineCap = 'round';
      live.forEach(function (o) {
        ctx.beginPath(); for (var k = 0; k <= 44; k++) { var q = at(o.c, o.p * k / 44); if (k) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }
        ctx.strokeStyle = 'rgba(255,40,28,' + 0.8 * fade + ')'; ctx.stroke();
      });
      live.forEach(function (o) { if (o.p < 1) return; var e = at(o.c, 1); ctx.fillStyle = 'rgba(110,8,6,' + fade + ')'; ctx.strokeStyle = 'rgba(255,50,36,' + fade + ')'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(e[0], e[1], 2.8, 0, 7); ctx.fill(); ctx.stroke(); });
    }
    function loop(ts) {
      raf = 0; if (!run) return;
      var dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts; clock += dt;
      if (clock > CYCLE) { clock = 0; salvo(); }
      draw(); raf = requestAnimationFrame(loop);
    }
    size(); salvo();
    if (reduce) { clock = 7; draw(); return; }
    var io = new IntersectionObserver(function (es) { run = es[0].isIntersecting; if (run && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } });
    io.observe(cv);
    function rs() { size(); if (reduce) draw(); }
    window.addEventListener('resize', rs);
    cleanups.push(function () { run = false; io.disconnect(); window.removeEventListener('resize', rs); if (raf) cancelAnimationFrame(raf); });
  }


  /* ---------- Start ---------- */
  init();
  if (framed && location.hash.length > 1) { var n = location.hash.slice(1); if (/^[a-z0-9-]+$/.test(n) && n !== current()) go(n, null, { pop: true, instant: true }); }
})();
