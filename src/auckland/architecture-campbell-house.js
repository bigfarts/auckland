import {edges} from './roofs.js'
import {field,line} from './architecture-shop-parts.js'
import {elevation} from './architecture-elevation.js'
import {thresholdBase} from './architecture-shop-entry.js'
import {campbellEntry} from './architecture-campbell-entry.js'
import {campbellDoors} from './architecture-campbell-doors.js'
import {heritageFace} from './architecture-campbell-brick.js'
import {campbellFlat,campbellTower} from './architecture-campbell-tower.js'
import {podium,tower,legacyRoof,brickTop,glTop} from './architecture-campbell-mass.js'

const dark=0x242629,slate=0x333c42,white=0xdddedb,steel=0x909597
function commercialBay(b,e,i,door){
  const {w}=e,l=-w*.5,r=w*.5
  const y=door?door.grade+.155:26.934
  const t=door?.t
  const count=Math.max(1,Math.round(w/1.517))
  const h=30.446
  field(b,l,r,y-.879,glTop,.012,dark)
  elevation(b,l,y,r,h,.056,i===7?19:16,103+i*11,slate,1,count,.625)
  elevation(b,l,h+.433,r,glTop-.151,.078,1,131+i*13,0x343e41,1,count,.691)
  b.box(0,h+.216,1.139,w+.119,.432,2.332,white)
  b.box(0,h-.023,1.163,w+.131,.072,2.371,steel)
  if(b.level===2)return
  for(let k=0;k<=count;k++){
    const x=l+k*w/count
    if(door&&Math.abs(x-t)<1.087)continue
    b.box(x,(y+glTop)*.5,.106,.092,glTop-y,.167,dark)
    if(k%3===0)b.box(x,y+1.588,.234,.242,3.676,.418,slate)
  }
  b.box(0,y+2.352,.126,w,.097,.215,dark)
  b.box(0,y+.052,.143,w,.124,.259,dark)
  if(!door)return
  const q=door.w*.5
  thresholdBase(b,t-q-.147,t+q+.147,y,.393)
  b.box(t,y-.044,.199,door.w+.291,.091,.393,steel)
  line(b,t,y+1.158,.268,door.w+.141,2.316,dark)
  elevation(b,t-q,y+.043,t+q,y+2.291,.291,i===7?19:16,473,0x2c393f,1,2)
  for(const u of [-q,0,q])b.box(t+u,y+1.171,.317,.053,2.342,.087,dark)
  for(const side of [-1,1])b.box(t+.105*side,y+1.258,.398,.037,.843,.063,steel)
  if(i===7){
    b.box(t,y+2.829,.231,4.864,.641,.332,0x983337)
    b.label('wicked Chicken',t,y+2.816,.416,4.317,.563,white,0x983337,'vinyl')
  }
  for(const s of [-1,1]){
    const x=t+s*1.763
    b.box(x,h-.067,1.196,.641,.034,.131,0x888988)
    b.face('archLantern',0xf4edcf,[x-.289,h-.086,1.16],[x+.289,h-.086,1.16],
      [x+.289,h-.086,1.237],[x-.289,h-.086,1.237])
    const p=b.worldPoint(x,h-.086,1.196)
    b.canopyLights??=[]
    b.canopyLights.push([p.x,p.z,p.y,p.y-y,e.yaw])
  }
}
function soffit(b){
  // Close the underside of the cantilever around the two-storey entrance.
  for(const e of edges(tower).slice(2,7)){
    const f=(x,z)=>[x-e.nx*3.776,glTop-.014,z-e.nz*3.776]
    b.face('paint',steel,[e.u,glTop-.014,e.v],[e.x,glTop-.014,e.z],f(e.x,e.z),f(e.u,e.v))
  }
}

export function campbellHouse(b){
  const entrances=campbellDoors(b.region)
  for(const [i,e]of edges(podium).entries()){
    if(i===0||i===19||i===20){heritageFace(b,e,i);continue}
    const l=-e.w*.5,r=e.w*.5
    b.at(e.cx,0,e.cz,e.yaw,()=>{
      if(i>=2&&i<=6){
        if(b.level>=2)elevation(b,l,26.516,r,glTop,.017,0,i,slate,2,Math.max(1,Math.round(e.w/1.521)))
        else if(i===6)field(b,r-1.634,r,25.98,glTop,.043,dark)
        return
      }
      if(i>=7&&i<=9)return commercialBay(b,e,i,i===7?entrances[0]:i===9?entrances[1]:null)
      if(i===1){
        field(b,l,r,22.327,brickTop,.054,0xb7aea1,'plaster')
        return
      }
      field(b,l,r,17.917,glTop,.014,0x8f8c80,'plaster')
      if(i===17){
        elevation(b,l,26.837,r,glTop,.067,0,319,0x5d676b,2,9,.618)
        b.box(0,26.722,.109,e.w,.237,.301,dark)
      }
    })
  }
  for(const [i,e]of edges(legacyRoof).entries()){
    if(!i||i>4)continue
    b.at(e.cx,0,e.cz,e.yaw,()=>field(b,-e.w*.5,e.w*.5,glTop-.022,brickTop,.012,0xa89f93,'plaster'))
  }
  campbellFlat(b,podium,glTop,0x919492)
  campbellFlat(b,legacyRoof,brickTop,0x8f877c)
  soffit(b)
  campbellTower(b)
  campbellEntry(b)
}
