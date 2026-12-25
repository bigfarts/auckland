import {fetchAsset} from '../asset-load.js'
import {gunzipSync} from '../../vendor/three/fflate.module.js'
import {asset} from '../materials.js'
import {lightpathLenses,underpassLights} from './night-lamps-lightpath.js'
import {apronPosts,edgeLights,fieldGrades} from './night-lamps-airport.js'
import {airportPoint,origin as airport} from './airport-plan.js'
import {stationLights} from './station-lights.js'
import {threeLamps,hangingLamps} from './monument-sites.js'
import {bracketLights} from './night-lamps-oconnell.js'
import {lampBase,standards,memorialFrame,memorialPoint} from './architecture-memorial-plan.js'
import {graftonLamps,graftonUV,graftonXY} from './architecture-grafton-plan.js'
import {deckTop,plazaLights,west,westLight} from './quay-plaza.js'
import {ferryHouse,facadeOf,toHarbour} from './quay-clock.js'
import {gangwayLights,pierLevel} from './quay-pier-access.js'
import {queenLights,queensLevel} from './quay-queen-levels.js'
import {ferries,scheduled,cabinLight,ferryPoint} from './quay-ferries.js'
import {seawayLighting} from './ferry-seaway.js'
import {portal} from './gantry.js'
import {freighterHouse,freighterMast} from './freighter-plan.js'
import {plazaLevel} from './quay-terraces.js'
import {boards,wharfX,wharfZ,wharfAngle,rampY,rampZ} from './onewa-levels.js'
import {home,toVilla} from './archive.js'
import {verge,lampSites} from './harbour-fittings.js'
import {bridgePoint,crest,level} from './crossing.js'
import {pakurangaLights} from './terrain-pakuranga.js'
import {towerX,towerZ,plaza} from './tower.js'
import {noise} from './world.js'

// Large port structures stay in view beyond the ordinary street ring
// (Marina.seek retains container handling equipment for at least 4.83 km).
export const portReach=4760

// x,y,z = centre of the emissive lens in the renderer's metre frame.
// h is its mounting height. nx,nz aim the asymmetric beam across the
// carriageway and also orient the actual rectangle seen from below.
export const kind={
  local:0, arterial:1, path:2, motorway:3, tunnel:4, bridge:5, mast:6,
  lantern:7, aviation:8, marine:9, diamond:10, flood:11,
  linear:12, twin:13, canopy:14, station:15, ribbon:16, sodium:17,
  porch:18, sconce:19, boarding:20, crane:21, service:22, warning:23, ship:24,
  strip:25, saloon:26, covered:27,
  portSide:28, starboard:29, masthead:30, stern:31, shelter:32,
  whiteEdge:33, blueEdge:34, apron:35, bronze:36, opal:37, riser:38, reflector:39, railGuide:40, lowRail:41, reflectedStrip:42, sport:43, sportLens:44, pairedSport:45
}
const factor=Math.PI/128
function head(x,y,z,h,a,type){
  return [x,y,z,h,Math.sin(a),Math.cos(a),type,noise(x,z,412)]
}
function surveyed(x,z,y,h,a,type){
  const [u,v]=toVilla(x,z)
  return head(u,y-home.alt,v,h,a-home.angle,type)
}

export async function lightingTable(){
  const res=await fetchAsset(asset('light/night-lamps.bin'))
  if(!res.ok)throw Error('Missing night lamps')
  if(globalThis.DecompressionStream){
    const raw=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    return decodeLamps(raw)
  }
  return decodeLamps(gunzipSync(new Uint8Array(await res.arrayBuffer())))
}
export function decodeLamps(raw){
  const pages=[]
  const v=ArrayBuffer.isView(raw)?new DataView(raw.buffer,raw.byteOffset,raw.byteLength):new DataView(raw)
  if(v.byteLength<12)throw Error('Invalid lamp survey')
  const n=v.getUint32(4,true),count=v.getUint32(8,true)
  if(v.getUint32(0)!==0x414b4c31||12+6*n+count*9!==raw.byteLength)throw Error('Invalid lamp survey')
  let k=12
  for(let i=0;i<n;i++){
    if(k+6>v.byteLength)throw Error('Incomplete lamp survey')
    const x=v.getInt16(k,true)*1200,z=v.getInt16(k+2,true)*1200
    const length=v.getUint16(k+4,true)
    k+=6
    const [u,w]=toVilla(x+600,z+600)
    pages.push({x:u,z:w,ox:x,oz:z,start:k,length})
    k+=length*9
  }
  if(k!==raw.byteLength)throw Error('Incomplete lamp survey')
  return {pages,v,count}
}

