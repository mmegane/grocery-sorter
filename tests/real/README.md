# Tests against the real Standard Notes app

These scripts drive the actual Standard Notes web app (the same code the desktop and iPhone apps
run) with Grocery Sorter installed as a custom plugin. They:

- convert a Super checklist note through Standard Notes' own **Change note type** menu and its
  conversion dialog
- add, check off, edit, delete and undo
- switch notes, lock a note, and change it from "elsewhere"
- save settings, use store orders, Swedish, a third-party theme and the built-in Dark theme
- copy, download, and move settings over from the retired toolbar version

Each runs in a desktop window and in an iPhone-sized touch screen with the home-indicator area
emulated.

The web app's development server sends a security policy that, like the desktop app's, blocks
inline style attributes, so these runs also cover what used to break the toolbar version on desktop.

## Running them

1. Get the Standard Notes monorepo (`git clone https://github.com/standardnotes/app`) and install
   the web package:
   `node .yarn/releases/yarn-*.cjs workspaces focus @standardnotes/web`.
   If the install tries to download Yarn Classic for the git dependencies `editor-kit` and
   `component-relay`, point them at npm versions instead in the root `package.json` under
   `resolutions`. Tested with `"@standardnotes/editor-kit": "2.3.1"` and
   `"@standardnotes/component-relay": "2.2.2"`.
2. Build its dependencies:
   `node .yarn/releases/yarn-*.cjs workspaces foreach -pt --topological-dev -R --from @standardnotes/web --exclude @standardnotes/web run build`.
3. Start the web app on port 3001:
   `cd packages/web && npx webpack-dev-server --config web.webpack.dev.js --port 3001`.
4. From this project, run:

```
CHROME_PATH=/path/to/chrome node tests/real/editor.mjs desktop
CHROME_PATH=/path/to/chrome node tests/real/editor.mjs phone
CHROME_PATH=/path/to/chrome node tests/real/editor2.mjs desktop
CHROME_PATH=/path/to/chrome node tests/real/editor2.mjs phone
```

`SN_URL` points them at another address. The plugin is served from `127.0.0.1:8002`, so that port
must be free. Screenshots go to `tests/real/out/`.

The app runs offline, without an account, so it tries and fails to reach Standard Notes' servers.
That is expected and doesn't affect the tests.
