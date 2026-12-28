# silver and paper

The complete site runs from `dist/` with no build step. The fonts and the original license for each family are in `dist/fonts/`.

The raised lettering is made from Mea Culpa with separate hand-drawn flourishes. The artwork scripts turn the type into a relief, calculate its normals, and shade it under simulated studio light. The browser moves the reflected highlights and tilts the cover. The letter itself uses live type.

To rebuild the textures, install `@napi-rs/canvas@0.1.100` and `sharp@0.35.6` in a local development environment. Run these commands from the repository root.

```sh
node artwork/metal.cjs
node artwork/trinket.cjs
```

To change the lettering, edit the text and sizing in `artwork/type.cjs` and adjust the pen strokes in `artwork/motifs.cjs`. Run `node artwork/metal.cjs chrome` to render only the relief. Update the matching address and accessible labels in the page as well.
