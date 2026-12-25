import {district} from '../test/district.mjs'
import {District} from '../src/auckland/batch.js'
import {groundStep,meshVertex} from '../src/auckland/streetscape-height.js'
import {retain} from '../src/auckland/streetscape-cut.js'
import {gridSampler} from '../src/auckland/paving.js'
import assert from 'node:assert/strict'

const {area,world,get}=district()
area(507,-411,388)
world.tiles.set('4_4',get('4_4'))
const fw=world.motorways
const f=v=>Math.round(v*1e3)/1e3

// Recreate terrain per renderer tile and sample the actual triangles on
// both sides of a joint. Raw survey heights alone miss narrow spikes.
function terrain(level){
  const cache=new Map(),bounds=new Map()
  let seams=0,gaps=0,maxGap=0
  function sample(x,z){
    const u=Math.floor(x/120)*120,v=Math.floor(z/120)*120,key=u+'_'+v
    if(cache.has(key))return cache.get(key)(x,z)
    const b=new District(world,u,v,120,level,1)
    const step=groundStep(b),n=120/step+1,heights=new Float32Array(n*n)
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      heights[j*n+i]=meshVertex(b,u+i*step,v+j*step,step)
    }
    const packet=retain(b,heights,new Int16Array(2*n*n),n,step)
    for(const [a,c,t,H,L] of packet?.points||[]){
      const X=(a%n+(c%n-a%n)*t)*step
      const Z=(Math.floor(a/n)+(Math.floor(c/n)-Math.floor(a/n))*t)*step
      if(X!==0&&X!==120&&Z!==0&&Z!==120)continue
      const id=[(u+X).toFixed(4),(v+Z).toFixed(4)].join('/')
      const was=bounds.get(id)
      if(was){
        const gap=Math.max(Math.abs(was.H-H),Math.abs(was.L-L))
        seams++
        maxGap=Math.max(maxGap,gap)
        if(gap>.003)gaps++
      }else bounds.set(id,{H,L})
    }
    const read=gridSampler(b,heights,n,step,packet)
    cache.set(key,read)
    return read(x,z)
  }
  let tests=0,walls=0,peak=-Infinity,lowest=Infinity
  for(const [id,start,stop] of [[625622342,12,72],[699022942,0,57],[144870703,28,61],[520944722,113,133],[699022941,0,38],[991365126,14,42],[699022942,64,87],
    [478029718,13,48],[1533831671,0,12],[1533831670,173,207]]){
    const r=fw.routes.get(id)
    for(let i=start;i<Math.min(stop,r.count-1);i++){
      const a=fw.station(r.first+i),b=fw.station(r.first+i+1)
      for(let q=0;q<13;q++){
        const t=q/13
        for(let j=0;j<=12;j++){
          function post(p){
            const d=(p.left+p.right-1.51)*j/12-p.right+.755
            return [p.x+d*p.nx,p.z+d*p.nz,p.y+d*p.bank+.052]
          }
          const l=post(a),h=post(b)
          const [x,z,y]=l.map((v,k)=>v+t*(h[k]-v))
          const y0=sample(x,z),rise=y0-y
          assert.ok(rise<=.001,'Ground above '+[id,i,f(x),f(z),f(rise)])
          peak=Math.max(peak,rise)
          tests++
        }
      }
    }
  }
  for(const e of fw.bankCuts.edges){
    for(const w of [.13,.35,.59,.89]){
      const {a,b,nx,nz}=e
      const x=a.x+e.dx*w,z=a.z+e.dz*w
      const rise=(a.hi-a.lo)*(1-w)+(b.hi-b.lo)*w
      if(rise<1.172)continue
      const d=.17
      const difference=sample(x+d*nx,z+d*nz)-sample(x-d*nx,z-d*nz)
      lowest=Math.min(lowest,difference/rise)
      assert.ok(difference>rise*.82,'Missing face at '+[f(x),f(z),f(rise),f(difference)])
      walls++
    }
  }
  assert.ok(tests>40000&&seams>=7&&!gaps&&walls>800)
  console.log({level,tests,seams,maxGap,walls,peak:f(peak),lowest:f(lowest)})
}
for(const level of [0,1,2])terrain(level)

// A lower road drops under a crossing ramp. A continuous deck level
// must survive both handoffs, including the duplicated end stations.
let prev=null,portals=0,steps=0,covered=0,open=0
for(const id of [144870703,154101726,991365126]){
  const route=fw.routes.get(id)
  for(let j=0;j<route.count;j++){
    const a=fw.station(route.first+j)
    if(!a.gallery)continue
    const g=a.gallery
    assert.ok(a.roof&&g.top>=5.54&&g.left>=g.right)
    assert.ok(g.right>=-a.right-.02&&g.left<=a.left+.02)
    if(g.left-g.right<.01)covered++
    else open++
    if(prev&&j===0){
      for(const k of ['left','right','x','y','z'])assert.ok(Math.abs(prev[k]-a[k])<.01)
      assert.deepEqual(prev.gallery,g)
      portals++
    }else if(prev){
      for(const off of [-1.6,0,1.6]){
        let prior=prev.y+.052+off*prev.bank
        for(let i=0;i<17;i++){
          const t=i/17
          const mix=key=>(1-t)*prev[key]+t*a[key]
          const x=mix('x')+off*mix('nx'),z=mix('z')+off*mix('nz')
          const y=mix('y')+off*mix('bank')
          const deck=world.bridges.at(x,z,world.terrain(x,z),prior)
          assert.ok(deck?.inside&&Math.abs(deck.height-y)<.093,'Deck changed at '+[id,j,i,off])
          prior=deck.height+.052
          steps++
        }
      }
    }
    prev=a
  }
}
assert.ok(steps>1800&&portals===2&&open>22&&covered>=8)
console.log({steps,portals,open,covered})
