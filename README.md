# The Westminster Village

An unofficial, explorable storybook map of Westminster. Each building is a
doorway into live UK parliamentary and government data.

**Status: phase 2 (interiors and live data).** The map is isometric pixel
art. Clicking a building steps inside it: a cosy isometric room with its own
address (`#/commons`, `#/downing`…), an explanation of what the place does and
how it works with the others, and live data from UK Parliament and GOV.UK
where there's an open feed. Pressure Groups and the Planning Office have no
feed yet and show made-up **sample data** with a stamp saying so. Still to
come: proposing a bill of your own and watching it go through.

## Run it

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:5173. `npm run build` makes a static site in `dist/`.

### The API proxy

Some of the APIs (Bills, Committees, Hansard, Members, GOV.UK Content) don't
let browsers call them directly, so the site fetches those through its own
`/api/parl/<name>/…` path. In development the Vite dev server does this (see
`vite.config.js`). In production, `api/parl.js` does it as a
serverless function (written for Vercel; any host that can run a small fetch
handler at that path will do). Both use the allowlist in `api/_upstreams.js`,
forward GET requests only, and the production one caches answers for five
minutes. A plain static host without that function will show the
“couldn’t reach Parliament” card in those rooms.

Handy URL switches while developing: `?time=day|dusk|night` and `?recess`
(fog and, later, empty benches).

## The lie of the land

The Thames runs down the middle of the map and everything sits along it,
with north at the top, as in the real Westminster.

- **Left bank, top to bottom:** the train station (for the devolved
  parliaments), then Whitehall, where Downing Street, the Cabinet Office and
  the Treasury stand joined as one terrace. Buckingham Palace is out west at
  the end of the Mall, and the Supreme Court is inland, above the bridge road. Below Westminster Bridge is the Palace: Big
  Ben, the Commons (green roof), the Lords (red roof) and Victoria Tower in
  one range, each part its own building to click. Committee Corridor runs
  inland of it. Further down are your own office and the duck pond.
- **Right bank:** the Opposition (facing the government across the water),
  the ring of pressure-group stalls, the signpost, the Library's bookshelves,
  the quangos and the Planning Office.

The pier on the river is scenery, not a place to visit.

The map is isometric pixel art, seen corner-on, with the Thames meandering
down the screen from top to bottom and the ground running on past every edge.
The river’s shape is one line in `src/pixel/world.js`; the water, the
embankments, the riverside walks, the bridge, the lamps, the avenues of trees
and the boats’ route are all worked out from it. Buildings are drawn at twice
the scale of everything else.
`/sprites.html` (on the dev server) is a sprite sheet for trying out new art.

Villagers can be clicked (they talk) or dragged and dropped somewhere else.

## How it’s put together

