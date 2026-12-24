// node scripts/auckland/footprint-audit.mjs [--sheet=12_11] [--details]
// Compare the active survey with real 60 m ownership queries, the polygon
// fed to the street roof triangulator, and only the referenced vertices
// of the streamed AKV2 and landmark meshes. No downloads or repacking.
import {existsSync,readFileSync,readdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {ShapeUtils,Vector2} from '../../vendor/three/three.core.js'
import {unpackSheet,SPAN} from '../../src/auckland/archive.js'
import {Region,pathBounds,within} from '../../src/auckland/world.js'
import {corners} from '../../src/auckland/roofs.js'
import {blocks,outlook} from '../../src/auckland/outlook-build.js'
import {District} from '../../src/auckland/batch.js'
import {homes} from '../../src/auckland/homes.js'
import {district} from '../../test/district.mjs'
import {outlookLayer} from './outlook-layer.mjs'

const root=new URL('../../Auckland-data/',import.meta.url)
const raw=name=>gunzipSync(Buffer.from(readFileSync(new URL(name+'.js',root),'utf8').split('"')[3],'base64'))
const keys=readdirSync(new URL('sheets/',root)).filter(n=>n.endsWith('.js')).map(n=>n.slice(0,-3))
const request=process.argv.filter(q=>q.startsWith('--sheet=')).map(q=>q.slice(8))
const pages=request.length?request:keys
const failures=[],review=[],replay=[],ids=new Set(),seams=new Map()
const counts={sheets:0,buildings:0,exteriorCorners:0,courtyards:0,meshes:0}
const add=(k,n=1)=>counts[k]=(counts[k]||0)+n
const flag=(key,r,reason)=>failures.push({key,id:r[0],reason})
const owner=(x,z)=>x*65536+z
const point=(x,z)=>x*8388608+z

// Some packed pages retain the old, superseded vertices. The index is
// authoritative. Tag active roof faces for courtyard and overlap probes.
function indexCity(city,i=0,j=0){
  const cells=new Map()
  if(!city)return cells
  const {position:p,owner:o,index,colour}=city
  const packed=p instanceof Int16Array
  const x=(i+.5)*SPAN*32,z=(j+.5)*SPAN*32
  const seen=new Uint8Array(p.length/3)
  for(let t=0;t<index.length;t+=3){
    const a=index[t],key=owner(o[2*a],o[2*a+1])
    let cell=cells.get(key)
    if(!cell){
      cell={points:new Set(),tops:[],p,index,x,z,packed}
      cells.set(key,cell)
    }
    if((colour[a*4+3]&31)===19)cell.tops.push(t)
    for(let k=t;k<t+3;k++){
      const q=index[k]
      if(q>=seen.length||owner(o[2*q],o[2*q+1])!==key)throw Error('Invalid skyline triangle '+[i,j,t])
      if(seen[q])continue
      seen[q]=1
      const u=p[3*q],v=p[3*q+2]
      cell.points.add(packed?point(x+u,z+v):point(Math.round(32*u),Math.round(32*v)))
    }
  }
  return cells
}

// Decimetre corners usually land on the nearest 1/32 m tick. At the
// largest regional coordinates an intermediate float can round across
// a half tick. Enforce the same 2 cm per-axis tolerance there too.
function hits(cell,ring){
  if(!cell)return 0
  let n=0
  for(const [x,z] of ring){
    const u=Math.round(x*32),v=Math.round(z*32)
    if(cell.points.has(point(u,v))){n++;continue}
    closer:for(let i=u-1;i<=u+1;i++)for(let j=v-1;j<=v+1;j++){
      if(Math.abs(i/32-x)<=.02&&Math.abs(j/32-z)<=.02&&cell.points.has(point(i,j))){
        n++
        break closer
      }
    }
  }
  return n
}
const cross=([x,z],[u,v],[a,b])=>(u-x)*(b-z)-(v-z)*(a-x)
function covered(cell,test){
  const {p,tops,index,packed,x,z}=cell
  const pos=v=>packed?[(x+p[3*v])/32,(z+p[3*v+2])/32]:[p[3*v],p[3*v+2]]
  for(const k of tops){
    const a=pos(index[k]),b=pos(index[k+1]),c=pos(index[k+2])
    if(Math.abs(cross(a,b,c))<1e-6)continue
    const u=cross(a,b,test),v=cross(b,c,test),w=cross(c,a,test)
    if(Math.min(u,v,w)>=-1e-6||Math.max(u,v,w)<=1e-6)return true
  }
  return false
}
const area=ring=>{
  let a=0
  for(let j=2;j<ring.length;j++)a+=cross(ring[0],ring[j-1],ring[j])
  return Math.abs(a)*.5
}
const vec=ring=>ring.map(([x,z])=>new Vector2(x,z))
const centre=([a,b,c])=>[(a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3]

function inspect(s,key,r,m,sky,town,local){
  const {id,x,z,a,b,c,d}=m
  const hole=r[11]?.map(q=>corners(q,s))||[]
  const ring=corners(r[1],s)
  if(ring.length<3||hole.some(q=>q.length<3))return flag(key,r,'invalid ring')
  counts.buildings++
  counts.exteriorCorners+=ring.length
  counts.courtyards+=hole.length
  if(ids.has(id))flag(key,r,'duplicate ID')
  ids.add(id)
  const signature=ring.map(([x,z])=>point(Math.round(10*x),Math.round(10*z))).sort((a,b)=>a-b)
  if(new Set(signature).size!==ring.length)add('repeatedCorners')
  const plan=signature.join(',')
  const lookup=a<=s.x||b<=s.z||c>=s.x+SPAN||d>=s.z+SPAN?seams:local
  if(lookup.has(plan))flag(key,r,'same corner set as '+lookup.get(plan))
  lookup.set(plan,id)
  const points=hole.length?ring.concat(...hole):ring
  const triangles=ShapeUtils.triangulateShape(vec(ring),hole.map(vec))
  const target=area(ring)-hole.reduce((a,q)=>a+area(q),0)
  let actual=0
  for(const [a,b,c] of triangles)actual+=Math.abs(cross(points[a],points[b],points[c]))*.5
  if(!triangles.length||target<=0||Math.abs(target-actual)>.001)flag(key,r,'triangulation area')

  const layer=outlookLayer(m)
  if(layer!=='town'&&layer!=='skyline'){
    add(layer)
    if(hole.length)add('culledCourtyards',hole.length)
    return
  }
  const token=owner(Math.floor(x/60),Math.floor(z/60))
  const packed=town.get(token),direct=sky.get(token)
  const low=hits(packed,ring),high=hits(direct,ring)
  const cell=low>=high?packed:direct
  const n=Math.max(low,high)
  if(n!==ring.length){
    // Is the mesh deliberately replaced by a multi-building model,
    // or did a regular corner actually disappear during streaming?
    const mesh=blocks([[s.i,s.j,[r]]])
    const fresh=hits(indexCity(mesh).get(token),ring)
    if(fresh>n)return flag(key,r,'lost corners '+n+' of '+ring.length+' expected '+fresh)
    const reason=mesh?'alternateGeometry':'noStandaloneMesh'
    add(reason)
    if(hole.length)add('alternateCourtyards',hole.length)
    review.push({key,id,reason,corners:ring.length,matched:n,holes:hole.length})
    return
  }
  add(cell===packed?'townMatched':'skylineMatched')
  add('matchedCorners',n)
  if(low===ring.length&&high===ring.length){
    // Attached neighbours can share every corner while covering
    // different areas. Check the triangle interiors before reporting.
    const overlap=triangles.every(q=>{
      const test=centre(q.map(v=>points[v]))
      return covered(packed,test)&&covered(direct,test)
    })
    if(overlap)flag(key,r,'duplicate roof coverage')
    else add('sharedPerimeters')
  }
  let solo
  for(const q of hole){
    if(hits(cell,q)!==q.length){flag(key,r,'lost courtyard corners');continue}
    const faces=ShapeUtils.triangulateShape(vec(q),[]).map(t=>t.map(k=>q[k]))
    faces.sort((a,b)=>area(b)-area(a))
    if(!faces.length){flag(key,r,'invalid courtyard');continue}
    const test=centre(faces[0])
    if(!covered(cell,test)){add('clearCourtyards');continue}
    // The high-rise layer can enclose a hole in the podium. Isolate
    // the rest of the block before attributing any further coverage.
    if(r[10]?.some(([,path])=>within(path,test[0]-s.x,test[1]-s.z,.1))){
      add('upperOverCourtyard')
      continue
    }
    solo??=indexCity(blocks([[s.i,s.j,[r]]])).get(token)
    if(solo&&!covered(solo,test)){
      const inside=path=>within(path,test[0]-s.x,test[1]-s.z,.1)
      const other=s.b.find(o=>o!==r&&inside(o[1])&&!o[11]?.some(inside))
      if(other){
        add('nestedFootprints')
        review.push({key,id,reason:'nested footprint',other:other[0],test})
        continue
      }
    }
    flag(key,r,'roof over courtyard probe')
  }
}

const skyline=outlook(raw('skyline'),true)
const sky=indexCity(skyline.city)
const coverage=new Set(skyline.cells)
for(const key of pages){
  if(!coverage.has(key))throw Error('No skyline page '+key)
  const roof='roofs/'+key
  const s=unpackSheet(raw('sheets/'+key),false,existsSync(new URL(roof+'.js',root))?raw(roof):null)
  const {city,i,j}=outlook(raw('outlook/'+key),false)
  if(s.i!==i||s.j!==j||key!==i+'_'+j)throw Error('Dislocated page '+key)
  const world=new Region(new Map([[key,s]]))
  const town=indexCity(city,i,j),local=new Map()
  const cells=new Map(),seen=new Set()
  for(const r of s.b){
    const m={...pathBounds(r[1],.1,s.x,s.z),id:r[0],r,s}
    const {x,z,a,b,c,d}=m
    const u=Math.floor(x/60),v=Math.floor(z/60)
    cells.set(owner(u,v),[u*60+30,v*60+30])
    if(x>=s.x+SPAN||z>=s.z+SPAN)replay.push({id:r[0],key,x,z})
    if(a<=s.x||b<=s.z||c>=s.x+SPAN||d>=s.z+SPAN){
      add('crossing')
      if(![...world.houses(x,z,.01)].some(q=>q.r===r))flag(key,r,'centre query')
      for(const [x,z] of [[a,b],[c,d],[a,d],[c,b]]){
        if(![...world.houses(x,z,0,true)].some(q=>q.r===r))flag(key,r,'overlap query')
      }
    }
    inspect(s,key,r,m,sky,town,local)
  }
  for(const [x,z] of cells.values())for(const m of world.houses(x,z,30)){
    if(Math.floor(m.x/60)*60+30!==x||Math.floor(m.z/60)*60+30!==z)flag(key,m.r,'shifted street owner')
    if(seen.has(m.r))flag(key,m.r,'duplicate street owner')
    seen.add(m.r)
  }
  for(const r of s.b)if(!seen.has(r))flag(key,r,'missing street owner')
  counts.sheets++
}

// Rebuild just the records that depend on the far side of a half-open
// sheet boundary. Check for a genuine above-ground vertex at each corner.
if(replay.length){
  const {area,world}=district()
  for(const {id,key,x,z} of replay){
    const ox=60*Math.floor(x/60),oz=60*Math.floor(z/60)
    area(x,z,510)
    const m=[...world.houses(x,z,.04)].find(q=>q.id===id)
    if(!m){failures.push({key,id,reason:'unreachable street mesh'});continue}
    for(const level of [0,1,2]){
      const b=new District(world,ox,oz,60,level,1)
      homes(b)
      const mesh=b.finish(),base=m.r[2]*.1
      for(const [u,v] of corners(m.r[1],m.s)){
        let found=false
        for(const {p,i} of mesh.parts){
          for(const n of i)if(p[3*n+1]>base+1.1&&Math.abs(p[3*n]+ox-u)<.01&&Math.abs(p[3*n+2]+oz-v)<.01){
            found=true
            break
          }
          if(found)break
        }
        if(!found)flag(key,m.r,'lost street corner at level '+level)
      }
      counts.meshes++
    }
  }
}
const report={counts,failures}
if(process.argv.includes('--details'))Object.assign(report,{review,replay})
console.log(JSON.stringify(report,null,2))
if(failures.length)process.exitCode=1
