import {streetLinks} from './terrain-crossings.js'
import {deckCaps} from './terrain-deck-caps.js'
import {tamakiExit} from './terrain-tamaki.js'
import {maioroExit} from './terrain-maioro.js'
import {lambieExit} from './terrain-lambie.js'

// A motorway strip is normally kept 28 cm above the soil to avoid
// z-fighting. At a signal or a roundabout its cap meets the municipal
// road surface itself. A constant excavation through that join makes a
// kerb across every lane. Seat both triangles on the final section,
// using the exact transverse survey plane, then return to the street.
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const threshold=.052

function pad(fw,r,enter,shared){
  const i=r.first+(enter?r.startAt:r.endAt),p=fw.station(i)
  if(p.roof||p.wall)return
  // The surface return on the two road decks at Maioro and Lambie
  // supersedes the original bare-earth sample in these short slip lanes.
  if(!shared&&Math.abs(p.lift)>.3&&(enter||r.id!==524526504&&r.id!==598204491))return
  const q=fw.station(i+(enter?1:-1))
  const nx=p.nx,nz=p.nz,sign=enter?1:-1
  const tx=-nz*sign,tz=nx*sign
  const length=Math.max(.1,(q.x-p.x)*tx+(q.z-p.z)*tz)
  const drift=(q.x-p.x)*nx+(q.z-p.z)*nz
  const rise=(q.y-p.y-drift*p.bank)/length
  const grade=Math.max(-.112,Math.min(.112,rise))
  const lengthLeft=Math.abs(p.len-fw.station(r.first+(enter?r.endAt:r.startAt)).len)
  const stations=[p,q]
  if(r.endAt-r.startAt>1)stations.push(fw.station(i+sign*2))
  return {p,tx,tz,grade,stations,run:Math.max(1.2,Math.min(8.6,lengthLeft*.85))}
}

// A short motorway_link can pass directly through one or both lanes of
// a signalised street. The regular road has a continuous surveyed surface,
// including the pedestrian crossing, stop bars, kerbs and drainage. Give it
// ownership between the two caps. Clear the safety barrier before each cap.
function clear(fw,r,end,trim){
  if(!trim)return
  const start=r.first+(end?r.count-1:0)
  const stop=fw.station(start+(end?-1:1)*Math.max(0,trim))
  const room=trim===-1?9:3.6
  for(let j=0;j<r.count;j++){
    const i=start+(end?-j:j),p=fw.station(i)
    if((p.len-stop.len)*(end?-1:1)>room)break
    p.wall=0
    fw.shoulders.set(i,p)
  }
}

export function fitJunctions(fw){
  fw.pads=[]
  tamakiExit(fw)
  maioroExit(fw)
  lambieExit(fw)
  const incoming=new Set()
  for(const r of fw.routes.values())for(const id of r.next)incoming.add(id)
  const links=new Map()
  for(const [id,n,a,b] of streetLinks){
    const r=fw.routes.get(id)
    if(r?.count!==n)continue
    clear(fw,r,false,a)
    clear(fw,r,true,b)
    links.set(id,[a,b])
  }
  deckCaps(fw)
  for(const r of fw.routes.values()){
    const [a,b]=links.get(r.id)||[0,0]
    r.startAt=Math.max(r.deckStart||0,a)
    r.endAt=Math.min(r.deckEnd??r.count-1,r.count-1-Math.max(0,b))
    if(r.startAt>=r.endAt)continue
    if(r.deckStart===undefined&&(!incoming.has(r.id)||a&&a!==-1))r.entry=pad(fw,r,true,a)
    if(r.deckEnd===undefined&&(!r.next.length||b&&b!==-1))r.exit=pad(fw,r,false,b)
    if(r.entry)fw.pads.push(r.entry)
    if(r.exit)fw.pads.push(r.exit)
    // Here one side of the cap lands on the elevated street and the
    // other on its embankment. Bed only that side, preserving the
    // railway/motorway beneath it and its independent road markings.
    if(r.id===617215590&&r.deckStart===0){
      r.entry=pad(fw,r,true,true)
      r.entry.deck='Saint Marks Road'
    }
    if(r.id===8096663&&r.deckEnd===18){
      r.exit=pad(fw,r,false,true)
      r.exit.deck='Newton Road'
    }
    if(r.id===615643586&&r.deckStart===2){
      r.entry=pad(fw,r,true,true)
      r.entry.deck='Lincoln Road'
    }
  }
}

