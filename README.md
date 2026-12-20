# Grocery Sorter for Standard Notes

A bottom-toolbar plugin for Standard Notes (desktop, web and iPhone) that makes a **sorted copy** of a grocery list, grouped by store department, in **English and Swedish**. You choose the category order, can keep a different order per store, and can add categories of your own. It reads the note you are looking at and **never edits it**.

## Using it

The plugin appears as a thin **Grocery Sorter** strip under the note editor, not in the note-type menu. It stays collapsed and reads nothing until you press **Open**.

- **Make sorted copy** prepares the result. Then:
  - **Copy list** and paste into a new note. A Super note gets real checkboxes, checked ones stay checked. A plain-text note gets Markdown (`- [ ]`, `- [x]`).
  - **Download .md** and use the Account menu → **Import**. The file name, "Sorted <note name> <date time>", becomes the note title.
  - **Copy title** copies the same title for a note you create yourself. In Swedish the prefix is "Sorterad".
- **Store order**: pick which store's category order to use (shown once you have two or more).
- **Open automatically on this note**: tick it on your grocery note and the panel opens by itself there, and only there.
- **Drag the bar at the top of the panel** to resize it. Arrow keys work too, and Home, Escape or a double-click returns to the automatic size.

### What counts as an item

- **Super notes**: every checklist item (with its checked state), every bullet or numbered item, and every paragraph. A line break made with Shift+Enter separates items too.
- **Text and Markdown notes**: every line, with or without `- [ ]`, `- [x]`, `☐`, `☑`, `*`, `•` or `1.`.
- All indentation is removed: nested items become ordinary items and are sorted on their own.
- Headings, blank lines and a first line that just repeats the note title are skipped.
- Optional: **split items at commas and semicolons** ("milk, eggs; bread" becomes three items). `1,5 l` and anything in brackets are left alone.

### Categories and items

Open **Categories** to:

- manage **store orders**: New (starts as a copy of the order in use), Rename, Delete,
- drag the handle (or use the arrows) to set the order of the store order in use,
- **add your own category**. It's shared by every store order and appears in bold. Use the pencil to rename or delete it,
- choose language (Automatic / English / Svenska), headings, A–Z within a category, comma splitting and the panel size to remember.

Open **Items** to put any item in any category, your own included, or to **Skip** it (leave it out of the copy). "Automatic" goes back to the built-in word list. Choices apply to every note.

### Saving

Changes are kept in the panel until you press **Save** in the bar that appears, or **Discard**. Save before switching notes, or the changes are lost. They are saved to your Standard Notes account, so they follow you to every device.

Why a Save button: in Standard Notes' current code, every time a plugin saves its settings, Standard Notes reloads its toolbar, and an open toolbar panel disappears until you switch notes. Saving on every click made the panel vanish mid-edit. Now it only happens once, when you are done.

### What Standard Notes does and doesn't allow

- Plugins can't create notes. Creating a note needs a permission Standard Notes only grants its own legacy plugins, so this plugin prepares the copy and you paste or import it.
- A toolbar plugin is loaded on every note, and clicking its name in Standard Notes' toolbar bar doesn't turn it off for that note. That's why this plugin starts collapsed and has its own per-note auto-open. To turn it off everywhere, disable it in Preferences → Plugins.
- Plugins get no browser storage of their own, so settings live in the plugin's preferences in your account.

## Install (GitHub Pages)

1. Put this repository on GitHub as a public repository called `grocery-sorter`.
2. In `docs/ext.json`, replace `YOURNAME` with your GitHub username (3 places). If you're updating, keep the identifier you already use, so your settings carry over.
3. Settings → Pages → Source "Deploy from a branch", branch `main`, folder **`/docs`**. After a minute or two the plugin is live at `https://YOURNAME.github.io/grocery-sorter/`.
4. Check that `https://YOURNAME.github.io/grocery-sorter/ext.json` shows JSON in a browser, and that `.../index.html?demo` shows a working demo.
5. In Standard Notes: Preferences → Plugins → paste the `ext.json` link into **Install Custom Plugin**. (Already installed? Nothing to do: the address is the same.)
6. The first time you open the panel, Standard Notes asks whether the plugin may interact with your working note. That is read access to the note you are viewing.

## Project layout

```
docs/                      the plugin, published by GitHub Pages
  index.html               markup only
  ext.json                 the plugin manifest Standard Notes installs from
  css/styles.css           styles (colors follow your Standard Notes theme)
  js/words.js              the word list: edit this to teach it new words
  js/classify.js           tokenizer and word matching
  js/notes.js              reads Super and text notes into items
  js/sorter.js             groups items in category order
  js/output.js             the sorted copy: Markdown, Super-compatible HTML, titles, file names
  js/settings.js           settings model: categories, store orders, item choices, auto-open
  js/i18n.js               English and Swedish interface text
  js/clipboard.js          copy and download
  js/ui/*.js               panel layout and resizing, main panel, Categories, Items
  js/app.js                wiring and the connection to Standard Notes
  js/vendor/               the official @standardnotes/component-relay library (unmodified)
tests/                     Node tests and real-browser tests (not published)
tools/                     fixture generator and the vendor/version tool
```

## Customising the word list

Edit `docs/js/words.js`. Each category has one comma-separated string per language:

| Syntax | Meaning |
|---|---|
| `word` | the word, its plurals, compounds ending in it (*havremjölk* → *mjölk*) and words starting with it |
| `=word` | exact word or plain plural only |
| `^word` | short stem that may also start a compound (*laxfilé* → *lax*) |
| `!word` | strong hint that outranks other matches (*frozen*, *fryst*) |
| `two words` | phrase, matched as whole words |

After editing, raise `version` in `docs/ext.json` and run `npm run vendor`. That stamps the new version on every file reference in `index.html`, so Standard Notes fetches the changed files instead of cached ones. Then commit and push.

## Development

```
npm install
npm test                                        # Node: word list, parsing, sorting, settings, Super import, UI in jsdom
CHROME_PATH=/path/to/chrome npm run test:browser   # real browser: resizing, touch, copy/paste, download, drag-and-drop
npm run fixtures                                # rebuild tests/fixtures from Lexical 0.49 (the version Super uses)
npm run vendor                                  # refresh the vendored relay and the ?v= version stamps
```

## Troubleshooting

- **The panel disappeared after Save**: expected (see Saving). Switch to another note and back.
- **"Waiting for Standard Notes…"**: the page was opened directly, or the permission prompt was dismissed. **Try the demo** previews it.
- **Download does nothing**: use **Copy list** instead.
- **An item is in the wrong place**: choose its category in **Items**, or add the word to `words.js`.

## Privacy and license

The plugin makes no network requests of its own and never calls Standard Notes' save, create or delete functions. It includes the official `@standardnotes/component-relay` library (AGPL-3.0), so this plugin is AGPL-3.0-or-later too (see `LICENSE`). That's fine for personal use. Keep the license file if you share it.
