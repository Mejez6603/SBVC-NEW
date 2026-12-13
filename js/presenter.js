/* Presenter View page (top menu, or the pop-out button on the Preaching / PowerPoint pages).
 * Shows the slide on the screen, the next slide, and every slide at a size you choose.
 * The Hymnal switch does the same with the title and verses of the hymns in the Hymnals preset.
 * Clicking a slide puts it on the screen by itself; an open Preaching / PowerPoint page follows along. */
(function () {
  'use strict';
  var S = window.SBVC;
  var K = S.KEYS;
  var DECKS = {
    preaching: { deck: K.preachDeck, live: K.preachLive, type: 'preaching', name: 'Preaching' },
    powerpoint: { deck: K.pptDeck, live: K.pptLive, type: 'powerpoint', name: 'PowerPoint' },
    hymnal: { type: 'hymnal', name: 'Hymnal' } // the title and verses of a hymn, not a slide deck
  };
  // ?deck=... (the pop-out button) or the switch picks the slides; otherwise show the ones on the screen
  var m = /(^|[?&])deck=(preaching|powerpoint|hymnal)(&|$)/.exec(location.search);
  var chosen = m ? m[2] : null;
  var DK;
  function pickDeck() {
    var screen = S.getRaw(K.contentType);
    var t = chosen || (screen === 'powerpoint' || screen === 'hymnal' ? screen : 'preaching');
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
    clearBox(box);
    if (!slide) return;
    var st = el('div', 'sl-stage');
    box.appendChild(st);
    S.renderSlide(st, slide);
    var w = box.clientWidth;
    st.style.transform = 'scale(' + (w > 0 ? w / S.STAGE_W : 0) + ')';
  }
  function clearBox(box) { box.textContent = ''; box.style.backgroundColor = ''; box.style.backgroundImage = ''; } // a hymn paints its own background
  function blank(box, text) { clearBox(box); box.appendChild(el('div', 'pvw-empty', text)); }

  /* ---- Hymnal: the preset of the Hymnals page ---- */
  function preset() { var p = S.getJSON(K.preset, []); return Array.isArray(p) ? p : []; }
  function sameHymn(a, b) { return !!a && !!b && a.number === b.number && a.title === b.title; }
  function hymnParts(h) { // the same title and verses the Hymnals page shows
    return [{ label: 'Title', reference: h.title, text: '' }].concat(S.groupLyrics(h.lyrics).map(function (lines, i) {
      return { label: 'Verse ' + (i + 1), reference: '', text: lines.join('\n') };
    }));
  }
  function hymnUi() { return S.getJSON(K.hymnUi, null) || {}; }
  // the hymn open on the Hymnals page, otherwise the first one in the preset
  function currentHymn() {
    var list = preset(), open = hymnUi().hymn;
    return list.filter(function (h) { return sameHymn(h, open); })[0] || list[0] || null;
  }
  function openHymn(h, index) { // remembered where the Hymnals page looks, so it shows the same one
    var ui = hymnUi();
    ui.hymn = { number: h.number, title: h.title };
    ui.verseIndex = index < 0 ? null : index - 1; // the Hymnals page counts the title as -1
    S.setJSON(K.hymnUi, ui);
  }
  // which of these parts is on the screen (-1 = none of them)
  function screenPart(parts) {
    if (S.getRaw(K.contentType) !== 'hymnal' || S.getJSON(K.activeMedia, null)) return -1;
    var p = S.getJSON(K.passage, null);
    if (!p) return -1;
    function is(x) { return !!x && x.reference === p.reference && x.text === p.text; }
    var v = hymnUi().verseIndex;
    if (typeof v === 'number' && is(parts[v + 1])) return v + 1; // two verses can have the same words
    for (var i = 0; i < parts.length; i++) if (is(parts[i])) return i;
    return -1;
  }
  // a verse of another preset hymn went on the screen (from the Hymnals page or a helper): open that hymn
  function followScreenHymn() {
    var h = currentHymn();
    if (!h || screenPart(hymnParts(h)) >= 0) return;
    var other = preset().filter(function (x) { return screenPart(hymnParts(x)) >= 0; })[0];
    if (other) openHymn(other, screenPart(hymnParts(other)));
  }

  function paintPart(box, part) {
    clearBox(box);
    if (!part) return;
    var look = S.hymnLooks.get(currentHymn());
    S.applyLook(box, look);
    var made = S.passageStage(part, S.lookCustom(look));
    box.appendChild(made.stage);
    S.fitStage(made.stage, box.clientWidth, box.clientHeight);
  }

  function drawHymnPicker(current) {
    var host = $('pvwHymns');
    host.hidden = DK.type !== 'hymnal';
    host.textContent = '';
    if (host.hidden) return;
    preset().forEach(function (h) {
      var on = sameHymn(h, current);
      var b = el('button', 'btn sm ' + (on ? '' : 'outline'), h.number + '. ' + h.title);
      b.type = 'button';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.onclick = function () { openHymn(h, screenPart(hymnParts(h))); };
      host.appendChild(b);
    });
  }

  function drawHymn() {
    var h = currentHymn(), parts = h ? hymnParts(h) : [], li = screenPart(parts);
    drawHymnPicker(h);
    var grid = $('pvwGrid');
    grid.textContent = '';
    items = parts.map(function (part, i) {
      var it = el('button', 'pv-item');
      it.type = 'button';
      it.title = 'Click to show ' + part.label + ' on the screen';
      it.appendChild(el('div', 'pv-thumb'));
      it.appendChild(el('div', 'pv-num', part.label));
      it.onclick = function () { showPart(i); };
      grid.appendChild(it);
      return it;
    });
    if (!h) grid.appendChild(el('p', 'pvw-empty', 'Add hymns to the Preset on the Hymnals page and they show up here.'));
    items.forEach(function (n, i) { paintPart(n.querySelector('.pv-thumb'), parts[i]); n.classList.toggle('islive', i === li); });

    var video = S.getRaw(K.contentType) === 'hymnal' && S.getJSON(K.activeMedia, null);
    if (li < 0) {
      blank($('pvwNow'), video ? 'A video is on the screen.' : parts.length ? 'No verse of this hymn is on the screen. Click one to show it.' : 'Nothing to show yet.');
      if (parts[0]) paintPart($('pvwNextSlide'), parts[0]); else blank($('pvwNextSlide'), '');
      $('pvwStatus').textContent = preset().length + (preset().length === 1 ? ' hymn' : ' hymns') + ' in the preset';
    } else {
      paintPart($('pvwNow'), parts[li]);
      if (parts[li + 1]) paintPart($('pvwNextSlide'), parts[li + 1]); else blank($('pvwNextSlide'), 'This is the last verse.');
      $('pvwStatus').textContent = parts[li].label + (li > 0 ? ' of ' + (parts.length - 1) : '');
      showInView(items[li]);
    }
  }
  function showPart(i) {
    var h = currentHymn();
    if (!h) return;
    var parts = hymnParts(h), part = parts[i];
    if (!part) return;
    if (screenPart(parts) < 0) openScreen();
    S.setJSON(K.activeMedia, null); S.mediaStore.clear(); // a verse replaces a video, like on the Hymnals page
    S.setJSON(K.playback, null);
    S.setJSON(K.passage, { reference: part.reference, text: part.text, hymn: S.hymnLooks.key(h), look: S.hymnLooks.get(h) });
    S.setRaw(K.contentType, 'hymnal');
    openHymn(h, i);
  }
  function openScreen() { // open the presentation window, like "Show this slide" does
    var w = null;
    try { w = window.open('present.html', 'present'); } catch (e) { /* blocked */ }
    if (!w) S.toast('Window blocked', 'Allow pop-ups for this site to open the presentation window.');
  }
  // keep the one on the screen in view
  function showInView(node) {
    if (!node) return;
    var host = $('pvwGrid').parentNode, h = host.getBoundingClientRect(), r = node.getBoundingClientRect();
    if (r.top < h.top || r.bottom > h.bottom) host.scrollTop += r.top - h.top - (h.height - r.height) / 2;
  }

  var items = [], lastSlides = null;
  function draw() {
    if (DK.type === 'hymnal') { lastSlides = null; drawHymn(); return; }
    drawHymnPicker(null);    var d = deck(), li = liveIndex(d), raw = JSON.stringify(d.slides);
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
      showInView(items[li]);

    }
  }
  function paintGrid(d) {
    if (DK.type === 'hymnal') { redraw(); return; }
    d = d || deck();
    items.forEach(function (n, i) { paint(n.querySelector('.pv-thumb'), d.slides[i]); });
  }

  // put a slide on the screen (the same two values the Preaching / PowerPoint page writes; an open one follows along)
  function show(i) {
    if (!deck().slides[i]) return;
    // nothing of these slides on the screen yet: open the presentation window, like "Show this slide" does
    if (liveIndex(deck()) < 0) openScreen();

    S.setRaw(DK.live, String(i));
    S.setRaw(K.contentType, DK.type);
  }
  function step(d) {
    if (DK.type === 'hymnal') {
      var h = currentHymn(), parts = h ? hymnParts(h) : [], at = screenPart(parts);
      if (at < 0) return;
      var to = Math.max(0, Math.min(parts.length - 1, at + d));
      if (to !== at) showPart(to);
      return;
    }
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

  var HYMN_KEYS = [K.preset, K.hymnUi, K.passage, K.activeMedia, K.hymnCustom, K.hymnLooks, K.bg, K.bgImage, K.bgCss, K.bgImages, K.contentType];
  S.onChange(function (key) {
    if (key === K.contentType && pickDeck()) lastSlides = null; // following the screen: another page took it
    if (DK.type === 'hymnal') {
      if (key === null || HYMN_KEYS.indexOf(key) >= 0) {
        if (key === K.passage) setTimeout(followScreenHymn, 0); // after all the values of this change are saved
        redraw();
      }
      return;
    }
    if (key === null || key === DK.deck || key === DK.live || key === K.contentType) draw();
    else if (key === K.preachImages) redraw();
  });
  draw();
})();
