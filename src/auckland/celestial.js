// Local clocks use the IANA zone even on computers set to another
// timezone. Astronomy is measured in UTC from noon on 1 January 2000.
// See US Naval Observatory, Computing Approximate Solar Coordinates,
// and Schlyter's low-precision lunar elements and perturbations.
import {home} from './archive.js'
import {latLon,gridConvergence} from './coordinates.js'

const radians=Math.PI/180,day=86400000,hr=3600000
const sin=x=>Math.sin(x*radians),cos=x=>Math.cos(x*radians)
const atan=(a,b)=>Math.atan2(a,b)/radians
export const zone='Pacific/Auckland'
const formatter=new Intl.DateTimeFormat('en-GB',{
  timeZone:zone,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',
  hour:'2-digit',minute:'2-digit',second:'2-digit'
})
const pad=n=>String(n).padStart(2,'0')
export const formatTime=mins=>pad(Math.floor(mins/60)%24)+':'+pad(Math.floor(mins)%60)

export function cityDate(time){
  const fields={}
  for(const {type,value} of formatter.formatToParts(time))if(type!=='literal')fields[type]=+value
  const {year,month,day,hour,minute,second}=fields
  const wall=Date.UTC(year,month-1,day,hour,minute,second)
  const offset=Math.round((wall-time)/hr)
  return {date:year+'-'+pad(month)+'-'+pad(day),minutes:hour*60+minute,
    hours:hour+(minute+(second+((time%1000+1000)%1000)/1000)/60)/60,
    offset,zone:offset===13?'NZDT':'NZST',wall}
}
export function cityInstant(date,minutes,preferred=13){
  const midnight=Date.parse(date+'T00:00:00Z')
  if(!Number.isFinite(midnight)||!Number.isFinite(minutes)||
     new Date(midnight).toISOString().slice(0,10)!==date)return NaN
  const wall=midnight+Math.round(minutes*60000)
  // NZ daylight saving skips an hour in September and repeats one in
  // April. Preserve the existing side of a repeated hour while scrubbing.
  // Spring's missing hour is resolved forwards, matching a wall clock.
  for(const offset of [preferred,12,13]){
    const candidate=wall-offset*hr
    if(cityDate(candidate).offset===offset)return candidate
  }
  return wall-12*hr
}

export function observer(x,z){
  const [lat,lon]=latLon(x,z)
  // Rotate true north through grid convergence and the scene basis.
  const yaw=home.angle-gridConvergence(x,z)
  return {x,z,lat,lon,s:Math.sin(yaw),c:Math.cos(yaw),sl:sin(lat),cl:cos(lat)}
}

export function horizontal(site,east,north){
  return [site.c*east+site.s*north,site.s*east-site.c*north]
}

function body(site,theta,tilt,longitude,latitude=0,parallax=0){
  const ex=cos(latitude)*cos(longitude),ey=cos(latitude)*sin(longitude),ez=sin(latitude)
  const y=ey*cos(tilt)-ez*sin(tilt),z=ey*sin(tilt)+ez*cos(tilt)
  const east=y*cos(theta)-ex*sin(theta)
  const equator=ex*cos(theta)+y*sin(theta)
  const north=site.cl*z-site.sl*equator
  const up=site.sl*z+site.cl*equator-parallax
  const azimuth=(atan(east,north)+360)%360
  const altitude=atan(up,Math.hypot(east,north))
  let refraction=0
  if(altitude> -2&&altitude<85){
    const a=Math.max(-.76,altitude)
    refraction=1.02/(60*Math.tan(radians*(a+10.3/(a+5.11))))*Math.min(1,altitude+2)
  }
  const apparent=altitude+refraction
  const [x,w]=horizontal(site,sin(azimuth),cos(azimuth))
  return {altitude,apparent,azimuth,vector:[x*cos(apparent),sin(apparent),w*cos(apparent)]}
}

export function ephemeris(time,site,onlySun=false){
  const j=(time-Date.UTC(2000,0,1,12))/day
  const tilt=23.439-.00000036*j
  const solarAnomaly=(357.529+.98560028*j)%360
  const mean=(280.459+.98564736*j)%360
  const lambda=mean+1.915*sin(solarAnomaly)+.02*sin(2*solarAnomaly)
  const theta=(280.46061837+360.98564736629*j+site.lon)%360
  const sun=body(site,theta,tilt,lambda)
  // USNO low-precision Sun–Earth distance (AU). Reuse the mean
  // anomaly already computed for ecliptic longitude.
  // https://aa.usno.navy.mil/faq/sun_approx
  sun.longitude=lambda
  sun.distanceAU=1.00014-.01671*cos(solarAnomaly)-.00014*cos(2*solarAnomaly)
  if(onlySun)return sun

  const t=j+1.5
  const node=(125.1228-.0529538083*t)%360
  const perigee=(318.0634+.1643573223*t)%360
  const m=(115.3654+13.0649929509*t)%360
  const e=.0549
  let anomaly=m
  for(let i=0;i<3;i++)anomaly-=(anomaly-m-e*sin(anomaly)/radians)/(1-e*cos(anomaly))
  const px=cos(anomaly)-e,py=Math.sqrt(1-e*e)*sin(anomaly)
  const arg=atan(py,px)+perigee
  const a=m+perigee,D=a+node-mean
  const lon=node+atan(sin(arg)*cos(5.1454),cos(arg))
    -1.274*sin(m-2*D)+.658*sin(2*D)-.186*sin(solarAnomaly)
    -.059*sin(2*(m-D))-.057*sin(m-2*D+solarAnomaly)+.053*sin(m+2*D)
    +.046*sin(2*D-solarAnomaly)+.041*sin(m-solarAnomaly)-.035*sin(D)
    -.031*sin(m+solarAnomaly)-.015*sin(2*(a-D))+.011*sin(m-4*D)
  const lat=Math.asin(sin(arg)*sin(5.1454))/radians-.173*sin(a-2*D)
    -.055*sin(m-a-2*D)-.046*sin(m+a-2*D)+.033*sin(a+2*D)+.017*sin(2*m+a)
  const r=60.2666*Math.hypot(px,py)-.58*cos(m-2*D)-.46*cos(2*D)
  const moon=body(site,theta,tilt,lon,lat,1/r)
  moon.lit=(1-cos(lon-lambda)*cos(lat))*.5
  return {sun,moon,sidereal:theta}
}

export function sunlightHours(date,site){
  const crossing=(start,rising)=>{
    // Standard sea-level sunrise or sunset, upper limb with refraction.
    let a=cityInstant(date,start),b=cityInstant(date,start+720)
    while(b-a>1000){
      const mid=(a+b)*.5
      if((ephemeris(mid,site,true).altitude>-.833)===rising)b=mid
      else a=mid
    }
    return cityDate((a+b)*.5+30000).minutes
  }
  return {sunrise:crossing(0,true),sunset:crossing(720,false)}
}
