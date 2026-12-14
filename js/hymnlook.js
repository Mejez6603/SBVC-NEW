/* Each hymn's own look (design, colors, background, fonts), used by the Hymnals page and Presenter View.
 * A hymn that was never changed has the default design. Sizes, spacing, alignment and text positions
 * are NOT part of a look: they stay the same for every hymn (the Customization panel).
 *   SBVC.hymnLooks.get(hymn)              -> the look to draw it with
 *   SBVC.hymnLooks.set([hymns], partial)  -> change those hymns
 *   SBVC.hymnLooks.remove(hymn)           -> back to the default design
 * Needs js/state.js and js/designs.js.
 */
(function () {
  'use strict';
  var S = window.SBVC;
  var K = S.KEYS;
  var D = S.designs;
  var DEFAULT_THEME = 'office-dark'; // Office Dark (SBVC)

  function key(h) { return h.number + '|' + h.title; }
  function assign(a, b) { for (var k in b) a[k] = b[k]; return a; }
  function all() {
    var m = S.getJSON(K.hymnLooks, null);
    return m && typeof m === 'object' && !Array.isArray(m) ? m : {};
  }
  function defaults() {
    var d = D.themeById(DEFAULT_THEME), th = D.resolve(d, D.colors(d, '', null));
    return { theme: d.id, colorScheme: '', customColors: null, bg: th.bg, bgCss: th.css || null, bgImage: null,
      titleFontFamily: th.title.font, titleColor: th.title.color, fontFamily: th.body.font, textColor: th.body.color };
  }
  function get(h) { return assign(defaults(), (h && all()[key(h)]) || {}); }
  function set(hymns, partial) {
    var m = all();
    hymns.forEach(function (h) { m[key(h)] = assign(get(h), partial); });
    S.setJSON(K.hymnLooks, m);
  }
  function remove(h) {
    var m = all();
    if (!m[key(h)]) return;
    delete m[key(h)];
    S.setJSON(K.hymnLooks, m);
  }

  // First run after this feature arrived: the hymns already in the preset keep the look they had before.
  (function migrate() {
    if (S.getRaw(K.hymnLooks) !== null) return;
    var live = S.getJSON('sbvc-live-cfg', null);
    if (live && live.role === 'guest') return; // joined in Live: the settings here are the host's, not ours to add to
    var preset = S.getJSON(K.preset, []), st = S.getJSON(K.hymnDesign, null);
    var used = (st && st.theme) || S.getRaw(K.bg) || S.getRaw(K.bgImage) || S.getRaw(K.hymnCustom);
    var m = {};
    if (used && Array.isArray(preset)) {
      var c = S.getCustom(K.hymnCustom);
      preset.forEach(function (h) {
        m[key(h)] = { theme: (st && st.theme) || '', colorScheme: (st && st.colorScheme) || '', customColors: (st && st.customColors) || null,
          bg: S.getRaw(K.bg) || '#000000', bgCss: S.getRaw(K.bgCss), bgImage: S.getRaw(K.bgImage),
          titleFontFamily: c.titleFontFamily, titleColor: c.titleColor, fontFamily: c.fontFamily, textColor: c.textColor };
      });
    }
    S.setJSON(K.hymnLooks, m);
  })();

  S.hymnLooks = { key: key, defaults: defaults, get: get, set: set, remove: remove };
})();
