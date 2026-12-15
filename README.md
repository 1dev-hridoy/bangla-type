# BanglaType

Type Bangla anywhere. A Chrome extension with three typing modes, plus a
React typing-speed test for practising Avro and Bijoy on a regular keyboard.

## Extension

Three modes, switchable from the popup or with `Ctrl + .` in any field:

| Mode | How it works | Example |
| --- | --- | --- |
| Avro Phonetic | Type by sound, converts live | `ami bondhu` → আমি বন্ধু |
| Bijoy Layout | Fixed Bijoy key positions, Unicode output | `hfQVf` → বাংলা |
| Banglish → বাংলা | Regular Banglish, converts on space | `ami valo achi` → আমি ভালো আছি |

Works in any input field on any site: normal inputs, textareas, rich editors
(Facebook, Gmail, WhatsApp Web), iframes and shadow DOM. Password and number
fields are never touched. No network requests, no tracking - the only
permission used is `storage` for remembering your mode.

### Install from a release

1. Download `bangla-type-extension.zip` from the
   [latest release](../../releases/latest) and unzip it somewhere permanent.
2. Open `chrome://extensions`, turn on **Developer mode**.
3. Click **Load unpacked** and select the unzipped folder.
4. Pin the ব icon. Press `Ctrl + .` in any field to cycle modes.

To update, replace the folder contents, click reload (↻) on the extension
card, and refresh open tabs.

### Install from source

Load the [`extension/`](extension) folder as an unpacked extension, same as
above. There is no build step.

## Typing test

A LiveChat-style speed test with shadcn components: Avro/Bijoy switchable,
on-screen keyboard, mechanical key sound, word / sentence / conjunct /
number / custom-text practice, live typed-letter feedback with animated line
scrolling, and WPM / CPM / accuracy results. It is a single self-contained
page, no build step: open `typing-test/index.html` in a browser.

Live version: https://1dev-hridoy.github.io/bangla-type/
(deployed automatically to GitHub Pages on every push to `main`)

## Layout of this repo

```
extension/     Chrome extension (Manifest V3, no build step)
typing-test/   Typing test web page (single file, no build step)
```

Both share the same converter core (`core.js`): the Avro phonetic engine,
the Bijoy fixed-layout engine, and the Banglish dictionary converter.

## License

MIT - see [LICENSE](LICENSE).