| Where | What |
| --- | --- |
| `src/copy/en-GB.json` | Every word on screen, in one file to edit by hand (see its `_readme`). `npm run check:copy` checks it against the code |
| `src/config/locations.js` | Every clickable place and its room (its words are in `src/copy/en-GB.json`) |
| `src/config/characters.js` | The villagers (what they say is in `src/copy/en-GB.json`) |
| `src/config/palette.js` | One named palette; dusk and night colours are derived from it |
| `src/pixel/kit.js` | The pixel-art kit: isometric blocks, outlines, shadows, night colours, rendering to images |
| `src/pixel/world.js` | The island in tiles: the river, the walks, the pond, and where each building stands |
| `src/pixel/buildings.js` | One sprite per building |
| `src/pixel/sprites.js`, `props.js` | Big Ben, trees, pigeons, lamps, boats and villagers |
| `src/pixel/font.js` | A 5×7 pixel font for the signs |
| `src/pixel/map.js` | Assembles the map (one `<g id="loc-…">` per building) |
| `src/pixel/interior.js` | The room kit: floor, walls, windows, furniture, seated people |
| `src/pixel/interiors.js` | One cosy isometric room per building, and who's in it |
| `src/map/` | A few helpers left from the first, hand-drawn map |
| `src/ui/` | Pan/zoom, paper panel, HUD, speech bubbles, day/night, dragging villagers, `room.js` (stepping inside) |
| `src/notes/` | What you read beside each room: turns its data into HTML, and wires up anything interactive |
| `src/data/` | The only place rooms get data from. `index.js` answers each room; `live.js` has one loader per room; `api.js` fetches and caches; `mock.js` is the sample data for the two rooms with no feed |
| `src/config/dates.js` | Big dates no API publishes (the Budget, the King's Speech, by-elections): add them by hand when announced |
| `src/auth/` | Members: who’s logged in and their profile (`index.js`), Supabase (`supabase.js`) and the in-browser stand-in (`demo.js`) |
| `src/config/avatar.js` | The colours members can choose for their character, the default look, and the username rule |
| `src/pixel/walk.js` | Where you can walk, and the way from A to B (always over the bridge) |
| `src/ui/members.js`, `players.js`, `login.js`, `avatar-editor.js` | The log-in button and screens, the character designer, members on the map, and talking |
| `supabase/` | The database setup and the two email templates |
| `scripts/check-art.mjs` | `npm run check:art`: is anyone in a room hidden behind furniture, or walking through it? |
| `api/` | The allowlist of APIs, and the production proxy |

Plain JavaScript, Vite, no framework. Fonts (Patrick Hand, Nunito) are
self-hosted through `@fontsource`, so nothing is fetched from Google.

## Rooms

Each location id has a room in `src/pixel/interiors.js` and notes in
`src/notes/`. When you step inside, `roomData(id)` from `src/data/index.js`
is passed to both. The room is drawn straight away and redrawn when the data
arrives (the Commons benches take the parties' colours, for instance); if an
API can't be reached, the notes show a pigeon with a “Try again” button.

A room is built with `makeRoom` and furniture from the kit, each piece
outlined and stacked back to front. Anything that moves or talks (Larry the
cat, the fire) is an `actor`, layered on top so it can animate; click one to
hear what it says. What a place does and what it works with come from `does`
and `links` in `src/config/locations.js`.

## Propose a bill

From Your office you can name a bill and follow it through a simulated
Parliament (`src/bill/`). `sim.js` works out the whole journey from the bill's
name and a seed, so it's the same every time you look: thirteen stages from
white paper to Royal Assent, each on a sitting day, with made-up debates and
votes split by the real parties' seats. Stages open one at a time on a
calendar (`ui.js`); each day shows what happened, why the stage exists, the
papers as pixel art (`art.js`: the white paper, the bill as each House prints
it, and the Act with the Royal Assent stamp), and how any vote split. Once a
bill is under way, the villagers on the map talk about it. Only the name is
yours: no legislation is generated, and nothing leaves your browser.

## Members: logging in, characters and the shared map

Anyone can wander the map and go inside. **Members** can also propose a bill,
search Hansard, search for MPs and follow bills, and they get a character of
their own on the map: click the ground to walk there (over the bridge if it’s
across the river), press the speech-bubble button (or Enter) to say
something, and see every other member who’s logged in.

How logging in works: you enter your email. If you’re new, you’re emailed a
**link** to finish signing up, which brings you back to choose a username and
design your character (skin, hair and t-shirt colour; if you don’t choose,
you’re pale with dark hair and a dark blue t-shirt). After that, logging in
emails you a **six-digit code** to type in. You can change how you look in
Your office.

The backend is [Supabase](https://supabase.com) (accounts, profiles, and
Realtime for who’s where and what they say), and the emails go out through
[Brevo](https://www.brevo.com) as Supabase’s email sender.

### Setting it up

1. **Supabase project.** Create one, then in *SQL Editor* run
   `supabase/migrations/0001_members.sql`. That makes the `profiles` table
   (with row-level security: members can read everyone’s username and look,
   and change only their own) and lets only signed-in members use the shared
   map channel. Under *Realtime → Settings*, turn off *Allow public access*.
2. **Keys.** The project URL and publishable (anon) key are in `.env`,
   which is committed, so the dev server and every build use them. They’re
   meant to be public; what they can do is limited by the row-level security.
   To point a copy at another project, put its two values in `.env.local`
   (see `.env.example`), which overrides `.env` and isn’t committed.
3. **Brevo as the sender.** In Brevo, verify the address you’ll send from and
   create an SMTP key (*SMTP & API*). In Supabase, *Authentication → Emails →
   SMTP Settings*: turn on custom SMTP with host `smtp-relay.brevo.com`, port
   `587`, your Brevo SMTP login as the username and the SMTP key as the
   password. Then raise the email rate limit under *Authentication → Rate
   Limits* (the default is tiny without custom SMTP).
4. **The two emails.** In *Authentication → Emails → Templates*, paste
   `supabase/templates/confirm-signup.html` into **Confirm signup** (the
   link for new members) and `supabase/templates/magic-link.html` into
   **Magic Link** (the code for returning members). The subject lines are in
   a comment at the top of each file.
5. **Redirects.** In *Authentication → URL Configuration*, set the *Site URL*
   to your live address and add `http://localhost:5173` to the redirect URLs.

Without the two keys, `npm run dev` uses a stand-in that runs entirely in your
browser (`src/auth/demo.js`): nothing is emailed, the code or sign-up link is
shown on screen instead, and each browser tab can be a different member, so
you can try two people on the map at once. A production build without the
keys simply has logging in switched off.

## Add a new building

1. Add an entry to `LOCATIONS` in `src/config/locations.js`: an `id`, a
   `name`, a short `sign` and the room it opens, with the words themselves
   under `locations.<id>` in `src/copy/en-GB.json`.
2. Say where it stands in `PLACES` in `src/pixel/world.js`, usually with
   `bank(v, side, dist)`: `v`, how far down the map; `side`, which bank
   (-1 left, 1 right); and `dist`, how far from the middle of the river.
3. Draw it in `src/pixel/buildings.js` and add it to `BUILDINGS`. Build it
   from `walls`, `windows`, `door` and `roof` (isometric blocks, lit from the
   top left), and finish with `done`, giving the middle of its footprint, the
   footprint itself and where its sign should hang.

That’s it: the map sorts it into the scene, gives it a sign, a night
version, hover, focus and click, and a path to the riverside walk.

## Where the data comes from

| Room | Source |
| --- | --- |
| Commons | What’s On (today’s business), Commons Votes (divisions, how an MP voted), Members (seats, MP search, postcode lookup) |
| Lords | What’s On, Lords Votes, Bills (ping-pong) |
| Committee Corridor | Committees (evidence sessions and inquiries) |
| Big Ben | What’s On (recesses, sitting days for PMQs) and `src/config/dates.js` |
| Downing Street | GOV.UK Search (Number 10’s latest), Members (government posts) |
| The Cabinet | GOV.UK Content (the Cabinet and departments), GOV.UK Search (each department’s news and open consultations) |
| Opposition Office | Members (opposition posts, seats), Commons Votes (opposition days) |
| The Thames | Bills (new bills), legislation.gov.uk (new statutory instruments), Petitions |
| The Library | Hansard (search) |
| Quango Quarter | GOV.UK Content and Search (the bodies listed in `BODIES` in `src/data/live.js`) |
| Your office | Commons Votes, Bills, Members (party seats for the simulated votes); your bill and what you follow are kept in your browser |
| My MP note | Members (postcode lookup) |

Answers are cached for a few minutes in the browser (and at the edge, through
the proxy), so moving between rooms is quick and the APIs aren’t hammered.
A request gives up after 12 seconds, and rooms that draw on several APIs show
whatever arrived.

## Security

- The proxy (`api/parl.js`) forwards GET requests only, to the hosts in
  `api/_upstreams.js`, on plain paths (no `..` or encoded slashes). It only
  passes on JSON, refuses redirects to other hosts and very large answers,
  and gives up after 15 seconds.
- `vercel.json` sends a strict Content Security Policy and other security
  headers. `npm run build && npm run preview` serves the build with the same
  headers, so they can be checked locally.
- Everything from an API is escaped before it reaches the page; colours must
  be plain hex. Anything read back from browser storage is checked first.

## Licence and attribution

Unofficial. Not affiliated with or endorsed by UK Parliament or the UK
Government. All drawings are original; no official crests, portcullis or
GOV.UK branding are used.

Contains Parliamentary information licensed under the
[Open Parliament Licence v3.0](https://www.parliament.uk/site-information/copyright-parliament/open-parliament-licence/).
Contains public sector information licensed under the
[Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).
