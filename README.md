# Replay Trader, landing page

Landing page for Replay Trader, a manual strategy tester that runs inside MetaTrader 5. The page doesn't
show screenshots of the product. It shows small working versions of it: you can play the market, place
orders, drag a stop, go back one candle and watch the account go back too.

Built with Next.js 16 (App Router), React 19 and TypeScript. No UI, chart or animation library: Next and
React are the only runtime dependencies.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build, fully static
npm run lint
npm run typecheck
npm run format
```

## How it is organised

```
app/          layout, metadata, the page itself
content/      links, price, testimonials and long copy
components/
  sections/   one file per section of the page
  demo/       the interactive demo in the hero
  ui/         pieces used by more than one section
hooks/
lib/          market, trading engine and drawing code, with no React in it
styles/       plain CSS, one file per section
```

### The simulation is separate from React

`lib/replay-engine.ts` keeps the account: positions, stops, targets, alerts, commission and a history it can
rewind. `lib/replay-session.ts` adds what the hero demo needs on top of it, such as speed, shortcuts and
dragging. Neither knows about the DOM.

React reads the session through `useSyncExternalStore`. The session hands out a new view right after each
action and a few times a second while it plays, so the panel doesn't render on every frame.

### Canvases draw outside of React

Charts, the ribbon, the panel textures and the globe are canvases. Each one is a function or class in `lib/`
that a component starts in an effect and stops in its cleanup. They share one helper, `runWhileVisible`
([lib/scene.ts](lib/scene.ts)), which runs the animation loop only while the element is on screen.

The labels you drag over the hero chart are real elements, so they work with the keyboard and with screen
readers. The chart moves them by changing their position directly, without a React render.

### What runs on the server

Sections are server components. The sample report's monthly table, the five trade analyses and the journal
are computed at build time and sent as HTML or plain props. Only the parts you can interact with are client
components.

### Prices are generated, and always the same

`lib/market.ts` generates a few months of prices from a fixed seed. Server and browser get the same numbers,
so the sample trades can be picked in advance and the first render matches.

## Accessibility

- The demo, the sliders and every button work with the keyboard. The demo's shortcuts are listed in its label.
- With `prefers-reduced-motion`, the animations stay still and the charts show a finished state.
- Content is visible without JavaScript animation: blocks are only hidden after the scroll effect starts.

## Before a real launch

- `downloadUrl` and `price` in [content/site.ts](content/site.ts) are empty.
- The testimonials are invented and the page marks them as "Sample quote". Replace them with real, authorised
  quotes before removing the tag.
- The report, trades and prices on the page are sample data, not trading results.

MetaTrader 5 is a trademark of MetaQuotes Ltd. This project is not affiliated with MetaQuotes.
