// node test/grass-profile.mjs
// Test the assembled grass and ground programs against the atlas writer,
// then exercise their vertical envelope on a sloped, antialiased footpath.
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {finishSources} from './wgsl-finish.mjs'
import {bitumenPath} from '../src/auckland/streetscape-path-finish.js'
import {accessFinish} from '../src/auckland/access-surface.js'
import {toVilla,home} from '../src/auckland/archive.js'
import {lawnMesh} from '../src/auckland/vegetation-lawn.js'

const access=new Set(['0,196,0','0,255,0'])
for(const drive of [false,true])for(let i=0;i<128;i++){
  accessFinish({save(){},restore(){},transform(){},fillRect(){
    access.add(this.fillStyle.slice(4,-1))
  }},{ax:i,az:0,bx:i,bz:4,drive,half:drive?1.47:.54},false)
}
assert.equal(access.size,11)
const limits=(text,regex)=>Array.from(text.match(regex)?.[0].matchAll(/(\d+(?:\.\d+)?)f/g)||[],m=>Number(m[1]))
const bitumen=bitumenPath.slice(1).match(/../g).map(n=>parseInt(n,16))
const grounds=finishSources('Auckland roads').filter(({fragment})=>fragment.includes('fn cutEdge('))
assert(grounds.length)
for(const {fragment} of grounds){
  assert.match(fragment,/leafLustre\(&material\)/)
  // An upright shoot on the same bank as the walker should project
  // equally far uphill and downhill. Use the actual view basis and
  // the limits in the ground program, including its grazing cap.
  assert.match(fragment,/let clearance = dot\(n, fragmentIn\.vViewPosition\).*dot\(n, scene\.viewMatrix\[1\]\.xyz\)/)
  assert.match(fragment,/place \+ swath \* ray, swath \* dx, swath \* dy/)
  const [near]=limits(fragment,/max\([\d.]+f, clearance\)/)
  const [,falloff]=limits(fragment,/let ray = eye \* lift .+/)
  const [height,range,rest,leaf]=limits(fragment,/let lift = select.+/).slice(-4)
  const tallest=(height+range)*(rest+1.49*leaf)
  assert(tallest>0.03&&tallest/Math.sqrt(falloff)<0.35,'projected clump overreach')
  for(const grade of [-.41,-.19,0,.19,.41]){
    const n=new T.Vector3(-grade,1,.067).normalize()
    const rotation=new T.Euler(-.42,1.79,.21)
    const up=new T.Vector3(0,1,0).applyEuler(rotation)
    n.applyEuler(rotation)
    for(const d of [1,3,6,9,14,21]){
      const v=new T.Vector3(-d,1.65-grade*d+.067, -1).applyEuler(rotation)
      const clearance=Math.max(near,n.dot(v)/n.dot(up))
      assert(Math.abs(clearance-1.65)<1e-6)
      const projected=tallest*Math.hypot(d,1)/Math.sqrt(clearance**2+falloff*(d*d+1))
      assert(projected>0&&projected<tallest/Math.sqrt(falloff))
    }
  }
  const [g,r,b]=limits(fragment,/if \(\(\*ids\).y < [^\n]+range > /)
  const [target,R,B,slab,plain]=limits(fragment,/slab.y < [^\n]+/)
  // The antialiased transition is a segment from the turf to the
  // bitumen code. Its interior must not select a third material.
  const [scale,soil,width]=limits(fragment,/let t = \(ink\.y .+/)
  const [red,lower,blue,,upper]=limits(fragment,/return ink\.x < .+/)
  const [Bmin,seal,Gmax,Gtol,Rmax]=limits(fragment,/let sealed = slab\.z .+/)
  const paved=([r,g,b])=>b/255>Bmin&&Math.abs(g/255-seal/Gmax)<Gtol&&r/255<Rmax
  assert(paved(bitumen))
  for(const ink of [[0,237,255],[0,237,191],[255,0,0],[0,196,0],[0,216,48]])assert(!paved(ink))
  const [r0,g0,b0]=bitumen
  for(const grassBlue of [0,38])for(let j=0;j<=255;j++){
    const t=(Math.round(32+(g0-32)*j/255)/255*scale-soil)/width
    const z=Math.round(grassBlue+(b0-grassBlue)*j/255)/255
    assert(r0/255<red&&z>=t-lower&&z<=t+blue*(1-t)+upper,'lost bitumen transition '+j)
  }
  assert.match(fragment,/support\.z > [^\n]+sealed && bitumenFringe\(support\.xyz\)/)
  // A saturated pair of axis taps can point at 45° to a surveyed
  // edge. A 1.56 m footpath seen from eye height must still show the
  // low folded tips, with no projection beyond the search radius.
  const [rise,length]=limits(fragment,/let lifted = .+/)
  const [lay]=limits(fragment,/let offset = view \* lifted .+/)
  const [base,spread,min,max]=limits(fragment,/let reach = clamp.+/)
  for(let m=1;m<=14;m++){
    const ratio=Math.hypot(.78,m)/1.65
    const view=ratio/Math.sqrt(1+.021*ratio**2)
    const inward=view*.78/Math.hypot(.78,m)
    assert(lay/Math.SQRT2-(rise+length)*inward>.007,'flat diagonal fringe')
    assert(lay+(rise+length)*view<Math.min(max,Math.max(min,base+spread*view)),'overreaches the verge')
  }
  for(const ink of access){
    const [red,green,blue]=ink.split(',').map(n=>Number(n)/255)
    assert(green>=g&&red<=r&&blue<=b,'skipped approach '+ink)
    assert(green>=target&&red<=R&&blue<=B&&(green>=slab||blue<=plain),'wrong neighbour '+ink)
  }
  assert(B<59/255&&R<50/255&&target>156/255,'separate hardstands, streets and sand')
}

const blades=finishSources('Auckland verge grass')
const vertex=blades[0].vertex
for(const {vertex:v,fragment} of blades){
  assert.equal(v,vertex)
  assert.match(vertex,/tuft\.y \+= growth \* close;/)
  assert.match(vertex,/grassWind\(stem, transformed\.y \* instanceMatrix/)
  assert.match(fragment,/let height = mix\(select\(.+tuftHeight, mown\), full, single\)/)
}
const [low,high]=limits(vertex,/let missed = .+/).slice(-2)
const [,cut]=limits(vertex,/let clipped = .+/)
const [base,green,dry]=limits(vertex,/let leaf = .+/)
const [cap,edge]=limits(vertex,/growth = min\(.+/)
const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=(lo,hi,x)=>{const t=clamp((x-lo)/(hi-lo));return t*t*(3-2*t)}
const slope=(x,z)=>45+.083*x-.127*z
const gap=(x,z)=>Math.abs(.96*(x-30)+.28*(z-30)+.171)-.89
const chunk={x:1380,z:4260,size:60}
const [u,v]=toVilla(chunk.x+30,chunk.z+30)
const plantEye=new T.Vector3(u,slope(30,30)+1.802-home.alt,v)
for(const plantQuality of [1,2]){
  const pad=1,step=1,n=61,width=plantQuality===1?768:1024
  const ppm=width/62,mask=new Uint8Array(4*width*width)
  for(let i=0;i<width*width;i++){
    const x=((i%width)+.5)/ppm-pad,z=(Math.floor(i/width)+.5)/ppm-pad
    const path=clamp(.5-gap(x,z)*ppm)
    mask[4*i+1]=32+Math.round(223*path)
    mask[4*i+2]=Math.round(8*path)
    mask[4*i+3]=255
  }
  const heights=Float32Array.from({length:n*n},(_,i)=>slope(i%n,Math.floor(i/n)))
  const group=new T.Group(),mat=new T.MeshBasicMaterial()
  lawnMesh(group,{mask,width,n,pad,step,heights},chunk,{plantEye,plantQuality,plantGrass:mat,plantChip:mat,plantDuff:mat})
  const cover=group.children[0]
  cover.update(null)
  const m=cover.grass,d=m.instanceMatrix.array,p=m.geometry.attributes.position.array
  let crowns=0,points=0,open=0,fringe=0
  const rim=[],inside=[]
  for(let i=0;i<m.count;i++){
    const k=i*16,x=d[k+12],y=d[k+13],z=d[k+14]
    if(Math.hypot(x-30,z-30)>2.2)continue
    const narrow=Math.max(0,cut-d[k+5])*(1-smooth(low,high,d[k]**2+d[k+2]**2))
    const hue=m.instanceColor.getX(i)
    const lift=(h,t)=>{
      const vigour=Math.min(1,Math.max(.07,.73+.62*(.929-hue)-.194*t))
      const straw=t**2.5*(.927-.795*vigour)
      return Math.min(cap,Math.max(0,h)*(base+green*vigour-dry*straw+narrow*edge))
    }
    let top=0
    for(let j=0;j<p.length;j+=3){
      const a=p[j],b=p[j+1],c=p[j+2]
      const X=x+a*d[k]+b*d[k+4]+c*d[k+8],Z=z+a*d[k+2]+b*d[k+6]+c*d[k+10]
      const Y=y+a*d[k+1]+b*d[k+5]+c*d[k+9]-slope(X,Z)-.132
      const summer=lift(b,1),winter=lift(b,0)
      if(b<=0)assert.equal(winter,0)
      assert(summer>=0&&winter>=summer&&winter<=.035)
      assert(gap(X,Z)>Math.max(.0073,.741*b*d[k+5])-.0001,'moved onto sealed path')
      top=Math.max(top,Y+summer)
      points++
    }
    if(gap(x,z)<.16){
      crowns++
      if(top>.025)fringe++
    }else{
      if(gap(x,z)<.32)rim.push(top)
      if(gap(x,z)>.42)inside.push(top)
      if(top>.025)open++
    }
  }
  assert(crowns>15&&fringe>crowns*.74&&open>40,'missing leaves above the soil')
  // The first full-height strip used to grow much taller than the
  // rest of the lawn, tracing a dotted line along the path.
  const mean=values=>values.reduce((a,b)=>a+b,0)/values.length
  const ratio=mean(rim)/mean(inside)
  assert(rim.length>15&&inside.length>15&&ratio>.75&&ratio<1.25,'ridge along the mown edge')
  console.log({plantQuality,points,crowns,fringe,open,ratio})
}