// The short linear luminaires sit clear of the passage's CCTV domes.
// Their distribution under the two curved roofs is an approximation.
function northcote(fixed){
  const a=wharfAngle,c=Math.cos(a),s=Math.sin(a)
  const strip=(u,v,h)=>{
    const x=wharfX+c*u+s*v,z=wharfZ-s*u+c*v
    fixed.push(surveyed(x,z,rampY(u)+h,h,a,kind.linear))
  }
  for(let i=0;i<5;i++)strip(3.06+i*4.991,0,5.299-boards)
  for(const v of [-2.079,2.788])for(const u of [27.96,31.114])strip(u,v,5.317-boards)
  for(const u of [35.899,41.332,46.758])strip(u,rampZ(u),2.315)
}

// Centres follow the actual portal frames, lift position and raised
// booms. Distribution is estimated from the floods along the crane
// girders and machinery houses in photographs of the working wharf.
function handlingLights(fixed,record){
  const {x,z,angle,base,track,back,gauge,height,deck,raised,reach}=portal(record)
  const c=Math.cos(angle),s=Math.sin(angle),pivot=gauge+2.34
  const light=(u,y,v,a,type,h=1)=>{
    fixed.push(surveyed(x+c*u-s*v,z+s*u+c*v,base+y,h,a-angle,type))
  }
  for(const side of [-1,1]){
    const aim=side<0?Math.PI:0
    // Two short downlights on the beam above each set of bogies.
    for(const sign of [-1,1])light(sign*gauge*.581,15.738,side*track,aim,kind.crane,15.738)
    // A light either side of the cross-travel rails. These reach the
    // legs of the portal and the container stack below the hoist.
    light(gauge*.685,deck-.317,side*3.596,aim,kind.crane,deck-.317)
    for(const u of [back+4.27,-gauge-4.53])light(u,deck-.319,side*3.512,aim,kind.service)
    light(-gauge-19.658,deck+4.779,side*9.394,aim,kind.service)
    if(!raised)for(const k of [.223,.537,.846]){
      const work=k===.537
      light(pivot+reach*k,deck-.317,side*3.572,aim,work?kind.crane:kind.service,work?deck-.317:1)
    }
    light(gauge+.44,height+.012,side*2.382,aim,kind.warning)
  }
  if(raised)light(pivot+reach*Math.cos(1.369),deck+reach*Math.sin(1.369)+.236,0,0,kind.warning)
}

// Representative work lights, not moving navigation signals. Keep
// each one tucked under a real gallery, wing or foremast crossbar.
function accommodationLights(fixed,{x,z,w,h,a,hold}){
  const c=Math.cos(a),s=Math.sin(a),top=h+(hold===2?19.7:23.68)
  const house=freighterHouse(hold),mast=freighterMast(hold)
  const deck=(u,y,v,H,side)=>{
    fixed.push(surveyed(x+c*u-s*v,z+s*u+c*v,y,H,(side<0?Math.PI:0)-a,kind.ship))
  }
  for(const side of [-1,1]){
    for(const level of [2,4,6]){
      const offset=level===4?-2.73:2.056
      deck(house+offset,h+level*2.849-.208,w*(level<4?.391:.331)*side,2.477,side)
    }
    deck(house+3.542,top-3.618,w*.437*side,6.433,side)
    deck(mast,h+10.657,1.918*side,9.71,side)
  }
}

