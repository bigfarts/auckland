import {headwall,ease} from './terrain-headwall.js'

// Symonds Street over Wellesley Street East. Positive u runs downhill
// to Grafton Gully. Positive v crosses towards Engineering. The portal
// ends and both approaches follow BA32_1000_3704, not the shorter OSM
// centreline bridges. Altitudes are in metres NZVD2016.
const dx=Math.sin(.57565),dz=Math.cos(.57565)
const mix=(a,b,t)=>a+(b-a)*t
export const wellesleyPoint=(u,v)=>[1644+u*dx+v*dz,-272+u*dz-v*dx]
export const wellesleyAxis=(x,z)=>[(x-1644)*dx+(z+272)*dz,(x-1644)*dz-(z+272)*dx]
export const firstPortal=-24.86,lastPortal=18.55
// u, carriageway height, SW and NE lips, top of each retained terrace.
const rows=[
  [-130,38.44,-7.19,10.20,38.40,38.48],
  [-117,38.87,-7.19,10.23,39.32,39.13],
  [-104,39.302,-7.18,10.27,40.26,40.07],
  [-90,39.63,-7.16,10.31,41.26,41.045],
  [-75,39.862,-7.14,10.35,42.291,42.127],
  [-60,39.882,-7.12,10.39,43.331,43.168],
  [-45,39.726,-7.09,10.42,44.42,44.24],
  [-32,39.454,-7.07,10.46,45.313,45.13],
  [firstPortal,39.3,-7.06,10.48,45.84,45.614],
  [-19,39.139,-7.06,10.48,46.308,45.979],
  [-12,38.923,-7.06,10.48,46.655,46.373],
  [-5,38.684,-7.06,10.48,46.875,46.562],
  [0,38.489,-7.06,10.48,47.016,46.664],
  [7,38.205,-7.06,10.48,47.106,46.84],
  [13,37.959,-7.06,10.48,47.196,46.991],
  [lastPortal,37.724,-7.06,10.48,47.321,46.78],
  [24,37.506,-7.075,10.51,46.849,45.654],
  [34,37.154,-7.12,10.57,45.35,44.17],
  [44,36.771,-7.18,10.65,43.605,42.78],
  [55,36.328,-7.26,10.76,41.847,41.38],
  [64,36.02,-7.33,11.419,40.38,39.933],
  [70,35.811,-7.54,11.961,39.301,38.84],
  [76,35.58,-8.54,12.24,38.135,36.992],
  [82,35.34,-9.70,12.36,37.4,35.47],
  [88,35.13,-11,12.45,35.18,35.14]
]
function index(u){
  let i=1
  while(i<rows.length-1&&rows[i][0]<u)i++
  return i
}
export function section(u){
  const i=index(u),a=rows[i-1],b=rows[i],t=(u-a[0])/(b[0]-a[0])
  return [0,1,2,3,4,5].map(k=>mix(a[k],b[k],t))
}
export const laneAxis=(u,v)=>u+.3118*v-1.153
export function topLevel(u,v){
  const [,,l,r,low,high]=section(u)
  const f=Math.min(1,Math.max(0,(v-l)/(r-l)))
  return mix(low,high,f)+.036+.061*4*f*(1-f)
}
const shoulder=(y,v)=>y-.013*Math.abs(v-1.86)+.12*ease((v-7)/1.97)
export function cutBounds(x,z){
  return x>1558&&x<1709&&z> -394&&z< -189
}

export function wellesleyBanks(put){
  for(let side of [2,3]){
    const cells=rows.map(([u,y,l,r,h,k])=>[...wellesleyPoint(u,side===2?l:r),side===2?h:k,shoulder(y,side===2?l:r)])
    headwall(e=>{
      const u=wellesleyAxis((e.a.x+e.b.x)*.5,(e.a.z+e.b.z)*.5)[0]
      const open=u<firstPortal||u>lastPortal
      e.spec=open?'concrete':'symonds'
      e.guard=open
      e.wellesley=true
      put(e)
    },side===2?cells:cells.reverse())
  }
}

// The old survey also contains two partial retaining lines and a closed
// fence around the road cut. Replace only the portions on these lips.
export function wellesleyEdge(x,z){
  if(!cutBounds(x,z))return false
  const [u,v]=wellesleyAxis(x,z)
  if(u< -130||u>85||v< -12||v>14)return false
  const [,,l,r]=section(u)
  return Math.min(Math.abs(v-l),Math.abs(v-r))<1.37||
    (Math.abs(u-firstPortal)<1.64||Math.abs(u-lastPortal)<1.01)&&v>=l-1&&v<=r+1
}
export function wellesleyGrade(x,z,h){
  if(!cutBounds(x,z))return h
  const u=(x-1644)*dx+(z+272)*dz,v=(x-1644)*dz-(z+272)*dx
  if(u< -130||u>88||v< -16||v>17)return h
  const [,y,l,r,lo,hi]=section(u)
  const run=ease((u+130)/11)*ease((88-u)/12)
  if(v>=l&&v<=r)return mix(h,shoulder(y,v),run)
  const d=Math.max(l-v,v-r)
  return mix(h,v<l?lo:hi,run*ease((5.4-d)/3.96))
}

