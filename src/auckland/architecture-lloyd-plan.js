// Lloyd Elsmore Hockey Stadium. LINZ 4063808, BA32 4528.
// Survey and photography in scripts/auckland/lloyd-stadium.md.
// +u points toward the main entrance, +v toward the older green turf.
import {vicinityStamp} from './architecture-passage-stamp.js'
import {laneStamp} from './architecture-plan-stamp.js'

export const lloydID=4063808
export const lloydAxis=[13333.82754,5814.92594,Math.atan2(.83607788,.54861077)]
const [X,Z,angle]=lloydAxis,c=Math.cos(angle),s=Math.sin(angle)
export const lloydPoint=(u,v)=>[X+c*u-s*v,Z+s*u+c*v]
export const localLloyd=(x,z)=>[(x-X)*c+(z-Z)*s,(z-Z)*c-(x-X)*s]

const name='Lloyd Elsmore Hockey Stadium'
const former=[lloydID,[1314,9948,1524,10253,1395,10341,1186,10036],105,68,112,13029846,2,2,2,name,
  [],[],[222,95,45,73,443,-11,-95,45,-106,50,174,-95,45,-84,50,331],[-138,1262,10035,9,7,8]]
const ring=[]
for(const [u,v] of [[-18.92,-8.04],[18.92,-8.04],[18.92,8.04],[-18.92,8.04]]){
  const [x,z]=lloydPoint(u,v)
  ring.push(Math.round((x-13200)*10),Math.round((z-4800)*10))
}
const plan=[lloydID,ring,104,57,116,13029846,6,2,0,name,[],[]]
const signed=JSON.stringify(plan)
export const isLloyd=r=>r?.[0]===lloydID&&JSON.stringify(r)===signed
export const lloydSpans=[152312,199338,[4560,189,2833141932,plan]]

const paths=[879563196,2401621591,1220395426,1833389717,755335518,1931622291,260468846]
export function registerLloyd(objects,detailed){
  const a=objects.b.findIndex(r=>r[0]===lloydID)
  if(a<0||!objects.r||JSON.stringify(objects.b[a])!==JSON.stringify(detailed?former:former.slice(0,12))||
    vicinityStamp(objects,[objects.b[a]],9)!==1846963640)return
  for(let i=0;i<paths.length;i++){
    const row=objects.r.find(r=>r[0]===1182155689+i)
    if(!row||laneStamp(row)!==paths[i])return
  }
  objects.b[a]=JSON.parse(signed)
  return true
}

const loaded=new WeakMap()
export function lloydSite(s){
  if(s?.i!==11||s.j!==4)return false
  if(!loaded.has(s))loaded.set(s,isLloyd(s.b?.find(r=>r[0]===lloydID)))
  return loaded.get(s)
}

// The separate bridge packet puts the short ramp at path level,
// on top of the loop below. Keep any future replacement packet.
const bridge='[1182155691,12,156,2,130,50,"",[266879,116595,1047,266925,116663,1050,266970,116731,1053]]'
export const oldLloydRamp=row=>row[0]===1182155691&&JSON.stringify(row)===bridge

export const deck=13.245,edge=18.72,rim=7.94,rise=.4
// Hold the east toe just inside the mapped 1.56 m through path.
// The west toe can run to its full surveyed depth.
export const toe=v=>v>0?12.12:12
export const going=v=>(toe(v)-rim)/6
export const raised=13.555
// One intermediate tread on both sides of the higher entrance.
export const lipInner=2.53,lipOuter=2.81,middleLevel=(deck+raised)*.5
export const eastLevel=u=>raised-(u-edge)*.0835
export const westLevel=u=>deck-(-u-edge)*.104
export const aisle=u=>u<2.78||Math.abs(u-10.04)<.582

// LAZ levels break at the back of the upper connection. The three
// short round projections appear on the aerial. No use is assigned.
export const padBack=-37.16,padFront=-29.08,padStart=-28.76,padBreak=-32.07
export const landingLevel=u=>westLevel(padStart)+.048*(padStart-Math.max(padBreak,u))
export const fixtures=[[-34.49,-2.26,.92],[-33.83,.42,.96],[-30.29,-2.37,.92]]
export const bankRoots=[[26.97,2.42],[28.88,-3.38]]
export const flare=25.13,flareEnd=28.47,bankEnd=30.09
export const bankWidth=u=>1.76+Math.min(u,flareEnd)-flare

