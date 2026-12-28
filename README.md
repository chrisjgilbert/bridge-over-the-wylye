# The Bridge Over the River Wylye

[Watch the live board](https://bridgeoverthewylye.com)

A read-only, illustrated train board for Sherrington Viaduct in Wiltshire.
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

## Little guard’s ticket

Look for the dog’s red scarf on the path. The picture ticket below the train
times has a visitor to find in each season. Spring brings a bumblebee, summer
a blue butterfly, autumn a hedgehog and winter a robin. The pictures match
even on a narrow phone screen. Count the two red carriages behind the steam
engine together, or use their picture on the ticket when the engine is away.
These clues are for pointing and counting aloud. Nothing is scored or saved.

The scarf catches a glint as the steam engine passes. The original paintings
with neckwear keep it. The others use two small details from those paintings,
clipped to the fabric in `components/OnThePath.tsx`. The ticket and scene
share `walkDetails` in `lib/landscape.ts` and the ticket reuses the steam
train’s carriage drawings.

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

## How the estimates work

- `lib/rail.ts` filters for direct passenger trains calling at both WMN and SAL.
  It screens out cancelled services and looks back 25 minutes for trains already
  travelling between the two stations.
- The starting estimates are 7 minutes after Warminster and 14 minutes after
  Salisbury. The code scales these intervals when both station times are known.
  These are estimates, and slow running, skipped stops, diversions and engineering
  work may cause omissions or errors. There is no detector on the bridge.
- `app/api/crossings/route.ts` requests data from [Trainiac](https://github.com/trainiac-hq/docs)
  with a 45-second server cache. The browser checks about every 50 seconds while
  the page is visible. A demo timetable appears if the first refresh fails.
  If an established feed drops, live estimates are withdrawn.
- To try detailed mode with a [Realtime Trains NG](https://api-portal.rtt.io/)
  access token, set the server-only environment variable `RTT_TOKEN` and restart.
  An eligible token may supply the leading class and number of coaches. The exact
  paint scheme is unknown. The drawings show representative liveries.
  Never put tokens in the source, client environment or an issue.
- The public version does not log sightings or ask visitors for their location.
  Use official railway information when travelling. Never rely on these estimates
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
