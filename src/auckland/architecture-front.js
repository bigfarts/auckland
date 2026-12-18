// One deterministic entrance layout for the house, drive, letterbox and garden.
// All coordinates returned here are in regional metres, including across sheets.
import {corners,edges} from './roofs.js'
import {clamp,noise,within} from './world.js'
import {entryPositions} from './architecture-threshold.js'
import {localCharacter,characterPeriod,characterDetails} from './architecture-character.js'

const indices=new WeakMap()
function *addresses(region,x,z,r){
  for(const s of region.near(x,z,r)){
    let cells=indices.get(s)
    if(!cells){
      cells=new Map()
      for(const [u,v,number,street,suburb] of s.d||[]){
        const key=Math.floor(u/32)*64+Math.floor(v/32)
        if(!cells.has(key))cells.set(key,[])
        cells.get(key).push({x:s.x+u,z:s.z+v,number,street,suburb})
      }
      indices.set(s,cells)
    }
    for(let i=Math.floor((x-r-s.x)/32);i<=Math.floor((x+r-s.x)/32);i++)
      for(let j=Math.floor((z-r-s.z)/32);j<=Math.floor((z+r-s.z)/32);j++){
        const list=cells.get(i*64+j)
        if(list)yield* list
      }
  }
}
const street=a=>a.k>2&&a.k<=9&&!(a.flags&6)
function address(region,m){
  let best=null,dist=Infinity
  for(const a of addresses(region,m.x,m.z,26)){
    const d=Math.hypot(m.x-a.x,m.z-a.z)
    if(d>25)continue
    const inside=d<23&&within(m.r[1],a.x-m.s.x,a.z-m.s.z,.1)
    const cost=inside?d-23:d
    if(cost<dist){dist=cost;best=a}
  }
  return best
}

// Surveyed heights and roof form take priority. Period is a neighbourhood
// prior for finishes only, never a replacement footprint or storey height.
const old=/^(Freemans Bay|Ponsonby|St Marys Bay|Saint Marys Bay|Herne Bay|Grey Lynn|Westmere|Mount Eden|Kingsland|Morningside|Sandringham|Mount Albert|Grafton|Parnell|Eden Terrace|Newmarket|Remuera|Epsom|Devonport|Stanley Point|Northcote Point|Onehunga|Arch Hill|Bayswater)$/i
const recent=/^(Hobsonville|Flat Bush|Long Bay|Millwater|Milldale|Whenuapai|Westgate|Stonefields|Albany Heights|Northcross|Ormiston|Karaka|Hingaia|Waiata Shores|Takanini|Red Hills|Schnapper Rock|Pinehill|Silverdale)$/i
// The main pitch is a useful distinction where there is no individual
// construction date. BRANZ Renovate – Villas and Bungalows describe the
// flatter bungalow gables and steeper villa roofs. Use the longest measured
// ridge, falling back to the short side of the plan only if it is absent.
const character=/^(Freemans Bay|Ponsonby|St Marys Bay|Saint Marys Bay|Grey Lynn|Kingsland|Arch Hill|Mount Eden|Devonport|Northcote Point|Parnell)$/i
const midcentury=/^(Māngere|Mangere|Māngere East|Mangere East|Māngere Bridge|Mangere Bridge|Ōtara|Otara|Glen Innes|Point England|Panmure|Mount Roskill|Three Kings|New Windsor|Ōtāhuhu|Otahuhu|Te Atatū South|Te Atatu South|New Lynn|Glenfield|Birkdale|Beach Haven|Mount Wellington)$/i
function mainPitch(m){
  const r=m.r,planes=r[12]
  if(planes?.length>=6){
    let best=-1,pitch=.4
    for(let i=1;i<planes.length;i+=5){
      const length=planes[i+3]-planes[i+2]
      const score=length+planes[i+1]*.78
      if(score<=best)continue
      pitch=Math.abs(planes[i])*.01
      best=score
    }
    return pitch
  }
  return clamp((r[4]-r[3])*.222/Math.max(3.4,Math.min(m.c-m.a,m.d-m.b)),.17,1.)
}
function period(m,suburb){
  const [, , ,wall,peak,tint,kind,n,style]=m.r
  if(kind===9)return 'shed'
  const r=noise(m.x,m.z,m.id+261),tile=noise(m.x,m.z,m.id+629)
  const core=character.test(suburb),heritage=core||old.test(suburb)||m.x*m.x+m.z*m.z<9700000
  const newer=recent.test(suburb)
  const red=(tint>>16)-Math.max((tint>>8)&255,tint&255)>29
  if(n>3||wall>92||style===0&&wall>51)return 'modern'
  const family=localCharacter(m.x,m.z)
  if(family){
    const prior=characterPeriod(m,family,mainPitch(m),red,r,tile)
    if(prior)return prior
  }
  if(newer&&n>=2&&(kind===2||Math.min(m.c-m.a,m.d-m.b)<9.4)&&r<.62)return 'terrace'
  if(newer&&r<.714)return 'modern'
  if(!style||style===3)return r<(newer?.82:.534)?'modern':'bevel'
  if(heritage&&wall>=24&&peak-wall>=9&&r<(core?.944:.786)){
    const pitch=mainPitch(m)
    const p=clamp((pitch-.279)*1.944+.048+(core?.16:0)+(peak>68&&n<=2?.107:0)-(red?.17:0),.113,.97)
    return tile<p?'villa':'bungalow'
  }
  if(kind===2&&r<.66&&(n>=2||Math.max(m.c-m.a,m.d-m.b)>24))return 'terrace'
  if(!newer&&wall>29&&peak-wall>17&&r<.13)return 'bungalow'
  if(n<=2&&!newer&&midcentury.test(suburb))return tile<(red?.512:.263)?'brick':tile<.902?'bevel':'modern'
  if(tile<(red?.574:.384))return 'brick'
  return tile<.789?'bevel':'modern'
}