// Fixtures in a boat's own frame, stern at (0,0), bow pointing north.
// The static berths and the moving departures share the same layout.
export function ferryLayout(model){
  const f={...model,x:0,z:0,y:0,c:1,s:0,r:0},lights=[]
  // The drive-on catamaran carries an offset saloon over the vehicle
  // deck. Keep all three levels clear of the open lane to starboard.
  if(f.vehicle)return seawayLighting(f).map(({u,d,y,h,normal,kind:type,w})=>{
    const [x,z]=ferryPoint(f,u,d)
    const p=head(x,y,z,h,normal,kind[type])
    if(type==='saloon')p[7]=w
    return p
  })
  for(const side of f.dynamic?[-1,1]:[f.side])for(const offset of [-1,1]){
    const [x,z,y,a,h]=cabinLight({...f,side},offset)
    lights.push(head(x,y,z,h,a,kind.boarding))
  }
  // Paired strips follow the seat pitch in quay-ferry-cabin. One
  // volume covers both diffusers. Its extent ends at the hull.
  const {h,aft,fore,w}=f
  const n=Math.max(1,Math.floor((fore-aft-1.15)/.956))
  const pitch=(fore-aft-1.15)/n
  const pair=(d,y,H)=>{
    const [x,z]=ferryPoint(f,0,d)
    const p=head(x,y,z,H,Math.PI*.5,kind.saloon)
    p[7]=w
    lights.push(p)
  }
  for(let j=0;j<n;j+=2)pair(aft+.724+(j+.5)*pitch,h-.13,h-.13)
  for(const d of f.decks?.aftLights??[])pair(d,h-.135,h-.135)
  // Only the larger boats have a covered weather deck.
  if(f.big)for(const d of [2.611,4.653])pair(d,h+.142+2.082,2.082)
  if(f.decks)for(const d of f.decks.lights)pair(d,f.decks.mid+f.decks.lamp,f.decks.lamp)
  return lights
}

// Revisit these records only after a survey group enters or leaves the
// stream. The emitting mesh belongs to the canopy itself.
const canopyKinds=[kind.canopy,kind.porch,kind.sconce,kind.strip,kind.covered,kind.shelter,
  kind.bronze,kind.opal,kind.riser,kind.reflector,kind.railGuide,kind.lowRail,kind.sport,kind.sportLens,kind.pairedSport]
export function shopLights(groups,lenses){
  const lights=[]
  for(const list of groups)for(const [x,z,y,h,yaw,power=1,entry] of list){
    const type=canopyKinds[entry]??kind.canopy
    const p=surveyed(x,z,y,h,yaw,type)
    p[7]=power
    if(type===kind.sportLens)lenses?.push(...p)
    else lights.push(...p)
  }
  return new Float32Array(lights)
}

