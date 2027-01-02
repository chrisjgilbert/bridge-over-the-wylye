# The Bridge Over the River Wylye

[Sherrington · River Wylye](https://bridgeoverthewylye.com) · [Richmond · River Thames](https://bridgeoverthewylye.com/richmond)

A read-only, illustrated train board for two riverside walks. Choose **Sherrington**
or **Richmond** above the painting. Each opens its own local weather, live tickets
and timetable. The routes share no visitor state or stored preferences.

At Sherrington Viaduct in Wiltshire, two railway tickets count down to the next passenger or goods service from Warminster
and Salisbury. The little steam train is decorative and travels both ways between services. The modern trains
appear near the predicted crossing time. Reduced motion follows the device setting.

![A blue tit in the bluebells and a shaggy brown dog on the woodland path under Sherrington Viaduct](public/scenes/spring.webp)

## Richmond Railway Bridge

The Richmond board shows South Western Railway passenger trains from Twickenham
and Richmond. Each direction uses a separate Trainiac departures query. A stop at
St Margarets is optional, so faster services appear too. Waterloo trains can
travel either way. The westbound ticket includes the loop via Kingston or
Hounslow when listed. The station sequence determines the direction.

We interpolate between the nearest available station times on the
[Waterloo–Reading line](https://www.railwaycodes.org.uk/elrs/_mileages/r/rdg1.shtm).
The model places the middle of the bridge approximately 47 chains beyond
Richmond towards St Margarets. The model carries a delay across the section
when a forecast is missing. These are estimates without a sensor at the bridge.

The server reuses the latest London board for 30 seconds per Worker, separately
from Sherrington. The browser refreshes every 31 seconds when visible. A second
overlapping request fills in later services when the first 100 end before midnight.
Tomorrow covers only the available part of the next 24 hours. Richmond uses
none of the paid Realtime Trains allowance. Freight, the steam diary and
the seven-day calendar remain specific to Sherrington.

The swans, rowing boat and dog share one Thames watercolour. Seasonal light
and animated weather change with the time of day. Decorative painted trains
cross between predicted services. Near a crossing the animation follows the
tickets, including both directions together. The train drawings are illustrative.

![The river and the dog at Richmond Railway Bridge](public/scenes/richmond.webp)

## On a phone

Add either board to the Home Screen to launch **Wylye Trains** or **Richmond
Trains** in its own window. Each manifest opens that bridge in local weather. A connection is required
for fresh estimates. No offline train data or push subscription is installed.

## The Wylye through the year

Open **Scenes** by the clock to choose a season, the weather and the time of
day. The 22 paintings combine with animated light and weather to make 96
views of the woodland walk. Selecting a view changes only the illustration.
The train feed and clock stay live. The dog perks up as the illustrated steam
engine and approaching services pass. Look for a kingfisher on dry days,
ducklings in spring, fireflies after dusk in summer and falling autumn conkers.
On Christmas Eve, watch the tender for presents. The winter snow night preview
lets you see them year-round. **Use local weather** returns to Sherrington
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
at each bridge, normally every 15 minutes while the page is in use.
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

## Run the open-source edition

Use Node.js 24 and npm. This repository includes the source, tests, fonts, artwork
and a standard Next.js entry point. No database or API key is required.

```sh
npm install
npm test
npm run dev
```

Open http://localhost:3000. For a production build run `npm run build` and
`npm start`. A server is needed for the rail feed. The hosted edition uses a
Cloudflare Worker, with the same React components and forecasting logic.
Publishing on GitHub does not deploy anything to the hosted site.

## Train timetable

The timetable below the tickets always shows both directions in time order.
The free board shows upcoming passenger trains within a rolling 24 hours.
Tomorrow is a partial view. The walk suggestion picks the busiest remaining
15 minutes between 08:00 and 18:00 UK time. It checks every minute, requires
at least two trains and picks the earliest window in a tie. Passenger trains
and reported goods trains count equally. The card shows the first and last
estimated train crossings in that window.
The tickets round up to whole minutes. The clock still shows local seconds.

Trainiac station activity and individual train reports let us recognise a
subset of already moving goods trains. We check for an actual departure,
a compatible reporting number, a running train and known endpoints either
side of the bridge. Coverage is incomplete. The route and times are inferred.
Allow roughly 9 minutes from Warminster or 18 from Salisbury for goods.
Quarry and aggregate locations suggest stone traffic, including empty returns.
The number of wagons, colours and loads in the drawing are illustrative.

With detailed Realtime Trains access, the server matches dated service IDs
and working times at both stations, including non-stopping passes. The next
seven days can be browsed. RTT paths marked as running only when required
appear as Optional. They can take a ticket once the approach station reports
the movement. A reported train replaces a matching nearby plan. Container
terminal names suggest intermodal traffic, including empty returns.
Other planned goods trains count down until the estimated
crossing, with a warning that they may not run. Only reported freight can
trigger a passing animation or count towards a walk. Confirmed services
take priority over a planned path in the same minute.
The timetable shows one row for planned paths with the same direction,
destination and load type within two minutes of the earliest path.
A generic freight alternative may share an engineering slot. Stone stays separate.
Reported trains stay separate. Engineering labels require a recognised civil
engineering schedule between Eastleigh East Yard and Westbury Down T.C. in either direction.
The yellow rail wagons are illustrative.

For passengers and freight alike, the server looks up working passes at
Upton Lovell (UPTNLOV) and Wylye AHB (WYLYAHB). It places the bridge 2,546
yards along the 8,140-yard section from Upton Lovell and applies the delay
at the approach station. This assumes a constant speed between the passes.
Missing, out-of-order or unusable passes fall back to the station estimate.
The two extra timetable requests are shared across all services and cached
for an hour per date and Worker. They never confirm a train is running.

The detailed board reuses results for 200 seconds and stops displaying a
report after five minutes. Date lookups are cached separately. These caches
reduce API use, but multiple Worker instances can still share the same quota.
If detailed access fails, the current board falls back to Trainiac.
No API key is needed for the basic board.

### Monitoring the Hobbyist plan

Filter server logs for `RTT remaining` to see the provider's remaining
minute, hour, day and week allowances on location responses. The monitor uses
the [RTT rate headers](https://github.com/realtimetrains/api-specification/blob/main/specification/main.yml).
No credentials or raw responses are logged by this monitor. When headers
are absent, local rolling counters still apply. These cover location calls
per Worker, with caps of 10/minute, 100/hour, 1,000/day and 10,000/week.
Calendar requests leave 10% of each longer budget for live updates, and
optional local pass lookups leave 3%. A minute with a pending live refresh
reserves two calls. Future dates are cached for 30 minutes on the Worker.
A 429 pauses upstream calls according to Retry-After. Multiple cold instances
can still compete for quota. There is no central usage database.

## Steam specials

The diary is curated in `lib/specials.ts`. Run `npm run steam:review` weekly
to list upcoming trips, links and entries due for review. Look for newly
advertised routes as well. Recheck every 30 days, weekly inside a fortnight
and daily in the final two days. Update `checked` after verifying each entry.
The diary marks overdue checks. Check the linked operator itinerary
for steam haulage specifically between Salisbury and Westbury. Check again
near departure and remove cancellations or changes of route or traction.
Use the UK date of the local leg. Past entries drop out automatically.
These are possible visits inferred from the route. They never generate
countdowns, animations or walk recommendations from a tour date alone.

## How the estimates work

- At Sherrington, `lib/rail.ts` filters for direct passenger trains calling at both WMN and SAL.
  It screens out cancelled services and looks back 25 minutes for trains already
  travelling between the two stations.
- The starting estimates are 7 minutes after Warminster and 14 minutes after
  Salisbury. The code scales these intervals when both station times are known.
  These are estimates, and slow running, skipped stops, diversions and engineering
  work may cause omissions or errors. There is no detector on the bridge.
- `server/board.ts` requests data from [Trainiac](https://github.com/trainiac-hq/docs)
  with a 45-second server cache. The browser checks about every 50 seconds while
  the page is visible. A failed check retries after 6, then 15 seconds.
  A recent report stays visible during retries until its freshness limit.
  Weather previews never supply train times or substitute example journeys.
- To try detailed mode with a [Realtime Trains NG](https://api-portal.rtt.io/)
  access token, set the server-only environment variable `RTT_TOKEN` and restart.
  For a refresh token use `RTT_REFRESH_TOKEN` instead.
  An eligible token may supply the leading class and number of coaches. The exact
  paint scheme is unknown. The drawings show representative liveries.
  Never put tokens in the source, client environment or an issue.
- The board is read-only. It does not log sightings or ask for visitor locations.
  Use official railway information when travelling. Never rely on these estimates
  to decide when to cross the railway.

## Files and reuse

`components/Scene.tsx` draws the train lights and steam.
`components/Atmosphere.ts` animates the seasons, weather, birds and water.
`lib/motion.ts` ties wheel rotation, coupling rods, steam and lights to travel along the track.
`components/Trains.tsx` contains the SVG rolling stock.
`components/RichmondScene.tsx` and `components/PaintedTrain.tsx` draw the Thames scene.
`components/BridgeBoard.tsx`, `app/globals.css` and `app/bridges.css` lay out the navigation, tickets and countdowns.

Original project code is released under the [MIT licence](LICENSE). The
AI-generated landscapes are included for reuse with the project. DM Sans and
Fraunces have their own SIL Open Font Licences in `public/`. Dependencies,
operator marks and rail data are subject to their respective terms.
Trainiac uses data from Network Rail Infrastructure Limited and Rail Delivery
Group, including National Rail’s Darwin feed. Trainiac permits personal,
non-commercial projects. Check [its terms](https://github.com/trainiac-hq/docs#terms-of-use)
and any other data licences before deploying your own copy.

## Design tools

Run `npm run design:install` to add [Impeccable](https://impeccable.style/)
to a Codex checkout. This optional command installs project-local tools
without hooks. The website runs independently of them. See [DESIGN.md](DESIGN.md)
for the visual conventions and checks.
