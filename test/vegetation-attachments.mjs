// node test/vegetation-attachments.mjs
// A folded plane spray has a physical crease and a photographed twig.
// Check each smaller arm meets both. A geometric connection can still
// leave a hole when the cutout texture is clear at the joint.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {Vector3} from '../vendor/three/three.module.js'
import {plant} from '../src/auckland/vegetation-flora.js'
import {crown} from '../src/auckland/vegetation-growth.js'
import {seasonalShoots} from '../src/auckland/vegetation-phenology.js'

// The atlas is non-interlaced RGBA8. Only the alpha lane is needed,
// including the PNG row predictors. The viewer loads the image Y up.
function opacity(name){
  const file=readFileSync(new URL('../public/assets/'+name+'.png',import.meta.url))
  assert.deepEqual([...file.subarray(24,29)],[8,6,0,0,0])
  const w=file.readUInt32BE(16),h=file.readUInt32BE(20),parts=[]
  for(let i=8;i<file.length;){
    const length=file.readUInt32BE(i)
    if(file.toString('ascii',i+4,i+8)==='IDAT')parts.push(file.subarray(i+8,i+8+length))
    i+=12+length
  }
  const bytes=inflateSync(Buffer.concat(parts)),a=new Uint8Array(w*h)
  let src=0,i=0
  for(let y=0;y<h;y++){
    const filter=bytes[src++]
    for(let x=0;x<w;x++,src+=4,i++){
      const l=x?a[i-1]:0,t=y?a[i-w]:0,c=x&&y?a[i-w-1]:0
      const dl=Math.abs(t-c),dt=Math.abs(l-c),dc=Math.abs(l+t-2*c)
      const paeth=dl<=dt&&dl<=dc?l:dt<=dc?t:c
      const add=filter===0?0:filter===1?l:filter===2?t:filter===3?(l+t)>>1:paeth
      a[i]=bytes[src+3]+add
    }
  }
  // Sample just the required points in each lower resolution. The GPU
  // reads the middle of each new texel with a bilinear sampler and
  // rounds into a fresh RGBA8 texture, including at the odd-sized mips.
  function sample(u,v,level){
    const width=w>>level,height=h>>level
    const x=u*width-.5,y=v*height-.5,i=Math.floor(x),j=Math.floor(y)
    const texel=(p,q)=>{
      if(!level)return a[(height-1-q)*width+p]
      return Math.round(sample((p+.5)/width,(q+.5)/height,level-1))
    }
    const low=texel(i,j)*(1-x+i)+texel(i+1,j)*(x-i)
    const high=texel(i,j+1)*(1-x+i)+texel(i+1,j+1)*(x-i)
    return low*(1-y+j)+high*(y-j)
  }
  return (u,v,level=0)=>sample(u,v,level)/255
}

const alpha=opacity('plane')
// When a spray spans roughly 20 pixels its root should still overlap
// the carrier. The middle tier creases through the stem, the last
// tier joins by the midpoint of its unsplit lower edge.
for(const level of [1,2]){
  const {uv}=crown('plane',level,new Map())[1][0].attributes
  const u=level===1?uv.getX(1):.5*(uv.getX(0)+uv.getX(1))
  const v=level===1?uv.getY(1):.5*(uv.getY(0)+uv.getY(1))
  for(let mip=0;mip<=6;mip++)assert(alpha(u,v,mip)>.553,'stalk lost at mip '+mip)
}

const position=new Vector3(),origin=new Vector3(),axis=new Vector3(),arm=new Vector3()
let connected=0,pairs=0,arms=0
const forms=['plane','lime','verge','avenue','road-plane','road-trailing','road-lime','road-verge','road-avenue',
  'road-standard','road-young','poplar',...Array.from({length:6},(_,i)=>'vault'+i)]