function landmarks(tiles,bridges,sailing){
  const fixed=[]
  // Slots are on the surveyed verge, including its extra approach lane
  // and curved northern alignment. Use the same 2 m arm as harbour.js.
  for(const side of [-1,1])for(const s of lampSites[+(side===1)]){
    const r=verge(s,side)+side*.28
    const [x,z]=bridgePoint(s,r),[u,v]=bridgePoint(s,r-side*2)
    const h=11.099
    fixed.push(surveyed(u,v,level(s,r)+h,h,Math.atan2(u-x,v-z),kind.bridge))
  }
  for(const [x,z,y,h,yaw] of pakurangaLights)
    fixed.push(surveyed(x,z,y,h,yaw,kind.bridge))
  // Navigation markers at the central channel and the ends of the
  // illuminated truss. A separate obstruction beacon caps the antenna.
  for(const side of [-1,1]){
    for(const s of [crest-121.92,crest+121.92]){
      const [x,z]=bridgePoint(s,side*17.63)
      fixed.push(surveyed(x,z,level(s)-1.73,1,0,kind.aviation))
    }
    const [x,z]=bridgePoint(crest,side*17.6)
    fixed.push(surveyed(x,z,level(crest)-2.08,1,0,kind.marine))
  }
  fixed.push(surveyed(towerX,towerZ,plaza+328.15,1,0,kind.aviation))
  // Keep the small ground lights on the plate when their physical mesh
  // disappears from the stream. Each floodlight bank shares one pool.
  for(const [i,{x,z,colour}] of edgeLights().entries()){
    const type=colour===0x3677f3||colour===0x4281f6?kind.blueEdge:kind.whiteEdge
    fixed.push(surveyed(x,z,fieldGrades[i]*.01+.3065,.3065,-airport[2],type))
  }
  for(const [u,v,base,h=18.268] of apronPosts){
    const [x,z]=airportPoint(u,v+.352)
    const lens=h-(h>14?.384:.127)
    fixed.push(surveyed(x,z,base+.132+lens,lens,-airport[2],kind.apron))
  }
  // The paired lanterns are part of the modelled museum court. Keep
  // them on the actual stair landings rather than the bare-earth grid.
  for(const sign of [-1,1])for(const [u,v] of standards){
    const y=lampBase(u,v)
    for(const d of [-.631,.631]){
      const [x,z]=memorialPoint(sign*u+d,v)
      fixed.push(surveyed(x,z,y+5.078,5.078,memorialFrame[3],kind.lantern))
    }
  }
  // Each bronze head casts across the footpath towards the lane.
  // Keep the matching glass globes close in colour along the whole span.
  for(const [x,z,y] of graftonLamps){
    const [u]=graftonUV(x,z),[cx,cz]=graftonXY(u,0)
    const lens=surveyed(x,z,y,4.2,Math.atan2(cx-x,cz-z),kind.lantern)
    lens[7]=.769+.197*lens[7]
    fixed.push(lens)
  }
  for(const [x,z,yaw] of hangingLamps){
    const h=threeLamps.lens
    fixed.push(surveyed(x,z,threeLamps.y+h,h,yaw,kind.lantern))
  }
  for(const [x,z,y,h,yaw] of bracketLights){
    const lamp=surveyed(x,z,y,h,yaw,kind.local)
    lamp[7]=.193+.157*lamp[7]
    fixed.push(lamp)
  }
  for(const [x,z,y,h,yaw,length,indirect] of stationLights){
    const p=surveyed(x,z,y,h,yaw,indirect?kind.reflectedStrip:length?kind.strip:h<4?kind.linear:kind.station)
    if(length)p[7]=length
    fixed.push(p)
  }
  for(const [x,z,y,h,a,u] of lightpathLenses(bridges)){
    const lens=surveyed(x,z,y,h,a,kind.ribbon)
    lens[7]=u
    fixed.push(lens)
  }
  for(const [x,z,y,h,a] of underpassLights(bridges)){
    fixed.push(surveyed(x,z,y,h,a,kind.sodium))
  }
  northcote(fixed)
  const [wx,wz,wh]=westLight
  fixed.push(surveyed(wx,wz,west.y+wh,wh,west.angle,kind.lantern))
  for(const [x,z,h] of plazaLights){
    const base=plazaLevel(x,z)??deckTop
    for(const side of [-1,1]){
      const a=-.33+Math.PI*.5*side
      fixed.push(surveyed(x+.35*Math.sin(a),z+.35*Math.cos(a),base+h-.269,h-.269,a,kind.twin))
    }
  }
  for(const [strips,deck] of [[gangwayLights,pierLevel],[queenLights,queensLevel]])for(const [x,z,y,r] of strips){
    fixed.push(surveyed(x,z,y-.018,y-.018-deck(x,z),Math.PI*.5-r,kind.linear))
  }
  for(const f of ferries){
    if(sailing&&scheduled(f))continue
    for(const [u,y,v,h,nx,nz,type,salt] of ferryLayout(f)){
      const [x,z]=ferryPoint(f,u,-v)
      const p=surveyed(x,z,f.y+y,h,Math.atan2(nx,nz)-f.r,type)
      if(type===kind.saloon)p[7]=salt
      fixed.push(p)
    }
  }
  const balcony=facadeOf(ferryHouse,2)
  for(const u of [-22.996,-15.19,15.19,22.996]){
    const [x,z]=toHarbour(balcony,u,ferryHouse.depth*.5+3.846)
    fixed.push(surveyed(x,z,ferryHouse.y+7.755,2.468,-balcony.angle,kind.lantern))
  }
  // The port's mast heads share a single broad downward lobe. Illuminate
  // the eight separate visible lenses without eight full ground passes.
  for(const tile of tiles||[])for(const [x,z,base,h] of tile.lights){
    const y=base*.01+h-.316
    fixed.push(surveyed(x,z,y,h-.316,0,kind.mast))
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4
      fixed.push(surveyed(x+1.957*Math.cos(a),z-1.957*Math.sin(a),y,1,a+Math.PI/2,kind.flood))
    }
  }
  for(const tile of tiles||[])for(const record of tile.cranes||[])handlingLights(fixed,record)
  for(const tile of tiles||[])for(const ship of tile.ships||[])accommodationLights(fixed,ship)
  return fixed
}

