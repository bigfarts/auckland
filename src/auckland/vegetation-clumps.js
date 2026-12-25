// Compact crowns and short planted lengths often sit between a screen
// and a gate. Keep measured runs separate from the continuous hedges.
// Decode only the 1.2 km sheets touched by the nearby planting pass.
import lowRows from './vegetation-low-beds-data.js'
import rows from './vegetation-clump-data.js'
import {hash,jitterSeed,clamp} from './world.js'
import {gardenGap} from './vegetation-shrubs.js'
import {usableRoad} from './streetscape-verge.js'

const decoded=new WeakMap()
export function plantingClumps(tile){
  if(decoded.has(tile))return decoded.get(tile)
  const groups=[]
  decoded.set(tile,groups)
  const text=rows[tile.i+'_'+tile.j]
  if(!text)return groups
  const buf=atob(text)
  for(let i=0;i<buf.length;i+=5){
    const a=buf.charCodeAt(i)+256*buf.charCodeAt(i+1)+65536*buf.charCodeAt(i+2)
    const shape=buf.charCodeAt(i+3),size=buf.charCodeAt(i+4)
    const angle=(shape&15)*Math.PI/16
    const x=tile.x+.3*((a&4095)+.5),z=tile.z+.3*((a>>12)+.5)
    groups.push({x,z,tx:Math.cos(angle),tz:Math.sin(angle),height:.78+.18*(shape>>4),
      length:1.73+.4*(size&15),width:1.4+.57*((size>>4)&3),trim:!!(size&64),dark:!!(size&128)})
  }
  return groups
}

function available(site,x,z,h,r){
  const b=site.block
  for(const p of b.crowns){
    if(p.balcony)continue
    const gap=p.h>3.85?.22+.33*r:p.h<.642*h?.32+.144*r:.665*(Math.max(p.rx,p.rz)+r)
    if((p.x+b.ox-x)**2+(p.z+b.oz-z)**2<gap*gap)return false
  }
  if(!gardenGap(site,x,z,r+.026))return false
  if(site.bedRadius(x,z,r)<r||site.probe(x,z,site.elevation(x,z),r)>.173)return false
  for(const y of site.rim)if(Math.abs(y)>.59*r)return false
  return true
}

// Model choice is an estimate. A mixed, low patch can flower in its
// existing seasonal window. Use evergreen foliage for a tall screen.
const low=['hebe','hydrangea','lily','hebe','astelia','flax']
const medium=['hebe','griselinia','hydrangea','hebe','karamu']
const high=['karamu','griselinia','karamu','camellia','griselinia']
const tones=[[.888,.969,.936],[.921,.958,.851],[.934,1.016,.961],[1.023,1.042,.897]]

function recover(site,place,g){
  const {world,block:b}=site
  const {x,z,tx,tz,height,length,width,trim,dark}=g
  const road=world.roadAt(x,z,15.5,usableRoad)
  if(!road||!(road.road.flags&128)||road.d<road.road.half+1.185)return
  const inside=(z-road.z)*tx-(x-road.x)*tz>0?1:-1
  const key=hash(x,z,773223)
  const palette=height<1.17?low:height<1.79?medium:high
  const form=trim?'griselinia':palette[key%palette.length]
  const ideal=Math.min(.934,.455*width,.313*height+.318)
  const n=clamp(Math.round(length/(ideal*(trim?1.366:1.72))),1,6)
  const pitch=length/n
  const hue=tones[(key>>>3)%tones.length]
  for(let i=0;i<n;i++){
    const rnd=jitterSeed(key+i*4373)
    const f=(i+.5)*pitch-length*.5+rnd(-.081,.081)
    // Give each station one owner even when its crown spans two tiles.
    if(!b.covers(x+f*tx,z+f*tz))continue
    const h=height*(trim?rnd(.983,1.036):rnd(.866,1.068))
    const yaw=-Math.atan2(tz,tx)+(trim?0:rnd(-.421,.421))
    const light=(dark?6.14:7.51)+rnd(-.52,.43)
    const phase=rnd(-.12,.12)
    // A laser crown can overhang the street. Let the root sit farther
    // into the original patch, never on the rail, walk or entrance.
    for(let k=0;k<5;k++){
      const r=k>=2?ideal*.726:ideal
      const spread=Math.max(0,width*.5-.79*r)
      const v=k===0?spread*phase:k===3?inside*(width*.5-.09):
        k===4?-inside*spread*.84:inside*spread*.94
      const X=x+f*tx-v*tz,Z=z+f*tz+v*tx
      if(!b.covers(X,Z))continue
      const margin=1.167*r
      if(!available(site,X,Z,h,margin))continue
      if(!place(site,form,X,Z,h,r,{margin:margin+.205,wall:margin+.18,light,yaw,hue,
        bed:true,spread:margin}))continue
      b.crowns.at(-1).clump=key
      break
    }
  }
}

