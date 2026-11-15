# The Westminster Village

An unofficial, explorable storybook map of Westminster. Each building is a
doorway into live UK parliamentary and government data.

**Status: phase 1 of 5 (map shell).** The whole map is drawn and interactive;
panels open with placeholder content. Live data arrives from phase 2.

## Run it

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:5173. `npm run build` makes a static site in `dist/`.

Handy URL switches while developing: `?time=day|dusk|night` and `?recess`
(fog and, later, empty benches).

## The lie of the land

The Thames snakes across the map and everything sits along it.

- **North bank:** the Palace (Lords, Commons, Committee Corridor, Big Ben),
  then past the bridge to Downing Street and The Cabinet (every department
  under one roof).
- **South bank:** Think-tank Square, the Library, Quango Quarter and the
  Planning Office, then the Opposition Office and your own office, facing the
  government across the water.

The river’s shape is one list of points in `src/map/geometry.js`; the banks,
the riverside walk, lamps, boats and the bridge are all worked out from it.

Villagers can be clicked (they talk) or dragged and dropped somewhere else.

## How it’s put together

| Where | What |
| --- | --- |
| `src/config/locations.js` | Every clickable place: name, position, label, panel type |
| `src/config/characters.js` | The villagers and what they say |
| `src/config/palette.js` | One named palette; dusk and night colours are derived from it |
| `src/map/helpers.js` | The “felt-tip pen”: seeded, wobbly hand-drawn paths |
| `src/map/buildings/` | One drawing function per kind of building |
| `src/map/geometry.js` | The shape of the river, and everything measured from it |
| `src/map/terrain.js`, `props.js`, `sprites.js` | Sky, paths, river, lamps, trees, characters |
| `src/map/index.js` | Assembles the single SVG (one `<g id="loc-…">` per building) |
| `src/ui/` | Pan/zoom, paper panel, HUD, speech bubbles, day/night, dragging villagers |
| `src/data/` | (From phase 2) the only place that talks to APIs |

Plain JavaScript, Vite, no framework. Fonts (Patrick Hand, Nunito) are
self-hosted through `@fontsource`, so nothing is fetched from Google.

## Add a new building

1. Add an entry to `LOCATIONS` in `src/config/locations.js`: an `id`, a
   `name`, where it stands (`x`, `y` = bottom-centre on the 2000×1400 map),
   a `label` position and a `panel` type.
2. For `art`, either re-use an existing drawing or write a new function in
   `src/map/buildings/` and register it in `src/map/buildings/index.js`.
   Draw with the pen helpers (`p.rect`, `p.poly`, `p.circ`, `p.win`…) with
   the building’s bottom-centre at `(0, 0)` and palette names for fills.

That’s it: the map sorts it into the scene, gives it a paper tag, hover,
focus, click and a panel.

## Where the data comes from

(Wired up from phase 2.) UK Parliament’s open APIs (Members, Bills, Commons
Votes, Lords Votes, Hansard, Written Questions, Committees, What’s On,
Petitions) and the GOV.UK Search and Content APIs.

## Licence and attribution

Unofficial. Not affiliated with or endorsed by UK Parliament or the UK
Government. All drawings are original; no official crests, portcullis or
GOV.UK branding are used.

Contains Parliamentary information licensed under the
[Open Parliament Licence v3.0](https://www.parliament.uk/site-information/copyright-parliament/open-parliament-licence/).
Contains public sector information licensed under the
[Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).
