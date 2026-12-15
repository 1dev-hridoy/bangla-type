(function () {
  'use strict';
  var BT = window.BanglaType;
  var mode = 'avro';
  var buttons = document.querySelectorAll('.mode');
  var test = document.getElementById('test');
  var buffer = null;
  var bijoy = new BT.BijoyEngine();

  function paint() {
    buttons.forEach(function (b) { b.classList.toggle('active', b.dataset.mode === mode); });
    test.placeholder =
      mode === 'avro' ? 'ami banglay likhi…' :
      mode === 'bijoy' ? 'Bijoy keys: hfQVf = বাংলা' :
      mode === 'banglish' ? 'ami valo achi, tumi kemon acho…' : 'English typing is on';
  }
  function setMode(next, save) {
    mode = next; buffer = null; bijoy.reset(); paint();
    if (save) chrome.storage.local.set({ btMode: mode });
  }
  buttons.forEach(function (b) {
    b.addEventListener('click', function () { setMode(b.dataset.mode, true); test.focus(); });
  });
  chrome.storage.local.get({ btMode: 'avro' }, function (r) { setMode(r.btMode || 'avro', false); });

  function insert(text, replacePrev) {
    var start = test.selectionStart;
    test.setRangeText(text, Math.max(0, start - (replacePrev || 0)), test.selectionEnd, 'end');
  }
  function replaceBuffer(converted) {
    insert(converted, buffer ? buffer.inserted.length : 0);
    if (buffer) buffer.inserted = converted;
  }
  function commit() {
    if (buffer && mode === 'banglish' && buffer.raw) replaceBuffer(BT.banglishWord(buffer.raw));
    buffer = null;
  }

  test.addEventListener('keydown', function (e) {
    if (mode === 'off' || e.ctrlKey || e.metaKey || e.altKey) return;
    var key = e.key;
    if (key === 'Backspace' && buffer && buffer.raw) {
      e.preventDefault();
      buffer.raw = buffer.raw.slice(0, -1);
      replaceBuffer(mode === 'avro' ? BT.avroConvert(buffer.raw) : buffer.raw);
      if (!buffer.raw) buffer = null;
      return;
    }
    if (key.length !== 1) { commit(); return; }
    if (mode === 'avro' && /[A-Za-z0-9'`^:.$,]/.test(key)) {
      e.preventDefault();
      if (!buffer) buffer = { raw: '', inserted: '' };
      buffer.raw += key;
      replaceBuffer(BT.avroConvert(buffer.raw));
    } else if (mode === 'banglish' && /[A-Za-z']/.test(key)) {
      e.preventDefault();
      if (!buffer) buffer = { raw: '', inserted: '' };
      buffer.raw += key;
      replaceBuffer(buffer.raw);
    } else if (mode === 'bijoy' && /[A-Za-z0-9\\|&$]/.test(key)) {
      e.preventDefault();
      var r = bijoy.feed2(key);
      insert(r.insert, r.replacePrev);
    } else {
      commit();
      var f = bijoy.flush();
      if (f) insert(f, 0);
    }
  });
  paint();
})();

document.addEventListener('keydown', e => {
  if (e.target && e.target.id === 'test') return;
  const map = { '1': 'avro', '2': 'bijoy', '3': 'banglish', '0': 'off' };
  if (map[e.key]) setMode(map[e.key]);
});
