# SimpleGesture

A simple, customizable mouse gesture extension for Chrome. It is built with
Manifest V3, WXT, React, and TypeScript.

Hold the right mouse button, draw a gesture, and release the button to run an
action. The default gesture is `↓→`, which closes the current tab. A trail is
shown while drawing, and the context menu is suppressed.

On platforms where Chrome opens the context menu on mouse-down, use a double
right-click to open the native context menu.

## Features

- Configure gestures with up to three directions
- Go back or forward
- Reload the current page
- Scroll to the top or bottom of the page
- Close the current tab
- Restore the last closed tab
- Customize the trail color and width
- Sync settings with `browser.storage.sync`

Open the extension details in Chrome and select **Extension options** to edit
the gesture settings.

## Development

Node.js and pnpm are required.

```sh
pnpm install
pnpm dev
```

Useful commands:

```sh
pnpm lint
pnpm compile
pnpm test
pnpm build
```

## Load in Chrome

1. Open `chrome://extensions`.
2. Enable **Developer mode**.
3. Select **Load unpacked**.
4. Select `.output/chrome-mv3-dev` for development or
   `.output/chrome-mv3` for a production build.

The extension cannot run on restricted pages such as Chrome internal pages or
the Chrome Web Store.
