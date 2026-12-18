// Lorne Street shared terrace. u runs toward Rutland Street and v
// across the paving toward the St James block. Region metres.
// https://architectus.com.au/projects/lorne-street-shared-space/
import {settPaint} from './architecture-public-setts.js'
import {waitakerePaint} from './architecture-public-waitakere-lane.js'
import {sharedPaint} from './architecture-public-shared.js'
import {frey,freyFrame,freySquare,nearFrey} from './architecture-public-frey-plan.js'

export const lorne={
  x:1368.65,z:-533.25,c:-.35158761710723,s:.9361549804903353,
  first:-47.5,last:59.47,lower:0,upper:16.26,
  id:3972547,deck:18.149,back:-1.952,front:3.16,
  rise:.154,run:.387,count:8,u0:-38.12,u1:46.21,
  rails:[-19.226,-10.636,11.637,22.712],
  seats:[[-27.44,-20.34,1],[-9.81,-5.38,2],[-4.71,1.17,1],
    [1.71,6.193,2],[6.707,10.637,1],[23.71,28.162,1],[28.846,31.212,1]],
  posts:[-32.917,-27.113,-18.413,-9.278,.077,8.783,24.582,33.171]
}
export function lorneLocal(x,z){
  const p=lorne,dx=x-p.x,dz=z-p.z
  return [dx*p.c+dz*p.s,-dx*p.s+dz*p.c]
}
export function inLorne(x,z,pad=0){
  if(x<1325-pad||x>1392+pad||z< -591-pad||z> -468+pad)return false
  const [u,v]=lorneLocal(x,z),p=lorne
  return u>=p.first-pad&&u<=p.last+.523*(v-9.6)+pad&&
    v>=p.lower-pad&&v<=p.upper-u*.021+pad
}
export function lorneAccess(x,z,r){
  const [u,v]=lorneLocal(x,z)
  return u> -35.23+r&&u<35.233-r&&v>lorne.back+r
}
export function lorneTread(i){
  return lorne.front+i*lorne.run
}
export function lorneHeight(i){
  return lorne.deck-i*lorne.rise
}
export function lorneFloor(x,z,world){
  const [u,v]=lorneLocal(x,z),p=lorne
  if(u<p.u0||u>p.u1||v<p.back||v>lorneTread(p.count)||v<0&&Math.abs(u)>35.247)
    return world&&inLorne(x,z)?world.terrain(x,z)+.132:null
  // At both ends the rising grade overtakes successive treads. Use the
  // same surveyed surface as the mesh instead of forcing a final riser.
  const y=lorneHeight(Math.max(0,Math.ceil((v-p.front)/p.run)))
  if(v<.328&&Math.abs(u)<35.235)return y
  return world?Math.max(y,world.terrain(x,z)+.132):y
}
// The survey triangulates the hill behind the front arcade into the
// building. Stop it below the raised terrace and its inner display floor.
export function lorneCut(x,z,r){
  return Math.abs(x-lorne.x)<r+23&&Math.abs(z-lorne.z)<r+39
}
export function openLorne(g){
  const p=lorne
  g.save()
  g.transform(p.c,p.s,-p.s,p.c,p.x,p.z)
  g.fillStyle=stone
  g.fillRect(-35.33,-5.663,70.66,5.882)
  g.clearRect(-35.237,-5.351,70.474,5.734)
  g.restore()
}
export function lorneBlocked(x,z,r){
  const [u,v]=lorneLocal(x,z),p=lorne
  if(v>p.front-.494-r&&v<lorneTread(7)+.133+r&&p.rails.some(t=>Math.abs(t-u)<r+.046))return true
  for(const [l,w,i] of p.seats)
    if(u>l-r&&u<w+r&&v>lorneTread(i)-r&&v<lorneTread(i+2)+r)return true
  if(Math.abs(v+.43)<.19+r&&p.posts.some(t=>Math.abs(u-t)<r+.186))return true
  if(Math.abs(v+1.521)<.283+r&&(Math.abs(u+10.793)<.827+r||Math.abs(u-6.448)<.827+r))return true
  return false
}
const bearing=Math.atan2(lorne.s,lorne.c)
const stone=settPaint(bearing),band=settPaint(bearing,215),edge=settPaint(bearing,228)
const plaza=settPaint(freyFrame[2],231),slot=settPaint(freyFrame[2],215)
function freyPaint(g,b){
  if(!nearFrey(b.cx,b.cz,b.size*.5+3.17))return
  g.save()
  g.transform(frey.c,frey.s,-frey.s,frey.c,frey.x,frey.z)
  g.fillStyle=plaza
  for(const ring of [freySquare,[[-37.94,18.966],[-5.867,15.677],[-5.611,27.155],
    [-12.312,27.871],[-17.753,28.268],[-34.263,30.974]]]){
    g.beginPath()
    for(const [x,z] of ring)g.lineTo(x,z)
    g.closePath()
    g.fill()
  }
  g.fillStyle=slot
  g.fillRect(-26.182,4.179,17.873,.139)
  g.fillRect(-26.182,-2.752,.136,7.073)
  g.fillRect(-8.444,-1.765,.136,6.086)
  g.restore()
}
export function lornePaint(g,b){
  sharedPaint(g,b)
  waitakerePaint(g,b)
  freyPaint(g,b)
  if(Math.abs(b.cx-lorne.x)>b.size*.5+47||Math.abs(b.cz-lorne.z)>b.size*.5+68)return
  const p=lorne
  g.save()
  g.transform(p.c,p.s,-p.s,p.c,p.x,p.z)
  g.beginPath()
  g.moveTo(p.first,p.lower)
  g.lineTo(p.last-9.6*.523,p.lower)
  g.lineTo(p.last+2.784,14.955)
  g.lineTo(p.first,p.upper-p.first*.021)
  g.closePath()
  g.fillStyle=stone
  g.fill()
  g.clip()
  // The stone channel and the contrasting band across the loading
  // area drift with the carriageway, oblique to the library terrace.
  g.rotate(-.01985)
  for(const v of [6.555,12.369]){
    g.fillStyle=band
    g.fillRect(-48,v-.191,114,.382)
    g.fillStyle=edge
    g.fillRect(-48,v+.192,114,.079)
  }
  g.fillStyle=band
  for(let u=-42.641;u<54.22;u+=12.12)g.fillRect(u,12.379,.178,5.973)
  g.restore()
}
