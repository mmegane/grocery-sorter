# Grocery Sorter for Standard Notes

A bottom-toolbar plugin for Standard Notes (desktop, web and iPhone) that makes a **sorted copy** of a grocery list, grouped by store department, in **English and Swedish**. You choose the category order, can keep a different order per store, and can add categories of your own. It reads the note you are looking at and **never edits it**.

## Using it

The plugin lives in Standard Notes' bottom toolbar, not in the note-type menu. Until you choose a note for it, every note shows a thin **Grocery Sorter** bar with **Open**, and it reads nothing until you press it.

**Choosing the notes it's for.** Open it on your grocery list and tick **Open automatically on this note**, then **Save**. From then on it opens by itself on that note (and any others you tick), and **hides on every other note**. Standard Notes has no setting to turn a toolbar plugin on for some notes only, so the plugin does this itself.

- On the other notes, the only thing left is Standard Notes' own thin bar with the plugin's name, which it draws above every toolbar plugin. The optional companion theme removes that too (see [Hiding the bar on other notes](#hiding-the-bar-on-other-notes-optional)).
- To use it on one more note: on a chosen note, open **Categories** → **Other notes** → **Show a small Open bar** → **Save**. Go to the new note, press **Open**, tick **Open automatically on this note**, set **Other notes** back to **Hide Grocery Sorter**, and **Save**.
- Untick the box on every note and you're back to the start: the Open bar on every note.

In the panel:

- **Make sorted copy** prepares the result. Then:
  - **Copy list** and paste into a new note. A Super note gets real checkboxes, checked ones stay checked. A plain-text note gets Markdown (`- [ ]`, `- [x]`).
  - **Download .md** and use the Account menu → **Import**. The file name, "Sorted <note name> <date time>", becomes the note title.
  - **Copy title** copies the same title for a note you create yourself. In Swedish the prefix is "Sorterad".
- **Store order**: pick which store's category order to use (shown once you have two or more).
- **Open automatically on this note**: chooses this note (see above). Untick it to stop using the plugin here.
- **Size**: the panel sits under the note and stays small enough to leave the note most of the room. **⤢** (next to Categories) switches it to the **whole note area**: the note's text goes out of view, like switching to another tab, and **⤡** or Escape switches back. **Categories** and **Items** always use the whole area and give it back when you press Done. Closing the panel also returns it to the smaller size.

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
- choose language (Automatic / English / Svenska), headings, A–Z within a category, comma splitting, and what **other notes** show (nothing, or a small Open bar).

Open **Items** to put any item in any category, your own included, or to **Skip** it (leave it out of the copy). "Automatic" goes back to the built-in word list. Choices apply to every note.

### Saving

Changes are kept in the panel until you press **Save** in the bar that appears, or **Discard**. Save before switching notes, or the changes are lost. They are saved to your Standard Notes account, so they follow you to every device.

Why a Save button: in Standard Notes' current code, every time a plugin saves its settings, Standard Notes reloads its toolbar, and an open toolbar panel disappears until you switch notes. Saving on every click made the panel vanish mid-edit. Now it only happens once, when you are done.

### What Standard Notes does and doesn't allow

- Plugins can't create notes. Creating a note needs a permission Standard Notes only grants its own legacy plugins, so this plugin prepares the copy and you paste or import it.
- Standard Notes turns a toolbar plugin on or off for all notes at once, and loads it on every note. Clicking its name in Standard Notes' toolbar bar stores a per-note choice that Standard Notes doesn't use for toolbar plugins, and that plugins can't read. That's why this plugin chooses its notes itself and hides on the rest. To turn it off everywhere, disable it in Preferences → Plugins.
- To know which note is open, the plugin has to read it. It only does that once you've chosen a note (or pressed Open), and never writes to it.
- Plugins get no browser storage of their own, so settings live in the plugin's preferences in your account.
- A plugin can only live in the bottom toolbar, as a note type, or as a theme. It can't open a tab or window of its own: the desktop app sends any new window to your web browser, outside Standard Notes, where the plugin couldn't read the note or save settings. Full size (⤢) is the nearest thing to a tab.

## Install (GitHub Pages)

1. Put this repository on GitHub as a public repository called `grocery-sorter`.
2. In `docs/ext.json`, replace `YOURNAME` with your GitHub username (3 places). If you're updating, keep the identifier you already use, so your settings carry over.
3. Settings → Pages → Source "Deploy from a branch", branch `main`, folder **`/docs`**. After a minute or two the plugin is live at `https://YOURNAME.github.io/grocery-sorter/`.
4. Check that `https://YOURNAME.github.io/grocery-sorter/ext.json` shows JSON in a browser, and that `.../index.html?demo` shows a working demo.
5. In Standard Notes: Preferences → Plugins → paste the `ext.json` link into **Install Custom Plugin**. (Already installed? Nothing to do: the address is the same.)
6. The first time you open the panel, Standard Notes asks whether the plugin may interact with your working note. That is read access to the note you are viewing.

### Hiding the bar on other notes (optional)

On notes where the plugin hides itself, Standard Notes still draws its thin bar with the plugin's name. A plugin can't remove that, but a theme can. `docs/hide-bar/` is a tiny companion "theme" that changes no colours: it only hides that bar on notes where every toolbar plugin has hidden itself.

1. In `docs/hide-bar/ext.json`, replace `YOURNAME` with your GitHub username (2 places) and push.
2. In Standard Notes: Preferences → Plugins → **Install Custom Plugin** → `https://YOURNAME.github.io/grocery-sorter/hide-bar/ext.json`.
3. Open the **Quick settings** menu (the themes icon at the bottom of the window) and switch on **Grocery Sorter: hide bar on other notes**. It sits on top of whatever theme you use. Standard Notes keeps active themes per device, so switch it on on your iPhone too.

If another toolbar plugin is showing on a note, the bar stays, since it carries that plugin's name too.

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
  hide-bar/                the optional companion theme (manifest and stylesheet)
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
CHROME_PATH=/path/to/chrome npm run test:browser   # real browser: sizes, touch, copy/paste, download, drag-and-drop
npm run fixtures                                # rebuild tests/fixtures from Lexical 0.49 (the version Super uses)
npm run vendor                                  # refresh the vendored relay and the ?v= version stamps
```

The browser tests load the plugin from a different site than the page around it, with site isolation on, inside a copy of Standard Notes' note layout. That is how Standard Notes runs it: Chrome and the desktop app put such a frame in a process of its own, which stops receiving pointer events as soon as the pointer leaves it. That is why there is no drag handle any more (it couldn't get past Standard Notes' own bar above the panel); `docs/js/ui/layout.js` explains how full size finds the room instead.

## Troubleshooting

- **The panel disappeared after Save**: expected (see Saving). Switch to another note and back.
- **The plugin is gone from a note**: expected on notes not set to open automatically, once one is. See "Choosing the notes it's for".
- **"Waiting for Standard Notes…"**: the page was opened directly, or the permission prompt was dismissed. **Try the demo** previews it.
- **Download does nothing**: use **Copy list** instead.
- **Full size leaves a gap after making the window taller**: press ⤡ and ⤢ again. A plugin isn't told when the window grows, only when it gets too small.
- **An item is in the wrong place**: choose its category in **Items**, or add the word to `words.js`.

## Privacy and license

The plugin makes no network requests of its own and never calls Standard Notes' save, create or delete functions. It includes the official `@standardnotes/component-relay` library (AGPL-3.0), so this plugin is AGPL-3.0-or-later too (see `LICENSE`). That's fine for personal use. Keep the license file if you share it.
