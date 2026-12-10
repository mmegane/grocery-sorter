# Grocery Sorter for Standard Notes (toolbar version)

Prepares a **sorted copy** of a grocery list, grouped by store department, in **English and Swedish**, in an order and with categories **you** define. It reads the note you are looking at and **never edits it**.

## Why you paste or import the result

Standard Notes does not let plugins create notes. In its source code, creating a note needs a permission that is only granted to a few of its own legacy plugins, and a plugin may only save the note it is attached to. So this plugin cannot add "Sorted Groceries 2026-12-09 14.32" to your account by itself. Instead it prepares everything, and you finish in one step:

- **Copy list**, then paste into a new note. The clipboard carries rich text, so a new **Super** note gets real checkboxes with their checked state. A plain-text note gets Markdown (`- [ ]`, `- [x]`).
- **Download .md**, then use the Account menu → **Import**. The file name becomes the note title, and Super notes get real checkboxes. (If your account can't use Super, the note is created as plain Markdown.)
- **Copy title** puts "Sorted <note name> <date time>" on the clipboard for the title field. You can edit the title first. In a Swedish UI the prefix is "Sorterad".

## What it reads

- **Super notes**: the real check lists, with each item's checked state. Nested items are flattened, so everything is at the top level, in the order it appears. Headings and other blocks are ignored, and bold or links inside an item become plain text.
- **Plain and Markdown text notes**: `- [ ]`, `- [x]`, `☐`, `☑`, `*`, `•`, `1.` and plain lines. All indentation is removed.
- A note that is only paragraphs is read paragraph by paragraph.
- A parent item that was acting as a heading (for example "Fridge" with items nested under it) becomes a normal item once the indentation is gone.

## Categories

Open **Categories** to:

- drag the handle (or use the arrows) to set the order,
- **add your own category**: type a name and press Add. It appears in bold just before "Other", and you can drag it anywhere,
- tap the pencil on your own category to **rename or delete** it,
- choose language (Automatic / English / Svenska), headings on/off, and A–Z within a category.

Open **Items** to choose the category for any item, including your own categories. "Automatic" goes back to the built-in word list. Choices apply to every note.

Your order, categories and item choices are saved in your Standard Notes account (the plugin's preferences), so they follow you between devices.

## Install

Standard Notes loads plugins from a web address, so the files need to be hosted. GitHub Pages is free:

1. Create a **public** GitHub repository called `grocery-sorter`.
2. Upload `index.html`, `ext.json` and `LICENSE` to it (Add file → Upload files). If you used the earlier editor version, replace the old files.
3. Settings → Pages → Source "Deploy from a branch", branch `main`, folder `/ (root)`, Save. After a minute or two the site is live at `https://YOURNAME.github.io/grocery-sorter/`.
4. Edit `ext.json` on GitHub and replace `YOURNAME` with your GitHub username (3 places).
5. Check that `https://YOURNAME.github.io/grocery-sorter/ext.json` shows JSON in a browser, and that `.../index.html?demo` shows a working demo.
6. In Standard Notes: Preferences → Plugins → paste the `ext.json` link into **Install Custom Plugin**.
7. If you installed the earlier **editor** version (identifier ending `.grocery-sorter`), delete it under Preferences → Plugins. The two do different things.

## Use

1. Open the grocery note in its normal editor (Super or anything else). A thin bar under the editor lists **Grocery Sorter**; click it to open the panel.
2. The first time, Standard Notes asks whether the plugin may interact with your working note. That is read access to the note you are viewing, and it is needed to see your list.
3. Press **Make sorted copy**, then Copy list or Download .md as described above.

## Customising the word list

The word list is the `WORDS` block in `index.html`, one comma-separated string per category and language:

| Syntax | Meaning |
|---|---|
| `word` | the word, its plurals, compounds ending in it (*havremjölk* → *mjölk*) and words starting with it |
| `=word` | exact word or plain plural only |
| `^word` | short stem that may also start a compound (*laxfilé* → *lax*) |
| `!word` | strong hint that outranks other matches (*frozen*, *fryst*) |
| `two words` | phrase, matched as whole words |

Upload the new `index.html` to GitHub and restart Standard Notes if it doesn't pick the change up.

## Troubleshooting

- **No "Grocery Sorter" bar under the note:** check Preferences → Plugins that it is installed and enabled, and that you installed the `ext.json` from this version.
- **"Waiting for Standard Notes…":** the page was opened directly, or the permission prompt was dismissed. Use **Try the demo** to preview it.
- **Download does nothing:** use **Copy list** instead.
- **An item is in the wrong place:** choose its category in **Items**.
- **Commas:** one item per line. `milk, eggs, bread` on one line is one item.

## Privacy and license

The plugin makes no network requests of its own and never calls Standard Notes' save, create or delete functions. It includes the official `@standardnotes/component-relay` library (AGPL-3.0), so this plugin is also AGPL-3.0-or-later (see `LICENSE`), which is fine for personal use. Keep the license file if you share it.
