# Grocery Sorter for Standard Notes

Sorts a grocery list by store department, in **English and Swedish**, in an order **you** choose. Written by Claude (AI).

## How it works

Write one item per line and tap **Sort** (Ctrl+Enter on desktop). Items are grouped under `## Category` headings in your chosen order. **Undo** brings back the text from before the sort. Your own lines are never rewritten, only reordered.

- **Categories** button: drag the handle or use the arrows to set the order (for example, the route you walk in your store). The same sheet has language (Automatic / English / Svenska), headings on/off and A-Z within each category.
- Understands English and Swedish in the same list, Swedish compounds (*havremjölk*, *köttfärssås*), plurals, typing without å/ä/ö, quantities (`2 l mjölk`) and checkboxes (`- [ ] milk`).
- Items it doesn't recognise appear in a strip with a category picker. Pick one and it remembers that item from then on.
- Your order, language and learned items are stored in the plugin's data in your Standard Notes account, so they follow you between desktop and iPhone.
- Private: the plugin makes no network requests of its own. Matching runs on the device from a built-in word list (no AI service).

## Install

Standard Notes loads editor plugins from a web address, so the two files need to be hosted somewhere. GitHub Pages is free and works well:

1. Create a **public** GitHub repository called `grocery-sorter`.
2. Upload `index.html`, `ext.json` and `LICENSE` to it (Add file, then Upload files).
3. In the repository: Settings, Pages, Source "Deploy from a branch", branch `main`, folder `/ (root)`, Save. After a minute or two the site is live at `https://YOURNAME.github.io/grocery-sorter/`.
4. Edit `ext.json` on GitHub and replace `YOURNAME` with your GitHub username (3 places).
5. Check in a browser that `https://YOURNAME.github.io/grocery-sorter/ext.json` shows the JSON text. Opening `.../index.html?demo` shows a working demo.
6. In Standard Notes: Preferences, Plugins, paste the `ext.json` link into **Install Custom Plugin**, confirm.
7. Open a note, open the note type (editor) menu and choose **Grocery Sorter**.

**iPhone:** plugins sync between your devices, so after installing on Windows the plugin should appear in the note type menu on the iPhone app after a sync.

## Customising the word list

The word list is the `WORDS` block in `index.html` (readable, near the top of the second `<script>`). One comma-separated string per category and language:

| Syntax | Meaning |
|---|---|
| `word` | the word, its plural/definite forms, compounds ending in it (*havremjölk* → *mjölk*) and words starting with it |
| `=word` | exact word or plain plural only |
| `^word` | short stem that may also start a compound (*laxfilé* → *lax*) |
| `!word` | strong hint that outranks other matches (*frozen*, *fryst*) |
| `two words` | phrase, matched as whole words |

After editing, upload the new `index.html` to GitHub. Standard Notes picks it up next time the editor loads (restart the app if it doesn't).

## Troubleshooting

- **Install fails:** open the `ext.json` address in a browser first. It must show JSON, not a 404. GitHub Pages can take a few minutes after you enable it.
- **"Waiting for Standard Notes…":** the page was opened directly instead of through Standard Notes. Use **Try the demo** to preview it.
- **A word lands in the wrong category:** pick the right one from the strip (unrecognised items only), or add the word to `WORDS`.
- **Commas:** one item per line. `milk, eggs, bread` on a single line is treated as one item.

## License

Includes the official `@standardnotes/component-relay` library, which is AGPL-3.0, so this plugin is also distributed under AGPL-3.0-or-later (see `LICENSE`). That is fine for personal use. Keep the license file if you share it.
