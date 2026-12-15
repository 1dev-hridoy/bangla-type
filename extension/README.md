# Bangla Type extension

Manifest V3 Chrome extension. No build step - load this folder unpacked from
`chrome://extensions` with Developer mode on.

- `core.js` - Avro, Bijoy and Banglish converters (shared with the typing test)
- `content.js` - typing engine injected into every frame
- `popup.html` / `popup.js` - shadcn-style mode picker
- `background.js` - keyboard command (`Ctrl+Shift+B`) and mode storage
