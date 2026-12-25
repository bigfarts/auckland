// A parking terrace can project well past a mapped office tower on a
// steep site. Leave the tower footprint, centre and upper tiers intact.
// Coordinates are NZTM offsets in metres, elevations are NZVD2016.
// See scripts/auckland/lower-decks.md for sources and uncertainties.
import {plateStamp} from './architecture-plate-plan.js'
import {laneStamp} from './architecture-plan-stamp.js'
import {datum,nativeGrid} from './contours.js'

const sites=new Map()
function site(id,stamp,ring,data){
  const sides=ring.map(([x,z],i)=>{
    const [X,Z]=ring[(i+1)%ring.length]
    const w=Math.hypot(X-x,Z-z),c=(X-x)/w,s=(Z-z)/w
    return {x,z,w,c,s,theta:Math.atan2(s,c),...data.fronts[i]}
  })
  sites.set(id,{stamp,ring,sides,...data})
}

// Fort Street. The street edges meet over a pedestrian entrance. U runs
// towards Gore St on the west wing, then towards the Walker Wayland Centre.
// Open rail bays are the repeated sill returns. Portal centres lie on
// the OSM access alignments. Recess depths and clear widths estimated.
site(3973360,838928515,[
  [1626.48,-1119.17],[1661.57,-1108.62],[1692.27,-1112.2],[1694.11,-1096.96],
  [1690.2,-1096.83],[1690.8,-1099.6],[1650.2,-1108.7],[1647.68,-1097.4],[1622.1,-1103.8]
],{
  attached:[4,5,6],returns:[2,8],
  floor:18.65,beam:22.1,awning:7.56,levels:[7.57,10.14,13.14,18.65],
  fronts:[
    {bays:[[6.86,14.41],[18.19,25.35],[28.87,35.31]],depth:3.03,
      doors:[[28.09,34.49,1.05],[35.27,36.64,.45,true]]},
    {bays:[[5.48,12.63],[16.89,23.63]],depth:2.9,
      doors:[[16.64,22.9,1.05]],apron:[3.33,.001,-4,32]}
  ],
  checks:[[1191569429,179447860],[778708902,806850611],[1208961442,1658808872],[1208961443,506781149]]
})
export function lowerDeck(r){
  const plan=sites.get(r[0])
  if(plan&&plan.stamp===plateStamp(r))return plan
}

// A bare-earth TIN bridges across the enclosed bottom floors. At the
// daylight edge it can poke through the covered pavement. Cap that short
// strip at the measured pavement elevation. Preserve drains, road camber,
// the uphill approach and all terrain beyond the narrow strip.
export function deckApron(objects,mesh,ix,jz){
  if(!nativeGrid(mesh))return
  for(const r of objects.b){
    const p=lowerDeck(r)
    if(!p||p.checks.some(([id,h])=>laneStamp(objects.r.find(q=>q[0]===id)||[])!==h))continue
    for(const {x,z,c,s,w,apron} of p.sides){
      if(!apron)continue
      const [height,grade,lo,hi]=apron
      const X=x+w*c,Z=z+w*s
      for(let j=Math.floor(Math.min(z,Z))-6;j<=Math.max(z,Z)+6;j++){
        for(let i=Math.floor(Math.min(x,X))-6;i<=Math.max(x,X)+6;i++){
          const u=(i-x)*c+(j-z)*s,v=(i-x)*s-(j-z)*c
          if(u<=lo||u>=hi||v< -3.5||v>3.5)continue
          const k=(j-jz*1200)*1201+i-ix*1200,y=mesh[k]/64+datum,limit=height+grade*u+.055
          if(y<=limit||y>limit+4)continue
          const blend=Math.min(1,(u-lo)/2,(hi-u)/2,(3.5-Math.abs(v))*.63)
          mesh[k]=Math.round((y+(limit-y)*blend-datum)*64)
        }
      }
    }
  }
}

// The car park stands farther from the mapped path than a roadside shop.
// Keep its continuous pavement below the surveyed drives, kerbs and paths.
// This is the original 2 cm kerb trace, with the western leg clipped to
// the outer face of the parking structure. See lower-decks.md.
const kerb=[20593,3451,22573,4077,22973,4161,23014,4165,23384,4150,23764,4103,
  23798,4105,23828,4121,23859,4144,23929,4173,24029,4179,24113,4156,24177,4116,
  24213,4086,24243,4077,24531,4046,24589,4031]
function walkRim(tile){
  const host=tile.b.find(r=>r[0]===3973360)
  const deck=host&&lowerDeck(host)
  if(!deck||deck.checks.some(([id,h])=>laneStamp(tile.r.find(q=>q[0]===id)||[])!==h))return
  for(const rings of tile.c)for(const p of rings)for(let j=0;j<=p.length-kerb.length;j+=2){
    if(p[j]!==kerb[0]||!kerb.every((v,k)=>p[j+k]===v))continue
    const rim=deck.ring.slice(0,3).map(([x,z])=>[x-tile.x,z-tile.z])
    for(let i=kerb.length-2;i>0;i-=2)rim.push([p[j+i]*.02,p[j+i+1]*.02])
    const {c,s}=deck.sides[0],[x,z]=rim[0],[u,v]=rim.at(-1)
    const dx=kerb[0]*.02-u,dz=kerb[1]*.02-v
    const f=((x-u)*c+(z-v)*s)/(dx*c+dz*s)
    rim.push([u+f*dx,v+f*dz])
    return rim
  }
}

const rims=new WeakMap()
export function deckWalk(g,tile,far=false){
  if(tile?.i!==1||tile.j!==-1)return
  if(!rims.has(tile))rims.set(tile,walkRim(tile))
  const rim=rims.get(tile)
  if(!rim)return
  const x=far?0:tile.x,z=far?0:tile.z
  g.beginPath()
  g.moveTo(x+rim[0][0],z+rim[0][1])
  for(let i=1;i<rim.length;i++)g.lineTo(x+rim[i][0],z+rim[i][1])
  g.closePath()
  g.fillStyle=far?'#00ba00':'#00c400'
  g.fill()
}

export function deckPaving(g,b,pad){
  const r=b.size*.5+pad
  if(Math.abs(b.cx-1660)<r+35&&Math.abs(b.cz+1118)<r+10)
    deckWalk(g,b.region.tiles.get('1_-1'))
}
