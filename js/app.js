/* =====================================================================
   Discord Embed Builder Pro — app.js
   Classic script (no modules). Depends on window.WUS (core.js) and
   window.DCMD (markdown.js). Builds a Discord embed visually with a
   live preview, limit validation, autosave, and JSON import/export.
   ===================================================================== */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ---------------------------------------------------------------- *
   * Constants                                                        *
   * ---------------------------------------------------------------- */
  var STORE_KEY = 'discordembed.state';
  var DEFAULT_COLOR = '#5865F2'; // Discord blurple
  var LIMITS = {
    title: 256, description: 4096, fieldName: 256, fieldValue: 1024,
    footerText: 2048, authorName: 256, fields: 25, total: 6000
  };
  var PRESETS = ['#5865F2', '#57F287', '#FEE75C', '#EB459E', '#ED4245', '#9b59b6', '#3498db', '#1abc9c'];

  function defaultState() {
    return {
      authorName: '', authorUrl: '', authorIcon: '',
      title: '', titleUrl: '', description: '',
      color: DEFAULT_COLOR,
      fields: [],
      thumbnail: '', image: '',
      footerText: '', footerIcon: '', timestamp: false
    };
  }

  var state = defaultState();
  var jsonFormat = 'webhook'; // 'webhook' | 'bare'

  /* ---------------------------------------------------------------- *
   * DOM references                                                   *
   * ---------------------------------------------------------------- */
  var els = {
    authorName: $('#authorName'), authorUrl: $('#authorUrl'), authorIcon: $('#authorIcon'),
    title: $('#title'), titleUrl: $('#titleUrl'), description: $('#description'),
    colorPicker: $('#colorPicker'), colorHex: $('#colorHex'), swatches: $('#swatches'),
    fieldList: $('#fieldList'), addFieldBtn: $('#addFieldBtn'), fieldsBadge: $('#fieldsBadge'),
    thumbnail: $('#thumbnail'), image: $('#image'),
    footerText: $('#footerText'), footerIcon: $('#footerIcon'), timestamp: $('#timestamp'),
    totalBadge: $('#totalBadge'),
    jsonOut: $('#jsonOut'), copyJsonBtn: $('#copyJsonBtn'), downloadJsonBtn: $('#downloadJsonBtn'),
    fmtWebhook: $('#fmtWebhook'), fmtBare: $('#fmtBare'),
    importBtn: $('#importBtn'), importModal: $('#importModal'), importText: $('#importText'),
    importFile: $('#importFile'), doImportBtn: $('#doImportBtn'),
    helpModal: $('#helpModal'), resetBtn: $('#resetBtn'),
    // preview
    surface: $('#previewSurface'), embed: $('#embed'), dcEmpty: $('#dcEmpty'),
    pvAuthor: $('#pvAuthor'), pvTitle: $('#pvTitle'), pvDesc: $('#pvDesc'),
    pvFields: $('#pvFields'), pvThumb: $('#pvThumb'), pvImage: $('#pvImage'), pvFooter: $('#pvFooter')
  };

  /* ---------------------------------------------------------------- *
   * Color helpers                                                    *
   * ---------------------------------------------------------------- */
  function normalizeHex(v) {
    var s = String(v || '').trim().replace(/^#/, '');
    if (/^[0-9a-fA-F]{3}$/.test(s)) {
      s = s.split('').map(function (c) { return c + c; }).join('');
    }
    if (/^[0-9a-fA-F]{6}$/.test(s)) return '#' + s.toUpperCase();
    return null;
  }
  function hexToInt(hex) {
    var h = normalizeHex(hex);
    return h ? parseInt(h.slice(1), 16) : 0;
  }
  function intToHex(n) {
    var i = Math.max(0, Math.min(0xFFFFFF, Math.floor(Number(n) || 0)));
    return '#' + i.toString(16).padStart(6, '0').toUpperCase();
  }

  /* ---------------------------------------------------------------- *
   * Limit helpers / validation                                       *
   * ---------------------------------------------------------------- */
  function totalChars() {
    var t = 0;
    t += (state.title || '').length;
    t += (state.description || '').length;
    t += (state.authorName || '').length;
    t += (state.footerText || '').length;
    state.fields.forEach(function (f) {
      t += (f.name || '').length + (f.value || '').length;
    });
    return t;
  }

  // Apply/refresh a [data-lim] badge next to a label.
  function updateLim(key, len, max) {
    var span = $('.lim[data-lim="' + key + '"]');
    if (!span) return;
    span.textContent = len + ' / ' + max;
    span.classList.toggle('over', len > max);
  }

  /* ---------------------------------------------------------------- *
   * Fields UI                                                        *
   * ---------------------------------------------------------------- */
  function makeFieldRow(field, index) {
    var row = WUS.el('div', { class: 'field-row', 'data-i': index });

    var head = WUS.el('div', { class: 'field-row-head' }, [
      WUS.el('span', { class: 'field-row-num muted', text: 'Field ' + (index + 1) }),
      WUS.el('label', { class: 'check field-inline-toggle' }, [
        (function () {
          var cb = WUS.el('input', { type: 'checkbox' });
          cb.checked = !!field.inline;
          cb.addEventListener('change', function () {
            state.fields[index].inline = cb.checked;
            commit();
          });
          return cb;
        })(),
        WUS.el('span', { text: 'Inline' })
      ]),
      (function () {
        var del = WUS.el('button', {
          class: 'btn btn--icon btn--ghost btn--sm field-del',
          type: 'button', 'aria-label': 'Remove field ' + (index + 1), title: 'Remove field'
        });
        del.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"></path><path d="M10 11v6M14 11v6"></path></svg>';
        del.addEventListener('click', function () {
          state.fields.splice(index, 1);
          renderFields();
          commit();
        });
        return del;
      })()
    ]);

    var nameWrap = WUS.el('div', { class: 'field' });
    var nameLabel = WUS.el('label', {}, ['Name ']);
    var nameLim = WUS.el('span', { class: 'lim-inline' });
    nameLabel.appendChild(nameLim);
    var nameInput = WUS.el('input', { type: 'text', placeholder: 'Field name', maxlength: '320', autocomplete: 'off' });
    nameInput.value = field.name || '';
    nameInput.addEventListener('input', function () {
      state.fields[index].name = nameInput.value;
      nameLim.textContent = nameInput.value.length + ' / ' + LIMITS.fieldName;
      nameLim.classList.toggle('over', nameInput.value.length > LIMITS.fieldName);
      commit();
    });
    nameLim.textContent = (field.name || '').length + ' / ' + LIMITS.fieldName;
    nameLim.classList.toggle('over', (field.name || '').length > LIMITS.fieldName);
    nameWrap.appendChild(nameLabel); nameWrap.appendChild(nameInput);

    var valWrap = WUS.el('div', { class: 'field' });
    var valLabel = WUS.el('label', {}, ['Value ']);
    var valLim = WUS.el('span', { class: 'lim-inline' });
    valLabel.appendChild(valLim);
    var valInput = WUS.el('textarea', { rows: '2', placeholder: 'Field value (markdown supported)' });
    valInput.value = field.value || '';
    valInput.addEventListener('input', function () {
      state.fields[index].value = valInput.value;
      valLim.textContent = valInput.value.length + ' / ' + LIMITS.fieldValue;
      valLim.classList.toggle('over', valInput.value.length > LIMITS.fieldValue);
      commit();
    });
    valLim.textContent = (field.value || '').length + ' / ' + LIMITS.fieldValue;
    valLim.classList.toggle('over', (field.value || '').length > LIMITS.fieldValue);
    valWrap.appendChild(valLabel); valWrap.appendChild(valInput);

    row.appendChild(head);
    row.appendChild(nameWrap);
    row.appendChild(valWrap);
    return row;
  }

  function renderFields() {
    els.fieldList.innerHTML = '';
    if (!state.fields.length) {
      els.fieldList.appendChild(WUS.el('p', {
        class: 'muted field-empty', text: 'No fields yet. Add up to 25 name/value pairs.'
      }));
    } else {
      state.fields.forEach(function (f, i) {
        els.fieldList.appendChild(makeFieldRow(f, i));
      });
    }
    var over = state.fields.length > LIMITS.fields;
    els.fieldsBadge.textContent = state.fields.length + ' / ' + LIMITS.fields + ' fields';
    els.fieldsBadge.classList.toggle('badge--danger', over);
  }

  /* ---------------------------------------------------------------- *
   * Read form -> state                                               *
   * ---------------------------------------------------------------- */
  function syncFromInputs() {
    state.authorName = els.authorName.value;
    state.authorUrl = els.authorUrl.value;
    state.authorIcon = els.authorIcon.value;
    state.title = els.title.value;
    state.titleUrl = els.titleUrl.value;
    state.description = els.description.value;
    state.thumbnail = els.thumbnail.value;
    state.image = els.image.value;
    state.footerText = els.footerText.value;
    state.footerIcon = els.footerIcon.value;
    state.timestamp = els.timestamp.checked;
  }

  /* ---------------------------------------------------------------- *
   * Write state -> form                                              *
   * ---------------------------------------------------------------- */
  function syncToInputs() {
    els.authorName.value = state.authorName || '';
    els.authorUrl.value = state.authorUrl || '';
    els.authorIcon.value = state.authorIcon || '';
    els.title.value = state.title || '';
    els.titleUrl.value = state.titleUrl || '';
    els.description.value = state.description || '';
    var hex = normalizeHex(state.color) || DEFAULT_COLOR;
    state.color = hex;
    els.colorPicker.value = hex.toLowerCase();
    els.colorHex.value = hex;
    els.thumbnail.value = state.thumbnail || '';
    els.image.value = state.image || '';
    els.footerText.value = state.footerText || '';
    els.footerIcon.value = state.footerIcon || '';
    els.timestamp.checked = !!state.timestamp;
    renderFields();
  }

  /* ---------------------------------------------------------------- *
   * Image helper for preview (lazy-fails gracefully)                 *
   * ---------------------------------------------------------------- */
  function imgNode(url, cls) {
    var img = WUS.el('img', { class: cls, alt: '', loading: 'lazy' });
    img.addEventListener('error', function () { img.classList.add('img-broken'); });
    img.src = url;
    return img;
  }

  /* ---------------------------------------------------------------- *
   * Render the live preview                                          *
   * ---------------------------------------------------------------- */
  function renderPreview() {
    var md = window.DCMD;
    var hasAnything = !!(state.authorName || state.title || state.description ||
      state.fields.length || state.thumbnail || state.image || state.footerText || state.timestamp);

    els.dcEmpty.hidden = hasAnything;
    els.embed.style.display = hasAnything ? '' : 'none';

    // accent bar color
    var hex = normalizeHex(state.color) || DEFAULT_COLOR;
    els.embed.style.setProperty('--accent', hex);

    // Author
    if (state.authorName || state.authorIcon) {
      els.pvAuthor.hidden = false;
      els.pvAuthor.innerHTML = '';
      if (state.authorIcon) els.pvAuthor.appendChild(imgNode(state.authorIcon, 'dc-author-icon'));
      var aname = WUS.escapeHtml(state.authorName || '');
      var aurl = md.safeUrl(state.authorUrl);
      var nameEl;
      if (aurl && state.authorName) {
        nameEl = WUS.el('a', { class: 'dc-author-name', href: aurl, target: '_blank', rel: 'noopener noreferrer', html: aname });
      } else {
        nameEl = WUS.el('span', { class: 'dc-author-name', html: aname });
      }
      els.pvAuthor.appendChild(nameEl);
    } else {
      els.pvAuthor.hidden = true;
    }

    // Title (markdown is NOT rendered in Discord titles except as link)
    if (state.title) {
      els.pvTitle.hidden = false;
      var titleHtml = md.render(state.title);
      var turl = md.safeUrl(state.titleUrl);
      if (turl) {
        els.pvTitle.innerHTML = '<a href="' + WUS.escapeHtml(turl) + '" target="_blank" rel="noopener noreferrer">' + titleHtml + '</a>';
      } else {
        els.pvTitle.innerHTML = titleHtml;
      }
    } else {
      els.pvTitle.hidden = true;
    }

    // Description
    if (state.description) {
      els.pvDesc.hidden = false;
      els.pvDesc.innerHTML = md.render(state.description);
    } else {
      els.pvDesc.hidden = true;
    }

    // Fields — group inline fields (max 3 per row)
    els.pvFields.innerHTML = '';
    if (state.fields.length) {
      var i = 0;
      while (i < state.fields.length) {
        var f = state.fields[i];
        if (f.inline) {
          // collect consecutive inline fields (cap row at 3)
          var group = [];
          while (i < state.fields.length && state.fields[i].inline && group.length < 3) {
            group.push(state.fields[i]); i++;
          }
          var rowEl = WUS.el('div', { class: 'dc-field-row' });
          group.forEach(function (gf) { rowEl.appendChild(fieldNode(gf, true)); });
          els.pvFields.appendChild(rowEl);
        } else {
          els.pvFields.appendChild(fieldNode(f, false));
          i++;
        }
      }
    }

    // Thumbnail
    if (state.thumbnail) {
      els.pvThumb.hidden = false;
      els.pvThumb.innerHTML = '';
      els.pvThumb.appendChild(imgNode(state.thumbnail, 'dc-thumb-img'));
    } else {
      els.pvThumb.hidden = true;
    }

    // Image
    if (state.image) {
      els.pvImage.hidden = false;
      els.pvImage.innerHTML = '';
      els.pvImage.appendChild(imgNode(state.image, 'dc-image-img'));
    } else {
      els.pvImage.hidden = true;
    }

    // Footer
    if (state.footerText || state.timestamp) {
      els.pvFooter.hidden = false;
      els.pvFooter.innerHTML = '';
      if (state.footerIcon) els.pvFooter.appendChild(imgNode(state.footerIcon, 'dc-footer-icon'));
      var parts = [];
      if (state.footerText) parts.push(WUS.escapeHtml(state.footerText));
      if (state.timestamp) parts.push(WUS.escapeHtml(WUS.formatDate(Date.now())));
      var sep = (state.footerText && state.timestamp) ? ' • ' : '';
      els.pvFooter.appendChild(WUS.el('span', { class: 'dc-footer-text', html: parts.join(sep) }));
    } else {
      els.pvFooter.hidden = true;
    }
  }

  function fieldNode(f, inline) {
    var node = WUS.el('div', { class: 'dc-field' + (inline ? ' is-inline' : '') });
    if (f.name) node.appendChild(WUS.el('div', { class: 'dc-field-name', html: window.DCMD.render(f.name) }));
    if (f.value) node.appendChild(WUS.el('div', { class: 'dc-field-value', html: window.DCMD.render(f.value) }));
    return node;
  }

  /* ---------------------------------------------------------------- *
   * Build embed object + JSON                                        *
   * ---------------------------------------------------------------- */
  function buildEmbed() {
    var e = {};
    if (state.title) e.title = state.title;
    if (state.titleUrl) e.url = state.titleUrl;
    if (state.description) e.description = state.description;
    e.color = hexToInt(state.color);

    if (state.authorName || state.authorUrl || state.authorIcon) {
      e.author = {};
      if (state.authorName) e.author.name = state.authorName;
      if (state.authorUrl) e.author.url = state.authorUrl;
      if (state.authorIcon) e.author.icon_url = state.authorIcon;
    }

    var fields = state.fields
      .filter(function (f) { return f.name || f.value; })
      .map(function (f) {
        var o = { name: f.name || '​', value: f.value || '​' };
        if (f.inline) o.inline = true;
        return o;
      });
    if (fields.length) e.fields = fields;

    if (state.thumbnail) e.thumbnail = { url: state.thumbnail };
    if (state.image) e.image = { url: state.image };

    if (state.footerText || state.footerIcon) {
      e.footer = {};
      if (state.footerText) e.footer.text = state.footerText;
      if (state.footerIcon) e.footer.icon_url = state.footerIcon;
    }
    if (state.timestamp) e.timestamp = new Date().toISOString();
    return e;
  }

  function buildPayload() {
    var embed = buildEmbed();
    return jsonFormat === 'webhook' ? { embeds: [embed] } : embed;
  }

  function renderJson() {
    try {
      els.jsonOut.textContent = JSON.stringify(buildPayload(), null, 2);
    } catch (err) {
      els.jsonOut.textContent = '{}';
    }
  }

  /* ---------------------------------------------------------------- *
   * Limits / badges                                                  *
   * ---------------------------------------------------------------- */
  function updateLimits() {
    updateLim('authorName', (state.authorName || '').length, LIMITS.authorName);
    updateLim('title', (state.title || '').length, LIMITS.title);
    updateLim('description', (state.description || '').length, LIMITS.description);
    updateLim('footerText', (state.footerText || '').length, LIMITS.footerText);

    var total = totalChars();
    els.totalBadge.textContent = total + ' / ' + LIMITS.total;
    els.totalBadge.classList.remove('badge--warning', 'badge--danger', 'badge--success');
    if (total > LIMITS.total) els.totalBadge.classList.add('badge--danger');
    else if (total > LIMITS.total * 0.85) els.totalBadge.classList.add('badge--warning');
    else els.totalBadge.classList.add('badge--success');
  }

  /* ---------------------------------------------------------------- *
   * Central commit: render everything + autosave (debounced)         *
   * ---------------------------------------------------------------- */
  var save = WUS.debounce(function () { WUS.store.set(STORE_KEY, state); }, 250);
  function commit() {
    renderPreview();
    renderJson();
    updateLimits();
    save();
  }

  /* ---------------------------------------------------------------- *
   * Import                                                           *
   * ---------------------------------------------------------------- */
  function pickColorFromImport(v) {
    if (typeof v === 'number' && isFinite(v)) return intToHex(v);
    if (typeof v === 'string') return normalizeHex(v) || DEFAULT_COLOR;
    return DEFAULT_COLOR;
  }

  function applyImported(embed) {
    var s = defaultState();
    s.title = embed.title || '';
    s.titleUrl = embed.url || '';
    s.description = embed.description || '';
    s.color = (embed.color != null) ? pickColorFromImport(embed.color) : DEFAULT_COLOR;

    if (embed.author && typeof embed.author === 'object') {
      s.authorName = embed.author.name || '';
      s.authorUrl = embed.author.url || '';
      s.authorIcon = embed.author.icon_url || embed.author.iconURL || '';
    }
    if (Array.isArray(embed.fields)) {
      s.fields = embed.fields.slice(0, 25).map(function (f) {
        return {
          name: (f && f.name) || '',
          value: (f && f.value) || '',
          inline: !!(f && f.inline)
        };
      });
    }
    if (embed.thumbnail) s.thumbnail = (typeof embed.thumbnail === 'string') ? embed.thumbnail : (embed.thumbnail.url || '');
    if (embed.image) s.image = (typeof embed.image === 'string') ? embed.image : (embed.image.url || '');
    if (embed.footer && typeof embed.footer === 'object') {
      s.footerText = embed.footer.text || '';
      s.footerIcon = embed.footer.icon_url || embed.footer.iconURL || '';
    }
    s.timestamp = !!embed.timestamp;

    state = s;
    syncToInputs();
    commit();
  }

  function doImport(raw) {
    var text = String(raw || '').trim();
    if (!text) { WUS.toast('Nothing to import', 'error'); return false; }
    var data;
    try {
      data = JSON.parse(text);
    } catch (err) {
      WUS.toast('Invalid JSON: ' + (err.message || 'could not parse'), 'error');
      return false;
    }
    try {
      var embed = null;
      if (data && Array.isArray(data.embeds) && data.embeds.length) {
        embed = data.embeds[0];
      } else if (Array.isArray(data) && data.length) {
        embed = data[0];
      } else if (data && typeof data === 'object') {
        embed = data;
      }
      if (!embed || typeof embed !== 'object') {
        WUS.toast('No embed object found in JSON', 'error');
        return false;
      }
      applyImported(embed);
      WUS.toast('Embed imported');
      closeModal(els.importModal);
      return true;
    } catch (err) {
      WUS.toast('Import failed: ' + (err.message || 'unexpected structure'), 'error');
      return false;
    }
  }

  /* ---------------------------------------------------------------- *
   * Modals                                                           *
   * ---------------------------------------------------------------- */
  function openModal(m) {
    m.hidden = false;
    var focusable = m.querySelector('textarea, input, button');
    if (focusable) setTimeout(function () { focusable.focus(); }, 30);
  }
  function closeModal(m) { m.hidden = true; }
  function anyModalOpen() {
    return !els.importModal.hidden || !els.helpModal.hidden;
  }

  /* ---------------------------------------------------------------- *
   * Export actions                                                   *
   * ---------------------------------------------------------------- */
  function copyJson() {
    return WUS.copy(els.jsonOut.textContent, 'JSON copied to clipboard');
  }
  function downloadJson() {
    var name = jsonFormat === 'webhook' ? 'discord-webhook.json' : 'discord-embed.json';
    WUS.download(name, els.jsonOut.textContent, 'application/json;charset=utf-8');
    WUS.toast('Downloaded ' + name);
  }

  /* ---------------------------------------------------------------- *
   * Reset                                                            *
   * ---------------------------------------------------------------- */
  function resetAll() {
    if (!window.confirm('Reset the embed to defaults? This clears all current content.')) return;
    state = defaultState();
    syncToInputs();
    commit();
    WUS.toast('Embed reset');
  }

  /* ---------------------------------------------------------------- *
   * Wire up inputs                                                   *
   * ---------------------------------------------------------------- */
  function wireInputs() {
    var textInputs = [
      'authorName', 'authorUrl', 'authorIcon', 'title', 'titleUrl', 'description',
      'thumbnail', 'image', 'footerText', 'footerIcon'
    ];
    textInputs.forEach(function (key) {
      els[key].addEventListener('input', function () { syncFromInputs(); commit(); });
    });
    els.timestamp.addEventListener('change', function () { syncFromInputs(); commit(); });

    // Color picker <-> hex sync
    els.colorPicker.addEventListener('input', function () {
      var hex = normalizeHex(els.colorPicker.value) || DEFAULT_COLOR;
      state.color = hex;
      els.colorHex.value = hex;
      commit();
    });
    els.colorHex.addEventListener('input', function () {
      var hex = normalizeHex(els.colorHex.value);
      if (hex) {
        state.color = hex;
        els.colorPicker.value = hex.toLowerCase();
        commit();
      }
    });
    els.colorHex.addEventListener('blur', function () {
      els.colorHex.value = normalizeHex(state.color) || DEFAULT_COLOR;
    });

    // Swatches
    PRESETS.forEach(function (hex) {
      var sw = WUS.el('button', {
        type: 'button', class: 'swatch', title: hex, 'aria-label': 'Use color ' + hex
      });
      sw.style.background = hex;
      sw.addEventListener('click', function () {
        state.color = hex;
        els.colorPicker.value = hex.toLowerCase();
        els.colorHex.value = hex;
        commit();
      });
      els.swatches.appendChild(sw);
    });

    // Add field
    els.addFieldBtn.addEventListener('click', function () {
      if (state.fields.length >= LIMITS.fields) {
        WUS.toast('Discord allows at most 25 fields', 'error');
        return;
      }
      state.fields.push({ name: '', value: '', inline: false });
      renderFields();
      commit();
      // focus the new field's name input
      var rows = $$('.field-row', els.fieldList);
      var last = rows[rows.length - 1];
      if (last) { var inp = last.querySelector('input[type=text]'); if (inp) inp.focus(); }
    });

    // JSON format toggle
    function setFormat(fmt) {
      jsonFormat = fmt;
      var isWebhook = fmt === 'webhook';
      els.fmtWebhook.classList.toggle('is-active', isWebhook);
      els.fmtBare.classList.toggle('is-active', !isWebhook);
      els.fmtWebhook.setAttribute('aria-selected', String(isWebhook));
      els.fmtBare.setAttribute('aria-selected', String(!isWebhook));
      renderJson();
    }
    els.fmtWebhook.addEventListener('click', function () { setFormat('webhook'); });
    els.fmtBare.addEventListener('click', function () { setFormat('bare'); });

    // Export buttons
    els.copyJsonBtn.addEventListener('click', copyJson);
    els.downloadJsonBtn.addEventListener('click', downloadJson);

    // Import
    els.importBtn.addEventListener('click', function () { openModal(els.importModal); });
    els.doImportBtn.addEventListener('click', function () { doImport(els.importText.value); });
    els.importFile.addEventListener('change', function () {
      var file = els.importFile.files && els.importFile.files[0];
      if (!file) return;
      WUS.readFile(file).then(function (txt) {
        els.importText.value = txt;
        doImport(txt);
      }).catch(function () { WUS.toast('Could not read file', 'error'); });
      els.importFile.value = '';
    });

    // Reset
    els.resetBtn.addEventListener('click', resetAll);

    // Modal close handlers (buttons + backdrop click)
    $$('[data-close-import]').forEach(function (b) {
      b.addEventListener('click', function () { closeModal(els.importModal); });
    });
    $$('[data-close-help]').forEach(function (b) {
      b.addEventListener('click', function () { closeModal(els.helpModal); });
    });
    els.importModal.addEventListener('mousedown', function (e) {
      if (e.target === els.importModal) closeModal(els.importModal);
    });
    els.helpModal.addEventListener('mousedown', function (e) {
      if (e.target === els.helpModal) closeModal(els.helpModal);
    });

    // Shortcut help button(s)
    $$('[data-shortcut-help]').forEach(function (b) {
      b.addEventListener('click', function () { openModal(els.helpModal); });
    });

    // ESC closes any open modal
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && anyModalOpen()) {
        closeModal(els.importModal);
        closeModal(els.helpModal);
      }
    });
  }

  /* ---------------------------------------------------------------- *
   * Keyboard shortcuts                                               *
   * ---------------------------------------------------------------- */
  function wireShortcuts() {
    WUS.registerShortcut('mod+e', function () { copyJson(); }, 'Copy embed JSON');
    WUS.registerShortcut('mod+enter', function () {
      commit();
      els.surface.scrollIntoView({ behavior: 'smooth', block: 'center' });
      els.surface.classList.remove('pulse');
      // reflow to restart the animation
      void els.surface.offsetWidth;
      els.surface.classList.add('pulse');
    }, 'Refresh & scroll to preview');
    WUS.registerShortcut('mod+i', function () { openModal(els.importModal); }, 'Open JSON import');
    WUS.registerShortcut('?', function () { openModal(els.helpModal); }, 'Show shortcuts');
  }

  /* ---------------------------------------------------------------- *
   * Init                                                             *
   * ---------------------------------------------------------------- */
  function init() {
    // Restore saved state
    var saved = WUS.store.get(STORE_KEY, null);
    if (saved && typeof saved === 'object') {
      state = Object.assign(defaultState(), saved);
      if (!Array.isArray(state.fields)) state.fields = [];
      state.fields = state.fields.map(function (f) {
        return { name: (f && f.name) || '', value: (f && f.value) || '', inline: !!(f && f.inline) };
      });
      state.color = normalizeHex(state.color) || DEFAULT_COLOR;
    }

    wireInputs();
    wireShortcuts();
    syncToInputs();
    commit();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
