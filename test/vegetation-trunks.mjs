// node test/vegetation-trunks.mjs
// Measure the continuous shell at walking height. A valid triangle
// mesh can still have a bulging stem or pass beside an attached plant.
import assert from 'node:assert/strict'
import {Ray,Triangle,Vector3} from '../vendor/three/three.module.js'
import {Surface,tint} from '../src/auckland/vegetation-geometry.js'
import {grownForks} from '../src/auckland/vegetation-callus.js'
import {scaffoldTree,stemRest} from '../src/auckland/vegetation-ramification.js'

const forms=['lime','verge','plane','broad','bush','thicket','young','standard','poplar']
const ray=new Ray(new Vector3(),new Vector3(.193,.59,.731).normalize())
const face=new Triangle(),hit=new Vector3()

// Cross the triangles at a fixed height, independent of how their
// vertices were redistributed during mesh reduction. Average across
// several diameters so a single bark ridge does not bias the width.
function width(g,h){
  const ring=[],p=g.p
  for(let i=0;i<g.i.length;i+=3){
    let u=g.i[i+2]*3
    for(let k=0;k<3;k++){
      const j=g.i[i+k]*3
      if(p[u+1]<=h&&p[j+1]>h){
        const f=(h-p[u+1])/(p[j+1]-p[u+1])
        ring.push([p[u]+f*(p[j]-p[u]),p[u+2]+f*(p[j+2]-p[u+2])])
      }
      u=j
    }
  }
  assert(ring.length>=3,'Missing trunk section at '+h)
  let sum=0
  for(let i=0;i<16;i++){
    const a=i*Math.PI/16,c=Math.cos(a),s=Math.sin(a)
    const projection=ring.map(([x,z])=>x*c+z*s)
    sum+=Math.max(...projection)-Math.min(...projection)
  }
  return sum/16
}

function encloses(g,p){
  ray.origin.copy(p)
  let crossings=0
  for(let i=0;i<g.i.length;i+=3){
    face.a.fromArray(g.p,g.i[i]*3)
    face.b.fromArray(g.p,g.i[i+1]*3)
    face.c.fromArray(g.p,g.i[i+2]*3)
    if(ray.intersectTriangle(face.a,face.b,face.c,false,hit))crossings++
  }
  return crossings%2
}

let anchors=0,taper=0
for(const form of forms){
  const {cfg}=scaffoldTree(form),g=new Surface()
  grownForks(g,form,0,cfg,tint(0xffffff))
  const body=width(g,.702*cfg.base)
  const neck=width(g,.993*cfg.base)
  assert(width(g,.06)>1.4*body,form+' missing root flare')
  assert(body>1.73*cfg.trunk&&body<2.49*cfg.trunk,form+' stem thickness')
  // On a low multistem tree the buttress reaches into the fork.
  // A clear bole should narrow slightly approaching the first split.
  if(cfg.base>1.2){
    assert(neck>.87*body&&neck<1.036*body,form+' swelling or pinched neck')
    taper++
  }
  // The optional forest lily uses three possible rings and any angle
  // around them. Test its actual offset on the packed mesh.
  for(let k=0;k<3;k++){
    const ring=stemRest(form,k)
    if(!ring)continue
    for(let j=0;j<24;j++){
      const p=ring.p.clone()
      p.x+=ring.r*.61*Math.cos(j*Math.PI/12)
      p.z+=ring.r*.61*Math.sin(j*Math.PI/12)
      assert(encloses(g,p),form+' detached epiphyte root '+k+' at '+j)
      anchors++
    }
  }
}
assert.equal(anchors,216)
console.log({forms:forms.length,taper,anchors})