for(const form of forms){
  const g=seasonalShoots(crown(form,0,new Map())[1][0],form)
  const {position:p,shootRoot:r,leafOrder:q,uv}=g.attributes
  for(let i=0,j;i<p.count;i=j){
    origin.fromBufferAttribute(r,i)
    for(j=i+1;j<p.count&&position.fromBufferAttribute(r,j).equals(origin);j++)
      assert.equal(q.getX(j),q.getX(i),'lateral dropped before its supporting twig')
    // A simple or double fold carries no additional arms. The remaining
    // sprays have six main vertices and one or two side shoots.
    const vertices=j-i
    if(vertices<10)continue
    const fork=vertices===12
    assert(fork||vertices===14)
    if(fork)pairs++
    origin.fromBufferAttribute(p,i+1)
    axis.fromBufferAttribute(p,i+4).sub(origin)
    for(let k=i+6;k<j;k+=fork?6:4){
      if(fork)arm.fromBufferAttribute(p,k+1)
      else arm.fromBufferAttribute(p,k).lerp(position.fromBufferAttribute(p,k+1),.482)
      arm.sub(origin)
      const t=arm.dot(axis)/axis.lengthSq()
      assert(t>0&&t<1&&arm.addScaledVector(axis,-t).length()<.000003,'floating side shoot')
      const u=uv.getX(i+1)*(1-t)+uv.getX(i+4)*t
      const v=uv.getY(i+1)*(1-t)+uv.getY(i+4)*t
      if(alpha(u,v)>.553)connected++
      arms++
    }
  }
}
assert(arms>1000&&pairs>1000,'sample both split and folded tips')
assert.equal(connected,arms,'lateral rooted in a transparent texel')

// A clipped hedge has six-vertex sheltered shoots behind its outer
// nine-vertex folds. Middle shrubs use six vertices, distant ones
// four. Check the actual joint on every template.
const garden=opacity('garden')
let joints=0
for(const form of ['hedge','topiary','shrub','sideShrub','scrub','flowers']){
  for(const level of [0,1,2]){
    const {position:p,shootRoot:r,uv}=plant(form,level).at(-1)[0].attributes
    const heart=!level&&form==='hedge'?64*6:0
    for(let i=0;i<p.count;){
      const n=i<heart?6:[9,6,4][level]
      const u=n===4?.5*(uv.getX(i)+uv.getX(i+1)):uv.getX(i+1)
      const v=n===4?.5*(uv.getY(i)+uv.getY(i+1)):uv.getY(i+1)
      if(n===9)assert(position.fromBufferAttribute(p,i+1)
        .distanceTo(origin.fromBufferAttribute(r,i+1))<.00001,'detached close shoot')
      assert(garden(u,v)>.9,'clear garden joint on '+form)
      if(i===0||i===heart)for(let mip=1;mip<=(level===2?6:5);mip++)
        assert(garden(u,v,mip)>.489,'lost garden joint at mip '+mip)
      i+=n
      joints++
    }
  }
}

// Transparent corners of a wide spray can hold up the measured
// envelope while the actual crest drops away in the distance. Sample
// the opaque silhouette of the same hedge at six azimuths.
function crest(level){
  const {index,attributes:{position:p,uv}}=plant('hedge',level).at(-1)[0]
  const width=32,rows=14,views=6
  let hit=0
  for(let j=0;j<views;j++){
    const cs=Math.cos(Math.PI*j/views),sn=Math.sin(Math.PI*j/views)
    const project=i=>p.getX(i)*cs+p.getZ(i)*sn
    const mask=new Uint8Array(width*rows)
    for(let i=0;i<index.count;i+=3){
      const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2)
      const y=p.getY(a),yb=p.getY(b),yc=p.getY(c)
      if(Math.max(y,yb,yc)<8.8)continue
      const x=project(a),bx=project(b)-x,cx=project(c)-x
      const by=yb-y,cy=yc-y,area=bx*cy-by*cx
      if(Math.abs(area)<.00001)continue
      for(let k=0;k<mask.length;k++){
        if(mask[k])continue
        const u=(k%width+.5)*5/width-2.5-x,v=8.8+(Math.floor(k/width)+.5)*1.16/rows-y
        const s=(u*cy-v*cx)/area,t=(v*bx-u*by)/area
        if(s<0||t<0||s+t>1)continue
        const U=(1-s-t)*uv.getX(a)+s*uv.getX(b)+t*uv.getX(c)
        const V=(1-s-t)*uv.getY(a)+s*uv.getY(b)+t*uv.getY(c)
        if(garden(U,V)>.489){mask[k]=1;hit++}
      }
    }
  }
  return hit/(width*rows*views)
}
const cover=[0,1,2].map(crest)
assert(cover.every(x=>x>.87),'thin hedge crest')
assert(Math.max(...cover)-Math.min(...cover)<.08,'visible hedge height changed on approach')
console.log({connected,arms,pairs,joints,cover})