// Follow the surveyed spine of the planted ramp. The crossing at
// u=20.63 and both pitch aprons stay on the original low terrain.
const unit=t=>Math.max(0,Math.min(1,t))
export function lloydGrade(sheet,x,z,y){
  const [u,v]=localLloyd(x,z)
  if(u< -27&&u>padBack-2.35&&Math.abs(v)<5.5&&lloydSite(sheet)){
    // Put the coarse ground below the real landing. Match the lip
    // where the rear walkway meets the raised lawn.
    const w=unit((u-padBack+2.35)/1.51)*unit((-27-u)/1.36)*unit((5.5-Math.abs(v))/1.66)
    return y+w*(Math.min(y,landingLevel(u)-.198)-y)
  }
  if(u<24.85||u>53.6||Math.abs(v)>7.48||!lloydSite(sheet))return y
  const wide=unit((u-26.1)/5.1)
  const width=2.67+wide*(v<0?4.81:3.02)
  // Under the trees the top extends to ±4.2 m in the survey.
  const shoulder=unit((u-27.66)/2.16)*unit((37-u)/5.4)
  const w=unit((width-Math.abs(v))/(width-1.40-2.76*shoulder))*unit((u-24.85)/1.83)*unit((53.6-u)/3)
  // Leave the coarse grass vertices just beneath the deck, including
  // the last metre where the footway enters the service loop.
  const level=eastLevel(u)-.201
  const bed=y+w*(Math.max(y,level)-y)
  return bed+unit((2.82-Math.abs(v))/1.17)*unit((53.6-u)/1.44)*(Math.min(bed,level)-bed)
}

export const nearLloyd=(x,z)=>x>13304&&x<13368&&z>5777&&z<5863
function registered(x,z,world){
  return nearLloyd(x,z)&&lloydSite(world?.at?.(x,z))
}
export function lloydFloor(x,z,world,h){
  if(!registered(x,z,world))return
  const [u,v]=localLloyd(x,z),a=Math.abs(u),w=Math.abs(v)
  const low=h!=null&&h<11.84
  if(a>edge){
    if(u>0&&u<=52.1&&(!low||u>24.62)){
      const width=u<flare?1.76:u<=bankEnd?bankWidth(u):1.28
      if(w<=width)return eastLevel(u)
    }
    if(u<0&&u>=padStart&&w<=.77&&(!low||u< -24.27))return westLevel(u)
    if(u>=padBack&&u<padStart&&(u<=padFront?v>=-2.96&&v<=3.18:w<=.77))return landingLevel(u)
    return
  }
  if(w<=rim){
    if(low&&(a<1.5||a>18.32))return
    if(u>=16.14&&w<lipOuter)return w<lipInner?raised:middleLevel
    return deck
  }
  if(w>toe(v)||a<1.5||a>18.38)return
  const half=aisle(a)?2:1
  return deck-rise*Math.ceil((w-rim)*half/going(v))/half
}

export function lloydBlocked(x,z,r,h,world){
  if(!registered(x,z,world))return false
  const [u,v]=localLloyd(x,z),a=Math.abs(u),w=Math.abs(v)
  if(a<16.14+r&&w<5.51+r)return true
  if(u>=flare&&u<=bankEnd+r){
    const margin=u<flareEnd?.18+Math.SQRT2*r:.21+r
    const offset=bankWidth(u)-w
    if(offset>=-r*1.415&&offset<=margin)return true
  }
  if(h!=null&&h<11.84){
    // Keep the two street-level footways open under the access spans.
    if(u>24.62-r&&u<26.14+r&&w<1.87+r||u< -24.27+r&&u> -28.76-r&&w<.82+r)return true
    if(a<18.32+r&&w<rim&&a>1.5-r)return true
    return false
  }
  if(a>=edge-r&&a<=edge+r&&w>=(u>0?1.61:.68)-r&&w<rim+r)return true
  if(u>edge&&u<flare&&Math.abs(w-1.66)<.09+r)return true
  if(u< -edge&&u>=-28.76&&Math.abs(w-.72)<.06+r)return true
  if(a<1.5+r&&Math.abs(w-7.82)<r+.055)return true
  return false
}
