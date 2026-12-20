# AutoGuard AI

Vehicle health monitoring demo. Simulated sensors, live problem detection, safe driving distance, plain-language fault explanations, and PDF and CSV reports. Final Year Project, BSSE, NUML Islamabad.

## Run the demo

You need Node.js 22.12 or newer. Run these once, with internet:

```
npm install
npm run build
```

Then start it any time, no internet needed:

```
npm run preview
```

Open http://localhost:4173 in Chrome or Edge.

## Demo timing

The demo clock runs 10x faster than real driving. After you pick a scenario on the Dashboard:

| Scenario | What happens | Time |
|---|---|---|
| Normal Operation | Stays All Good | |
| Coolant Overheat | Reaches Stop Now | about 40 s |
| Low Oil Pressure | Reaches Stop Now | about 30 s |
| Battery Drain | Reaches Stop Now | about 60 s |
| High Engine Load | Reaches Stop Now | about 20 s |

Switching back to Normal Operation clears the problem within about 30 seconds. Refreshing the page starts a new session and resets the settings.

## For developers

- `npm run dev` starts the development server on http://localhost:5173
- `npm test` runs the unit tests
- `src/core` holds the detection and distance logic, with no React in it
- `src/data/thresholds.json` holds the sensor limits

Map data © OpenStreetMap contributors, available under the Open Database License. The map tiles are stored in `public/map-tiles`, so the map works offline.
