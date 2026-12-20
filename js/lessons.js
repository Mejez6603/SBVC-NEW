/* Shared preaching lessons, kept online in Firebase (Firestore).  Loaded by js/nav.js on every controller page.
 *
 * Anyone can view lessons and save new ones. Changing a saved lesson needs its edit code (or the admin key), and every change is
 * kept in the lesson's history. The database itself enforces this (see firestore.rules), not this file.
 * The two buttons are on the Preaching page; the "your lesson was edited" notice can show on any page.
 * Slides still live in this browser as before: the internet is only needed to save or open an online lesson.
 */
(function () {
  'use strict';
  var S = window.SBVC;
  var K = S.KEYS;

  // These two values only say WHICH database to use. They are meant to be public; the rules protect the data.
  var CONFIG = { projectId: 'sbvc-new', apiKey: 'AIzaSyAgPErb3Ybn0Wr6ZZdrcmMSMQsPTCGm9As' };
  var ROOT = 'projects/' + CONFIG.projectId + '/databases/(default)/documents';
  var BASE = 'https://firestore.googleapis.com/v1/' + ROOT;

  var FOLLOW = 'sbvc-lessons-followed'; // {lessonId: {title, seen, latest, by, mine}}
  var OPENED = 'sbvc-lesson-open';      // the online lesson the slides came from {id, version, title}
  var WHO = 'sbvc-lesson-who';          // what was typed last time, to fill the forms
  var CHECKED = 'sbvc-lessons-checked'; // when we last looked for edits

  var MAX_DATA = 900000;      // bytes of slide text per lesson (one database record holds about 1 MB)
  var MAX_PICTURE = 900000;   // characters per picture
  var MAX_PICTURES = 60;
  var CHECK_EVERY = 10 * 60 * 1000;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function toast(title, text) { if (S.toast) S.toast(title, text); }

  /* ------------------------------------------------------------------ *
   * Talking to the database
   * ------------------------------------------------------------------ */
  function call(path, body) {
    var url = BASE + path + (path.indexOf('?') < 0 ? '?' : '&') + 'key=' + CONFIG.apiKey;
    var stop = window.AbortController ? new AbortController() : null;
    var timer = stop && setTimeout(function () { stop.abort(); }, 45000);
    var options = body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {};
    if (stop) options.signal = stop.signal;
    return fetch(url, options).then(function (res) {
      return res.json().catch(function () { return null; }).then(function (json) {
        clearTimeout(timer);
        if (res.ok) return json;
        var err = new Error('The online library answered with a problem (' + res.status + ').');
        err.status = res.status;
        if (res.status === 403) err.message = 'The online library refused this.';
        if (res.status === 404) err.message = 'It is no longer in the online library.';
        if (res.status === 429) err.message = 'The free daily limit of the online library is used up. Try again tomorrow.';
        throw err;
      });
    }, function () {
      clearTimeout(timer);
      throw new Error('Could not reach the online library. Check your internet connection.');
    });
  }

  // the database writes every value with its type: {stringValue: 'x'}, {integerValue: '1'} ...
  function pack(o) {
    var out = {};
    Object.keys(o).forEach(function (k) {
      out[k] = typeof o[k] === 'number' ? { integerValue: String(o[k]) } : { stringValue: String(o[k]) };
    });
    return out;
  }
  function unpack(doc) {
    var o = { id: doc.name.split('/').pop() }, f = doc.fields || {};
    Object.keys(f).forEach(function (k) {
      var v = f[k];
      o[k] = v.integerValue !== undefined ? Number(v.integerValue) : v.timestampValue !== undefined ? v.timestampValue : String(v.stringValue || '');
    });
    return o;
  }
  var INFO_FIELDS = ['title', 'preacher', 'church', 'abbr', 'preached', 'created', 'updated', 'version', 'slideCount', 'editedBy', 'editedChurch', 'editor'];
  function query(parent, collection, fields, order, limit) {
    return call(parent + ':runQuery', { structuredQuery: {
      select: { fields: fields.map(function (f) { return { fieldPath: f }; }) },
      from: [{ collectionId: collection }],
      orderBy: [{ field: { fieldPath: order }, direction: 'DESCENDING' }],
      limit: limit
    } }).then(function (rows) {
      return (rows || []).filter(function (r) { return r.document; }).map(function (r) { return unpack(r.document); });
    });
  }
  function safeId(id) {
    if (!/^[A-Za-z0-9]{1,64}$/.test(String(id))) throw new Error('Bad lesson number.');
    return id;
  }
  function listLessons() { return query('', 'lessons', INFO_FIELDS, 'updated', 100); }
  function getLesson(id) { return call('/lessons/' + safeId(id)).then(unpack); }
  function getInfo(id) {
    return call('/lessons/' + safeId(id) + '?' + INFO_FIELDS.map(function (f) { return 'mask.fieldPaths=' + f; }).join('&')).then(unpack);
  }
  function listHistory(id) {
    return query('/lessons/' + safeId(id), 'history', ['version', 'at', 'slideCount', 'editedBy', 'editedChurch', 'note', 'summary'], 'version', 100);
  }
  function getVersion(id, v) { return call('/lessons/' + safeId(id) + '/history/' + Number(v)).then(unpack); }

  /* ------------------------------------------------------------------ *
   * Codes and fingerprints
   * ------------------------------------------------------------------ */
  function randomChars(n, abc) {
    var out = '', bytes = new Uint8Array(1), top = 256 - (256 % abc.length);
    while (out.length < n) {
      crypto.getRandomValues(bytes);
      if (bytes[0] < top) out += abc[bytes[0] % abc.length];
    }
    return out;
  }
  var CODE_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O or 1/I/L, so it is easy to copy by hand
  function newCode() { return randomChars(12, CODE_ABC); }
  function showCode(c) { return c.replace(/(.{4})(?=.)/g, '$1-'); }
  function cleanCode(c) { return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function newId() { return randomChars(20, 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'); }
  function fingerprint(text) {
    if (!window.crypto || !crypto.subtle) return Promise.reject(new Error('This browser cannot do this here. Use the online SBVC address.'));
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) { return (b < 16 ? '0' : '') + b.toString(16); }).join('');
    });
  }

  /* ------------------------------------------------------------------ *
   * Slides <-> online lesson
   * ------------------------------------------------------------------ */
  var PICTURE = /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+\/=]+$/;
  function localName(hash) { return 'c' + hash.slice(0, 20); }     // how a downloaded slide picture is named here
  function localBgName(hash) { return 'cb' + hash.slice(0, 20); }  // and a background picture

  function shrink(data) { // large pictures are made smaller so each one fits in a database record
    if (data.length <= MAX_PICTURE) return Promise.resolve(data);
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        var png = /^data:image\/(png|gif|webp)/.test(data), scale = 0.85, out = data;
        for (var i = 0; i < 10 && out.length > MAX_PICTURE; i++, scale *= 0.8) {
          var c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(img.naturalWidth * scale));
          c.height = Math.max(1, Math.round(img.naturalHeight * scale));
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          out = png ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.82);
        }
        if (out.length > MAX_PICTURE) reject(new Error('A picture is too big to save online.'));
        else resolve(out);
      };
      img.onerror = function () { reject(new Error('A picture on a slide is damaged.')); };
      img.src = data;
    });
  }

  // collects the slides on this computer and the pictures they use
  function gather(deck) {
    var slides = JSON.parse(JSON.stringify(deck.slides)), images = S.getJSON(K.preachImages, {}), bgs = S.getJSON(K.bgImages, []);
    var want = [], seen = {};
    slides.forEach(function (s) {
      if (s.bg && s.bg.imageId && !seen['b' + s.bg.imageId]) {
        var bg = bgs.filter(function (b) { return b.id === s.bg.imageId; })[0];
        if (bg) { seen['b' + s.bg.imageId] = 1; want.push({ kind: 'bg', id: s.bg.imageId, name: String(bg.name || 'Picture').slice(0, 60), data: bg.url }); }
      }
      s.elements.forEach(function (e) {
        if (e.imageId && images[e.imageId] && !seen['e' + e.imageId]) { seen['e' + e.imageId] = 1; want.push({ kind: 'el', id: e.imageId, data: images[e.imageId] }); }
      });
    });
    if (want.length > MAX_PICTURES) return Promise.reject(new Error('A lesson can have up to ' + MAX_PICTURES + ' different pictures; this one has ' + want.length + '.'));
    return want.reduce(function (chain, p) {
      return chain.then(function () {
        return shrink(p.data).then(function (data) {
          if (!PICTURE.test(data)) throw new Error('A picture on a slide has a type that cannot be shared.');
          p.data = data;
          return fingerprint(data).then(function (h) { p.hash = h; });
        });
      });
    }, Promise.resolve()).then(function () {
      var pictures = {}, backgrounds = [];
      want.forEach(function (p) {
        if (p.kind === 'el') pictures[p.id] = p.hash;
        else backgrounds.push({ id: p.id, name: p.name, hash: p.hash });
      });
      var content = {
        data: JSON.stringify({ slides: slides, theme: deck.theme, colorScheme: deck.colorScheme, customColors: deck.customColors }),
        pictures: JSON.stringify(pictures), backgrounds: JSON.stringify(backgrounds), slideCount: slides.length
      };
      if (new TextEncoder().encode(content.data).length > MAX_DATA) throw new Error('This lesson has too much text to save online. Split it into two lessons.');
      return { content: content, files: want };
    });
  }

  function upload(files, progress) {
    return files.reduce(function (chain, p, i) {
      return chain.then(function () {
        progress('Saving picture ' + (i + 1) + ' of ' + files.length + '…');
        var write = { update: { name: ROOT + '/lessonImages/' + p.hash, fields: pack({ data: p.data }) }, currentDocument: { exists: false } };
        return call(':commit', { writes: [write] }).catch(function (e) {
          // the same picture is already there (saved by an earlier lesson): that is fine
          return call('/lessonImages/' + p.hash + '?mask.fieldPaths=none').catch(function () { throw e; });
        });
      });
    }, Promise.resolve());
  }

  function parse(text, fallback) { try { return JSON.parse(text) || fallback; } catch (e) { return fallback; } }

  // what a slide looks like, without the numbers that change every time it is copied
  function looks(content) {
    var d = parse(content.data, { slides: [] }), pictures = parse(content.pictures, {}), bgs = {};
    parse(content.backgrounds, []).forEach(function (b) { bgs[b.id] = b.hash; });
    function sorted(o) {
      if (Array.isArray(o)) return o.map(sorted);
      if (!o || typeof o !== 'object') return o;
      var out = {};
      Object.keys(o).sort().forEach(function (k) { out[k] = sorted(o[k]); });
      return out;
    }
    return (d.slides || []).map(function (s) {
      var c = JSON.parse(JSON.stringify(s));
      delete c.id;
      if (c.bg && c.bg.imageId) c.bg.imageId = bgs[c.bg.imageId] || c.bg.imageId;
      (c.elements || []).forEach(function (e) { delete e.id; if (e.imageId) e.imageId = pictures[e.imageId] || e.imageId; });
      return JSON.stringify(sorted(c));
    });
  }
  // "2 slides changed, 1 added" ('' when nothing is different)
  function describe(before, after) {
    var a = looks(before), b = looks(after), left = a.slice(), fresh = 0;
    b.forEach(function (s) { var i = left.indexOf(s); if (i >= 0) left.splice(i, 1); else fresh++; });
    var changed = Math.min(fresh, left.length), added = fresh - changed, removed = left.length - changed, parts = [];
    function n(c, word) { return c + ' slide' + (c === 1 ? '' : 's') + ' ' + word; }
    if (changed) parts.push(n(changed, 'changed'));
    if (added) parts.push(n(added, 'added'));
    if (removed) parts.push(n(removed, 'removed'));
    if (!parts.length && a.join('\n') !== b.join('\n')) parts.push('slides put in a new order');
    return parts.join(', ');
  }

  function saveNew(about, deck, progress) {
    var id = newId(), code = newCode();
    return gather(deck).then(function (g) {
      return upload(g.files, progress).then(function () {
        progress('Saving the lesson…');
        return fingerprint(code).then(function (hash) {
          var version = Object.assign({ version: 1, editedBy: '', editedChurch: '', note: '', summary: 'First saved' }, g.content);
          var doc = Object.assign({ title: about.title, preacher: about.preacher, editor: about.editor, church: about.church, abbr: about.abbr, preached: about.preached }, version);
          return call(':commit', { writes: [
            { update: { name: ROOT + '/lessons/' + id, fields: pack(doc) }, currentDocument: { exists: false },
              updateTransforms: [{ fieldPath: 'created', setToServerValue: 'REQUEST_TIME' }, { fieldPath: 'updated', setToServerValue: 'REQUEST_TIME' }] },
            { update: { name: ROOT + '/lessonKeys/' + id, fields: pack({ hash: hash, proof: '', version: 1 }) }, currentDocument: { exists: false } },
            { update: { name: ROOT + '/lessons/' + id + '/history/1', fields: pack(version) }, currentDocument: { exists: false },
              updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }] }
          ] });
        });
      });
    }).then(function () { return { id: id, code: code }; });
  }

  // writes the next version of a lesson; `current` is the lesson as it is online right now
  function saveVersion(current, content, who, code, summary) {
    var v = current.version + 1;
    var version = {
      version: v, data: content.data, pictures: content.pictures, backgrounds: content.backgrounds, slideCount: content.slideCount,
      editedBy: who.name, editedChurch: who.church, note: who.note, summary: summary.slice(0, 200)
    };
    return call(':commit', { writes: [
      { update: { name: ROOT + '/lessons/' + current.id, fields: pack(version) }, updateMask: { fieldPaths: Object.keys(version) },
        currentDocument: { exists: true }, updateTransforms: [{ fieldPath: 'updated', setToServerValue: 'REQUEST_TIME' }] },
      // only "proof" and "version" are written: the stored fingerprint stays, whichever code was typed
      { update: { name: ROOT + '/lessonKeys/' + current.id, fields: pack({ proof: code, version: v }) }, updateMask: { fieldPaths: ['proof', 'version'] },
        currentDocument: { exists: true } },
      { update: { name: ROOT + '/lessons/' + current.id + '/history/' + v, fields: pack(version) }, currentDocument: { exists: false },
        updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }] }
    ] }).then(function () { return v; }, function (e) {
      if (e.status === 403) e.message = 'The edit code is not correct. (If you are sure it is, someone may have saved at the same moment: try again.)';
      throw e;
    });
  }

  // brings the pictures of a version down and turns it into the same shape as an imported file
  function download(version, progress) {
    var d = parse(version.data, null);
    if (!d || !Array.isArray(d.slides)) return Promise.reject(new Error('This lesson is damaged.'));
    var pictures = parse(version.pictures, {}), bgs = parse(version.backgrounds, []);
    if (!Array.isArray(bgs)) bgs = [];
    var hashes = Object.keys(pictures).map(function (k) { return pictures[k]; }).concat(bgs.map(function (b) { return b && b.hash; }))
      .filter(function (h, i, all) { return /^[0-9a-f]{64}$/.test(h) && all.indexOf(h) === i; });
    if (hashes.length > MAX_PICTURES) return Promise.reject(new Error('This lesson has too many pictures.'));
    var got = {};
    return hashes.reduce(function (chain, hash, i) {
      return chain.then(function () {
        progress('Getting picture ' + (i + 1) + ' of ' + hashes.length + '…');
        return call('/lessonImages/' + hash).then(function (doc) {
          var data = unpack(doc).data;
          if (!PICTURE.test(data)) return null;
          return fingerprint(data).then(function (h) { if (h === hash) got[hash] = data; }); // only the picture that was saved
        });
      });
    }, Promise.resolve()).then(function () {
      var images = {}, backgrounds = [], bgName = {};
      bgs.forEach(function (b) {
        if (!b || !got[b.hash]) return;
        bgName[b.id] = localBgName(b.hash);
        backgrounds.push({ id: localBgName(b.hash), name: String(b.name || 'Picture').slice(0, 60), url: got[b.hash] });
      });
      d.slides.forEach(function (s) {
        if (!s || !Array.isArray(s.elements)) return;
        if (s.bg && s.bg.imageId && bgName[s.bg.imageId]) s.bg.imageId = bgName[s.bg.imageId];
        s.elements.forEach(function (e) {
          var h = e && e.imageId && Object.prototype.hasOwnProperty.call(pictures, e.imageId) ? pictures[e.imageId] : null;
          if (h && got[h]) { e.imageId = localName(h); images[e.imageId] = got[h]; }
        });
      });
      return { app: 'SBVC', kind: 'slides', source: 'online', slides: d.slides, theme: d.theme, colorScheme: d.colorScheme,
        customColors: d.customColors, images: images, backgrounds: backgrounds,
        missing: hashes.length - Object.keys(got).length };
    });
  }

  /* ------------------------------------------------------------------ *
   * Lessons this browser follows (the ones saved here, and any you asked to be told about)
   * ------------------------------------------------------------------ */
  function followed() { var f = S.getJSON(FOLLOW, {}); return f && typeof f === 'object' ? f : {}; }
  function follow(id, entry) { var f = followed(); f[id] = Object.assign({}, f[id], entry); S.setJSON(FOLLOW, f); }
  function unfollow(id) { var f = followed(); delete f[id]; S.setJSON(FOLLOW, f); drawNotice(); }
  function markSeen(id, version) {
    var f = followed();
    if (!f[id]) return;
    f[id].seen = Math.max(f[id].seen || 0, version || f[id].latest || 0);
    S.setJSON(FOLLOW, f);
    drawNotice();
  }
  function isNew(entry) { return !!entry && (entry.latest || 0) > (entry.seen || 0); }

  function checkForEdits(force) {
    var ids = Object.keys(followed()).slice(0, 30);
    if (!ids.length) return;
    if (!force && Date.now() - Number(S.getRaw(CHECKED) || 0) < CHECK_EVERY) return;
    S.setRaw(CHECKED, String(Date.now()));
    ids.reduce(function (chain, id) {
      return chain.then(function () {
        return getInfo(id).then(function (info) {
          if (!followed()[id]) return;
          follow(id, { title: info.title, latest: info.version, by: info.editedBy ? info.editedBy + ', ' + info.editedChurch : '' });
        }).catch(function () { /* offline, or removed: try again later */ });
      });
    }, Promise.resolve()).then(drawNotice);
  }

  var noticeBox = null;
  function drawNotice() {
    var f = followed(), news = Object.keys(f).filter(function (id) { return isNew(f[id]); });
    if (noticeBox) { noticeBox.remove(); noticeBox = null; }
    if (!news.length) return;
    var id = news[0], n = f[id];
    noticeBox = el('div', 'lsnotice');
    noticeBox.setAttribute('role', 'status');
    noticeBox.appendChild(el('b', '', (n.mine ? 'Your lesson' : 'A lesson you follow') + ' was edited'));
    noticeBox.appendChild(el('p', '', '“' + n.title + '”' + (n.by ? ' was edited by ' + n.by + '.' : ' has a new version.') +
      (news.length > 1 ? ' ' + (news.length - 1) + ' more lesson(s) changed too.' : '')));
    var row = el('div', 'improw');
    row.appendChild(button('Dismiss', 'ghost', function () { markSeen(id); }));
    row.appendChild(button('View changes', '', function () { openHistory({ id: id, title: n.title }); }));
    noticeBox.appendChild(row);
    document.body.appendChild(noticeBox);
  }

  /* ------------------------------------------------------------------ *
   * Windows (dialogs)
   * ------------------------------------------------------------------ */
  function button(label, cls, fn) {
    var b = el('button', 'btn sm ' + (cls || ''), label);
    b.type = 'button';
    if (fn) b.onclick = fn;
    return b;
  }
  var openWindow = null;
  function closeWindow() { if (openWindow) { openWindow.remove(); openWindow = null; } }
  function modal(title, wide) {
    closeWindow();
    var wrap = el('div', 'impdlg lsdlg'), box = el('div', 'impbox lsbox' + (wide ? ' wide' : ''));
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', title);
    box.appendChild(el('h3', '', title));
    wrap.appendChild(box);
    // typing and key presses here must not move or delete slides behind the window
    ['keydown', 'keyup', 'keypress', 'paste', 'copy', 'cut'].forEach(function (t) {
      wrap.addEventListener(t, function (e) { e.stopPropagation(); if (t === 'keydown' && e.key === 'Escape' && !box.dataset.keep) closeWindow(); });
    });
    document.body.appendChild(wrap);
    openWindow = wrap;
    box.tabIndex = -1;
    box.focus();
    return box;
  }
  function tell(title, text) {
    var box = modal(title);
    box.appendChild(el('p', '', text));
    var row = el('div', 'improw');
    row.appendChild(button('OK', '', closeWindow));
    box.appendChild(row);
  }
  function field(form, label, name, value, max, required, type) {
    var wrap = el('label', 'lsfield');
    wrap.appendChild(el('span', '', label));
    var input = el('input');
    input.type = type || 'text'; input.name = name; input.value = value || ''; input.autocomplete = 'off';
    if (max) input.maxLength = max;
    input.required = !!required;
    wrap.appendChild(input);
    form.appendChild(wrap);
    return input;
  }
  // a form with a Cancel button, a main button and a status line; `send` returns a promise
  function formWindow(title, intro, build, sendLabel, send) {
    var box = modal(title);
    if (intro) box.appendChild(el('p', '', intro));
    var form = el('form', 'lsform');
    var inputs = build(form);
    var status = el('p', 'lsstatus');
    status.setAttribute('role', 'status');
    form.appendChild(status);
    var row = el('div', 'improw');
    var cancel = button('Cancel', 'ghost', closeWindow);
    var go = button(sendLabel, '');
    go.type = 'submit';
    row.appendChild(cancel); row.appendChild(go);
    form.appendChild(row);
    var busy = false;
    form.onsubmit = function (e) {
      e.preventDefault();
      if (busy) return;
      var values = {}, missing = null;
      Object.keys(inputs).forEach(function (k) {
        var i = inputs[k];
        values[k] = i.type === 'checkbox' ? i.checked : i.value.trim();
        if (i.required && !values[k] && !missing) missing = i;
      });
      if (missing) { status.className = 'lsstatus bad'; status.textContent = 'Please fill in every box that is not marked optional.'; missing.focus(); return; }
      busy = true; go.disabled = cancel.disabled = true; box.dataset.keep = '1';
      status.className = 'lsstatus'; status.textContent = 'Please wait…';
      send(values, function (text) { status.textContent = text; }).catch(function (err) {
        console.error(err);
        busy = false; go.disabled = cancel.disabled = false; delete box.dataset.keep;
        status.className = 'lsstatus bad'; status.textContent = err.message || 'Something went wrong.';
      });
    };
    box.appendChild(form);
    var first = form.querySelector('input');
    if (first) first.focus();
  }

  function bridge() { return S.preachLessons || null; } // given by js/preaching.js on the Preaching page only

  function askSave() {
    var b = bridge();
    if (!b) return;
    var link = S.getJSON(OPENED, null);
    if (!link) { askSaveNew(); return; }
    var box = modal('Save online');
    box.appendChild(el('p', '', 'These slides were opened from the online lesson “' + link.title + '”.'));
    var row = el('div', 'improw');
    row.appendChild(button('Cancel', 'ghost', closeWindow));
    row.appendChild(button('Save as a new lesson', 'outline', askSaveNew));
    row.appendChild(button('Update that lesson', '', function () { askUpdate(link); }));
    box.appendChild(row);
  }

  function askSaveNew() {
    var deck = bridge().deck(), who = S.getJSON(WHO, {}) || {};
    formWindow('Save as a new online lesson', deck.slides.length + ' slide(s). Everyone who uses SBVC will see this lesson, the preacher’s name, the editor’s name and the church.', function (form) {
      var f = {
        title: field(form, 'Title', 'title', '', 120, true),
        preacher: field(form, 'Preacher', 'preacher', who.preacher, 80, true),
        editor: field(form, 'Editor', 'editor', who.editor, 80, true),
        church: field(form, 'Full name of church', 'church', who.church, 120, true),
        abbr: field(form, 'Abbreviation of church', 'abbr', who.abbr, 20, true),
        preached: field(form, 'Date preached (optional)', 'preached', '', 0, false, 'date')
      };
      var now = new Date();
      f.preached.max = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10); // today, local time
      var agree = el('label', 'lscheck'), tick = el('input');
      tick.type = 'checkbox'; tick.required = true;
      agree.appendChild(tick);
      agree.appendChild(el('span', '', 'I may share this lesson, and I understand it will be public.'));
      form.appendChild(agree);
      f.agree = tick;
      return f;
    }, 'Save online', function (v, progress) {
      return saveNew(v, bridge().deck(), progress).then(function (made) {
        S.setJSON(WHO, Object.assign({}, S.getJSON(WHO, {}), { preacher: v.preacher, editor: v.editor, church: v.church, abbr: v.abbr }));
        follow(made.id, { title: v.title, seen: 1, latest: 1, by: '', mine: true });
        S.setJSON(OPENED, { id: made.id, version: 1, title: v.title });
        showNewCode(v.title, made.code);
      });
    });
  }

  function showNewCode(title, code) {
    var box = modal('Saved online');
    box.dataset.keep = '1'; // Escape must not close it: the code is shown only now
    box.appendChild(el('p', '', 'This is the edit code of “' + title + '”. It is needed to change the online lesson, and it is shown only now. Keep it somewhere safe, and give it only to people who may edit.'));
    var shown = el('div', 'lscode', showCode(code));
    box.appendChild(shown);
    var row = el('div', 'improw');
    var copy = button('Copy code', 'outline', function () {
      var done = function () { copy.textContent = 'Copied'; };
      var byHand = function () {
        var r = document.createRange(); r.selectNodeContents(shown);
        var sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
        copy.textContent = 'Press Ctrl+C';
      };
      if (navigator.clipboard) navigator.clipboard.writeText(showCode(code)).then(done, byHand); else byHand();
    });
    row.appendChild(copy);
    row.appendChild(button('I saved the code', '', closeWindow));
    box.appendChild(row);
  }

  function editorFields(form) {
    var who = S.getJSON(WHO, {}) || {};
    return {
      code: field(form, 'Edit code of this lesson', 'code', '', 100, true),
      name: field(form, 'Your name', 'name', who.editor, 80, true),
      church: field(form, 'Your church', 'editorChurch', who.editorChurch || who.church, 120, true),
      note: field(form, 'What did you change? (optional)', 'note', '', 300, false)
    };
  }
  function rememberEditor(v) {
    S.setJSON(WHO, Object.assign({}, S.getJSON(WHO, {}), { editor: v.name, editorChurch: v.church }));
  }
  function afterOwnEdit(id, version) { if (followed()[id]) follow(id, { seen: version, latest: version }); drawNotice(); }

  function askUpdate(link, replaceNewer) {
    formWindow('Update “' + link.title + '”', 'The online lesson will show your slides. The version before it stays in its history.', editorFields, replaceNewer ? 'Replace the newer version' : 'Update online', function (v, progress) {
      var code = cleanCode(v.code);
      return getLesson(link.id).then(function (current) {
        if (current.version > link.version && !replaceNewer) {
          replaceNewer = true;
          var who = current.editedBy ? ' by ' + current.editedBy + ', ' + current.editedChurch : '';
          throw new Error('A newer version was saved' + who + ' after you opened this lesson. Open it first to keep their changes. Press the button again only to replace it with your slides.');
        }
        return gather(bridge().deck()).then(function (g) {
          var summary = describe(current, g.content);
          if (!summary) throw new Error('Nothing is different from the online lesson, so nothing was saved.');
          return upload(g.files, progress).then(function () {
            progress('Saving the lesson…');
            return saveVersion(current, g.content, v, code, summary);
          }).then(function (version) {
            rememberEditor(v);
            S.setJSON(OPENED, { id: link.id, version: version, title: current.title });
            afterOwnEdit(link.id, version);
            tell('Updated', '“' + current.title + '” is now version ' + version + ' (' + summary + ').');
          });
        });
      });
    });
  }

  function askRestore(lesson, number) {
    formWindow('Put version ' + number + ' back online', '“' + lesson.title + '” will show version ' + number + ' again, as a new version. Nothing is deleted.', editorFields, 'Restore online', function (v, progress) {
      var code = cleanCode(v.code);
      return Promise.all([getLesson(lesson.id), getVersion(lesson.id, number)]).then(function (both) {
        var current = both[0], old = both[1];
        var summary = 'Restored version ' + number;
        progress('Saving the lesson…');
        return saveVersion(current, old, v, code, summary).then(function (version) {
          rememberEditor(v);
          afterOwnEdit(lesson.id, version);
          tell('Restored', '“' + current.title + '” is now version ' + version + ', the same as version ' + number + '. Open it to get these slides.');
        });
      });
    });
  }

  // loads a version into the slides on this computer (the Preaching page asks: replace, or add after)
  function openOnline(lesson, getter, line) {
    var b = bridge();
    if (!b) return;
    line.className = 'lsstatus'; line.textContent = 'Opening…';
    getter().then(function (version) {
      return download(version, function (t) { line.textContent = t; }).then(function (file) {
        var bad = b.check(file) || (S.liveValidate && !S.liveValidate(K.preachDeck, JSON.stringify({ slides: file.slides })) ? 'The lesson contains something that is not allowed.' : '');
        if (bad) throw new Error(bad);
        var whole = version.version;
        closeWindow();
        b.ask(file, 'Online lesson: ' + lesson.title, function (mode) {
          // only slides that REPLACE yours stay linked to the lesson: "add after" would mix two lessons
          if (mode === 'replace') S.setJSON(OPENED, { id: lesson.id, version: whole, title: lesson.title });
          if (file.missing) toast('Some pictures are missing', file.missing + ' picture(s) of this lesson could not be loaded.');
        });
      });
    }).catch(function (e) {
      console.error(e);
      line.className = 'lsstatus bad'; line.textContent = e.message || 'Could not open this lesson.';
    });
  }

  function dateText(iso, withTime) {
    var d = new Date(iso);
    if (isNaN(d)) return '';
    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) +
      (withTime ? ' ' + d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : '');
  }

  // the ways to sort the list. Titles are compared like a person would (capitals don't matter, "Part 2" before "Part 10").
  function byText(key) { return function (a, b) { return String(a[key]).localeCompare(String(b[key]), undefined, { numeric: true, sensitivity: 'base' }); }; }
  function byTime(key, newest) { return function (a, b) { var d = (Date.parse(a[key]) || 0) - (Date.parse(b[key]) || 0); return newest ? -d : d; }; }
  function byPreached(newest) {
    return function (a, b) {
      if (!a.preached || !b.preached) return a.preached ? -1 : b.preached ? 1 : 0; // no date: always at the end
      var d = a.preached < b.preached ? -1 : a.preached > b.preached ? 1 : 0;
      return newest ? -d : d;
    };
  }
  var SORTS = [
    ['changed', 'Recently changed', byTime('updated', true)],
    ['saved-new', 'Newest saved', byTime('created', true)],
    ['saved-old', 'Oldest saved', byTime('created', false)],
    ['preached-new', 'Date preached: newest', byPreached(true)],
    ['preached-old', 'Date preached: oldest', byPreached(false)],
    ['title', 'Title: A to Z', byText('title')],
    ['preacher', 'Preacher: A to Z', byText('preacher')],
    ['church', 'Church: A to Z', byText('church')]
  ];
  var SORT = 'sbvc-lesson-sort';
  // lessons that are equal in the chosen order (same preacher, same date...) go by title
  function sortLessons(rows, key) {
    var way = SORTS.filter(function (s) { return s[0] === key; })[0] || SORTS[0], title = byText('title');
    return rows.slice().sort(function (a, b) { return way[2](a, b) || title(a, b); });
  }

  function openLibrary() {
    var box = modal('Online lessons', true);
    var find = el('div', 'lsfind');
    var search = el('input');
    search.type = 'search'; search.placeholder = 'Search by title, preacher or church';
    search.setAttribute('aria-label', 'Search lessons');
    find.appendChild(search);
    var sortLabel = el('label', 'lssort');
    sortLabel.appendChild(el('span', '', 'Sort by'));
    var sort = el('select');
    SORTS.forEach(function (s) { var o = el('option', '', s[1]); o.value = s[0]; sort.appendChild(o); });
    var chosen = S.getRaw(SORT);
    sort.value = SORTS.some(function (s) { return s[0] === chosen; }) ? chosen : SORTS[0][0];
    sortLabel.appendChild(sort);
    find.appendChild(sortLabel);
    box.appendChild(find);
    var status = el('p', 'lsstatus', 'Loading the lessons…');
    status.setAttribute('role', 'status');
    box.appendChild(status);
    var list = el('div', 'lslist');
    box.appendChild(list);
    var foot = el('div', 'improw');
    foot.appendChild(button('Close', 'ghost', closeWindow));
    box.appendChild(foot);
    var all = [];

    function draw() {
      list.textContent = '';
      var q = search.value.trim().toLowerCase(), f = followed();
      var rows = sortLessons(all.filter(function (l) { return !q || [l.title, l.preacher, l.editor, l.church, l.abbr].join(' ').toLowerCase().indexOf(q) >= 0; }), sort.value);
      if (!rows.length) list.appendChild(el('p', 'muted centertext', all.length ? 'No lesson matches your search.' : 'No lessons have been saved yet.'));
      rows.forEach(function (l) {
        var row = el('div', 'lsrow'), info = el('div', 'lsinfo'), name = el('b', '', l.title), mine = f[l.id];
        if (isNew(mine)) name.appendChild(el('span', 'lsbadge new', 'New edit'));
        else if (mine && mine.mine) name.appendChild(el('span', 'lsbadge', 'Saved here'));
        info.appendChild(name);
        var church = el('span', '', l.preacher + ' · ' + l.church + ' (' + l.abbr + ')' + (l.editor ? ' · Editor: ' + l.editor : ''));
        info.appendChild(church);
        info.appendChild(el('span', 'muted', [l.preached ? 'Preached ' + dateText(l.preached + 'T12:00:00') : '', l.slideCount + ' slide(s)', 'Saved ' + dateText(l.created)].filter(Boolean).join(' · ')));
        if (l.version > 1) info.appendChild(el('span', 'lsedited', 'Edited · last by ' + l.editedBy + ', ' + l.editedChurch + ' on ' + dateText(l.updated, true)));
        row.appendChild(info);
        var acts = el('div', 'lsacts');
        if (bridge()) acts.appendChild(button('Open', '', function () { openOnline(l, function () { return getLesson(l.id); }, status); }));
        acts.appendChild(button('History', 'outline', function () { openHistory(l); }));
        var bell = button(mine ? 'Following' : 'Follow', 'ghost', function () {
          if (followed()[l.id]) unfollow(l.id);
          else follow(l.id, { title: l.title, seen: l.version, latest: l.version, by: '', mine: false });
          draw();
        });
        bell.title = mine ? 'You are told here when this lesson is edited. Click to stop.' : 'Tell me on this computer when this lesson is edited';
        acts.appendChild(bell);
        row.appendChild(acts);
        list.appendChild(row);
      });
    }
    search.oninput = draw;
    sort.onchange = function () { S.setRaw(SORT, sort.value); list.scrollTop = 0; draw(); };
    search.focus();
    listLessons().then(function (rows) {
      all = rows;
      status.textContent = rows.length >= 100 ? 'Showing the 100 most recently changed lessons.' : '';
      var f = followed();
      rows.forEach(function (l) { if (f[l.id]) follow(l.id, { title: l.title, latest: l.version, by: l.editedBy ? l.editedBy + ', ' + l.editedChurch : '' }); });
      draw();
      drawNotice();
    }).catch(function (e) { status.className = 'lsstatus bad'; status.textContent = e.message; });
  }

  function openHistory(lesson) {
    var box = modal('History of “' + lesson.title + '”', true);
    var status = el('p', 'lsstatus', 'Loading the history…');
    status.setAttribute('role', 'status');
    box.appendChild(status);
    var list = el('div', 'lslist');
    box.appendChild(list);
    if (!bridge()) box.appendChild(el('p', '', 'To open a version, go to the Preaching page and press Online lessons.'));
    var foot = el('div', 'improw');
    foot.appendChild(button('All lessons', 'outline', openLibrary));
    foot.appendChild(button('Close', 'ghost', closeWindow));
    box.appendChild(foot);
    Promise.all([getInfo(lesson.id), listHistory(lesson.id)]).then(function (both) {
      var info = both[0], rows = both[1];
      status.textContent = '';
      markSeen(lesson.id, info.version); // you have now seen the changes
      rows.forEach(function (h) {
        var row = el('div', 'lsrow'), text = el('div', 'lsinfo');
        var title = el('b', '', 'Version ' + h.version);
        if (h.version === info.version) title.appendChild(el('span', 'lsbadge', 'Online now'));
        text.appendChild(title);
        text.appendChild(el('span', '', h.version === 1 ? 'First saved by ' + info.preacher + ', ' + info.church + (info.editor ? ' (editor: ' + info.editor + ')' : '') : 'Edited by ' + h.editedBy + ', ' + h.editedChurch));
        text.appendChild(el('span', 'muted', [dateText(h.at, true), h.version === 1 ? '' : h.summary, h.slideCount + ' slide(s)'].filter(Boolean).join(' · ')));
        if (h.note) text.appendChild(el('span', 'lsedited', '“' + h.note + '”'));
        row.appendChild(text);
        var acts = el('div', 'lsacts');
        // updating from an older version warns first, because it would replace the newer changes
        if (bridge()) acts.appendChild(button('Open', 'outline', function () {
          openOnline(info, function () { return getVersion(info.id, h.version); }, status);
        }));
        if (h.version !== info.version) acts.appendChild(button('Restore', 'ghost', function () { askRestore(info, h.version); }));
        row.appendChild(acts);
        list.appendChild(row);
      });
    }).catch(function (e) { status.className = 'lsstatus bad'; status.textContent = e.message; });
  }

  /* ------------------------------------------------------------------ *
   * Start
   * ------------------------------------------------------------------ */
  var bSave = document.getElementById('tCloudSave'), bList = document.getElementById('tCloud');
  if (bSave) bSave.onclick = askSave;
  if (bList) bList.onclick = openLibrary;

  window.addEventListener('storage', function (e) { if (e.key === FOLLOW) drawNotice(); });
  drawNotice();
  setTimeout(function () { checkForEdits(false); }, 2500);
  setInterval(function () { if (!document.hidden) checkForEdits(false); }, 60 * 1000);
})();
