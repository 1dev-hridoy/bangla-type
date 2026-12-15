(function () {
  'use strict';
  if (window.__banglaTypeLoaded) return;
  window.__banglaTypeLoaded = true;

  var BT = window.BanglaType;
  var MODES = ['off', 'avro', 'bijoy', 'banglish'];
  var LABELS = { off: 'Off', avro: 'অ Avro', bijoy: 'ব Bijoy', banglish: 'Banglish → বাংলা' };
  var mode = 'avro';
  var buffer = null; var bijoy = new BT.BijoyEngine();
  var focusedEditable = null;

  var badge = document.createElement('div');
  badge.textContent = LABELS[mode];
  badge.title = 'Bangla Type - click to switch mode (Ctrl+.)';
  badge.style.cssText = [
    'position:fixed', 'right:14px', 'bottom:14px', 'z-index:2147483647',
    'background:#0f6b39', 'color:#fff', 'font:600 12px/1 system-ui,sans-serif',
    'padding:8px 12px', 'border-radius:999px', 'box-shadow:0 4px 16px rgba(0,0,0,.25)',
    'cursor:pointer', 'user-select:none', 'display:none', 'letter-spacing:.02em'
  ].join(';');
  function mountBadge() {
    var host = document.body || document.documentElement;
    if (host && !badge.isConnected) host.appendChild(badge);
  }
  function refreshBadge() {
    mountBadge();
    badge.textContent = LABELS[mode];
    badge.style.display = (mode !== 'off' && focusedEditable) ? 'block' : 'none';
    badge.style.background = mode === 'banglish' ? '#b45309' : mode === 'bijoy' ? '#1d4ed8' : '#0f6b39';
  }
  badge.addEventListener('mousedown', function (e) { e.preventDefault(); e.stopPropagation(); cycleMode(); }, true);

  function setMode(next, save) {
    mode = next; buffer = null; bijoy.reset(); refreshBadge();
    if (save && typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.local.set({ btMode: mode });
    }
  }
  function cycleMode() {
    var i = MODES.indexOf(mode);
    setMode(MODES[(i + 1) % MODES.length], true);
    if (mode === 'off') {
      mountBadge(); badge.textContent = 'Bangla Type: Off';
      badge.style.display = 'block'; badge.style.background = '#444';
      setTimeout(refreshBadge, 900);
    }
  }
  if (typeof chrome !== 'undefined' && chrome.storage) {
    chrome.storage.local.get({ btMode: 'avro' }, function (r) { setMode(r.btMode || 'avro', false); });
    chrome.storage.onChanged.addListener(function (changes) {
      if (changes.btMode) setMode(changes.btMode.newValue || 'off', false);
    });
  }

  function realTarget(e) {
    if (e.composedPath) {
      var path = e.composedPath();
      if (path && path.length) return path[0];
    }
    return e.target;
  }
  function editableOf(node) {
    var el = node;
    while (el && el !== document && el.nodeType === 1) {
      var tag = (el.tagName || '').toLowerCase();
      if (tag === 'textarea') return el;
      if (tag === 'input') {
        var type = (el.type || 'text').toLowerCase();
        if (['text', 'search', 'url', 'email', 'tel', ''].indexOf(type) >= 0) return el;
        return null; }
      if (el.isContentEditable || el.getAttribute && el.getAttribute('contenteditable') === 'true' ||
          (el.getAttribute && el.getAttribute('role') === 'textbox')) {
        var root = el;
        while (root.parentElement && root.parentElement.isContentEditable) root = root.parentElement;
        return root;
      }
      el = el.parentElement || (el.getRootNode && el.getRootNode().host) || null;
    }
    return null;
  }

  function setNativeValue(el, value) {
    var proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    var desc = Object.getOwnPropertyDescriptor(proto, 'value');
    if (desc && desc.set) desc.set.call(el, value); else el.value = value;
  }
  function insertText(el, text, replacePrev) {
    replacePrev = replacePrev || 0;
    if (el.isContentEditable || (el.getAttribute && el.getAttribute('role') === 'textbox')) {
      var sel = window.getSelection();
      if (!sel.rangeCount) { el.focus(); sel = window.getSelection(); }
      if (!sel.rangeCount) return;
      for (var i = 0; i < replacePrev; i++) sel.modify('extend', 'backward', 'character');
      if (!document.execCommand('insertText', false, text)) {
        var range = sel.getRangeAt(0);
        range.deleteContents();
        var node = document.createTextNode(text);
        range.insertNode(node);
        range.setStartAfter(node); range.collapse(true);
        sel.removeAllRanges(); sel.addRange(range);
        el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
      }
      return;
    }
    var start = el.selectionStart, end = el.selectionEnd;
    if (start === null || start === undefined) { start = end = el.value.length; }
    var from = Math.max(0, start - replacePrev);
    var newValue = el.value.slice(0, from) + text + el.value.slice(end);
    setNativeValue(el, newValue);
    var caret = from + text.length;
    try { el.setSelectionRange(caret, caret); } catch (err) { }
    el.dispatchEvent(new InputEvent('input', {
      bubbles: true, composed: true,
      inputType: replacePrev ? 'insertReplacementText' : 'insertText', data: text
    }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function replaceBuffer(el, converted) {
    var prev = buffer ? buffer.inserted.length : 0;
    insertText(el, converted, prev);
    if (buffer) buffer.inserted = converted;
  }
  function commitBuffer(el) {
    if (!buffer) return;
    if (mode === 'banglish' && buffer.raw) replaceBuffer(el, BT.banglishWord(buffer.raw));
    buffer = null;
  }

  document.addEventListener('focusin', function (e) {
    focusedEditable = editableOf(realTarget(e));
    buffer = null; bijoy.reset(); refreshBadge();
  }, true);
  document.addEventListener('focusout', function () {
    setTimeout(function () {
      if (!editableOf(document.activeElement)) { focusedEditable = null; refreshBadge(); }
    }, 0);
  }, true);
  document.addEventListener('mousedown', function (e) {
    if (e.target !== badge) { buffer = null; bijoy.reset(); }
  }, true);

  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey && e.key === '.') { e.preventDefault(); e.stopPropagation(); cycleMode(); return; }
    if (mode === 'off' || e.isComposing) return;
    if (e.ctrlKey || e.metaKey || e.altKey) { buffer = null; bijoy.reset(); return; }
    var el = editableOf(realTarget(e));
    if (!el) return;
    focusedEditable = el;
    var key = e.key;

    function handled() { e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); }

    if (key === 'Escape') { buffer = null; bijoy.reset(); return; }
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown', 'Tab'].indexOf(key) >= 0) {
      commitBuffer(el); bijoy.reset(); return;
    }
    if (key === 'Enter') {
      commitBuffer(el);
      var f = bijoy.flush(); if (f) insertText(el, f, 0);
      return;
    }
    if (key === 'Backspace') {
      if (mode === 'bijoy' && bijoy.hasPending()) { handled(); bijoy.reset(); return; }
      if (buffer && buffer.raw) {
        handled();
        buffer.raw = buffer.raw.slice(0, -1);
        replaceBuffer(el, mode === 'avro' ? BT.avroConvert(buffer.raw) : buffer.raw);
        if (!buffer.raw) buffer = null;
      }
      return;
    }
    if (key.length !== 1) return;

    if (mode === 'avro') {
      if (!/[A-Za-z0-9'`^:.$,]/.test(key)) { commitBuffer(el); return; }
      handled();
      if (!buffer || buffer.el !== el) buffer = { el: el, raw: '', inserted: '' };
      buffer.raw += key;
      replaceBuffer(el, BT.avroConvert(buffer.raw));
      return;
    }
    if (mode === 'banglish') {
      if (/[A-Za-z']/.test(key)) {
        handled();
        if (!buffer || buffer.el !== el) buffer = { el: el, raw: '', inserted: '' };
        buffer.raw += key;
        replaceBuffer(el, buffer.raw); return;
      }
      commitBuffer(el); return;
    }
    if (mode === 'bijoy') {
      if (/[A-Za-z0-9\\|&$]/.test(key)) {
        handled();
        var r = bijoy.feed2(key);
        insertText(el, r.insert, r.replacePrev);
        return;
      }
      var flushed = bijoy.flush();
      if (flushed) insertText(el, flushed, 0);
    }
  }, true);
})();
