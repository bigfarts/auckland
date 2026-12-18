import {roofs,airportPoint,intBays} from './airport-plan.js'
import {transferRoute} from './airport-access.js'
import {guide,coveredLight} from './airport-wayfinding.js'

// End posts belong on the open perimeter of a canopy junction. Avoid
// dropping a second row across the adjoining path, kerb or terminal door.
export function pathSupport(f,key,u,v){
  // At the west end of the Transport Hub the last shelter span
  // hangs from the concrete deck over the pick-up area.
  if(u>0&&u<223&&v>.1&&v<69.88)return false
  for(const p of roofs){
    if(p===key)continue
    const [x,z,a,b,width]=p
    const tx=a-x,tz=b-z,l=Math.hypot(tx,tz)
    const t=((u-x)*tx+(v-z)*tz)/l
    const d=((v-z)*tx-(u-x)*tz)/l
    if(t>-.173&&t<l+.173&&Math.abs(d)<width*.5-.197)return false
  }
  if(u>-39&&u<232&&v>54){
    for(let i=1;i<transferRoute.length;i++){
      const [x,z]=transferRoute[i-1],[a,b]=transferRoute[i]
      const tx=a-x,tz=b-z,l=tx*tx+tz*tz
      const t=Math.min(1,Math.max(0,((u-x)*tx+(v-z)*tz)/l))
      if(Math.hypot(u-x-t*tx,v-z-t*tz)<1.157)return false
    }
  }
  if(u<100&&v>30)for(const bay of intBays){
    const [t,d]=bay.near(u,v)
    if(t>-.138&&t<bay.length+.138&&d> -2.813)return false
  }
  if(!f.far){
    const s=f.b.region.roadAt(...airportPoint(u,v),5,r=>r.k<=9&&!(r.flags&6))
    if(s&&s.d<s.road.half+.248)return false
  }
  return true
}

const arrivals=['International Arrivals','Ngā Taunga mai i Tāwāhi',0]
const departures=['International Departures','Ngā Wehenga ki Tāwāhi',0]
const domestic=['Domestic terminal','Follow the green line',0]
const international=['International terminal','Follow the green line',0]
const hub=['Transport Hub','Pick-up   •   Parking',0]
const signs={
  0:[[.31,['International terminal','Arrivals   •   Departures',0],['Off-site shuttles','P60 parking',0]],
     [.738,['Arrivals','International terminal',0],['Transport Hub','Pick-up   •   Drop-off',1]]],
  1:[[.46,['Public transport','Buses   •   Terminal transfer',0],['International terminal','Departures',0]]],
  5:[[.561,departures,hub]],
  6:[[.54,departures,hub]],
  7:[[.471,arrivals,domestic]],
  8:[[.394,arrivals,domestic]],
  17:[[.478,domestic,international]],
  18:[[.376,domestic,international]]
}

export function pathSigns(f,key,at,distance,y){
  const [x,z,a,b,width]=key
  const records=signs[roofs.indexOf(key)]
  if(!records)return
  const angle=Math.atan2(b-z,a-x)+Math.PI*.5
  for(const [t,first,reverse]of records){
    const [u,,v]=at(t*distance,0,y)
    const scale=Math.min(1,width*.194)
    const h=y-.937*scale
    if(h-f.floor(u,v)<2.48)continue
    guide(f,u,v,angle,y+.057,h,Math.min(width*.812,4.587),first,reverse,scale)
  }
}

export function pathLighting(f,key,t,d,at,length,h,sequence){
  const [x,z,a,b,width]=key
  const [u,,v]=at(t+length*.5,d,h)
  const projection=width>5.4?.77:.46
  coveredLight(f,u,v,h-.027,length*projection,.097,Math.atan2(b-z,a-x),
    width>4.5||sequence%2===0)
}
