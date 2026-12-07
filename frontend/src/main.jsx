import React,{useState,useEffect} from 'react';
import{createRoot}from'react-dom/client';
import{CloudSun,CloudRain,Cloud,Sun,Moon,Wind,Droplets,Gauge,MapPin,Search,LayoutDashboard,CalendarDays,Leaf,Map,ChartNoAxesCombined,Bell,Bookmark,Download,Settings,RefreshCw}from'lucide-react';
import{AreaChart,Area,XAxis,YAxis,Tooltip,ResponsiveContainer}from'recharts';
import{MapContainer,TileLayer,CircleMarker,Popup,useMap}from'react-leaflet';
import'leaflet/dist/leaflet.css';
import './style.css';
const initial={name:'Raipur',admin1:'Chhattisgarh',country:'India',latitude:21.25,longitude:81.63};
const nav=[['Dashboard',LayoutDashboard],['Forecast',CalendarDays],['Air Quality',Leaf],['Maps',Map],['Analytics',ChartNoAxesCombined],['Alerts',Bell],['Locations',Bookmark],['Reports',Download],['Settings',Settings]];
const fmt=(v)=>v==null?'—':Math.round(v);
const desc=c=>c===0?'Clear sky':c<=2?'Partly cloudy':c===3?'Overcast':c<=48?'Fog':c>=95?'Thunderstorm':'Rain / precipitation';
function WIcon({code,night=false,size=32}){let I=code===0?(night?Moon:Sun):code<=2?CloudSun:code<=48?Cloud:CloudRain;
return <I size={size} className="weathericon"/>}function category(a){return a==null?['Unavailable','#999']:a<=50?['Good','#36df8c']:a<=100?['Moderate','#f5d84b']:a<=150?['Unhealthy for sensitive groups','#ffad42']:a<=200?['Unhealthy','#ff626e']:a<=300?['Very unhealthy','#b17aff']:['Hazardous','#a83858']}
function Recenter({place}){const map=useMap();
useEffect(()=>{map.setView([place.latitude,place.longitude],9)},[place,map]);
return null}function Graph({data,color,keyName}){return <ResponsiveContainer width="100%" height={160}><AreaChart data={data}><defs><linearGradient id={keyName} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity={.55}/><stop offset="100%" stopColor={color} stopOpacity={0}/></linearGradient></defs><XAxis dataKey="label" stroke="#aab3d2" fontSize={10}/><YAxis stroke="#aab3d2" fontSize={10}/><Tooltip contentStyle={{background:'#151c38',border:'1px solid #777'}}/><Area type="monotone" dataKey="value" stroke={color} fill={`url(#${keyName})`} strokeWidth={3} connectNulls={false}/></AreaChart></ResponsiveContainer>}
function App(){const[place,setPlace]=useState(initial),[page,setPage]=useState('Dashboard'),[q,setQ]=useState(''),[results,setResults]=useState([]),[data,setData]=useState(null),[error,setError]=useState(''),[searchError,setSearchError]=useState(''),[loading,setLoading]=useState(true),[refresh,setRefresh]=useState(0),[unit,setUnit]=useState('C'),[saved,setSaved]=useState(()=>{try{return JSON.parse(localStorage.getItem('waiq-saved')||'[]')}catch{return []}});
useEffect(()=>{localStorage.setItem('waiq-saved',JSON.stringify(saved))},[saved]);
useEffect(()=>{let controller=new AbortController();
setLoading(true);
setError('');
setData(null);
fetch(`/api/weather?lat=${place.latitude}&lon=${place.longitude}`,{signal:controller.signal}).then(async r=>{let d=await  r.json();
if(!r.ok)throw Error(d.error);
return d}).then(setData).catch(e=>{if(e.name!=='AbortError')setError(e.message)}).finally(()=>{if(!controller.signal.aborted)setLoading(false)});
return()=>controller.abort()},[place,refresh]);
useEffect(()=>{let c=new AbortController();
setSearchError('');
setResults([]);
if(q.trim().length<2)return;
let t=setTimeout(()=>fetch('/api/search?q='+encodeURIComponent(q),{signal:c.signal}).then(async r=>{if(!r.ok)throw Error('Search unavailable');
return r.json();
}).then(response => {
    if (c.signal.aborted) return;
    const findCities = value => {
        if (Array.isArray(value)) return value.filter(city => city && typeof city.name === 'string' && city.latitude != null && city.longitude != null);
        if (!value || typeof value !== 'object') return [];
        for (const item of Object.values(value)) {
            const cities = findCities(item);
            if (cities.length) return cities;
        }
        return [];
    };
    const cities = findCities(response);
    setResults(cities);
    if (!cities.length) setSearchError('No matching cities found');
}).catch(e=>{if(e.name!=='AbortError')setSearchError(e.message)}),350);
return()=>{clearTimeout(t);
c.abort()}},[q]);
let w=data?.weather,a=data?.air,c=w?.current,aq=a?.current?.us_aqi,[status,color]=category(aq),temp=v=>v==null?'—':`${Math.round(unit==='F'?v*1.8+32:v)}°`;
let start=w?.hourly?.time?.findIndex(t=>t>=(c?.time ?? "").slice(0,13)+':00')??0;
start=Math.max(0,start);
let hourly=w?.hourly?.time?.slice(start,start+24).map((t,i)=>({label:t.slice(11),value:w.hourly.temperature_2m[start+i]==null?null:Math.round(unit==='F'?w.hourly.temperature_2m[start+i]*1.8+32:w.hourly.temperature_2m[start+i]),code:w.hourly.weather_code[start+i]}))||[];
let days=w?.daily?.time?.map((t,i)=>({label:new Date(t+'T12:00:00').toLocaleDateString('en',{weekday:'short'}),code:w.daily.weather_code[i],max:w.daily.temperature_2m_max[i],min:w.daily.temperature_2m_min[i],rain:w.daily.precipitation_probability_max[i]}))||[];
let groups={};
a?.hourly?.time?.forEach((t,i)=>{let v=a.hourly.us_aqi?.[i];
if(v!=null&&t<=(a.current?.time ?? ""))(groups[t.slice(0,10)]??=[]).push(v)});
let trend=Object.entries(groups).map(([t,vs])=>({label:t.slice(5),value:Math.round(vs.reduce((x,y)=>x+y,0)/vs.length)}));
let pollutants=[['PM2.5','pm2_5'],['PM10','pm10'],['NO₂','nitrogen_dioxide'],['SO₂','sulphur_dioxide'],['O₃','ozone'],['CO','carbon_monoxide']];
function select(p){setPlace(p);
setQ('');
setResults([]);
setPage('Dashboard')}function 
save(){if(!saved.some(s=>s.latitude===place.latitude&&s.longitude===place.longitude))setSaved([...saved,place])}function report(){if(!data)return;
let rows=[['City','Local time','Temperature C','US AQI'],[place.name,c.time,c.temperature_2m,aq]];
let csv=rows.map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n');
let url=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));
let link=document.createElement('a');
link.href=url;
link.download='weather-report.csv';
link.click();
URL.revokeObjectURL(url)}const show=(...p)=>page==='Dashboard'||p.includes(page);
return <div className="shell"><aside><div className="brand"><CloudSun size={40}/>Weather<span>AIQ</span></div><small>WEATHER · AIR · ANALYTICS</small><nav>{nav.map(([n,I])=><button key={n} className={page===n?'active':''} onClick={()=>setPage(n)}><I size={19}/>{n}</button>)}</nav><div className="sidefoot">GLOBAL INTELLIGENCE<br/>Open-Meteo data</div></aside><main><header><div><h1>{page==='Dashboard'?'Weather & AQI Intelligence':page}</h1><p>Real-time weather · Air quality · Global insights</p></div><div className="search"><Search size={18}/><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search city, country..."/>{((results?.length ?? 0)>0||searchError)&&<div className="results">{searchError}{(results ?? []).map(p=><button key={p.id} onClick={()=>select(p)}>{p.name}, {p.admin1}, {p.country}</button>)}</div>}</div><button title="Refresh" onClick={()=>setRefresh(x=>x+1)}><RefreshCw size={19}/></button></header>{loading&&<p role="status">Loading live data…</p>}{error&&<p role="alert">{error}. Check internet and backend, then refresh.</p>}{show('Forecast','Air Quality')&&<div className="grid two">{show('Forecast')&&<section className={`hero ${
    !c ? '' :
    c.weather_code >= 95 ? 'storm' :
    [71,73,75,77,85,86].includes(c.weather_code) ? 'snow' :
    c.weather_code >= 51 ? 'rain' :
    c.weather_code >= 1 ? 'cloudy' :
    c.is_day === 0 ? 'night' : 'sunny'
}`}>
    <div className="weather-effects" aria-hidden="true">
    {Array.from({ length: 40 }, (_, i) => (
        <span
            key={i}
            style={{
                '--x': `${i * 37 % 100}%`,
                '--y': `${i * 23 % 100}%`,
                '--delay': `${-i * 0.23}s`,
                '--speed': `${1 + i % 4}s`
            }}
        />
    ))}
</div>
    <h2><MapPin/>{place.name}, {place.admin1||place.country}</h2><small>{c?.time||'Awaiting data'} (local time)</small><div className="heroBody"><div><div className="big">{temp(c?.temperature_2m)}{unit}</div><h3>{c?desc(c.weather_code):'—'}</h3><p>Feels like {temp(c?.apparent_temperature)}</p></div>{c&&<WIcon code={c.weather_code} night={!c.is_day} size={100}/>}<div className="metrics"><p><Droplets/>Humidity <b>{fmt(c?.relative_humidity_2m)}%</b></p><p><Wind/>Wind <b>{fmt(c?.wind_speed_10m)} km/h</b></p><p><Gauge/>Pressure <b>{fmt(c?.surface_pressure)} hPa</b></p></div></div><button onClick={save}><Bookmark size={15}/> Save location</button></section>}{show('Air Quality')&&<section><h2><Leaf/>Air Quality Index (US)</h2><div className="airbody"><div><div className="gauge" style={{'--aq':color}}><strong>{fmt(aq)}</strong></div><p style={{color}}>{status}</p></div><div className="pollutants">{pollutants.map(([n,k])=><div key={k}><small>{n}</small><b>{a?.current?.[k]??'—'} <small>µg/m³</small></b></div>)}</div></div></section>}</div>}{show('Forecast')&&<div className="grid two"><section><h2>24-Hour Forecast</h2><Graph data={hourly} color="#b78bff" keyName="temp"/></section><section><h2>7-Day Forecast</h2><div className="days">{days.map((d,i)=><div key={i}><b>{d.label}</b><WIcon code={d.code}/><strong>{temp(d.max)} / {temp(d.min)}</strong><small>{d.rain??'—'}% rain</small></div>)}</div></section></div>}{show('Maps','Analytics','Air Quality','Alerts')&&<div className="grid three">{show('Maps')&&<section><h2><Map/>Location & AQI Map</h2><MapContainer center={[place.latitude,place.longitude]} zoom={9} style={{height:205,borderRadius:12}}><Recenter place={place}/><TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/><CircleMarker center={[place.latitude,place.longitude]} radius={15} pathOptions={{color,fillOpacity:.7}}><Popup>{place.name}: US AQI {fmt(aq)}</Popup></CircleMarker></MapContainer></section>}{show('Analytics','Air Quality')&&<section><h2>AQI Trend · Daily mean</h2><Graph data={trend} color="#ffad42" keyName="aqi"/><small>Recent modeled air quality; today may be partial.</small></section>}{show('Alerts','Air Quality')&&<section><h2><Bell/>Health & Weather Insights</h2><p style={{color}}>{status}</p><p>{aq==null?'Air quality unavailable.':aq>150?'Reduce prolonged or heavy outdoor exertion.':aq>100?'Sensitive groups should reduce prolonged outdoor exertion.':'Check local conditions before outdoor activity.'}</p><p>Rain probability today: {days[0]?.rain??'—'}%</p><small>In-app guidance, not official emergency alerts.</small></section>}</div>}{page==='Locations'&&<section><h2>Saved locations</h2>{saved.length===0&&<p>No saved locations yet.</p>}{saved.map((p,i)=><div className="saved" key={i}><button onClick={()=>select(p)}>{p.name}, {p.country}</button><button onClick={()=>setSaved(saved.filter((_,j)=>j!==i))}>Remove</button></div>)}</section>}{page==='Reports'&&<section><h2>Export current weather report</h2><button disabled={!data} onClick={report}><Download size={18}/> Download CSV</button></section>}{page==='Settings'&&<section><h2>Temperature units</h2><button className={unit==='C'?'active':''} onClick={()=>setUnit('C')}>Celsius</button> <button className={unit==='F'?'active':''} onClick={()=>setUnit('F')}>Fahrenheit</button></section>}<footer>Weather and air quality models: <a href="https://open-meteo.com/">Open-Meteo</a> · AQI uses US scale · Data may differ from local monitoring stations.
    </footer>
    <div className="developer-watermark">
    <span>DESIGNED & DEVELOPED BY</span>
    <h3>Aman Singh</h3>
    <p>MCA · Developer & UI/UX Designer</p>
    <small>© 2026 WeatherAIQ</small>
</div>
    </main></div>};
createRoot(document.getElementById('root')).render(<App/>);


