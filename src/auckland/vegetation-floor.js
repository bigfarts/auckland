// Store cover in the blue channel of otherwise grassy land. Values of
// green below the turf label (32) encode coverage on a damp or dry
// margin. Carriageways, accessways, beaches and paint are drawn later.
import {pastureMask} from './vegetation-maunga.js'
import {bridgePoint} from './crossing.js'
import {ponds} from './vegetation-ponds.js'
import {pathBounds,nearSegment} from './world.js'
import {woodlandCover,volcanic} from './vegetation-woodland.js'
import {wetlandSubtype} from './vegetation-wetland-types.js'

const fill={forest:'#002044',wetland:'#002092',reedbed:'#00209d',
  saltmarsh:'#0020ab',mangrove:'#0020de',tidalflat:'#0020f8'}
const cache=new WeakMap()
function areas(tile){
  if(cache.has(tile))return cache.get(tile)
  const list=[]
  for(const [k,,points] of tile.a){
    if(k!==5&&k!==13)continue
    const kind=k===5?'forest':wetlandSubtype(tile,points)
    list.push({points,colour:fill[kind],k,...pathBounds(points,.1,tile.x,tile.z)})
  }
  list.sort((a,b)=>a.k-b.k||b.points.length-a.points.length)
  cache.set(tile,list)
  return list
}

const gravelWays=new WeakMap()
function trails(tile){
  if(gravelWays.has(tile))return gravelWays.get(tile)
  const list=[]
  for(const [,k,w,,flags,,,p] of tile.r){
    if(k<11||k>15||flags&6||(flags>>10&3)!==2)continue
    list.push({p,width:w*.01,...pathBounds(p,.05,tile.x,tile.z)})
  }
  gravelWays.set(tile,list)
  return list
}

// Continuous tree crowns can close above a clipped verge or a street
// lined with planes. They darken the turf but don't imply a forest
// floor. Reduce the estimated litter layer towards urban kerbs. Surveyed
// forest and wetland polygons override this estimate in naturalCover.
const verges=new WeakMap()
export function vergeCover(tile){
  if(verges.has(tile))return verges.get(tile)
  const mask=woodlandCover(tile)
  let output
  for(const [,k,w,,flags,,,p] of tile.r){
    if(k<3||k>8||!(flags&128)||flags&6)continue
    const half=w*.005,r=half+11
    for(let j=2;j<p.length;j+=2){
      const ax=p[j-2]*.05,az=p[j-1]*.05,bx=p[j]*.05,bz=p[j+1]*.05
      const u0=Math.max(0,Math.floor((Math.min(ax,bx)-r)*.25))
      const u1=Math.min(299,Math.floor((Math.max(ax,bx)+r)*.25))
      const v0=Math.max(0,Math.floor((Math.min(az,bz)-r)*.25))
      const v1=Math.min(299,Math.floor((Math.max(az,bz)+r)*.25))
      for(let v=v0;v<=v1;v++)for(let u=u0;u<=u1;u++){
        const i=u+v*300
        if(!mask[i]||tile.zone[i]===5)continue
        const edge=Math.sqrt(nearSegment(2+u*4,2+v*4,ax,az,bx,bz))-half
        if(edge>=11)continue
        const f=Math.max(0,(edge-2)/9)
        const mixed=Math.round(mask[i]*(.173+.827*f*f*(3-2*f)))
        output??=mask.slice()
        if(mixed<output[i])output[i]=mixed
      }
    }
  }
  verges.set(tile,output||mask)
  return output||mask
}

// Interpolate the canopy estimate on the CPU along with roads, drives
// and kerbs. The worker keeps one small raster per live survey sheet.
const canopies=new WeakMap()
function litterMap(tile){
  if(canopies.has(tile))return canopies.get(tile)
  const mask=vergeCover(tile)
  let canvas=null
  const onCone=Math.abs(tile.x+600-9794)<3200&&Math.abs(tile.z+600+7555)<3000
  if(onCone||mask.some(value=>value>47)){
    canvas=new OffscreenCanvas(300,300)
    const g=canvas.getContext('2d',{willReadFrequently:true})
    const data=g.createImageData(300,300)
    for(let i=0;i<mask.length;i++){
      const volcanicRock=onCone&&volcanic(tile.x+4*(i%300)+2,tile.z+4*Math.floor(i/300)+2)
      if(!mask[i]&&!volcanicRock)continue
      data.data[4*i+1]=32
      data.data[4*i+2]=volcanicRock?87:68
      data.data[4*i+3]=volcanicRock?255:mask[i]
    }
    g.putImageData(data,0,0)
  }
  canopies.set(tile,canvas)
  return canvas
}

