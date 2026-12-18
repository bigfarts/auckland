// Cut the same absolute lattice in every 60 m block. At an edge, split
// triangles on the signed distance to the mapped shore before lifting
// the lip. This keeps the entire reflecting surface exactly horizontal.
// Let higher ground occlude the water. Where the outline runs over a
// low spot, a narrow bank returns to below the supporting terrain.
import {noise,mix,clamp} from './world.js'
import {albert,formalGarden} from './vegetation-courts.js'
import {shoreDistance} from './vegetation-ponds.js'

function split(poly,depth,emit){
  const kept=[],next=[]
  let a=poly.at(-1)
  for(const b of poly){
    if(a.d>depth&&b.d<depth||a.d<depth&&b.d>depth){
      const k=(depth-a.d)/(b.d-a.d)
      const cut={x:mix(a.x,b.x,k),z:mix(a.z,b.z,k),floor:mix(a.floor,b.floor,k),d:depth}
      kept.push(cut);next.push(cut)
    }
    if(b.d>=depth)kept.push(b)
    if(b.d<=depth)next.push(b)
    a=b
  }
  if(kept.length>2)emit(kept)
  return next
}

export function pondPacket(site,pond){
  const b=site.block,{level,formal,mats}=pond.survey
  const {p,area}=pond,garden=formalGarden(pond)
  // Subdivide the metre DEM triangle. A .75 m lattice can cross its
  // diagonal and report the wrong depth at the opposite corner. The
  // floor gap is interpolated into the damp edge in the fragment shader.
  const step=formal?.25:area>1750?1:.5
  const width=garden?.116:formal?.447:1.261,lip=garden?.033:formal?.037:.269
  const start=(x,o)=>Math.max(0,Math.floor((x-o-width)/step))
  const end=(x,o)=>Math.min(b.size/step,Math.ceil((x-o+width)/step))
  const left=start(pond.a,b.ox),right=end(pond.c,b.ox)
  const top=start(pond.b,b.oz),bottom=end(pond.d,b.oz)
  if(left>=right||top>=bottom)return
  const vertices=[],indices=[]
  function sample(i,j){
    const x=i*step,z=j*step,X=b.ox+x,Z=b.oz+z
    let d=garden===albert?4.347-Math.hypot(X-albert.x,Z-albert.z):shoreDistance(p,X,Z)
    if(!formal&&Math.abs(d)<1.91){
      const bend=.047*Math.sin(2.45*X+1.16*Z)*Math.sin(1.21*X-2.72*Z)
      d+=bend+.089*(noise(X,Z,17932)-.5)
    }
    const floor=d< -width-1.42*step?level:site.elevation(X,Z)+.132
    return {x,z,floor,d}
  }
  function position(v){
    if(v.index!==undefined)return v.index
    const {x,z,d,floor}=v
    const t=-d
    let y=level
    if(t>0){
      // Roll the berm into a rising bank. Leave the supporting fill in
      // a hollow but avoid a ridge above the actual water/land contact.
      const crown=garden?.049:formal?.092:
        (.018+.043*noise(b.ox+x,b.oz+z,338))*clamp((level-floor)*8.3,0,1)
      const flat=garden?.061:formal?.309:lip
      const rise=crown*Math.min(1,t/lip)
      const sink=Math.max(.27,level-floor+.22)
      y+=rise-Math.max(0,(t-flat)/(width-flat))*(sink+rise)
    }
    v.index=vertices.length/7
    vertices.push(x,y,z,d,formal?-level:level,level-floor,garden===albert?-1:garden?-2:mats)
    return v.index
  }
  function emit(poly){
    const a=poly[0]
    for(let i=1;i+1<poly.length;i++){
      const m=poly[i],n=poly[i+1]
      const twice=(m.z-a.z)*(n.x-a.x)-(m.x-a.x)*(n.z-a.z)
      if(twice>1e-8)indices.push(position(a),position(m),position(n))
    }
  }
  function tri(a,b,c){
    if(a.d>=0&&b.d>=0&&c.d>=0){
      indices.push(position(a),position(b),position(c))
      return
    }
    if(a.d<=-width&&b.d<=-width&&c.d<=-width)return
    let poly=split([a,b,c],0,emit)
    poly=split(poly,-lip,emit)
    if(formal)poly=split(poly,garden?-.061:-.309,emit)
    split(poly,-width,emit)
  }
  let prior=[]
  for(let j=top;j<=bottom;j++){
    const row=[]
    for(let i=left;i<=right;i++){
      row[i]=sample(i,j)
      if(i===left||j===top)continue
      tri(prior[i-1],row[i-1],prior[i])
      tri(row[i],prior[i],row[i-1])
    }
    prior=row
  }
  if(!indices.length)return
  // One transfer for the interleaved vertex fields and index array.
  const data=new Float32Array(vertices.length+indices.length)
  data.set(vertices)
  new Uint32Array(data.buffer,4*vertices.length).set(indices)
  return {form:'pond',data,offset:vertices.length,formal,level}
}
