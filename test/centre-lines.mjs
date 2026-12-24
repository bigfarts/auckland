import assert from 'node:assert/strict'
import data from '../src/auckland/streetscape-centre-data.js'
import {centreStrokes,centrePaint} from '../src/auckland/streetscape-centre.js'

let solid=0,dash=0,solidLength=0,dashLength=0
for(const id in data){
  const [x,z]=id.split('_').map(n=>1200*n)
  let words=0
  for(const {p,left,right,top,bottom} of centreStrokes(x,z)){
    assert(p.length>=4&&p.length%2===0,id)
    words+=1+p.length
    assert(left>=-20&&top>=-20&&right<=24020&&bottom<=24020,id)
    let length=0
    for(let i=0;i<p.length;i+=2){
      assert(p[i]>=left&&p[i]<=right&&p[i+1]>=top&&p[i+1]<=bottom,id)
      if(i){
        const d=Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1])
        assert(d>=1,id)
        length+=d*.05
      }
    }
    if(length>=8){solid++;solidLength+=length}
    else {
      assert(Math.abs(length-3)<.08,id)
      dash++;dashLength+=length
    }
  }
  assert.equal(2*words,atob(data[id]).length,id)
}
assert(Object.keys(data).length>=610&&solid>=12800&&dash>=12200)
assert(solidLength>342000&&dashLength>36800)

// Exercise rendering in projected and local coordinates. The same
// stroke ends should be visible when the fine paint mask moves.
function distance(x,z,near){
  const ox=1200*Math.floor(x/1200),oz=1200*Math.floor(z/1200)
  let closest=Infinity,a,b
  const g={
    save(){},restore(){},setLineDash(){},beginPath(){},stroke(){},
    moveTo(u,v){a=u;b=v},
    lineTo(u,v){
      const dx=u-a,dz=v-b
      const s=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
      closest=Math.min(closest,Math.hypot(a+s*dx-x,b+s*dz-z))
      a=u;b=v
    }
  }
  const block=near?{cx:x,cz:z,size:24}:null
  if(!near){x-=ox;z-=oz}
  centrePaint(g,ox,oz,block)
  return closest
}
// Nīkau, Anglesea and Prospect control points are on the bright ridge
// in the 7.5 cm aerial. The Elizabeth sample includes the snapped point
// plus a second check against the native centre of its worn stripe.
for(const [name,x,z,marked] of [
  ['Nīkau Street',-6790.066,5550.901,true],
  ['Nīkau Street gap',-6792.320,5555.373,false],
  ['Elizabeth Street',-260.433,2774.392,true],
  ['Elizabeth Street gap',-265.156,2772.731,false],
  ['Anglesea Street',-135.683,-306.317,true],
  ['Prospect Terrace',13510.402,37871.618,true],
  ['Johnstone Street',-3947.925,-291.522,false],
  ['Bungalow Avenue',-4010.516,-268.797,false]
]){
  for(const near of [true,false]){
    const d=distance(x,z,near)
    assert(marked?d<.045:d>2,name+' '+d)
  }
}
for(const near of [true,false])assert(distance(-260.409,2774.311,near)<.10)
console.log('Local centre lines',{sheets:Object.keys(data).length,solid,dash,metres:Math.round(solidLength+dashLength)})
