var MODES = ['off', 'avro', 'bijoy', 'banglish'];
var BADGE = { off: '', avro: 'A', bijoy: 'B', banglish: 'Bn' };

function paint(mode) {
  chrome.action.setBadgeText({ text: BADGE[mode] || '' });
  chrome.action.setBadgeBackgroundColor({ color: '#0f6b39' });
}
chrome.runtime.onInstalled.addListener(function () {
  chrome.storage.local.get({ btMode: null }, function (r) {
    if (!r.btMode) chrome.storage.local.set({ btMode: 'avro' });
    paint(r.btMode || 'avro');
  });
});
chrome.storage.onChanged.addListener(function (changes) {
  if (changes.btMode) paint(changes.btMode.newValue || 'off');
});
chrome.commands.onCommand.addListener(function (command) {
  if (command !== 'toggle-mode') return;
  chrome.storage.local.get({ btMode: 'avro' }, function (r) {
    var i = MODES.indexOf(r.btMode);
    chrome.storage.local.set({ btMode: MODES[(i + 1) % MODES.length] });
  });
});
