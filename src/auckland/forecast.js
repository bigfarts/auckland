// An optional, fixed city-centre weather feed. Never send the player's
// coordinates or request geolocation. Offline play has its own presets.
const endpoint='https://api.open-meteo.com/v1/forecast'
const fields=['temperature_2m','relative_humidity_2m','dew_point_2m','precipitation',
  'weather_code','cloud_cover','cloud_cover_low','cloud_cover_mid','visibility',
  'wind_speed_10m','wind_direction_10m','wind_gusts_10m']
export const weatherURL=endpoint+'?latitude=-36.8485&longitude=174.7633&current='+[...fields,'cloud_cover_high'].join(',')+
  '&wind_speed_unit=ms&timeformat=unixtime&timezone=Pacific%2FAuckland'
const bound=(n,l,h)=>Math.max(l,Math.min(h,n))

export function readForecast(response,now=Date.now()){
  const v=response?.current
  if(!v||!fields.every(field=>Number.isFinite(v[field]))||!Number.isFinite(v.time)||
     !Number.isFinite(v.interval)||v.interval<=0||Math.abs(v.time*1000-now)>5400000)
    throw Error('The Auckland report is incomplete or out of date')
  const rate=Math.max(0,v.precipitation)*3600/v.interval
  const rain=bound(Math.sqrt(rate/12),0,1)
  // https://open-meteo.com/en/docs
  // The three reported areas can overlap. Preserve the total for the
  // controls and each modelled layer for atmospheric transport.
  // A report missing the optional upper layer can still drive the sky.
  const cover=bound(v.cloud_cover/100,0,1)
  const layered=[v.cloud_cover_low,v.cloud_cover_mid,v.cloud_cover_high]
    .every(x=>Number.isFinite(x)&&x>=0&&x<=100)
  const fog=v.weather_code===45||v.weather_code===48
  return {
    issued:v.time*1000,temperature:v.temperature_2m,humidity:v.relative_humidity_2m,
    totalCloud:v.cloud_cover,code:v.weather_code,rate,
    wind:bound(v.wind_speed_10m,0,45),gust:bound(v.wind_gusts_10m,0,65),
    direction:v.wind_direction_10m,cloud:cover,
    cloudLow:layered?v.cloud_cover_low/100:0,cloudMid:layered?v.cloud_cover_mid/100:0,
    cloudHigh:layered?v.cloud_cover_high/100:0,layerWeight:+layered,
    base:bound(125*(v.temperature_2m-v.dew_point_2m)+(1-v.cloud_cover_low/100)*710,180,3270),
    visibility:bound(v.visibility,120,fog?970:80000),rain,
    wet:bound(.7*Math.sqrt(rain)+rain*.64+(fog?.18:0),0,1)
  }
}
export async function fetchWeather(signal){
  const data=await fetch(weatherURL,{signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'})
  if(!data.ok)throw Error('The Auckland report is unavailable')
  return readForecast(await data.json())
}
