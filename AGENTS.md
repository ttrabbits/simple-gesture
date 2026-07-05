# AGENTS.md

## Project overview

SimpleGesture is a Manifest V3 Chrome extension built with WXT, React, and
TypeScript. Users draw gestures while holding the right mouse button and assign
an action to each gesture. A gesture can contain up to three directions.

The default gesture is `DR` (`↓→`), which closes the current tab. Settings are
stored in `browser.storage.sync`.

## Development commands

Use pnpm for dependency management and scripts.

```sh
pnpm install
pnpm dev
pnpm compile
pnpm lint
pnpm test
pnpm build
```

- `pnpm dev`: start the WXT development server.
- `pnpm compile`: run TypeScript type checking.
- `pnpm lint`: run Oxlint with warnings treated as errors.
- `pnpm test`: run the Vitest suite once.
- `pnpm test:watch`: run Vitest in watch mode.
- `pnpm build`: create a production Chrome MV3 build.

Load `.output/chrome-mv3-dev` in Chrome during development and
`.output/chrome-mv3` for production builds.

## Project structure

- `entrypoints/content.ts`: mouse input, gesture recognition, trail rendering,
  and context-menu suppression.
- `entrypoints/background.ts`: privileged browser actions requested by the
  content script.
- `entrypoints/options/`: React-based gesture settings page.
- `lib/`: settings, action, and message contracts shared across entrypoints.
- `wxt.config.ts`: extension metadata and manifest configuration.
- `assets/icon.png`: original high-resolution extension icon.
- `public/icons/`: generated icon sizes copied into extension builds.
- `package.json`: scripts and dependencies.

Do not edit generated files under `.output/` or `.wxt/`.

## Implementation guidelines

- Keep the extension compatible with Manifest V3.
- Use TypeScript and preserve strict type checking.
- Use React for extension pages and plain CSS for styling.
- Use WXT's `browser` API rather than calling `chrome` directly.
- Keep DOM and pointer-event handling in the content script.
- Keep privileged tab and browser operations in the background service worker.
- Treat messages from content scripts as untrusted input and validate them.
- Keep gesture recognition independent from action execution so both can be
  tested and extended separately.
- Gesture sequences must contain no more than three directions.
- Keep saved settings backward compatible and validate stored values before
  using them.
- Preserve context-menu suppression for right-button gestures on macOS Chrome,
  where `contextmenu` may fire immediately after `mousedown`.
- Avoid adding permissions unless the implemented action requires them.
- Add or update Vitest coverage when changing settings, actions, or React UI
  behavior.

## Verification

Before handing off a change, run:

```sh
pnpm compile
pnpm lint
pnpm test
pnpm build
git diff --check
```

For input-related changes, also test the unpacked extension manually on a
regular HTTPS page. Chrome internal pages and the Chrome Web Store do not allow
the content script to run.
