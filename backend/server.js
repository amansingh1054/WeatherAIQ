import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';import cors from 'cors';
const app=express();app.use(cors());const cache=new Map();
app.get('/api/version', (req, res) => {
    res.json({
        app: 'WeatherAIQ',
        version: '2.0'
    });
});
async function get(url) {
    const response = await fetch(url, {
        signal: AbortSignal.timeout(30000)
    });

    if (!response.ok) {
        const details = await response.text();

        console.error("API URL:", url);
        console.error("API Status:", response.status);
        console.error("API Error:", details);

        throw new Error(
            `Weather provider error: ${response.status}`
        );
    }

    return response.json();
}
app.get('/api/search',async(req,res)=>{try{let q=String(req.query.q||'').trim();if(q.length<2)return res.json([]);let d=await get('https://geocoding-api.open-meteo.com/v1/search?count=8&name='+encodeURIComponent(q));res.json(d.results||[])}catch(e){res.status(502).json({error:e.message})}});
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const frontendPath = path.join(__dirname, '../frontend/dist');

app.use(express.static(frontendPath));

app.get('/', (req, res) => {
    res.sendFile(path.join(frontendPath, 'index.html'));
});
app.get('/api/weather',async(req,res)=>{try{let lat=Number(req.query.lat),lon=Number(req.query.lon);if(!req.query.lat||!req.query.lon||!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)return res.status(400).json({error:'Invalid coordinates'});let key=`${lat},${lon}`,old=cache.get(key);if(old&&Date.now()-old.time<300000)return res.json(old.data);let p=`latitude=${lat}&longitude=${lon}&timezone=auto`;let [weather,air]=await Promise.all([get('https://api.open-meteo.com/v1/forecast?'+p+'&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,surface_pressure,is_day&hourly=temperature_2m,weather_code,precipitation_probability,visibility&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max&forecast_days=7'),get('https://air-quality-api.open-meteo.com/v1/air-quality?'+p+'&current=us_aqi,pm2_5,pm10,nitrogen_dioxide,sulphur_dioxide,ozone,carbon_monoxide&hourly=us_aqi&past_days=5&forecast_days=2')]);let data={weather,air};if(cache.size>200)cache.clear();cache.set(key,{time:Date.now(),data});res.json(data)}catch(e){res.status(502).json({error:e.message})}});const PORT = process.env.PORT || 5000;

app.listen(PORT, '0.0.0.0', () => {
    console.log(`WeatherAIQ API running on port ${PORT}`);
});
