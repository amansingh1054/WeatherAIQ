import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';

const app = express();

app.use(cors());

const weatherCache = new Map();
const searchCache = new Map();
const pendingRequests = new Map();
const cooldowns = new Map();

const WEATHER_CACHE_TIME = 15 * 60 * 1000;
const SEARCH_CACHE_TIME = 60 * 60 * 1000;
const COOLDOWN_TIME = 30 * 60 * 1000;
const MAX_STALE_TIME = 24 * 60 * 60 * 1000;

function saveCache(cache, key, data) {
    if (cache.size >= 500 && !cache.has(key)) {
        cache.delete(cache.keys().next().value);
    }

    cache.set(key, {
        time: Date.now(),
        data
    });
}

async function get(url) {
    const provider = new URL(url).hostname;

    if ((cooldowns.get(provider) || 0) > Date.now()) {
        const error = new Error('Weather provider temporarily rate limited');

        error.status = 429;

        throw error;
    }

    if (pendingRequests.has(url)) {
        return pendingRequests.get(url);
    }

    const request = (async () => {
        const response = await fetch(url, {
            signal: AbortSignal.timeout(30000)
        });

        if (!response.ok) {
            const details = await response.text();

            console.error('API Status:', response.status);
            console.error('API Error:', details);

            if (response.status === 429) {
                cooldowns.set(
                    provider,
                    Date.now() + COOLDOWN_TIME
                );
            }

            const error = new Error(
                `Weather provider error: ${response.status}`
            );

            error.status = response.status;

            throw error;
        }

        return response.json();
    })();

    pendingRequests.set(url, request);

    try {
        return await request;
    } finally {
        pendingRequests.delete(url);
    }
}

app.get('/api/version', (req, res) => {
    res.json({
        app: 'WeatherAIQ',
        version: '3.0'
    });
});

app.get('/api/search', async (req, res) => {
    const q = String(req.query.q || '').trim();

    if (q.length < 2) {
        return res.json([]);
    }

    const key = q.toLowerCase();
    const cached = searchCache.get(key);

    if (
        cached &&
        Date.now() - cached.time < SEARCH_CACHE_TIME
    ) {
        return res.json(cached.data);
    }

    try {
        const data = await get(
            'https://geocoding-api.open-meteo.com/v1/search?count=8&name=' +
            encodeURIComponent(q)
        );

        const results = data.results || [];

        saveCache(searchCache, key, results);

        return res.json(results);
    } catch (error) {
        if (
            cached &&
            Date.now() - cached.time < MAX_STALE_TIME
        ) {
            return res.json(cached.data);
        }

        return res.status(
            error.status === 429 ? 429 : 502
        ).json({
            error: error.message
        });
    }
});

app.get('/api/weather', async (req, res) => {
    const lat = Number(req.query.lat);
    const lon = Number(req.query.lon);

    if (
        !req.query.lat ||
        !req.query.lon ||
        !Number.isFinite(lat) ||
        !Number.isFinite(lon) ||
        Math.abs(lat) > 90 ||
        Math.abs(lon) > 180
    ) {
        return res.status(400).json({
            error: 'Invalid coordinates'
        });
    }

    const key = `${lat},${lon}`;
    const cached = weatherCache.get(key);

    if (
        cached &&
        Date.now() - cached.time < WEATHER_CACHE_TIME
    ) {
        return res.json({
            ...cached.data,
            cached: true,
            stale: false,
            updatedAt: new Date(cached.time).toISOString()
        });
    }

    try {
        const params =
            `latitude=${lat}&longitude=${lon}&timezone=auto`;

        const weatherURL =
            'https://api.open-meteo.com/v1/forecast?' +
            params +
            '&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,surface_pressure,is_day' +
            '&hourly=temperature_2m,weather_code,precipitation_probability,visibility' +
            '&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max' +
            '&forecast_days=7';

        const airURL =
            'https://air-quality-api.open-meteo.com/v1/air-quality?' +
            params +
            '&current=us_aqi,pm2_5,pm10,nitrogen_dioxide,sulphur_dioxide,ozone,carbon_monoxide' +
            '&hourly=us_aqi' +
            '&past_days=5&forecast_days=2';

        const [weather, air] = await Promise.all([
            get(weatherURL),
            get(airURL)
        ]);

        const data = {
            weather,
            air
        };

        saveCache(weatherCache, key, data);

        return res.json({
            ...data,
            cached: false,
            stale: false,
            updatedAt: new Date().toISOString()
        });
    } catch (error) {
        if (
            cached &&
            Date.now() - cached.time < MAX_STALE_TIME
        ) {
            return res.json({
                ...cached.data,
                cached: true,
                stale: true,
                updatedAt: new Date(cached.time).toISOString()
            });
        }

        return res.status(
            error.status === 429 ? 429 : 502
        ).json({
            error: error.message
        });
    }
});

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const frontendPath = path.join(
    __dirname,
    '../frontend/dist'
);

app.use(express.static(frontendPath));

app.get('/', (req, res) => {
    res.sendFile(
        path.join(frontendPath, 'index.html')
    );
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, '0.0.0.0', () => {
    console.log(
        `WeatherAIQ API running on port ${PORT}`
    );
});