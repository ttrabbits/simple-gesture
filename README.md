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

## Install from GitHub Releases

1. Download `simplegesture-<version>-chrome.zip` from the latest GitHub
   Release.
2. Extract the ZIP file to a permanent directory.
3. Open `chrome://extensions` in Chrome.
4. Enable **Developer mode**.
5. Select **Load unpacked**, then choose the extracted directory.

To update the extension, download and extract the new release into the same
directory, then select **Reload** for SimpleGesture on `chrome://extensions`.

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

## Create a release

Update the version in `package.json`, commit the change, then create and push a
matching tag:

```sh
git tag v0.4.0
git push origin v0.4.0
```

The release workflow checks that the tag matches the package version, runs the
lint, type-check, and test commands, builds the production extension, and
publishes the ZIP file to GitHub Releases.
