# WeatherAIQ — Weather Forecast & AQI Intelligence
React + Vite frontend and Node.js/Express backend. Requires Node.js 18+ (20+ recommended), npm and internet. No API key required for Open-Meteo's noncommercial free API.

## Run in VS Code
Extract ZIP and open WeatherAIQ folder. Open terminal:
```
cd backend
npm install
npm start
```
Keep it running. Open a second terminal from the project root:
```
cd frontend
npm install
npm run dev
```
Open the localhost URL printed by Vite (normally http://localhost:5173).

## Features
Global city search, current modeled weather, 24-hour and 7-day forecasts, US AQI and six pollutants, recent daily AQI trend, interactive location map, in-app health/rain guidance, saved cities in browser storage, CSV export, Celsius/Fahrenheit. Backend caches weather responses for five minutes. Data from Open-Meteo; map from OpenStreetMap.

## Scope and limitations
This is a runnable source-code implementation inspired by the supplied neon UI, not a pixel-perfect reproduction. No MongoDB, login/JWT, background push notifications, radar or global heatmap layers are implemented in this version. Map shows selected city AQI only. AQI history is modeled, not station measurements. API network access is needed. Dependencies and live APIs have not been end-to-end tested in the generation environment. For commercial use check provider terms.
