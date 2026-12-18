import {vehicleSites} from './ferry-vehicle-sites.js'
import {span,guard,rail} from './ferry-walk.js'

const white=0xe1dfcc,steel=0x777f80,charcoal=0x454d52,yellow=0xe4bd37
const concrete=0x928f87
const stripe=(b,m,a,c,d,w,tint)=>{
  const p=m.point
  b.face('paint',tint,p(a,d+w,.019),p(c,d+w,.019),p(c,d-w,.019),p(a,d-w,.019))
}
function dressing(b,m,wide){
  const {l,point:p}=m
  const d=wide?4.18:0
  if(b.level){
    for(const s of [-1,1])stripe(b,m,.113,l-.121,d+s*.803,.054,white)
    if(!wide)return
    const n=Math.floor((l-1.019)/3.12)
    for(let i=0;i<n;i++)stripe(b,m,.884+i*3.12,2.27+i*3.12,0,.067,yellow)
    stripe(b,m,.073,l-.104,-3.238,.067,white)
    // Rubber-fendered support piles. Keep the boarding ramp and the
    // path beside it clear across their entire contact width.
    for(const t of [.471,2.732,6.253,9.644,13.057,17.35,21.013]){
      if(t>l-.472)continue
      for(const sign of [-1,1]){
        const [x,y,z]=p(t,sign*(m.w-.242))
        b.pipe([x,-1.75,z],[x,y-.193,z],.256,0x5a5044,'harbourPile',.256,9)
      }
    }
    return
  }
  // A shallow raised edge strip separates the pedestrian path from
  // the two traffic lanes. Real dimensions also determine the UVs.
  for(let i=0;i<5;i++){
    stripe(b,m,.218+.178*i,.289+.178*i,d,.653,yellow)
  }
  if(!wide)return
  for(const t of [2.132,l-1.796]){
    for(const s of [-1,1]){
      const [x,y,z]=p(t,s*(m.w-.455))
      const bar=(a,c,r,tint)=>b.pipe([x,y+a,z],[x,y+c,z],r,tint,'paint',r,10)
      bar(.037,.093,.195,charcoal)
      bar(.091,.264,.109,yellow)
      bar(.264,.324,.109,steel)
      bar(.324,.622,.109,yellow)
      bar(.622,.734,.109,white)
      bar(.734,.913,.109,0xce472e)
      bar(.913,.949,.111,charcoal)
    }
  }
  for(let t=1.179;t<l-1;t+=1.817){
    b.line(...p(t,d-.861,.032),...p(t+1.588,d-.861,.032),.058,.104,steel,'paint')
    b.line(...p(t+.109,d-.861,.067),...p(t+.347,d-.861,.067),.021,.112,yellow,'paint')
  }
}

function slip(gate,length,top,width){
  const {x,z,y,r}=gate
  const at=t=>[x+t*Math.sin(r)-4.18*Math.cos(r),z-t*Math.cos(r)-4.18*Math.sin(r)]
  return span(at(-.082),at(length),width,y+.008,top,'landing',concrete)
}
const point=slip(vehicleSites[9793],21.87,2.461,11.77)
const eastern=slip(vehicleSites[9699],31.157,2.063,12.146)
const western=span([13022.324,2817.811],[13023.661,2847.317],10.654,1.469,2.054,'landing',concrete)
const foot=span([522.317,-2041.778],[522.604,-2023.043],1.686,.92,2.551,'boards',0xa89c87)
const slips=new Map([
  [24656020,{m:point,key:9793}],
  [91965036,{m:eastern,key:9699,more:[western]}],
  [820304135,{m:foot,key:9719}]
])

// Merge with the ordinary quay, preserving both existing passenger
// links at Kennedy Point and both Wynyard walking paths.
export function withSlip(site){
  const q=slips.get(site.ids[0])
  if(!q)return site
  const {m,key,more=[]}=q
  const wide=key!==9719
  const rails=wide?[guard(m.point(.148,5.217),m.point(m.l-1.021,5.217))]:[rail(m,1,.113,m.l-.179)]
  return {...site,
    bounds:key===9699?[13010,2783,13054,2854]:site.bounds,
    floors:[...site.floors,m,...more],
    gates:key===9793?site.gates:[],
    handrails:[...site.handrails,...rails],
    detail(b){
      site.detail?.(b)
      dressing(b,m,wide)
    }
  }
}