// Keep the rest of the city packed. A sheet is unpacked once, on
// entering the outer disc, and retired when the disc moves past it.
function unpackSheet(v,{ox,oz,start,length}){
  const c=Math.cos(home.angle),s=Math.sin(home.angle)
  const rows=new Float32Array(length*8)
  for(let i=0,k=start;i<rows.length;i+=8,k+=9){
    const u=ox-55+v.getUint16(k,true)*.02-home.x
    const w=oz-55+v.getUint16(k+2,true)*.02-home.z
    const a=c*u-s*w,b=s*u+c*w
    const angle=v.getUint8(k+6)*factor-home.angle
    rows[i]=a
    rows[i+1]=v.getInt16(k+4,true)/32-home.alt
    rows[i+2]=b
    rows[i+3]=v.getUint8(k+7)*.1
    rows[i+4]=Math.sin(angle)
    rows[i+5]=Math.cos(angle)
    rows[i+6]=v.getUint8(k+8)
    rows[i+7]=noise(a,b,412)
  }
  return rows
}

// The 156 m margin is wider than the update step. Distance fades on the
// GPU reach black before a pool or lens can enter or leave either ring.
// The returned subarray is valid until the next selection with this cache.
export function lampSelection(table,tiles,eye,pools,cores,bridges,cache={},sailing=false){
  if(!cache.fixed||cache.tiles!==tiles||cache.bridges!==bridges||cache.sailing!==sailing){
    cache.tiles=tiles
    cache.bridges=bridges
    cache.sailing=sailing
    cache.fixed=new Float32Array(landmarks(tiles,bridges,sailing).flat())
  }
  const groups=[cache.fixed],sheets=new Map()
  let length=cache.fixed.length
  if(table)for(const page of table.pages){
    if((page.x-eye.x)**2+(page.z-eye.z)**2>(cores+1066)**2)continue
    const rows=cache.sheets?.get(page)??unpackSheet(table.v,page)
    sheets.set(page,rows)
    groups.push(rows)
    length+=rows.length
  }
  cache.sheets=sheets
  if(!cache.data||cache.data.length<length)cache.data=new Float32Array(Math.ceil(length/32768)*32768)
  const data=cache.data
  const near=(pools+156)**2,far=(cores+156)**2
  const quay=(portReach+156)**2
  // Compact the pools at the front and the distant lenses at the back.
  // Both draw calls can then share a single contiguous instance buffer.
  let front=0,back=length,beams=0
  for(const rows of groups)for(let i=0;i<rows.length;i+=8){
    const range=(rows[i]-eye.x)**2+(rows[i+2]-eye.z)**2
    const type=rows[i+6]
    const port=range<quay&&(type===kind.mast||type===kind.flood||type>=kind.crane&&type<=kind.ship)
    if(range>=far&&!port&&(type!==kind.aviation||range>=14756**2))continue
    if(type===kind.ribbon&&range>880**2||type===kind.tunnel&&range>=near)continue
    let offset
    const aperture=type===kind.whiteEdge||type===kind.blueEdge
    if(range>=near&&!port||type>=kind.aviation&&type<=kind.flood||type===kind.service||type===kind.warning||aperture){
      back-=8
      offset=back
    }else{
      offset=front
      front+=8
    }
    // Keep a short prefix for the visible column of mist under each
    // open-air lamp. Indoor strips and tunnels do not scatter into fog.
    if(range<near&&range<354**2&&(type<=kind.motorway||type===kind.bridge||type===kind.mast||type===kind.station)){
      for(let j=0;j<8;j++)data[offset+j]=data[beams+j]
      offset=beams
      beams+=8
    }
    for(let j=0;j<8;j++)data[offset+j]=rows[i+j]
  }
  data.copyWithin(front,back,length)
  const entries=data.subarray(0,front+length-back)
  return {entries,pools:front/8,cores:entries.length/8,beams:beams/8}
}
