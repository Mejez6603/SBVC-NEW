/* Presenter View in its own window (opened from the Preaching or PowerPoint page with the pop-out button).
 * Shows the slide on the screen, the next slide, and every slide at a size you choose.
 * Clicking a slide asks the page that opened it to put that slide on the screen. */
(function () {
  'use strict';
  var S = window.SBVC;
  var K = S.KEYS;
  var ppt = /(^|[?&])deck=powerpoint(&|$)/.test(location.search);
  var DK = ppt ? { deck: K.pptDeck, live: K.pptLive, type: 'powerpoint', name: 'PowerPoint' }
               : { deck: K.preachDeck, live: K.preachLive, type: 'preaching', name: 'Preaching' };
  var SIZE = 'sbvc-presenter-size';
  var SPLIT = 'sbvc-presenter-split';
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  document.title = 'SBVC - Presenter View (' + DK.name + ')';
  $('pvwTitle').textContent = 'Presenter View - ' + DK.name;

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
        it.onclick = function () { show(i, sl.id); };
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

  // ask the Preaching / PowerPoint page to put a slide on the screen
  function show(i, id) {
    // the click happened here, so open the projector window from here (the other page may not be allowed to)
    if (S.getRaw(K.contentType) !== DK.type || liveIndex(deck()) < 0) {
      try { window.open('present.html', 'present'); } catch (e) { /* blocked: the page still tries */ }
    }
    S.setJSON(K.presenterGo, { deck: DK.type, i: i, id: id, t: Date.now(), n: Math.random() });
  }
  function step(d) { S.setJSON(K.remoteStep, { d: d, t: Date.now(), n: Math.random() }); }
  $('pvwPrev').onclick = function () { step(-1); };
  $('pvwNext').onclick = function () { step(1); };
  document.addEventListener('keydown', function (e) {
    if (e.target && e.target.tagName === 'INPUT') return;
    var k = e.key, d = 0;
    if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown' || k === ' ') d = 1;
    else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp') d = -1;
    if (d) { e.preventDefault(); step(d); }
  });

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
    if (key === null || key === DK.deck || key === DK.live || key === K.contentType) draw();
    else if (key === K.preachImages) redraw();
  });
  draw();
})();
