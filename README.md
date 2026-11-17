# The Westminster Village

An unofficial, explorable storybook map of Westminster. Each building is a
doorway into live UK parliamentary and government data.

**Status: phase 2 (interiors and live data).** The map is isometric pixel
art. Clicking a building steps inside it: a cosy isometric room with its own
address (`#/commons`, `#/downing`…), an explanation of what the place does and
how it works with the others, and live data from UK Parliament and GOV.UK
where there's an open feed. Pressure Groups has no shared feed, so its
stalls (real groups, and what each has done lately) are kept by hand. The
Planning Office has no feed yet and shows made-up **sample data** with a
stamp saying so.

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
The people among them stay put for 20 seconds, then walk home on their own,
round the buildings and over the bridge if they need to (`src/ui/homing.js`).
Pigeons, ducks and the cat are happy wherever they land.

## How it’s put together

| Where | What |
| --- | --- |
| `src/copy/en-GB.json` | Every word on screen, in one file to edit by hand (see its `_readme`). Leave a piece of text empty (`""`) and the element that held it disappears. `npm run check:copy` checks it against the code |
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
| `src/ui/` | Pan/zoom, paper panel, HUD, speech bubbles, day/night, dragging villagers (`dragsprites.js`) and their walk home (`homing.js`), keeping everyone in depth order (`depth.js`), escaping text for the page (`html.js`), `room.js` (stepping inside) |
| `src/notes/` | What you read beside each room: turns its data into HTML, and wires up anything interactive |
| `src/data/` | The only place rooms get data from. `index.js` answers each room; `live.js` has one loader per room; `api.js` fetches and caches; `mock.js` is the sample data for the Planning Office |
| `src/config/dates.js` | Big moments no API publishes (summits, decisions, elections, the Spending Review), each with how sure its date is: Big Ben lists the next ten. Add them by hand when announced |
| `src/config/reviews.js` | Big independent reviews Big Ben watches for (Milburn, Timms, Casey): add one by hand when it's commissioned, and GOV.UK says when it's out |
| `src/config/pressure.js` | The ten pressure groups round the ring, and a link to what each has done lately: update by hand |
| `src/auth/` | Who you are: this browser’s identity and character (`index.js`), and Supabase (`supabase.js`) |
| `src/config/avatar.js` | The colours members can choose for their character, the default look, and the username rule |
| `src/pixel/walk.js` | Where you can walk, and the way from A to B (always over the bridge) |
| `src/ui/members.js`, `players.js`, `avatar-editor.js` | The Join in button, the character designer, everyone on the map, and talking |
| `supabase/` | The database setup, and a clean-up for old identities |
| `scripts/check-art.mjs` | `npm run check:art`: is anyone in a room hidden behind furniture, or walking through it? |
| `api/` | The allowlist of APIs, and the production proxy |

**Boxes come in two styles**, both pixel-drawn with a thick dark edge:
isometric slabs (`isoFrame` in `src/ui/pixelui.js`) for anything floating
over the map (the title, My MP, the buttons, the side panel and the say
box), and flat cards with a hard shadow for anything inside a panel or a
room. New boxes should be one or the other.

Plain JavaScript, Vite, no framework. The font (Nunito) is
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

## Characters and the shared map

Anyone can wander the map and go inside. Make a **character** (a username,
and a choice of skin, hair and t-shirt colour; the default is pale skin, dark
hair and a dark blue t-shirt) and you also appear on the map with your
username under you, see everyone else who’s here, and can talk to them. You
can also then propose a bill, search Hansard, search for MPs and follow bills.

There are no accounts, emails or passwords. The first time you make a
character, your browser is given an identity of its own (a Supabase
*anonymous sign-in*), and it remembers you from then on. Use another browser,
or clear the site’s data, and you’d make a new character. *Start again* in
Your office forgets you on purpose. Your office is also where you change how
you look: once you've made a character, there's no character button on the
map.

