/* SBVC hymnals: pick hymns into a preset, project title / verses, play video & audio. */
(function () {
  'use strict';
  var S = window.SBVC;
  var K = S.KEYS;
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  var MAX_PRESET_ITEMS = 15;
  var HYMNS_EN = window.SBVC_HYMNS_EN || [];
  var HYMNS_TL = window.SBVC_HYMNS_TL || [];

  var state = {
    search: '',
    hymn: null,          // the preset hymn whose lyrics are shown
    verseIndex: null,    // -1 = title, 0.. = lyric group, null = nothing projected
    tab: 'paneHymnal',   // which center tab is open
    lyricView: 'design', // lyric cards: 'design' = small pictures of the screen, 'text' = words only
    lookScope: 'one',    // design changes go to 'one' (the open hymn) or 'all' (every hymn in the preset)
    library: [],         // {id, name, url, type, thumbnail, file, status} - the files are also kept in browser storage
    loadingLibrary: true
  };

  var presetList = S.getJSON(K.preset, []);
  if (!Array.isArray(presetList)) presetList = [];

  function sameHymn(a, b) { return a.number === b.number && a.title === b.title; }
  function setPassage(p) { S.setJSON(K.passage, p); }
  // Only clicking lyrics or a video (or Clear) takes over the projector; opening or switching to this page does not
  function takeScreen() { S.setRaw(K.contentType, 'hymnal'); }
  function hymnOnScreen() { return S.getRaw(K.contentType) === 'hymnal'; }

  // remember what is open so a refresh or a closed tab brings you back to the same place
  function saveUi() {
    S.setJSON(K.hymnUi, {
      search: state.search,
      hymn: state.hymn ? { number: state.hymn.number, title: state.hymn.title } : null,
      verseIndex: state.verseIndex,
      tab: state.tab,
      lyricView: state.lyricView,
      lookScope: state.lookScope
    });
  }

  /* ------------------------------------------------------------------ *
   * Toast
   * ------------------------------------------------------------------ */
  var toastTimer = null;
  function toast(title, text) {
    var t = $('toast');
    t.textContent = '';
    t.appendChild(el('b', '', title));
    t.appendChild(el('div', '', text));
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 3500);
  }

  /* ------------------------------------------------------------------ *
   * Left: hymn lists
   * ------------------------------------------------------------------ */
  function renderList(hostId, hymns) {
    var host = $(hostId);
    host.textContent = '';
    var q = state.search.toLowerCase();
    var frag = document.createDocumentFragment();
    hymns.forEach(function (h) {
      if (q && h.title.toLowerCase().indexOf(q) < 0) return;
      var row = el('div', 'hrow');
      row.appendChild(el('span', '', h.number + '. ' + h.title));
      var add = el('button', 'btn sm ghost', 'Add');
      add.onclick = function () { addToPreset(h); };
      row.appendChild(add);
      frag.appendChild(row);
    });
    if (!frag.childNodes.length) frag.appendChild(el('p', 'muted', 'No hymns found.'));
    host.appendChild(frag);
  }
  function renderLists() { renderList('listEn', HYMNS_EN); renderList('listTl', HYMNS_TL); }

  $('hSearch').addEventListener('input', function () { state.search = this.value; renderLists(); saveUi(); });

  /* ------------------------------------------------------------------ *
   * Center: background, preset, lyrics
   * ------------------------------------------------------------------ */
  /* ---- each hymn has its own look (js/hymnlook.js) ---- */
  var writingLook = false, designPanel = null, panel = null;
  function lookTargets() { return state.lookScope === 'all' ? presetList : state.hymn ? [state.hymn] : []; }
  function changeLooks(change) { // change(hymns) writes them; then everything that shows a look is redrawn
    var targets = lookTargets();
    if (!targets.length) {
      toast('No hymn open', 'Open a hymn from the Preset first.');
      return false;
    }
    writingLook = true;
    change(targets);
    writingLook = false;
    refreshScreenLook();
    renderPreset(); queuePaint(); bgp.render();
    if (panel) panel.sync();
    return true;
  }
  var lookStore = {
    get: function () { return S.hymnLooks.get(state.hymn); },
    set: function (partial) { return changeLooks(function (hymns) { S.hymnLooks.set(hymns, partial); }); },
    reset: function () { return changeLooks(function (hymns) { hymns.forEach(S.hymnLooks.remove); }); },
    name: function () { return state.lookScope === 'all' ? 'all hymns in the preset' : state.hymn.title; }
  };
  // the verse on the screen follows a change of its hymn's look
  function refreshScreenLook() {
    var p = S.getJSON(K.passage, null);
    if (!p || !p.hymn || !hymnOnScreen()) return;
    var h = presetList.filter(function (x) { return S.hymnLooks.key(x) === p.hymn; })[0];
    if (!h) return;
    var look = S.hymnLooks.get(h);
    if (JSON.stringify(look) !== JSON.stringify(p.look)) { p.look = look; setPassage(p); }
  }
  function renderScope() {
    var host = $('lookScope');
    host.textContent = '';
    host.appendChild(el('p', 'lbl', 'Design, colors and background go to'));
    var row = el('div', 'lyricviews');
    [['one', 'This hymn'], ['all', 'All hymns']].forEach(function (v) {
      var on = state.lookScope === v[0];
      var btn = el('button', 'btn sm ' + (on ? '' : 'outline'), v[1]);
      btn.type = 'button';
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.onclick = function () { state.lookScope = v[0]; renderScope(); saveUi(); };
      row.appendChild(btn);
    });
    host.appendChild(row);
    host.appendChild(el('p', 'pnote', state.lookScope === 'all' ? 'Your next pick changes every hymn in the preset.'
      : state.hymn ? 'Only "' + state.hymn.title + '" changes.' : 'Open a hymn from the Preset to give it its own design.'));
    var def = el('button', 'btn sm outline', 'Use default design');
    def.type = 'button';
    def.onclick = function () { if (lookStore.reset()) { refreshLookUi(); toast('Default design', 'Applied to ' + lookStore.name() + '.'); } };
    host.appendChild(def);
  }
  function refreshLookUi() { // another hymn is open: the controls show its look
    renderScope(); bgp.render();
    if (designPanel) designPanel.refresh();
    if (panel) panel.sync();
  }

  var bgp = S.createBackgroundPicker($('bgRow'), lookStore); // color swatches + your own pictures (js/background.js)
  function addToPreset(h) {
    if (presetList.length >= MAX_PRESET_ITEMS) {
      toast('Preset is full', 'Please remove a hymn from the preset before adding a new one.');
      return;
    }
    if (!presetList.some(function (x) { return sameHymn(x, h); })) {
      S.hymnLooks.remove(h); // a newly added hymn starts with the default design
      presetList.push(h);
      S.setJSON(K.preset, presetList);
      renderPreset();
    }
  }

  function removeFromPreset(h) {
    presetList = presetList.filter(function (x) { return !sameHymn(x, h); });
    S.setJSON(K.preset, presetList);
    if (state.hymn && sameHymn(state.hymn, h)) {
      state.hymn = null; state.verseIndex = null;
    }
    S.hymnLooks.remove(h);
    renderPreset(); renderLyrics(); refreshLookUi(); saveUi();
  }

  function renderPreset() {
    var host = $('preset');
    host.textContent = '';
    if (!presetList.length) {
      host.appendChild(el('p', 'muted', 'Add hymns from the list on the left.'));
      return;
    }
    var grid = el('div', 'presetgrid');
    presetList.forEach(function (h) {
      var cell = el('div', 'presetitem' + (state.hymn && sameHymn(state.hymn, h) ? ' on' : ''));
      var sw = el('i', 'lookdot'); // a small sample of this hymn's design
      S.applyLook(sw, S.hymnLooks.get(h));
      cell.appendChild(sw);
      cell.appendChild(el('span', '', h.number + '. ' + h.title));
      var x = el('button', 'btn ghost icon', '✕');
      x.style.width = '28px'; x.style.height = '28px'; x.title = 'Remove from preset';
      x.onclick = function (e) { e.stopPropagation(); removeFromPreset(h); };
      cell.appendChild(x);
      cell.onclick = function () { selectHymn(h); };
      grid.appendChild(cell);
    });
    host.appendChild(grid);
  }

  function selectHymn(h) {
    state.hymn = h;
    state.verseIndex = null; // the screen stays as it is until you click a line of this hymn
    renderPreset(); renderLyrics(); refreshLookUi(); saveUi();
  }

  var groupLyrics = S.groupLyrics; // shared with Presenter View (js/state.js)

  // Presenter View picked a hymn or a verse: show the same one here
  function followOtherWindow() {
    var ui = S.getJSON(K.hymnUi, null);
    if (!ui || !ui.hymn) return;
    var h = presetList.filter(function (x) { return sameHymn(x, ui.hymn); })[0];
    if (!h) return;
    var v = typeof ui.verseIndex === 'number' && hymnOnScreen() && S.getJSON(K.passage, null) ? ui.verseIndex : null;
    if (state.hymn && sameHymn(state.hymn, h) && state.verseIndex === v) return; // nothing new (also our own saveUi)
    var changed = !state.hymn || !sameHymn(state.hymn, h);
    state.hymn = h; state.verseIndex = v;
    renderPreset(); renderLyrics();
    if (changed) refreshLookUi();
  }

  // what goes on the screen for the title (-1) or a part of the hymn
  function passageOf(index, lines) {
    return {
      reference: index === -1 ? state.hymn.title : '',
      text: index === -1 ? '' : lines.join('\n'),
      hymn: S.hymnLooks.key(state.hymn),
      look: S.hymnLooks.get(state.hymn)
    };
  }

  function project(index, lines) {
    cancelPending();
    state.verseIndex = index;
    S.setJSON(K.activeMedia, null); S.mediaStore.clear();
    S.setJSON(K.playback, null);
    setPassage(passageOf(index, lines));
    takeScreen();
    renderLyrics(); renderMedia(); saveUi();
  }

  function renderLyrics() {
    var host = $('lyrics');
    host.textContent = '';
    if (!state.hymn) {
      host.appendChild(el('p', 'muted centertext', 'Select a hymn from the preset to see its lyrics.'));
      return;
    }
    var thumbs = state.lyricView === 'design';
    var head = el('div', 'lyrichead');
    head.appendChild(el('h3', 'hym-sub', state.hymn.title));
    var views = el('div', 'lyricviews');
    [['design', 'Design preview'], ['text', 'Text only']].forEach(function (v) {
      var on = state.lyricView === v[0];
      var btn = el('button', 'btn sm ' + (on ? '' : 'outline'), v[1]);
      btn.type = 'button';
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.onclick = function () { state.lyricView = v[0]; renderLyrics(); saveUi(); };
      views.appendChild(btn);
    });
    head.appendChild(views);
    host.appendChild(head);
    var list = el('div', 'lyriclist' + (thumbs ? ' thumbs' : ''));

    function addCard(index, label, lines) {
      var card = el('div', 'lyric' + (state.verseIndex === index ? ' on' : ''));
      card.appendChild(el('p', 'lh', label));
      if (thumbs) {
        var pic = el('div', 'lthumb');
        pic.passage = passageOf(index, lines);
        card.appendChild(pic);
      } else {
        lines.forEach(function (line) { card.appendChild(el('p', '', line)); });
      }
      card.onclick = function () { project(index, lines); };
      list.appendChild(card);
    }
    addCard(-1, 'Title', [state.hymn.title]);
    groupLyrics(state.hymn.lyrics).forEach(function (lines, i) { addCard(i, 'Verse ' + (i + 1), lines); });
    host.appendChild(list);
    paintThumbs();
  }

  // draw each small picture the way the screen would show it: same design, background and text style
  function paintThumbs() {
    var pics = $('lyrics').querySelectorAll('.lthumb');
    if (!pics.length) return;
    var look = S.hymnLooks.get(state.hymn), c = S.lookCustom(look);
    Array.prototype.forEach.call(pics, function (pic) {
      pic.textContent = '';
      S.applyLook(pic, look);
      var made = S.passageStage(pic.passage, c);
      pic.appendChild(made.stage);
      S.fitStage(made.stage, pic.clientWidth || 320, pic.clientHeight || 180);
    });
  }
  var paintQueued = false;
  function queuePaint() { // several settings often change together: draw once, after all of them
    if (paintQueued) return;
    paintQueued = true;
    setTimeout(function () { paintQueued = false; paintThumbs(); }, 0);
  }
  // the pictures follow the width of the column (window resized, or the Hymnal tab shown again)
  var paintedWidth = 0;
  if (window.ResizeObserver) new ResizeObserver(function () {
    var w = $('lyrics').clientWidth;
    if (w && w !== paintedWidth) { paintedWidth = w; queuePaint(); }
  }).observe($('lyrics'));

  // Arrow keys / Page Up and Down / a clicker: the next or previous part of the hymn on the screen
  S.onStepKey(function (d) {
    if (!hymnOnScreen() || !state.hymn || state.verseIndex === null || !S.getJSON(K.passage, null)) return false;
    var groups = groupLyrics(state.hymn.lyrics);
    var i = state.verseIndex + d; // -1 is the title
    if (i >= -1 && i < groups.length) {
      project(i, i === -1 ? [state.hymn.title] : groups[i]);
      var on = document.querySelector('.lyric.on');
      if (on) on.scrollIntoView({ block: 'nearest' });
    }
    return true;
  });

  /* ------------------------------------------------------------------ *
   * Center (Video tab): upload, library, now playing
   * ------------------------------------------------------------------ */
  // Opens the file the way the screen would: gives its picture and length, or says why it cannot play.
  var CHECK_MS = 60000; // a very big file on a slow computer may take long: that is not proof it is broken
  function inspect(file, wantThumb) {
    return new Promise(function (resolve) {
      var isVideo = file.type.indexOf('video/') === 0;
      var v = document.createElement(isVideo ? 'video' : 'audio');
      var url = URL.createObjectURL(file);
      var done = false, timer = null, info = { thumb: null, duration: 0, problem: '', note: '' };
      function finish() {
        if (done) return;
        done = true; clearTimeout(timer);
        v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url);
        resolve(info);
      }
      function wait(ms, onTime) { clearTimeout(timer); timer = setTimeout(onTime, ms); }
      v.muted = true; v.preload = 'auto';
      v.onloadedmetadata = function () {
        info.duration = isFinite(v.duration) ? v.duration : 0;
        if (isVideo && !v.videoWidth) { info.note = 'Only the sound can play: this browser cannot show this video format.'; finish(); return; }
        wait(20000, finish); // it opens; do not hold it back only because the small picture is slow
      };
      v.onloadeddata = function () {
        if (!isVideo || !wantThumb) { finish(); return; }
        v.currentTime = Math.min(1, (v.duration || 1) / 2);
      };
      v.onseeked = function () {
        try {
          var k = Math.min(1, 320 / v.videoWidth), c = document.createElement('canvas');
          c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
          c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
          info.thumb = c.toDataURL('image/jpeg', 0.7);
        } catch (e) { /* no small picture */ }
        finish();
      };
      v.onerror = function () {
        if (done) return;
        info.problem = 'Cannot play this file. It may be damaged, or this browser does not support its format.';
        finish();
      };
      wait(CHECK_MS, function () { info.note = 'The check is taking very long. It may still play.'; finish(); });
      v.src = url;
    });
  }

  function sizeText(n) { return n >= 1073741824 ? (n / 1073741824).toFixed(1) + ' GB' : Math.max(1, Math.round(n / 1048576)) + ' MB'; }
  function lengthText(s) {
    if (!s) return '';
    s = Math.round(s);
    var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
    return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (x < 10 ? '0' : '') + x;
  }
  function isBusy(f) { return f.status === 'checking' || f.status === 'saving'; }
  // the line under a file's name
  function statusText(f) {
    var size = sizeText(f.file.size), secs = Math.max(0, Math.round((Date.now() - f.since) / 1000));
    var timeUsed = secs >= 2 ? ' ' + secs + ' s.' : '';
    var then = f.opening ? ' It will play when this is done.' : ' Please wait.';
    if (f.status === 'checking') return 'Loading ' + size + '\u2026' + timeUsed + then;
    if (f.status === 'saving') return 'Saving ' + size + ' in the browser\u2026' + timeUsed + then;
    if (f.status === 'bad') return f.problem;
    if (f.opening) return 'Opening\u2026';
    var parts = [lengthText(f.duration), size].filter(Boolean).join(' \u00b7 ');
    if (f.note) return parts + ' \u00b7 ' + f.note;
    if (f.status === 'unsaved') return parts + ' \u00b7 Ready, but too big to keep: add it again after a refresh.';
    return parts + ' \u00b7 Ready';
  }
  setInterval(function () { // the seconds keep counting, so it is clear the page is still working
    state.library.forEach(function (f) {
      if (!isBusy(f)) return;
      var line = document.querySelector('.mediarow[data-id="' + f.id + '"] .mstat');
      if (line) line.textContent = statusText(f);
    });
  }, 1000);
  // leaving the page stops the saving of a new file
  window.addEventListener('beforeunload', function (e) {
    if (state.library.some(function (f) { return f.unsaved; })) { e.preventDefault(); e.returnValue = ''; }
  });

  // What the check found (length, warning) is remembered, so a saved video is NOT opened again on every visit to
  // this page: opening all of them at once held back the video that was playing.
  var INFO = 'sbvc-media-info';
  function remember(item) {
    var all = S.getJSON(INFO, {});
    all[item.id] = { duration: item.duration || 0, note: item.note || '' };
    S.setJSON(INFO, all);
  }
  function forget(id) {
    var all = S.getJSON(INFO, {});
    delete all[id];
    S.setJSON(INFO, all);
  }
  // videos saved before this was remembered: read them once, one at a time, and only while no video is playing
  function checkOldFiles(items) {
    var item = items.shift();
    if (!item || activeMedia() || state.library.some(function (f) { return f.opening || isBusy(f); })) return;
    inspect(item.file, false).then(function (info) {
      if (!item.removed) {
        item.duration = info.duration; item.note = info.note; item.problem = info.problem;
        if (info.problem) item.status = 'bad';
        else if (info.duration) remember(item);
        renderMedia();
      }
      checkOldFiles(items);
    });
  }

  // a new file is checked, then kept in browser storage so it is still here after a refresh
  function prepare(item) {
    item.status = 'checking'; item.since = Date.now();
    item.unsaved = true;
    item.saving = inspect(item.file, true).then(function (info) {
      item.duration = info.duration; item.note = info.note; item.problem = info.problem;
      if (info.thumb) item.thumbnail = info.thumb;
      if (info.problem || item.removed) {
        item.unsaved = false; item.status = info.problem ? 'bad' : 'ready';
        renderMedia();
        return null;
      }
      item.status = 'saving'; item.since = Date.now();
      renderMedia();
      return S.mediaLibrary.put({ id: item.id, added: item.added, name: item.name, type: item.type, thumbnail: item.thumbnail, file: item.file }).then(function () {
        if (item.removed) S.mediaLibrary.remove(item.id); // removed while it was being saved
        else remember(item);
        item.unsaved = false; item.status = 'ready';
        renderMedia();
      }, function () {
        item.unsaved = false; item.status = 'unsaved';
        renderMedia();
        toast('Not saved for next time', item.name + ' is too big for browser storage. It works now, but add it again after a refresh.');
      });
    });
  }

  function addFiles(files) {
    var ok = Array.prototype.filter.call(files, function (f) {
      return f.type.indexOf('video/') === 0 || f.type.indexOf('audio/') === 0;
    });
    if (files.length && ok.length < files.length) toast('Some files were not added', 'Only video and audio files can be added.');
    var stamp = Date.now(); // taken now, so the saved order is the order the files were added
    ok.forEach(function (f, i) {
      var item = {
        id: stamp.toString(36) + i + Math.random().toString(36).slice(2, 6),
        added: stamp + i,
        name: f.name, url: URL.createObjectURL(f), type: f.type, thumbnail: null, file: f
      };
      state.library.push(item); // listed at once, with its loading circle
      prepare(item);
    });
    renderMedia();
  }
  var drop = $('drop'), fileIn = $('fileIn');
  drop.onclick = function () { fileIn.click(); };
  fileIn.onchange = function () { addFiles(fileIn.files); fileIn.value = ''; };
  ['dragenter', 'dragover'].forEach(function (t) {
    drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.add('over'); });
  });
  ['dragleave', 'drop'].forEach(function (t) {
    drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.remove('over'); });
  });
  drop.addEventListener('drop', function (e) { addFiles(e.dataTransfer.files); });

  function activeMedia() { return S.getJSON(K.activeMedia, null); }

  var mediaToken = 0;
  // a video that is still loading must not jump onto the screen after you chose something else
  function cancelPending() {
    mediaToken++;
    var was = state.library.filter(function (f) { return f.opening; });
    was.forEach(function (f) { f.opening = false; });
    if (was.length) renderMedia();
  }
  function cannotPlay(f) { toast('This file cannot play', f.name + ': ' + f.problem); }
  function selectMedia(file) {
    if (file.status === 'bad') { cannotPlay(file); return; }
    cancelPending();
    var token = mediaToken;
    state.hymn = null; state.verseIndex = null;
    renderPreset(); renderLyrics(); saveUi();
    var meta = { id: Date.now().toString(36), name: file.name, url: file.url, type: file.type };
    file.opening = true;
    renderMedia();

    function show() {
      if (token !== mediaToken) return; // another video was picked in the meantime
      file.opening = false;
      S.setJSON(K.playback, { isPlaying: true, currentTime: 0, timestamp: Date.now() });
      S.setJSON(K.activeMedia, meta);
      takeScreen();
      setPassage(null);
      renderMedia();
    }
    // First leave the file where the presentation window can read it (see SBVC.mediaStore), then announce it.
    Promise.resolve(file.saving).catch(function () { /* not in the library */ }).then(function () {
      if (token !== mediaToken) return false;
      if (file.status === 'bad') { file.opening = false; renderMedia(); cannotPlay(file); return false; }
      // normally the saved library file is used as it is; only a file that could not be saved there is copied
      return S.mediaStore.use(file.id).catch(function () { return S.mediaStore.put(file.file); }).then(function () { return true; });
    }).then(function (go) {
      if (!go) return;
      meta.idb = true;
      show();
    }).catch(function (e) {
      console.error('Could not hand the video to the presentation window', e);
      toast('Video may not reach the screen', 'Browser storage refused the file. The presentation window might stay blank.');
      show();
    });
  }
  function removeMedia(file) {
    file.removed = true; file.unsaved = false;
    if (file.opening) cancelPending();
    state.library = state.library.filter(function (f) { return f.url !== file.url; });
    var am = activeMedia();
    if (am && am.url === file.url) { S.setJSON(K.activeMedia, null); S.mediaStore.clear(); S.setJSON(K.playback, null); }
    URL.revokeObjectURL(file.url);
    S.mediaLibrary.remove(file.id); // also forget it in browser storage
    forget(file.id);
    renderMedia();
  }

  function renderMedia() {
    var host = $('media');
    host.textContent = '';
    if (!state.library.length) {
      if (state.loadingLibrary) {
        var wait = el('p', 'muted centertext mloading');
        wait.appendChild(el('i', 'spinner'));
        wait.appendChild(el('span', '', 'Loading your saved videos\u2026'));
        host.appendChild(wait);
        return;
      }
      host.appendChild(el('p', 'muted centertext', 'No media files added.'));
      return;
    }
    var am = activeMedia();
    state.library.forEach(function (f) {
      var busy = isBusy(f) || f.opening;
      var row = el('div', 'mediarow' + (am && am.url === f.url ? ' on' : '') + (busy ? ' busy' : '') + (f.status === 'bad' ? ' bad' : ''));
      row.dataset.id = f.id;
      row.setAttribute('aria-busy', String(!!busy));
      var left = el('div', 'medialeft');
      var pic = el('div', 'mthumb');
      if (f.thumbnail) {
        var img = el('img'); img.src = f.thumbnail; img.alt = f.name + ' thumbnail';
        pic.appendChild(img);
      } else {
        pic.appendChild(el('div', 'nothumb', f.status === 'bad' ? '\u26a0' : '\u266b'));
      }
      if (busy) pic.appendChild(el('i', 'spinner'));
      left.appendChild(pic);
      var info = el('div', 'minfo');
      info.appendChild(el('span', 'mname', f.name));
      var line = el('span', 'mstat' + (f.status === 'bad' ? ' bad' : f.note || f.status === 'unsaved' ? ' warn' : ''), statusText(f));
      line.setAttribute('role', 'status');
      info.appendChild(line);
      left.appendChild(info);
      row.appendChild(left);
      var x = el('button', 'btn ghost icon', '✕');
      x.style.width = '28px'; x.style.height = '28px'; x.title = 'Remove';
      x.onclick = function (e) { e.stopPropagation(); removeMedia(f); };
      row.appendChild(x);
      row.onclick = function () { selectMedia(f); };
      host.appendChild(row);
    });
  }
  // The Now Playing player (sound and controls) is shared by all controller pages: js/player.js

  /* ------------------------------------------------------------------ *
   * Right: preview, buttons, customization
   * ------------------------------------------------------------------ */
  var pv = S.createPreview($('preview'), { customKey: K.hymnCustom });
  panel = S.createCustomPanel($('custom'), K.hymnCustom, { store: lookStore });
  S.makeCollapsible($('custom'), 'hymn-custom');
  designPanel = S.createDesignPanel($('designHost'), { store: lookStore, customKey: K.hymnCustom, name: 'hymn-design', titleLabel: 'Hymn title', textLabel: 'Lyrics' }); // Title / Text / Layout / Background open and close

  $('bShow').onclick = function () { window.open('present.html', 'present'); };
  $('bClear').onclick = function () {
    cancelPending();
    setPassage(null);
    S.setJSON(K.activeMedia, null); S.mediaStore.clear();
    S.setJSON(K.playback, null);
    state.verseIndex = null;
    renderLyrics(); renderMedia(); saveUi();
  };
  $('bReset').onclick = function () {
    S.setCustom({ positions: { title: { x: 0, y: 0 }, text: { x: 0, y: 0 } } }, K.hymnCustom);
  };
  function requestFullscreen() { S.setRaw(K.fullscreen, String(Date.now())); }
  $('bFull').onclick = requestFullscreen;
  document.addEventListener('keydown', function (e) {
    if (e.key.toLowerCase() !== 'f' || e.metaKey || e.ctrlKey) return;
    var t = e.target.tagName.toLowerCase();
    if (t === 'input' || t === 'textarea' || t === 'select' || t === 'video') return;
    e.preventDefault();
    requestFullscreen();
  });

  /* ------------------------------------------------------------------ *
   * Tabs + start up
   * ------------------------------------------------------------------ */
  document.querySelectorAll('#hTabs button').forEach(function (b) {
    b.onclick = function () { showTab(b.dataset.pane); saveUi(); };
  });
  function showTab(pane) {
    state.tab = pane;
    document.querySelectorAll('#hTabs button').forEach(function (x) { x.classList.toggle('on', x.dataset.pane === pane); });
    document.querySelectorAll('.hym-center .tabpane').forEach(function (p) { p.classList.toggle('on', p.id === pane); });
  }

  S.onChange(function (key) {
    if (key === K.playback) return;
    if (key === K.hymnUi) { followOtherWindow(); return; }
    if (key === K.hymnLooks && !writingLook) { renderPreset(); queuePaint(); refreshLookUi(); } // changed on the other computer
    if (key === K.bgImages) renderPreset();
    if (key === K.activeMedia || key === null) renderMedia(); // stopped from the player or another page
    if (key === K.contentType && !hymnOnScreen() && state.verseIndex !== null) {
      state.verseIndex = null; renderLyrics(); saveUi(); // another page took the screen
    }
    if (key === K.hymnCustom || key === null) panel.sync();
    if (key === K.hymnCustom || key === K.bg || key === K.bgImage || key === K.bgCss || key === K.bgImages || key === null) queuePaint();
    if (key === K.bg || key === K.bgImage || key === K.bgCss || key === K.bgImages || key === null) bgp.render();
    if (key === K.passage && !S.getJSON(K.passage, null) && state.verseIndex !== null) {
      state.verseIndex = null; renderLyrics(); saveUi(); // cleared from another window
    }
  });

  // ---- bring back what was open before the refresh / closed tab ----
  var ui = S.getJSON(K.hymnUi, null);
  if (ui) {
    if (typeof ui.search === 'string') { state.search = ui.search; $('hSearch').value = ui.search; }
    if (ui.tab === 'paneVideo' || ui.tab === 'paneHymnal') showTab(ui.tab);
    if (ui.lyricView === 'design' || ui.lyricView === 'text') state.lyricView = ui.lyricView;
    if (ui.lookScope === 'one' || ui.lookScope === 'all') state.lookScope = ui.lookScope;
    if (ui.hymn) {
      var found = presetList.filter(function (h) { return sameHymn(h, ui.hymn); })[0];
      if (found) {
        state.hymn = found;
        // the highlighted verse only comes back if it is still what the screen shows
        if (typeof ui.verseIndex === 'number' && hymnOnScreen() && S.getJSON(K.passage, null)) state.verseIndex = ui.verseIndex;
      }
    }
  }

  renderLists();
  bgp.render();
  renderPreset();
  renderLyrics();
  refreshLookUi();
  renderMedia();
 
  panel.sync();
  pv.render();

  // the media library comes back from browser storage
  S.mediaLibrary.all().then(function (rows) {
    rows.sort(function (a, b) { return a.added - b.added; });
    var have = {};
    state.library.forEach(function (f) { have[f.id] = true; });
    var info = S.getJSON(INFO, {}), old = [];
    rows.forEach(function (r) {
      if (have[r.id] || !r.file) return;
      var item = { id: r.id, added: r.added, name: r.name, type: r.type, thumbnail: r.thumbnail, file: r.file, url: URL.createObjectURL(r.file), status: 'ready' };
      if (info[r.id]) { item.duration = info[r.id].duration; item.note = info[r.id].note; }
      else old.push(item);
      state.library.push(item);
    });
    state.loadingLibrary = false;
    // a video that is still selected gets this page's own link to its file, so you can control it again
    var am = activeMedia();
    if (am) {
      var same = state.library.filter(function (f) { return f.name === am.name && f.type === am.type; })[0];
      if (same) { am.url = same.url; S.setJSON(K.activeMedia, am); }
    }
    renderMedia();
    checkOldFiles(old);
  }).catch(function (e) {
    state.loadingLibrary = false; renderMedia();
    console.error('Could not read the saved media library', e);
    toast('Saved videos could not be loaded', 'Browser storage could not be read. Try refreshing the page.');
  });
})();
