import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {gunzipSync} from 'node:zlib'
import {Ray,Vector3} from '../vendor/three/three.core.js'
import {District} from '../src/auckland/batch.js'
import {hash} from '../src/auckland/world.js'
import {withSeed} from '../src/mesh.js'

const raw=(where,key)=>gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/'+where+'/'+key+'.js',
  import.meta.url),'utf8').split('"')[3],'base64'))
const A=new Vector3(),B=new Vector3(),C=new Vector3(),hit=new Vector3()
const ray=new Ray(new Vector3(),new Vector3(0,-1,0))
function height(mesh,x,z){
  ray.origin.set(x,80,z)
  let y=-Infinity
  for(const {p,i} of mesh)for(let j=0;j<i.length;j+=3){
    A.fromArray(p,i[j]*3)
    B.fromArray(p,i[j+1]*3)
    C.fromArray(p,i[j+2]*3)
    if(ray.intersectTriangle(A,B,C,true,hit))y=Math.max(y,hit.y)
  }
  return y
}
function skyline(city,s,owner){
  const p=Float64Array.from(city.position),idx=[]
  for(let j=0;j<city.index.length;j+=3){
    const t=city.index[j]
    if((city.colour[t*4+3]&127)!==19||city.owner[2*t]!==owner[0]||city.owner[2*t+1]!==owner[1])continue
    idx.push(t,city.index[j+1],city.index[j+2])
  }
  if(city.position instanceof Int16Array)for(let k=0;k<p.length;k++)
    p[k]=p[k]/32+(k%3===0?s.x+600:k%3===2?s.z+600:0)
  assert(idx.length>0)
  return [{p,i:idx}]
}
async function prior(key,id,world,directory){
  const load=async name=>import(pathToFileURL(resolve(directory,'src/auckland/'+name+'.js')).href)
  const {unpackSheet}=await load('archive')
  const {corners,edges}=await load('roofs')
  const {residence}=await load('architecture-residence')
  const {roofColour}=await load('homes')
  const {pathBounds}=await load('world')
  const s=unpackSheet(raw('sheets',key),false,raw('roofs',key))
  const r=s.b.find(v=>v[0]===id)
  const m={id,s,r,...pathBounds(r[1],.1,s.x,s.z)}
  const b=new District(world,m.x-30,m.z-30,60,0,1),path=corners(r[1],s)
  withSeed(hash(m.x,m.z,m.id),()=>residence(b,m,path,edges(path),r[2]*.1,null,roofColour(r[5])))
  const parts=b.finish().parts.filter(q=>q.id==='archIron'||q.id==='panTiles')
  assert(parts.length)
  return (x,z)=>height(parts,x-b.ox,z-b.oz)
}

export {height,skyline,prior,raw}
