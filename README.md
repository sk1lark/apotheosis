# apotheosis

A scrollable letter for Malcolm. Open the silver envelope, then scroll or swipe to turn the paper. Select a print to enlarge it, or choose **read letter** for the continuous text.

## Run locally

The complete site lives in `dist/`. It has no build step or remote dependencies. Open `dist/index.html` in a browser or run the following command from the project root and visit [localhost](http://127.0.0.1:8080/).

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

## Controls

Use the arrow keys to turn one line at a time. Page Up and Page Down move three turns at a time. Home and End go to the beginning and end. Escape returns from a photograph or reading view and closes the envelope when the spiral is visible.

## Files

- `dist/index.html` holds one copy of the letter that feeds both views.
- `dist/letter.js` handles the envelope, charm and gestures.
- `dist/spiral.js` draws the two-sided paper with WebGL or a software renderer.
- `dist/prints.js` sets the photograph order, timing, and descriptions.
- `dist/prints/` contains the photographs. The fonts and licenses are in `dist/fonts/`.
- [Artwork notes](artwork/README.md) cover rebuilding the metal textures.

The text and photographs are personal. Keep the repository and any hosted copies private.
