/* Presenter View page (top menu, or the pop-out button on the Preaching / PowerPoint pages).
 * Shows the slide on the screen, the next slide, and every slide at a size you choose.
 * Clicking a slide puts it on the screen by itself; an open Preaching / PowerPoint page follows along. */
(function () {
  'use strict';
  var S = window.SBVC;
  var K = S.KEYS;
  var DECKS = {
    preaching: { deck: K.preachDeck, live: K.preachLive, type: 'preaching', name: 'Preaching' },
    powerpoint: { deck: K.pptDeck, live: K.pptLive, type: 'powerpoint', name: 'PowerPoint' }
  };
  // ?deck=... (the pop-out button) or the switch picks the slides; otherwise show the ones on the screen
  var m = /(^|[?&])deck=(preaching|powerpoint)(&|$)/.exec(location.search);
  var chosen = m ? m[2] : null;
  var DK;
  function pickDeck() {
    var t = chosen || (S.getRaw(K.contentType) === 'powerpoint' ? 'powerpoint' : 'preaching');
    var changed = !DK || DK.type !== t;
    DK = DECKS[t];
    document.title = 'SBVC - Presenter View (' + DK.name + ')';
    document.querySelectorAll('#pvwDeck button').forEach(function (b) { b.classList.toggle('on', b.dataset.deck === t); });
    return changed;
  }
  var SIZE = 'sbvc-presenter-size';
  var SPLIT = 'sbvc-presenter-split';
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  pickDeck();
  document.querySelectorAll('#pvwDeck button').forEach(function (b) {
    b.onclick = function () { chosen = b.dataset.deck; if (pickDeck()) { lastSlides = null; draw(); } };
  });

  function deck() {
    var d = S.getJSON(DK.deck, null);
    return d && Array.isArray(d.slides) ? d : { slides: [] };
  }
  function liveIndex(d) {
    if (S.getRaw(K.contentType) !== DK.type) return -1; // another page has the screen
    var i = parseInt(S.getRaw(DK.live), 10);
    return !isNaN(i) && d.slides[i] ? i : -1;
  }

  // draw a slide inside a 16:9 box, scaled to the box's width
  function paint(box, slide) {
    box.textContent = '';
    if (!slide) return;
    var st = el('div', 'sl-stage');
    box.appendChild(st);
    S.renderSlide(st, slide);
    var w = box.clientWidth;
    st.style.transform = 'scale(' + (w > 0 ? w / S.STAGE_W : 0) + ')';
  }
  function blank(box, text) { box.textContent = ''; box.appendChild(el('div', 'pvw-empty', text)); }

  var items = [], lastSlides = null;
  function draw() {
    var d = deck(), li = liveIndex(d), raw = JSON.stringify(d.slides);
    if (raw !== lastSlides) { // the slides changed: rebuild the list
      lastSlides = raw;
      var grid = $('pvwGrid');
      grid.textContent = '';
      items = d.slides.map(function (sl, i) {
        var it = el('button', 'pv-item');
        it.type = 'button';
        it.title = 'Click to show slide ' + (i + 1) + ' on the screen';
        it.appendChild(el('div', 'pv-thumb'));
        it.appendChild(el('div', 'pv-num', String(i + 1)));
        it.onclick = function () { show(i); };
        grid.appendChild(it);
        return it;
      });
      if (!items.length) grid.appendChild(el('p', 'pvw-empty', 'There are no slides yet.'));
      paintGrid(d);
    }
    items.forEach(function (n, i) { n.classList.toggle('islive', i === li); });
    if (li < 0) {
      blank($('pvwNow'), 'Nothing is on the screen. Click a slide to show it.');
      if (d.slides[0]) paint($('pvwNextSlide'), d.slides[0]); else blank($('pvwNextSlide'), '');
      $('pvwStatus').textContent = d.slides.length + ' slides';
    } else {
      paint($('pvwNow'), d.slides[li]);
      if (d.slides[li + 1]) paint($('pvwNextSlide'), d.slides[li + 1]); else blank($('pvwNextSlide'), 'This is the last slide.');
      $('pvwStatus').textContent = 'Slide ' + (li + 1) + ' of ' + d.slides.length;
      var on = items[li];
      if (on) { // keep the slide on the screen in view
        var host = $('pvwGrid').parentNode, h = host.getBoundingClientRect(), r = on.getBoundingClientRect();
        if (r.top < h.top || r.bottom > h.bottom) host.scrollTop += r.top - h.top - (h.height - r.height) / 2;
      }
    }
  }
  function paintGrid(d) {
    d = d || deck();
    items.forEach(function (n, i) { paint(n.querySelector('.pv-thumb'), d.slides[i]); });
  }

  // put a slide on the screen (the same two values the Preaching / PowerPoint page writes; an open one follows along)
  function show(i) {
    if (!deck().slides[i]) return;
    // nothing of these slides on the screen yet: open the presentation window, like "Show this slide" does
    if (liveIndex(deck()) < 0) {
      var w = null;
      try { w = window.open('present.html', 'present'); } catch (e) { /* blocked */ }
      if (!w) S.toast('Window blocked', 'Allow pop-ups for this site to open the presentation window.');
    }
    S.setRaw(DK.live, String(i));
    S.setRaw(K.contentType, DK.type);
  }
  function step(d) {
    var dd = deck(), li = liveIndex(dd);
    if (li < 0) return; // nothing on the screen: click a slide first
    var j = Math.max(0, Math.min(dd.slides.length - 1, li + d));
    if (j !== li) S.setRaw(DK.live, String(j));
  }
  $('pvwPrev').onclick = function () { step(-1); };
  $('pvwNext').onclick = function () { step(1); };
  document.addEventListener('keydown', function (e) {
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key, d = 0;
    if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown' || k === ' ') d = 1;
    else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp') d = -1;
    else if (k === 'Home') d = -100000; // step() stops at the first / last slide
    else if (k === 'End') d = 100000;
    else if (k === 'f' || k === 'F') { e.preventDefault(); S.setRaw(K.fullscreen, String(Date.now())); return; } // the presentation window goes fullscreen
    if (d) { e.preventDefault(); step(d); }
  });

  // the "About this page" box: open or folded, remembered
  var HELP = 'sbvc-presenter-help';
  if (S.getRaw(HELP) === 'closed') $('pvwHelp').open = false;
  $('pvwHelp').addEventListener('toggle', function () { S.setRaw(HELP, $('pvwHelp').open ? 'open' : 'closed'); });

  // slide size on the right (remembered)
  var size = parseInt(S.getRaw(SIZE), 10) || 260;
  $('pvwSize').value = String(size);
  function applySize() { $('pvwGrid').style.gridTemplateColumns = 'repeat(auto-fill, minmax(' + size + 'px, 1fr))'; }
  applySize();
  $('pvwSize').oninput = function () { size = parseInt($('pvwSize').value, 10) || 260; S.setRaw(SIZE, String(size)); applySize(); paintGrid(); };

  // drag the line between the two sides (remembered)
  var left = document.querySelector('.pvw-left');
  var split = parseInt(S.getRaw(SPLIT), 10);
  if (split) left.style.width = split + 'px';
  $('pvwSplit').onpointerdown = function (e) {
    e.preventDefault();
    var x0 = e.clientX, w0 = left.offsetWidth;
    function move(ev) {
      var w = Math.max(240, Math.min(window.innerWidth - 260, w0 + ev.clientX - x0));
      left.style.width = w + 'px';
      redraw();
    }
    function up() {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      S.setRaw(SPLIT, String(left.offsetWidth));
    }
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
  };

  var redrawTimer = null;
  function redraw() { clearTimeout(redrawTimer); redrawTimer = setTimeout(function () { lastSlides = null; draw(); }, 60); }
  window.addEventListener('resize', redraw);

  S.onChange(function (key) {
    if (key === K.contentType && pickDeck()) lastSlides = null; // following the screen: the other slides page took it
    if (key === null || key === DK.deck || key === DK.live || key === K.contentType) draw();
    else if (key === K.preachImages) redraw();
  });
  draw();
})();
