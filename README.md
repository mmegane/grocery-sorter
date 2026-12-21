# Grocery Sorter for Standard Notes

A **note type** for grocery lists in Standard Notes (desktop, web and iPhone). Add items, check them off, and see them **grouped by store department**, in **English and Swedish**, in the category order you choose. You can keep a different order per store and add categories of your own.

You choose it per note, like Super or Markdown, so only the notes you pick become grocery lists. It fills the note area on every device and needs no theme, so any Standard Notes theme works with it, and its colors follow that theme.

**Upgrading from version 2 (the bottom-toolbar version)?** See [Switching from the toolbar version](#switching-from-the-toolbar-version). The helper theme is no longer needed.

## Using it

**Make a note a grocery list.** Open the note and use Standard Notes' **Change note type** menu, then pick **Grocery Sorter**. On desktop the menu is in the note's top bar. On iPhone it's the second button under the title.

- **Empty or plain-text note**: it switches straight away.
- **Super note**: Standard Notes offers to convert it. Choose **Convert**. Checklist items keep their checked state.
- **First time only**: Standard Notes asks whether Grocery Sorter may use the note. Choose **Continue**.

**In the list:**

- **Add an item**: type in the box at the top and press Enter (or **Add**). The box stays ready for the next one. Paste several lines at once to add them all.
  - Something already on the list isn't added twice.
  - Something checked off is put back on the list.
- **Check off**: tap the box. Checked items move to the end of their department and are struck through.
- **Edit**: tap an item's text. You can change the text, pick its **category**, or **Delete** it. Clearing the text deletes it too. Escape cancels.
- **By aisle / As written**: grouped by department in store order, or in the order you wrote it.
- **Store picker**: appears once you have two or more store orders.
- **Count**: "3 left of 12" shows what's still to get.
- **⋯ menu**:
  - **Item categories…**
  - **Categories and stores…**
  - **Edit as text…**: the whole list as text, for big changes.
  - **Copy sorted list**
  - **Download sorted list**
  - **Uncheck all**
  - **Remove checked items**
- **Undo**: deleting and removing come with **Undo** in the message at the bottom.
- **Locked notes**: a note with **Prevent editing** on is shown read-only.

**Sorted copies.** **Copy sorted list** puts the list, with department headings, on the clipboard. Pasted into a Super note it becomes real checkboxes; into a plain note, Markdown. **Download sorted list** saves "Sorted <note name> <date time>.md". On iPhone, use Copy.

### How the note is saved

- The note holds a plain Markdown checklist (`- [ ] Milk`, `- [x] Bananas`) in the order you wrote it. Any Standard Notes note type, and any Markdown app, can read it, so nothing is locked in.
- To turn a list back into a Super note, pick Super as the note type. Standard Notes imports the Markdown, and its checklist rule turns these lines into Super checkboxes.
- Opening a note changes nothing. Grocery Sorter writes only when you change something, and saves each change at once.
- **The first change rewrites the note as one flat checklist**: headings and indentation go away. If the note has any, a line above the list says so first. Standard Notes keeps note history, so an earlier version can be restored.

### What counts as an item

- **Text and Markdown notes**: every line, with or without `- [ ]`, `- [x]`, `☐`, `☑`, `*`, `•` or `1.`.
- **Super notes** (when the type was changed without converting): every checklist item with its checked state, every bullet or numbered item, and every paragraph.
- **Indentation**: removed. Nested items become ordinary items.
- **Skipped**: headings, blank lines, and a first line that just repeats the note title.
- **Optional**: split items at commas and semicolons ("milk, eggs; bread" becomes three items). `1,5 l` and anything in brackets are left alone.

### Categories and stores

**⋯ → Categories and stores…**:

- **Store orders**: New (starts as a copy of the order in use), Rename, Delete.
- **Order**: drag the handle, or use the arrows, to order the categories for the store in use.
- **Your own categories**: shared by every store order and shown in bold. Use the pencil to rename or delete one.
- **Options**: language (Automatic, English, Svenska), category headings, A–Z within a category, and comma splitting.
- **Back up or move settings**: Export and Import.

**⋯ → Item categories…** puts any item in any category, your own included, or **Skips** it. Skipped items are listed last and left out of sorted copies. "Automatic" goes back to the built-in word list. You can also choose an item's category by tapping it in the list. Choices apply to every list.

Settings are saved as soon as you change them, to your Standard Notes account, so they follow you to every device.

## Install (GitHub Pages)

1. Put this repository on GitHub as a public repository called `grocery-sorter`.
2. In `docs/ext.json`, replace `YOURNAME` with your GitHub username (3 places).
3. Settings → Pages → Source "Deploy from a branch", branch `main`, folder **`/docs`**. After a minute or two the plugin is live at `https://YOURNAME.github.io/grocery-sorter/`.
4. Check that `https://YOURNAME.github.io/grocery-sorter/ext.json` shows JSON in a browser, and that `.../editor.html?demo` shows a working demo.
5. In Standard Notes: Preferences → Plugins → paste the `ext.json` link into **Install Custom Plugin**. Installed plugins sync, so it appears on your other devices too.

Like every Standard Notes plugin, it loads from its web address, so a device needs a connection to open it (afterwards it may come from the cache for a while). With no connection, your list is still readable: switch the note to Plain text.

## Switching from the toolbar version

Version 3 is a note type instead of a bottom-toolbar plugin. The toolbar version needed a theme in the desktop app and still couldn't size itself well there. Standard Notes keeps each plugin's settings separately, so your store orders, categories and item choices are moved over by copying them.

1. Publish this version (steps 2 to 4 above). The old toolbar now shows **"Grocery Sorter is now a note type"** at the bottom of your notes.
2. If you made store orders, categories or item choices, press **Copy my settings** there. To be safe, paste the text into any note too.
3. In Preferences → Plugins, **Uninstall** "Grocery Sorter": at this point it's the toolbar version, and the only one. Uninstall **Grocery Sorter helper** too, if you added the theme. Doing this before installing the new one avoids two plugins with the same name in the list.
4. Install the new version from the **same `ext.json` link** (step 5 above).
5. Open your grocery list, then **Change note type** → **Grocery Sorter** → **Convert**.
6. **⋯ → Categories and stores → Import settings**, paste, then **Import**.

Your old notes are unchanged: version 2 never edited them.

## What changed in 3.0, and why

Standard Notes sizes a toolbar plugin by writing an inline style on it. The desktop app's security policy blocks inline styles, so there every toolbar plugin stays at the browser's default 150px, whatever it asks for. That's why the drag handle, full size and hiding never worked in the desktop app, and why version 2.4 needed a theme. That theme got in the way of other themes.

A note type doesn't have this problem: Standard Notes lays it out with its stylesheet, filling the note area, with no inline style involved. You also choose it per note, which is what the toolbar version had to imitate.

The cost is that the list now lives in the note, so the plugin edits the note it's opened on. It does that only when you change something, and keeps it a plain checklist. **Copy/Download sorted list** still give you a sorted copy.

## Project layout

```
docs/                      the plugin, published by GitHub Pages
  ext.json                 the manifest Standard Notes installs from (a note type: area editor-editor)
  editor.html              the note type's page: markup only
  index.html               front page; also what the retired toolbar version now shows (switch-over + copy settings)
  css/styles.css           styles (colors follow your Standard Notes theme)
  js/words.js              the word list: edit this to teach it new words
  js/classify.js           tokenizer and word matching
  js/notes.js              reads Super, text and Markdown notes into items
  js/listdoc.js            the list as the note stores it: reading, the Markdown checklist, adding
  js/sorter.js             groups items in category order
  js/output.js             sorted copies: Markdown, Super-compatible HTML, titles, file names
  js/settings.js           settings model: categories, store orders, item choices, view
  js/i18n.js               English and Swedish interface text
  js/clipboard.js          copy and download
  js/ui/list.js            the list: drawing, checking off, editing in place
  js/ui/categories.js      the Categories and stores sheet
  js/ui/items.js           the Item categories sheet
  js/editor.js             wiring: the note, saving, settings, the menu and sheets
  js/migrate.js            index.html's logic
  js/vendor/               the official @standardnotes/component-relay library (unmodified)
tests/                     Node tests, real-browser tests, and tests against the real Standard Notes app (not published)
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

After editing, raise `version` in `docs/ext.json` and run `npm run vendor`. That stamps the new version on every file reference in the HTML pages, so Standard Notes fetches the changed files instead of cached ones. Then commit and push.

## Development

```
npm install
npm test                                           # Node: word list, parsing, sorting, settings, Super import, the editor in jsdom
CHROME_PATH=/path/to/chrome npm run test:browser   # real browser: desktop, phone (touch) and small-phone sizes, clipboard, download, drag-and-drop, themes
npm run fixtures                                   # rebuild tests/fixtures from Lexical 0.49 (the version Super uses)
npm run vendor                                     # refresh the vendored relay and the ?v= version stamps
```

The browser tests load the plugin from a different site than the page around it, with site isolation on, inside a copy of Standard Notes' note area, behind a host that saves the way Standard Notes does. A desktop mode serves that page with the desktop app's style policy.

`tests/real/` drives the actual Standard Notes web app with the plugin installed, in a desktop window and on an iPhone-sized touch screen. Its README says how to get the app running.

## Troubleshooting

- **Grocery Sorter isn't in Change note type**: check that it's installed (Preferences → Plugins), and that the `ext.json` link opens in a browser.
- **"Waiting for Standard Notes…"**: if Standard Notes asked whether the plugin may use the note, choose Continue.
- **"This note is still in Super format"**: the note type was changed without converting. That's fine: the first change saves it as a checklist.
- **An alert that Grocery Sorter "is trying to save, but it is in a locked state"**: this comes from changing something in the preview inside Standard Notes' Convert dialog. Press **Convert** first.
- **Download does nothing (iPhone)**: use **Copy sorted list**.
- **An item is in the wrong place**: tap it and pick its category, or use **Item categories…**, or add the word to `words.js`.

## Privacy and license

The plugin makes no network requests of its own. It saves only the note it's opened on (the list), and only when you change something, plus its own settings. It never creates or deletes notes. It includes the official `@standardnotes/component-relay` library (AGPL-3.0), so this plugin is AGPL-3.0-or-later too (see `LICENSE`). That's fine for personal use. Keep the license file if you share it.
