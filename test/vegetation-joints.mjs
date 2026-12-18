// node test/vegetation-joints.mjs
// Check the packed shells themselves. A branch sharing its intended
// control point can still be detached after decimation and quantization.
import assert from 'node:assert/strict'
import {Ray,Triangle,Vector3} from '../vendor/three/three.module.js'
import {Surface,tint,limb,vec} from '../src/auckland/vegetation-geometry.js'
import {grownForks} from '../src/auckland/vegetation-callus.js'
import {vaultedCrown} from '../src/auckland/vegetation-pollards.js'
import {patterns} from '../src/auckland/vegetation-clusters.js'
import {canopies} from '../src/auckland/vegetation-canopies.js'
import {scaffoldTree} from '../src/auckland/vegetation-ramification.js'

const counts=[0,0],triangles=[0,0]
const face=new Triangle(),hit=new Vector3()
const ray=new Ray(new Vector3(),new Vector3(.193,.59,.731).normalize())

function closed(g,name,alias){
  const edges=new Map()
  for(let i=0;i<g.i.length;i+=3){
    const [a,b,c]=g.i.slice(i,i+3)
    face.a.fromArray(g.p,a*3)
    face.b.fromArray(g.p,b*3)
    face.c.fromArray(g.p,c*3)
    assert(face.getArea()>0,name+' collapsed triangle')
    const v=alias?[alias[a],alias[b],alias[c]]:[a,b,c]
    for(let j=0;j<3;j++){
      const x=v[j],y=v[(j+1)%3]
      const k=Math.min(x,y)*65536+Math.max(x,y)
      edges.set(k,(edges.get(k)??0)+Math.sign(x-y))
    }
  }
  assert([...edges.values()].every(n=>n===0),name+' unpaired edge')
}

function check(form,{limbs,cfg}){
  const anchors=new Set(limbs.filter(b=>b.rank<=1).flatMap(b=>b.path))
  const sockets=new Map()
  for(const {path,r,rank} of limbs){
    const p=path[0]
    if(rank>1&&anchors.has(p))sockets.set(p,Math.max(sockets.get(p)??0,r[0]))
  }
  assert(sockets.size,form+' no junctions')
  for(let level=0;level<2;level++){
    const g=new Surface(),name=form+' LOD '+level
    grownForks(g,cfg.vault?+form[5]:cfg.form,level,cfg,tint(0xffffff))
    closed(g,name)
    triangles[level]+=g.i.length/3
    for(const [p,width] of sockets){
      let cuts=0,contact=Infinity
      ray.origin.copy(p)
      for(let i=0;i<g.i.length;i+=3){
        face.a.fromArray(g.p,g.i[i]*3)
        face.b.fromArray(g.p,g.i[i+1]*3)
        face.c.fromArray(g.p,g.i[i+2]*3)
        if(ray.intersectTriangle(face.a,face.b,face.c,false,hit))cuts++
        if(level)contact=Math.min(contact,p.distanceTo(face.closestPointToPoint(p,hit)))
      }
      // On the walking mesh the child centre must be inside the parent.
      // A reduced socket can also meet the bark along its inner third.
      assert(cuts%2||level&&contact<width/3,name+' detached at '+p.toArray())
      counts[level]++
    }
  }
}

for(let i=0;i<patterns.length;i++)check('vault'+i,vaultedCrown(i))
for(const name of Object.keys(canopies))check(name,scaffoldTree(name))

// The pressure ridge, terminal bevel and last pencil-sized bud each
// need a closed contour, including the duplicated UV seam.
for(const [sides,end] of [[10,.061],[9,.022],[5,.006]]){
  const g=new Surface(),row=[vec(),vec(.131,.273,.039),vec(.529,.476,.184)]
  const points=limb(g,row,[.083,.068,end],sides,tint(0xffeedd),{wood:true,steps:3})
  row.forEach((p,i)=>assert(points[i*3].distanceTo(p)<1e-6))
  const weld=new Map(),alias=[]
  for(let i=0;i<g.count;i++){
    const key=g.p.slice(3*i,3*i+3).map(v=>Math.round(v*1e6)).join(',')
    if(!weld.has(key))weld.set(key,i)
    alias.push(weld.get(key))
    assert(Math.abs(Math.hypot(...g.n.slice(3*i,3*i+3))-127)<2)
  }
  closed(g,'branch '+sides,alias)
}
console.log({sockets:counts,triangles})