// A residential footprint may include an upper return or a stepped
// extension on a steep section. Keep it in the domestic model unless
// the additional survey levels describe a large or named civic building.
export function dwelling(r){
  if(r[6]!==1&&r[6]!==2)return false
  if(!r[10]?.length)return true
  if(typeof r[9]==='string'&&/school|hall|offices?|church|temple|hotel|lodge|gallery|centre|apartments|college|club|museum|health|hospital/i.test(r[9]))return false
  return r[3]<=110&&r[10].every(level=>level[0]<=165)
}

export function housePeriod(region,m){
  return period(m,address(region,m)?.suburb||'')
}

function bestWall(lines,near){
  if(!near)return lines.reduce((a,c)=>a&&a.w>c.w?a:c,null)
  let best=null,score=-Infinity
  const {tx,tz}=near.road
  for(const e of lines){
    const dx=near.x-e.cx,dz=near.z-e.cz
    const d=Math.max(.1,Math.hypot(dx,dz))
    const facing=(dx*e.nx+dz*e.nz)/d
    const alignment=Math.abs(e.nx*tz-e.nz*tx)
    const weight=facing*6.2+alignment*2.4+Math.min(8,e.w)*.53-d*.091
    if(weight>score){score=weight;best=e}
  }
  return best
}
function opening(e,t,w){
  const {nx,nz}=e
  return {x:e.cx+nz*t,z:e.cz-nx*t,nx,nz,t,w}
}
const layouts=new WeakMap()
export function frontage(b,m,lines=undefined){
  let cache=layouts.get(b)
  if(!cache)layouts.set(b,cache=new Map())
  if(cache.has(m.id))return cache.get(m.id)
  lines??=edges(corners(m.r[1],m.s))
  if(!lines.length)return null
  const region=b.region
  const a=address(region,m)
  let near=region.roadAt(m.x,m.z,52,street)
  if(near&&a?.street&&a.street!==near.road.name&&Math.hypot(m.x-a.x,m.z-a.z)<16){
    const byName=region.roadAt(m.x,m.z,Math.min(36,near.d+13),r=>street(r)&&r.name===a.street)
    if(byName)near=byName
  }
  const front=bestWall(lines,near)
  const {cx,cz,nx,nz,w}=front
  const road=near?.road
  const kerb=near?{x:near.x+Math.sign(near.side)*road.tz*road.half,z:near.z-Math.sign(near.side)*road.tx*road.half}:null
  const kind=period(m,a?.suburb||'')
  const treatment=characterDetails(m,kind)
  const shed=kind==='shed',villa=kind==='villa',bungalow=kind==='bungalow'
  const modern=kind==='modern'||kind==='terrace'
  let door=null,garage=null
  if(shed){
    if(w>2.76&&m.r[3]>20)garage=opening(front,0,Math.min(w-.45,4.9))
  }else if(w>1.79){
    const size=villa?1.24:1.075
    const drive=w>5.75&&!villa&&!bungalow?region.roadAt(cx+nx*2.4,cz+nz*2.4,6,r=>r.k===21):null
    const side=drive?Math.sign((drive.x-cx)*nz-(drive.z-cz)*nx)||1:noise(cx,cz,m.id+6)<.5?-1:1
    const hasGarage=!villa&&!bungalow&&w>5.75&&m.r[3]>=25&&
      noise(cx,cz,m.id+3)<(drive?.87:modern?.53:kind==='brick'?.23:.08)
    let t=0
    if(hasGarage){
      const span=w>=9.7&&noise(cx,cz,m.id+86)<.61?4.92:2.65
      garage=opening(front,side*(w*.5-span*.5-.42),span)
      t=-side*clamp(span*.5-w*.11+.59,0,(w-size)*.5-.35)
    }else if(!treatment.cottage&&w>5.56&&(!villa||noise(cx,cz,m.id+29)<.47)){
      t=side*Math.min(w*(bungalow?.26:.18),2.8)
    }
    door=opening(front,t,size)
  }
  const no=a&&(a.street===road?.name||!road)&&Math.hypot(a.x-m.x,a.z-m.z)<Math.hypot(m.c-m.a,m.d-m.b)*.5+11
  const fitted=entryPositions(region,m,lines,front,door,garage,kind)
  const result={...fitted,...treatment,near,kerb,period:kind,
    number:no?a.number:'',street:road?.name||a?.street||'',suburb:a?.suburb||''}
  cache.set(m.id,result)
  return result
}