export function naturalCover(g,b,pad){
  pastureMask(g,b,pad)
  const {region,cx,cz}=b,r=b.size*.5+pad
  for(const tile of region.near(cx,cz,r)){
    const mask=litterMap(tile)
    if(!mask)continue
    const u=Math.max(0,Math.floor((cx-r-tile.x)*.25)-1)
    const v=Math.max(0,Math.floor((cz-r-tile.z)*.25)-1)
    const w=Math.min(300,Math.ceil((cx+r-tile.x)*.25)+1)-u
    const h=Math.min(300,Math.ceil((cz+r-tile.z)*.25)+1)-v
    if(w>0&&h>0)g.drawImage(mask,u,v,w,h,tile.x+u*4,tile.z+v*4,w*4,h*4)
  }
  for(const tile of region.near(cx,cz,r))for(const land of areas(tile)){
    if(land.a>=cx+r||land.b>=cz+r||land.c<=cx-r||land.d<=cz-r)continue
    const p=land.points
    g.beginPath()
    g.moveTo(tile.x+p[0]*.1,tile.z+p[1]*.1)
    for(let i=2;i<p.length;i+=2)g.lineTo(tile.x+p[i]*.1,tile.z+p[i+1]*.1)
    g.fillStyle=land.colour
    g.fill()
  }
  // Rain shadow beneath the bridge. Dry, worn turf beside the lower
  // boardwalk and grass patches in the sheltered part of the lookout.
  if(Math.abs(cx+118)<r+23&&Math.abs(cz+3281)<r+23){
    g.save()
    g.beginPath()
    for(const [s,t] of [[1059.2,3.47],[1059.4,-10.87],[1063.7,-13.6],[1073,-12.6],
      [1079.61,-7.5],[1083.31,1.42],[1077.15,5.06],[1065.51,4.18]]){
      const [x,z]=bridgePoint(s,t)
      g.lineTo(x,z)
    }
    g.closePath()
    g.fillStyle=g.strokeStyle='#000b04';g.lineJoin='round'
    g.globalAlpha=.857;g.fill()
    for(const [size,a] of [[4.67,.096],[3.82,.139],[2.63,.17],[1.71,.263],[1.06,.364],[.419,.485]]){
      g.lineWidth=size;g.globalAlpha=a;g.stroke()
    }
    g.restore()
  }
  // A measured pond still needs a damp bed under the water. Draw before
  // the tracks and curbs so a nearby path keeps its original finish.
  for(const {p,survey} of ponds(b,pad+1)){
    g.beginPath()
    g.moveTo(p[0],p[1])
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
    g.closePath()
    g.save()
    g.lineJoin=g.lineCap='round'
    g.fillStyle=g.strokeStyle='#000bcf'
    g.fill()
    if(survey.formal){
      g.lineWidth=.403
      g.stroke()
    }else{
      // Feather the high-water mark across the turf. Independent alpha
      // lets a fringe cross either grass or woodland without borrowing
      // the blue values reserved for lava fields or tidal flats.
      for(const [w,a] of [[3.11,.057],[2.73,.093],[2.34,.117],[2.01,.142],
        [1.69,.191],[1.39,.211],[1.12,.236],[.838,.349],[.611,.431],[.426,.583],[.224,.716]]){
        g.lineWidth=w;g.globalAlpha=a;g.stroke()
      }
    }
    g.restore()
  }
  // A narrow, loose gravel margin under the surveyed track. Sealed
  // surfaces are composited later and always take priority.
  g.save()
  g.lineJoin='round';g.lineCap='round';g.strokeStyle='#003d44'
  for(const tile of region.near(cx,cz,r+3))for(const t of trails(tile)){
    if(t.a>cx+r+3||t.b>cz+r+3||t.c<cx-r-3||t.d<cz-r-3)continue
    const {p}=t
    g.beginPath()
    g.moveTo(tile.x+p[0]*.05,tile.z+p[1]*.05)
    for(let i=2;i<p.length;i+=2)g.lineTo(tile.x+p[i]*.05,tile.z+p[i+1]*.05)
    g.lineWidth=t.width+.394
    g.stroke()
  }
  g.restore()
}
