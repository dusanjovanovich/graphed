# @graphed/tokens

The design tokens: colours, type, spacing, motion and chrome sizes as CSS custom properties and a Tailwind 4 theme. Every colour, with its swatch, OKLCH and hex values, is in **[PALETTE.md](PALETTE.md)** (generated).

## Tiers

```
1. primitives    src/primitives.css   raw OKLCH ramps (ink, violet, flame, amber, pink, green, red)
      |
2. semantic      src/themes/*.css     the core contract, one file per theme
                 src/viz.css          the visualization's tokens (nodes, edges), per theme
      |
3. scales        src/tailwind.css     @theme: utilities for every token, plus type, spacing,
                                      motion, shadows, chrome sizes and a few @utility patterns
```

`src/shadcn-bridge.css` maps shadcn's variable names (`--background`, `--muted`, `--accent`, `--popover`, …) onto the semantic tokens, so vendored shadcn components follow the theme unchanged. `src/tokens.ts` lists the tokens (`coreTokens`, `vizTokens`, `semanticTokens`) for TypeScript, `cssVar()` for SVG attributes, and the theme switch.

Components use tiers 2 and 3 only. `tailwind.css` removes Tailwind's stock palette, shadows and type sizes (`--color-*: initial`, …), so `bg-blue-500` or `shadow-lg` make no CSS at all.

## Themes

`data-theme="dark|light"` on `<html>` selects a theme; dark is the default (`:root`). The user's choice (dark, light or system) is stored under `THEME_STORAGE_KEY`, and `prePaintScript` applies it before the first paint (put it inline in `<head>`). The `dark:` variant follows `data-theme`, not a class.

A new theme is one file defining every core token (and a block in `viz.css` when the canvas is used), added to `themes` in `tokens.ts`. The contract test checks that each theme defines exactly the listed tokens and that text keeps its contrast (4.5:1 for text, 3:1 for graphics).

## Reusing it in another project

Copy `src/` (and `PALETTE.md`), then:

1. Import it after Tailwind in the app's CSS entry: `@import 'tailwindcss'; @import './tokens/index.css';`.
2. Without a canvas, drop `viz.css` from `index.css` and `vizTokens` from `tokens.ts`, and remove the `node-*` and `edge-*` lines from `tailwind.css`'s `@theme`.
3. Change the brand by editing the primitives (the ramps) and the theme files; keep the token names. Run the tests, then regenerate the palette.
4. Fonts: `fonts.css` loads Ubuntu Sans from `@fontsource-variable`; swap it for your own and update `--font-sans` and `--font-mono`.

## Commands

```bash
pnpm --filter @graphed/tokens test      # the contract, contrast and palette freshness
pnpm --filter @graphed/tokens palette   # regenerate PALETTE.md and palette/*.svg
```