// The close-up road texture is a second raster with no elevation
// channel. Give it the same surveyed carriageway as the ground mesh
// so it cannot reintroduce a grass or footpath wedge across the ramp.
function motorwaySurface(g,b,fw){
  if(!fw.owned)return
  const shoulders=[]
  g.beginPath()
  for(let i=Math.floor((b.ox-20)/60);i<=Math.floor((b.ox+b.size+20)/60);i++)
    for(let j=Math.floor((b.oz-20)/60);j<=Math.floor((b.oz+b.size+20)/60);j++){
      const list=fw.owned(i*60+30,j*60+30)
      if(!list)continue
      for(const {a,b:c,street,route} of list){
        if(street||route.flags&2)continue
        // The first rib rests on the open approach. Its adjacent strip
        // still carries this carriageway in the close-up surface atlas.
        const mouth=(a.gallery&&!c.roof)||(c.gallery&&!a.roof)
        if(!mouth&&(a.roof||c.roof||Math.max(Math.abs(a.lift),Math.abs(c.lift))>.69))continue
        g.moveTo(a.x-a.nx*a.right,a.z-a.nz*a.right)
        g.lineTo(c.x-c.nx*c.right,c.z-c.nz*c.right)
        g.lineTo(c.x+c.nx*c.left,c.z+c.nz*c.left)
        g.lineTo(a.x+a.nx*a.left,a.z+a.nz*a.left)
        g.closePath()
        if(!b.level&&b.size>=120&&(a.wall&c.wall)!==3)shoulders.push([a,c])
      }
    }
  g.fillStyle='#ff0000'
  g.fill()
  return shoulders
}

// The useable asphalt often includes more shoulder than the council
// road polygon. Extend the last two measured profiles to the cap and
// round them back into the street before its own markings are painted.
// Otherwise the higher grass layer cuts a square bite into the lane.
export function sealJunctions(g,b){
  const list=b.region.motorways?.pads
  if(!list)return
  const shoulders=motorwaySurface(g,b,b.region.motorways)
  const radius=b.size*.5+19
  // Continue the turning area over the north abutment of Lincoln Road,
  // between the splayed slip lane and the opposite two-lane approach.
  if(Math.abs(b.cx+10542)<radius&&Math.abs(b.cz+1188)<radius){
    g.beginPath()
    g.moveTo(-10548.4,-1181.1)
    g.lineTo(-10547.2,-1188.9)
    g.lineTo(-10543.1,-1197.2)
    g.lineTo(-10535.3,-1202.5)
    g.lineTo(-10532.9,-1179.2)
    g.lineTo(-10544.2,-1178.8)
    g.closePath()
    g.fillStyle='#ff0000'
    g.fill()
  }
  for(const {p,tx,tz,stations} of list){
    if(Math.abs(p.x-b.cx)>radius||Math.abs(p.z-b.cz)>radius)continue
    g.beginPath()
    for(let i=stations.length-1;i>=0;i--){
      const a=stations[i]
      g.lineTo(a.x-a.nx*a.right,a.z-a.nz*a.right)
    }
    g.quadraticCurveTo(p.x-p.nx*p.right-2*tx,p.z-p.nz*p.right-2*tz,p.x-3.92*tx,p.z-3.92*tz)
    g.quadraticCurveTo(p.x+p.nx*p.left-2*tx,p.z+p.nz*p.left-2*tz,p.x+p.nx*p.left,p.z+p.nz*p.left)
    for(let i=1;i<stations.length;i++){
      const a=stations[i]
      g.lineTo(a.x+a.nx*a.left,a.z+a.nz*a.left)
    }
    g.fillStyle='#ff0000'
    g.fill()
  }
  return shoulders
}

