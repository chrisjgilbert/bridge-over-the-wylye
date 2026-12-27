# The Bridge Over the River Wylye

[Watch the live board](https://the-bridge-over-the-river-wylye.gentleyarrow4.chatgpt.site)

A read-only, illustrated train board for Sherrington Viaduct in Wiltshire.
Two railway tickets count down to the next passenger service from Warminster
and Salisbury. The little steam train is decorative and travels both ways between services. The modern trains
appear near the predicted crossing time. Reduced motion follows the device setting.

![Sherrington Viaduct in spring, with a blue tit, lambs and ducklings](public/scenes/spring.webp)

## The river through the year

Try the nine paintings below. These links change the illustration only. The clock
and both train tickets continue to follow the railway feed. Use the footer link
to return to the automatic scene.

| Season | Fair | Rain | Another view |
| --- | --- | --- | --- |
| Spring | [Bluebells](https://the-bridge-over-the-river-wylye.gentleyarrow4.chatgpt.site/?scene=spring) | [Ducklings](https://the-bridge-over-the-river-wylye.gentleyarrow4.chatgpt.site/?scene=spring-rain) | [Mist](https://the-bridge-over-the-river-wylye.gentleyarrow4.chatgpt.site/?scene=spring-mist) |
| Summer | [Kingfisher](https://the-bridge-over-the-river-wylye.gentleyarrow4.chatgpt.site/?scene=summer) | [Wet meadow](https://the-bridge-over-the-river-wylye.gentleyarrow4.chatgpt.site/?scene=summer-rain) | [Storm](https://the-bridge-over-the-river-wylye.gentleyarrow4.chatgpt.site/?scene=summer-storm) |
| Autumn | [Fox and heron](https://the-bridge-over-the-river-wylye.gentleyarrow4.chatgpt.site/?scene=autumn) | [October rain](https://the-bridge-over-the-river-wylye.gentleyarrow4.chatgpt.site/?scene=autumn-rain) | [Overcast](https://the-bridge-over-the-river-wylye.gentleyarrow4.chatgpt.site/?scene=autumn-cloud) |
| Winter | [Robin](https://the-bridge-over-the-river-wylye.gentleyarrow4.chatgpt.site/?scene=winter) | [Otter](https://the-bridge-over-the-river-wylye.gentleyarrow4.chatgpt.site/?scene=winter-rain) | [Snow](https://the-bridge-over-the-river-wylye.gentleyarrow4.chatgpt.site/?scene=winter-snow) |

Seasons change in March, June, September and December on London time.
The server checks [Open-Meteo](https://open-meteo.com/) for the weather code
and day or night at the viaduct, normally every 15 minutes while the page is in use.
If unavailable, the current hourly forecast from [MET Norway](https://api.met.no/weatherapi/locationforecast/2.0/documentation) provides the scene. The footer credits the active provider.
These are [modelled conditions](https://open-meteo.com/en/docs), licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The site maps them to
illustrations, changing light and animated effects. Art is interpretive. There
is no camera or weather sensor at the bridge. If reports are unavailable for
an hour, the seasonal illustration stays on screen without a weather claim.

The viaduct draws on [Network Rail's photographs](https://sacuksprodnrdigital0001.blob.core.windows.net/westbury-toolkit/Westbury%20winter%20drop-in%20slideshow.pdf#page=4)
and the [restoration project](https://www.alltask.co.uk/wp-content/uploads/2025/03/case-study-sherrington-viaduct.pdf).
The landscape, wildlife and viewpoint are original interpretations of the Wylye valley.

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
