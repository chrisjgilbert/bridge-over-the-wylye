# The Bridge Over the River Wylye

[Watch the live board](https://the-bridge-over-the-river-wylye.gentleyarrow4.chatgpt.site)

A read-only, illustrated train board for Sherrington Viaduct in Wiltshire.
Two railway tickets count down to the next passenger service from Warminster
and Salisbury. The steam train is part of the winter scene. The modern trains
appear near the predicted crossing time. Reduced motion follows the device setting.

![An illustrated view of the snowy Wylye valley at sunset](public/valley.png)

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

`components/Scene.tsx` draws the snowfall, lights, water and steam.
`components/Trains.tsx` contains the SVG rolling stock.
`app/page.tsx` and `app/globals.css` lay out the tickets and countdowns.

Original project code is released under the [MIT licence](LICENSE). The
AI-generated landscape is included for reuse with the project. DM Sans and
Fraunces have their own SIL Open Font Licences in `public/`. Dependencies,
operator marks and rail data are subject to their respective terms.
Trainiac uses data from Network Rail Infrastructure Limited and Rail Delivery
Group, including National Rail’s Darwin feed. Trainiac permits personal,
non-commercial projects. Check [its terms](https://github.com/trainiac-hq/docs#terms-of-use)
and any other data licences before deploying your own copy.