// Compact measured beds can be smaller than the three or four contiguous
// metre cells required for a raster clump. Both surveys can cover the
// same site. Run the smaller fits last and never shift a root to make room.
const measured=new WeakMap()
export function lowBeds(tile){
  if(measured.has(tile))return measured.get(tile)
  const groups=[],text=lowRows[tile.i+'_'+tile.j]
  measured.set(tile,groups)
  if(!text)return groups
  const buf=atob(text)
  for(let i=0;i<buf.length;i+=7){
    const x=tile.x+(buf.charCodeAt(i)+256*buf.charCodeAt(i+1))/40
    const z=tile.z+(buf.charCodeAt(i+2)+256*buf.charCodeAt(i+3))/40
    const p=buf.charCodeAt(i+4)+256*buf.charCodeAt(i+5)+65536*buf.charCodeAt(i+6)
    groups.push({x,z,yaw:-(p&31)*Math.PI/32,rx:(13+((p>>5)&31))/40,
      rz:(13+((p>>10)&31))/40,h:(8+((p>>15)&31))/20,light:(p>>20)&7,dense:!!(p>>23)})
  }
  return groups
}

function lowBed(site,place,g){
  const {x,z,rx,rz,h,yaw,dense}=g
  const road=site.world.roadAt(x,z,16.4,usableRoad)
  if(!road||!(road.road.flags&128)||road.d<road.road.half+1.2)return
  // These are representative garden forms. The returns measure spread,
  // top density and height but do not distinguish individual species.
  // Keep the open, upright scaffold for genuinely slender crowns.
  const slender=h>2*Math.max(rx,rz)
  const form=dense?h>1.28?'griselinia':'hebe':h>=1.32&&slender?'karamu':
    h>1.06?'hebe':rx>1.27*rz?'flax':'astelia'
  const light=6.32+.202*g.light
  const height=h*(form==='hebe'||form==='griselinia'?1.076:1)
  // An end of the patch may overhang a walk or gate. Try its inner
  // ellipse in that case, retaining the observed direction and height.
  for(const f of [1,.782]){
    const span=rx*f,r=rz*f,margin=1.167*Math.max(r,span)
    if(f<1&&Math.min(r,span)<.31)continue
    if(!available(site,x,z,height,margin))continue
    if(!place(site,form,x,z,height,r,{margin:margin+.205,wall:margin+.18,span,
      yaw,light,bed:true,spread:margin,exclusive:true}))continue
    site.block.crowns.at(-1).lowBed=true
    return
  }
}

export function gardenClumps(site,place){
  const b=site.block
  const radius=b.size*.5+5.4
  for(const tile of site.world.near(b.cx,b.cz,radius))for(const g of plantingClumps(tile)){
    if(Math.abs(g.x-b.cx)>radius||Math.abs(g.z-b.cz)>radius)continue
    recover(site,place,g)
  }
  for(const tile of site.world.near(b.cx,b.cz,b.size*.5))for(const g of lowBeds(tile)){
    if(b.covers(g.x,g.z))lowBed(site,place,g)
  }
}