const upperWays=new Set([654886197,654886198,927596410,927596411,927596413,1025372327,
  1189559204,1189559205,1189559206,1299924645,1299924646,1299924649,1299924650,
  618343965,31755794,1071799169,1025372328,927596414,1299924647,1299924648])
export const symondsWay=id=>upperWays.has(id)
export const symondsRoof=id=>id===3919415||id===3919416

// Common set-out for both glass footway roofs and their light-grid
// undersides. r is the local crossfall offset, in metres along +u.
export function symondsCanopy(side){
  const v0=side<0?-5.054:-6.48,v1=side<0?12.46:9.37
  const x0=side<0?-12.046:15.786,x1=side<0?-16.047:10.79
  const half=side<0?2.072:1.912
  const point=(f,r,h)=>{
    const v=v0+(v1-v0)*f,u=x0+(x1-x0)*f
    const [x,z]=wellesleyPoint(u+r,v)
    return [x,topLevel(u,v)+.118+h,z]
  }
  const roof=(f,r)=>point(f,r,3.192+.14*(1-(r/half)**2)+r*side*.036)
  return {x0,x1,v0,v1,half,point,roof}
}
const route={id:654886197,k:4,name:'Symonds Street',half:8.82,lanes:5,flags:2}
export function edgeLift(side,v){
  const d=v-(side<0?3.649:6.342)
  return .137*ease((Math.abs(d)-1.982)/1.206)
}
export function kerbOffset(u,v){
  const q=laneAxis(u,v)
  return Math.abs(q)>8.92?edgeLift(Math.sign(q),v):0
}
export function symondsDeck(x,z,prior,preferred,margin=.08){
  if(preferred&&!upperWays.has(preferred.id)&&preferred.name!==route.name)return
  const [u,v]=wellesleyAxis(x,z)
  if(v< -7.36-margin||v>10.78+margin||u<firstPortal-margin||u>lastPortal+margin)return
  const surface=topLevel(u,v)+kerbOffset(u,v)
  if(prior!=null&&Math.abs(prior-surface)>1.08)return
  return {height:surface-.052,route,off:laneAxis(u,v),radius:21.7,dist:v+7.06,symonds:true}
}

// One uninterrupted asphalt surface below the slab. The OSM directions
// have separate centrelines, but there is no planted median here.
export function lowerRoad(x,z,margin=0){
  if(!cutBounds(x,z))return false
  const [u,v]=wellesleyAxis(x,z)
  return u> -105-margin&&u<69+margin&&v> -7.41-margin&&v<11.72+margin
}

// Match the widths of the surveyed feeder roads at both limits. The
// downhill direction gains a turn lane on its approach to Grafton Road.
export const lowerKerb=(u,side)=>side<0?
  -6.523+.124*ease((-86-u)/19)+.328*ease((u-51)/18):
  7.144-1.83*ease((-80-u)/25)+3.034*ease((u-49)/20)

export function cutPaving(g,b){
  const h=b.size*.5+4
  if(Math.abs(b.cx-1632)>h+63||Math.abs(b.cz+293)>h+83)return
  g.save()
  g.transform(dx,dz,dz,-dx,1644,-272)
  const left=-105,right=69
  const fill=(x,y,w,d,col)=>{
    g.fillStyle=col
    g.fillRect(x,y,w,d)
  }
  // Concrete walk on the north side. Kerb and gutter are modelled
  // separately and never sample across the vertical wall.
  fill(left,-7.132,right-left,17.66,'#00ff00')
  g.beginPath()
  g.moveTo(left,lowerKerb(left,-1))
  for(let i=left+1;i<=right;i++)g.lineTo(i,lowerKerb(i,-1))
  for(let i=right;i>=left;i--)g.lineTo(i,lowerKerb(i,1))
  g.closePath()
  g.fillStyle='#ff0000';g.fill()
  g.lineCap='butt'
  const stripe=(v,w,colour,dash=[],a=left,c=right)=>{
    g.setLineDash(dash)
    g.lineWidth=w
    g.strokeStyle=colour
    g.beginPath()
    g.moveTo(a,v);g.lineTo(c,v)
    g.stroke()
  }
  stripe(.692,.095,'#ffffff')
  stripe(.943,.098,'#ffffff')
  stripe(-2.742,.106,'#ff00ff',[3,7])
  stripe(-6.003,.094,'#ff00ff',[1,1])
  stripe(4.698,.108,'#ff00ff',[3,7],53,right)
  g.beginPath()
  g.moveTo(left,lowerKerb(left,1)-.522)
  for(let i=left+1;i<=right;i++)g.lineTo(i,lowerKerb(i,1)-.522)
  g.lineWidth=.1;g.strokeStyle='#ffffff';g.setLineDash([1,1]);g.stroke()
  g.restore()
}