// A motorway can be wider than the mapped road polygon. Where its own
// edge meets a raised path or verge, close the exposed vertical strip
// between the asphalt and the 132 mm upper surface. Test the final
// raster outside the edge to keep crossings and sealed margins clear.
export function shoulderEdges(b,mask,res,height,shoulders){
  if(!shoulders?.length)return
  const scale=res/(b.size+4)
  for(const [a,c] of shoulders)for(const side of [-1,1]){
    if(a.wall&c.wall&(side<0?1:2))continue
    if(side<0?a.goreR||c.goreR:a.goreL||c.goreL)continue
    const point=p=>{
      const w=side<0?-p.right:p.left
      return [p.x+p.nx*w,p.z+p.nz*w,p.y+.052+p.bank*w]
    }
    const [x,z,y]=point(a),[u,v,w]=point(c)
    const dx=u-x,dz=v-z,d=Math.hypot(dx,dz)
    if(d<.03)continue
    const nx=side*dz/d,nz=-side*dx/d,n=Math.ceil(d/.518)
    const section=t=>{
      const i=x+dx*t,j=z+dz*t,h=y+(w-y)*t
      const top=Math.min(h+.226,Math.max(h-.041,height(i,j)+.132))
      return [[i-.048*nx,h-.105,j-.048*nz],[i+.011*nx,top,j+.011*nz],
        [i+.084*nx,top-.004,j+.084*nz]]
    }
    for(let i=0;i<n;i++){
      const t=(i+.5)/n,p=x+dx*t,q=z+dz*t
      if(!b.covers(p,q))continue
      const ix=Math.floor((p+.097*nx-b.ox+2)*scale)
      const iz=Math.floor((q+.097*nz-b.oz+2)*scale)
      const at=(ix+iz*res)*4
      if(mask[at]>144||mask[at+3]<128)continue
      const gap=height(p,q)+.132-y-(w-y)*t
      if(gap<-.026||gap>.268)continue
      const l=section((side>0?i:i+1)/n),r=section((side>0?i+1:i)/n)
      b.face('kerb',0x746f66,l[0],r[0],r[1],l[1])
      b.face('kerb',0xada69b,l[1],r[1],r[2],l[2])
    }
  }
}

export function joinWeight(apron,x,z){
  const {p,tx,tz,run}=apron
  const dx=x-p.x,dz=z-p.z,u=dx*tx+dz*tz
  if(u< -5.14||u>run)return 0
  const v=dx*p.nx+dz*p.nz
  const edge=v<0?-v-p.right:v-p.left
  if(edge>3.93)return 0
  return smooth((u+5.14)/3.77)*smooth((run-u)/(run-.91))*smooth((3.93-edge)/2.94)
}

export function junctionBed(apron,x,z,raw,cut,weight){
  const {p,tx,tz,grade}=apron
  const dx=x-p.x,dz=z-p.z,u=dx*tx+dz*tz
  const v=dx*p.nx+dz*p.nz
  // Allow just enough overlap for the 2 m grid when approaching from
  // above. The overlay ends under the street, without an exposed edge.
  const h=p.y+threshold+.018+u*grade+v*p.bank
  // The bare-earth railway cutting extends a few metres beneath the
  // St Marks seat. The tracks are 5.8 m below the upper carriageway.
  const layer=apron.deck?smooth((3.48-Math.abs(h-raw))/.95):smooth((1.48-Math.abs(h-raw))/.76)
  return cut+(h-cut)*weight*layer
}
