# dustenpeterson.com

My personal site: one screen, one name, set like a letterpress proof that never quite settled.

**[dustenpeterson.com](https://dustenpeterson.com)**

![Dusten Peterson — Building software, end to end.](personal-site/public/og.jpg)

## What's in it

- **An intro that lands.** A short warp through stars and corrupted code fragments, then a hard cut to paper. The name itself turns to ink and flies to exactly where the page's heading sits, so the handoff is one continuous object rather than a cut. It plays once per session; the logo replays it.
- **A soundtrack with no audio files.** Replaying the intro plays a few seconds of music synthesised live with the Web Audio API, somewhere between The Cure and a Berlin club: a four-on-the-floor kick under a driving picked bass, a chorused plucked-string guitar figure (Karplus–Strong), a string-machine pad and a big reverb. See [`sound.ts`](personal-site/src/helpers/sound.ts).
- **Misregistered print.** Magenta and cyan plates sit behind the ink. They lean with the cursor on a spring, and every so often slip out of register for a quarter of a second.
- **A night edition.** Between 19:00 and 06:00 by the visitor's own clock the page prints as its negative. The footer switches it by hand.
- **Keyboard first.** `L` `G` `M` open the links, `R` replays the intro, `E` flips the edition.
- **Small things.** The header's binary label decodes on hover. The console says hello. The 404 page is printed permanently out of register.

## Principles

- **No trackers, no analytics, no third-party requests.** Fonts are self-hosted.
- **Readable without JavaScript.** The name, tagline and links are real HTML that crawlers and no-JS visitors get; React replaces it on mount.
- **Respects reduced motion.** With `prefers-reduced-motion` the intro, glitches and cursor drift are all off.
- **Two runtime dependencies:** `react` and `react-dom`. Everything else (canvas warp, FLIP landing, spring, synth) is hand-written.

## Stack

React 19 · TypeScript · Vite · plain CSS · Canvas 2D · Web Audio · GitHub Pages

## Run it

Requires Node 22+ and [pnpm](https://pnpm.io).

```sh
cd personal-site
pnpm install
pnpm dev       # local dev server
pnpm lint      # eslint
pnpm build     # type-check, then build into ../docs
pnpm preview   # serve the production build
```

## Layout

```
personal-site/          the app
  index.html            meta tags, structured data, static fallback content,
                        and the inline script that picks the edition before first paint
  public/               copied as-is: fonts, share image, 404, robots, sitemap, CNAME
  src/
    components/intro/   warp canvas, glitching name, the landing
    components/site/    the page: header, name, links, footer
    helpers/            sound synth, intro intensity curve, text corruption
    hooks/              day/night edition, keyboard shortcuts
    constants/          timings, links, shortcut keys
docs/                   build output, served by GitHub Pages — don't edit by hand
```

## Deploying

GitHub Pages serves the `docs/` folder on `master`. `pnpm build` writes there (and empties it first), so deploying is: build, commit, push. The custom domain comes from `personal-site/public/CNAME`.

## A few details worth knowing

- **The landing is a FLIP animation.** [`GlitchName.tsx`](personal-site/src/components/intro/GlitchName.tsx) measures the intro's name and the page's real `<h1>`, then transforms one onto the other. The intro and the page are swapped in a single React commit so there is no frame in between.
- **Timing lives in one place.** `TOTAL_WARP_MS` in [`constants/index.ts`](personal-site/src/constants/index.ts) drives both the visuals and the music; the soundtrack divides it into six beats so the landing always falls on the downbeat.
- **Colours are CSS custom properties** in [`index.css`](personal-site/src/index.css). The night edition is a second set of values under `:root[data-edition='night']`.
- **The edition rule exists twice:** once in the inline script in `index.html` (so the right colours are there on the first frame) and once in [`useEdition.ts`](personal-site/src/hooks/useEdition.ts). Change both together.
- **TypeScript is held at 6.0** until `typescript-eslint` supports 7.

## Credits

Typefaces: [Bebas Neue](https://fonts.google.com/specimen/Bebas+Neue) and [Space Mono](https://fonts.google.com/specimen/Space+Mono), both under the SIL Open Font License (copies in `personal-site/public/fonts/`).
