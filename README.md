# The Bridge Over the River Wylye

[Watch the live board](https://bridgeoverthewylye.com)

An illustrated train board and public train book for Sherrington Viaduct in Wiltshire.
Two railway tickets count down to the next passenger service from Warminster
and Salisbury. The little steam train is decorative and travels both ways between services. The modern trains
appear near the predicted crossing time. Reduced motion follows the device setting.

![A blue tit in the bluebells and a shaggy brown dog on the woodland path under Sherrington Viaduct](public/scenes/spring.webp)

## The river through the year

Open **Scenes** by the clock to choose a season, the weather and the time of
day. The 22 paintings combine with animated light and weather to make 96
views of the woodland walk. Selecting a view changes only the illustration.
The train feed and clock stay live. **Use local weather** returns to Sherrington
as it is now. A shared preview keeps its settings in the URL.

| Season | Morning | Afternoon | Evening | Night |
| --- | --- | --- | --- | --- |
| Spring | [First light](https://bridgeoverthewylye.com/?scene=spring-clear-morning) | [Ducklings in the rain](https://bridgeoverthewylye.com/?scene=spring-rain-afternoon) | [Overcast](https://bridgeoverthewylye.com/?scene=spring-cloud-evening) | [Tawny owl](https://bridgeoverthewylye.com/?scene=spring-clear-night) |
| Summer | [Morning mist](https://bridgeoverthewylye.com/?scene=summer-mist-morning) | [Kingfisher](https://bridgeoverthewylye.com/?scene=summer-clear-afternoon) | [Sunset](https://bridgeoverthewylye.com/?scene=summer-clear-evening) | [Barn owl](https://bridgeoverthewylye.com/?scene=summer-clear-night) |
| Autumn | [First light](https://bridgeoverthewylye.com/?scene=autumn-clear-morning) | [Overcast](https://bridgeoverthewylye.com/?scene=autumn-cloud-afternoon) | [Rain](https://bridgeoverthewylye.com/?scene=autumn-rain-evening) | [Hedgehog](https://bridgeoverthewylye.com/?scene=autumn-clear-night) |
| Winter | [Hoar frost](https://bridgeoverthewylye.com/?scene=winter-clear-morning) | [Snow](https://bridgeoverthewylye.com/?scene=winter-snow-afternoon) | [Storm](https://bridgeoverthewylye.com/?scene=winter-storm-evening) | [Christmas snow](https://bridgeoverthewylye.com/?scene=winter-snow-night) |

Use `?scene=season-weather-period` with the names below. The short links from
earlier versions of the board still work.

- Seasons are `spring`, `summer`, `autumn` and `winter`.
- Weather choices are `clear`, `cloud`, `rain`, `mist`, `storm` and `snow`.
- Times are `morning`, `afternoon`, `evening` and `night`.

Seasons follow London time. The board checks the light every minute, using
[NOAA's solar equations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF)
to estimate sunrise and sunset at the bridge. Morning starts at sunrise,
afternoon at noon in London, and evening runs from 75 minutes before sunset
to 25 minutes after. The moon, wildlife and colours are artistic details.

The server checks [Open-Meteo](https://open-meteo.com/) for the weather code
at the viaduct, normally every 15 minutes while the page is in use.
If unavailable, the current hourly forecast from [MET Norway](https://api.met.no/weatherapi/locationforecast/2.0/documentation) provides the scene. The footer credits the active provider.
These are [modelled conditions](https://open-meteo.com/en/docs), licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The site maps them to
illustrations, changing light and animated effects. Art is interpretive. There
is no camera or weather sensor at the bridge. If reports are unavailable for
an hour, the board still follows local light and season without a weather claim.

The paintings are based on the woodland walk at Sherrington. The narrow stream
runs to the left of the path, which passes beneath the right-hand span. Look
for the cream panels, green steel girders and the little brown dog. The view
has been widened and the deck drawn level to let the trains cross the screen.
Only the finished illustrations are distributed with this project.

## Stamping a ticket

Choose **We saw it!** when you see a train. Select a service estimated to
cross up to 90 seconds from now or in the past 20 minutes, where the feed
lists it. For freight, steam, railtours and unlisted trains, add a sighting
by hand for any minute in the last hour. Check the time and direction,
choose a playful nickname and press **Stamp public ticket**. The little
guard celebrates after the server saves the ticket. The speaker button
mutes the whistle. The animated steam train and demo services never create
tickets automatically.

**Anyone can read the book and add a ticket.** Pick a made-up nickname
of up to 16 letters. There are no passwords, profiles, verified identities,
free-text notes or location requests. The last nickname and sound preference
stay in this browser. An HttpOnly cookie lets the same browser undo a stamp
for up to a year, unless the cookie is cleared. The book stores a digest of
this random browser key. The public API returns no keys or digests.
Tickets persist until removed. Anyone using the same browser can undo them.

The counter groups service stamps by the feed’s service reference and
direction. Manual stamps use the selected minute, direction and train type.
These totals are approximate. The book rejects repeat stamps for the same
nickname and journey, ignoring case. The server limits each browser to
12 stamps per ten minutes and the entire book to 80 in that interval.
Nicknames use a letter-only check and have no pre-publication moderation.

## How the site fits together

- React and TypeScript render the board, illustrated ticket book and scene
  picker. SVG draws trains and animal details over WebP paintings. A canvas
  adds rain, lights, steam and river reflections. The dog and companion
  stay in the landscape throughout the seasons.
- The hosted version uses Vinext on a Cloudflare Worker. Its three same-origin
  endpoints serve crossings, weather and stamps. The first two cache short-lived
  readings in the running Worker. The book uses a persistent Cloudflare D1
  database. Each write uses a prepared statement with a unique constraint
  for the train and nickname. The book reads 12 tickets per page.
- The server checks a selected service against its timetable. It records
  the estimated crossing time for listed trains or the observer’s chosen time
  for manual sightings. Local season follows the UK clock. Nearby sightings
  can include the current modelled weather. Scene previews never supply data
  for stamps. There are no freight or steam notification subscriptions.
- This GitHub edition runs on Next.js with Node's SQLite driver. Its folder
  contains the same interface, forecast code and stamping logic, with separate
  data. The hosted site and database are managed separately from this repository.

## Run the open-source edition

Use Node.js 24 and npm. This repository includes the source, tests, fonts, artwork
and a standard Next.js entry point. No separate database server or API key is required. The first book request creates a local .wylye.sqlite file. Keep it on a writable, persistent disk outside public/. Set WYLYE_DB to override its path.

```sh
npm install
npm test
npm run dev
```

Open http://localhost:3000. For a production build run `npm run build` and
`npm start`. A server is needed for the rail feed. The hosted edition uses a
Cloudflare Worker, with the same React components and forecasting logic.
Publishing on GitHub does not deploy anything to the hosted site.

## How the estimates work

- `lib/rail.ts` filters for direct passenger trains calling at both WMN and SAL.
  It screens out cancelled services and looks back up to 40 minutes for trains already
  travelling between the two stations.
- The starting estimates are 7 minutes after Warminster and 14 minutes after
  Salisbury. The code scales these intervals when both station times are known.
  These are estimates, and slow running, skipped stops, diversions and engineering
  work may cause omissions or errors. There is no detector on the bridge.
- `server/board.ts` requests data from [Trainiac](https://github.com/trainiac-hq/docs)
  with a 45-second server cache. The browser checks about every 50 seconds while
  the page is visible. A demo timetable appears if the first refresh fails.
  If an established feed drops, live estimates are withdrawn.
- To try detailed mode with a [Realtime Trains NG](https://api-portal.rtt.io/)
  access token, set the server-only environment variable `RTT_TOKEN` and restart.
  An eligible token may supply the leading class and number of coaches. The exact
  paint scheme is unknown. The drawings show representative liveries.
  Never put tokens in the source, client environment or an issue.
- Use official railway information when travelling. Never rely on these estimates
  to decide when to cross the railway.

## Files and reuse

`components/Scene.tsx` draws the train lights and steam.
`components/Atmosphere.ts` animates the seasons, weather, birds and water.
`lib/motion.ts` ties wheel rotation, coupling rods, steam and lights to travel along the track.
`components/Trains.tsx` contains the SVG rolling stock.
`app/page.tsx` and `app/globals.css` lay out the tickets and countdowns.

Original project code is released under the [MIT licence](LICENSE). The
AI-generated landscapes are included for reuse with the project. DM Sans and
Fraunces have their own SIL Open Font Licences in `public/`. Dependencies,
operator marks and rail data are subject to their respective terms.
Trainiac uses data from Network Rail Infrastructure Limited and Rail Delivery
Group, including National Rail’s Darwin feed. Trainiac permits personal,
non-commercial projects. Check [its terms](https://github.com/trainiac-hq/docs#terms-of-use)
and any other data licences before deploying your own copy.