On the map: click the ground to walk there (over the bridge if it’s across
the river), and press the speech-bubble button (or Enter) to say something.
What you say floats above your head for a few seconds; it isn’t stored
anywhere.

How it works:

- **Who you are:** a Supabase anonymous identity, kept by your browser.
- **Your character:** a row in the `profiles` table, so usernames are unique
  across everyone. Row-level security lets everyone read characters but only
  change their own. It’s also kept in your browser.
- **Who’s here, where they are, what they say:** Supabase Realtime on one
  private channel, `village`: *presence* for who’s here and where they’re
  walking, *broadcast* for what they say. Only browsers with an identity can
  join it.
- **At most 30 at once** (`MAX_IN_VILLAGE` in `src/ui/members.js`). Everyone
  on the channel carries the time they joined; the first 30 share the map.
  Anyone after that is told the village is full, leaves the channel (so they
  add no load), can still look round on their own, and tries again every
  minute or so. Each browser also sends no more than five Realtime messages a
  second, and where you're walking at most a few times a second.
- If Supabase can’t be reached, your character still works in your own
  browser; you just can’t see anyone else, and the site says so.

### Setting it up

1. **Supabase project.** The project URL and publishable key are in `.env`,
   which is committed (they’re public by design; what they can do is limited
   by the row-level security). To use another project, put its two values in
   `.env.local` (see `.env.example`).
2. **Database.** In *SQL Editor*, run `supabase/migrations/0001_members.sql`
   once (the `profiles` table and the rules for the map channel), then
   `0002_start_again.sql` (lets *Start again* delete your character, freeing
   the username).
3. **Anonymous sign-ins.** In *Authentication → Sign In / Providers*, turn on
   **Allow anonymous sign-ins**. That’s what gives each browser its identity.
   Supabase limits how many a single connection can make per hour
   (*Authentication → Rate Limits*), which keeps spam down.
4. **Realtime.** Leave *Allow public access* off (*Realtime → Settings*): the
   map uses a private channel.

Anonymous identities pile up in *Authentication → Users* over time. To clear
out ones that haven’t been back for a few months (and their characters), run
`supabase/cleanup.sql` now and then.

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
| Big Ben | What’s On (recesses, sitting days for PMQs), `src/config/dates.js`, and GOV.UK Search (independent reports: the reviews in `src/config/reviews.js`, and any just published) |
| Downing Street | GOV.UK Search (Number 10’s latest), Members (government posts) |
| The Cabinet | GOV.UK Content (the Cabinet and departments), GOV.UK Search (each department’s news and open consultations) |
| Opposition Office | Members (opposition posts, seats), Commons Votes (opposition days) |
| The Library | Hansard (search) |
| Quango Quarter | GOV.UK Content and Search (the bodies listed in `BODIES` in `src/data/live.js`) |
| Treasury | GOV.UK Search (its latest news, and the most recent Budget's collection) |
| Pressure Groups | Kept by hand in `src/config/pressure.js` (no shared feed) |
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
- Everything from an API, another member or browser storage is escaped
  (`esc` in `src/ui/html.js`) before it reaches the page; links must be plain
  `https://` addresses (`safeUrl`), colours plain hex, and ids whole numbers.
  Anything read back from browser storage is checked first.
- The limit of 30 on the shared map is kept by each browser, which is enough
  to stop ordinary crowds overloading Realtime but not someone determined to
  misbehave: the hard ceiling is Supabase's own limit on Realtime connections
  for the project's plan.

## Licence and attribution

Unofficial. Not affiliated with or endorsed by UK Parliament or the UK
Government. All drawings are original; no official crests, portcullis or
GOV.UK branding are used.

Contains Parliamentary information licensed under the
[Open Parliament Licence v3.0](https://www.parliament.uk/site-information/copyright-parliament/open-parliament-licence/).
Contains public sector information licensed under the
[Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).
