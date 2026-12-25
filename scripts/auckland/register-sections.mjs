// Bind classified laser slopes to an already registered building, leaving
// the source plan and its earlier roof record intact for comparison.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {sectionPeak} from '../../src/auckland/architecture-wing-roof.js'
import {corners} from '../../src/auckland/architecture-rings.js'
import {rebase} from '../../src/auckland/architecture-reconcile.js'
import {alignmentPage} from '../../src/auckland/architecture-infill.js'
import {structureStamp} from '../../src/auckland/architecture-plan-stamp.js'

const [path,out]=process.argv.slice(2)
const details=new Map(JSON.parse(readFileSync(new URL('oblique-fronts.json',import.meta.url))).map(q=>[q.id,q]))
const views=[]
const seen=new Set()
for(const input of JSON.parse(readFileSync(path))){
  const {id,stamp,datum,base,levels,wall,roofs}=input
  const observed=details.get(id)
  const {edge,joints}=observed??input
  const [x,z,c,s]=base
  const i=Math.floor(x/1200),j=Math.floor(z/1200)
  const [,,,origin,ring,old,refitted]=alignmentPage(i,j).byId.get(id)
  const r=structuredClone(origin)
  assert.equal(structureStamp(r),old)
  rebase(r,ring)
  r[1]=ring
  assert(!seen.has(id))
  seen.add(id)
  assert(!refitted&&r[12]?.length&&r[2]===Math.round(datum*10))
  assert.equal(structureStamp(r),stamp)
  assert(r[6]===1&&!r[10].length&&!r[11].length&&!r[13]?.length)
  const tile={x:i*1200,z:j*1200}
  const historic=corners(ring,tile)
  for(const [k,[u,w]] of input.path.entries()){
    const [px,pz]=historic[k]
    assert(Math.hypot(x+c*u+s*w-px,z+s*u-c*w-pz)<.002)
  }
  // Only change the exterior when a measured return is tied to the
  // previous ring and the post-alignment coefficient set still matches.
  let contour
  if(observed){
    assert.equal(observed.stamp,stamp)
    const path=observed.walls.flatMap(([u,w])=>[
      Math.round((x+c*u+s*w-tile.x)*10),Math.round((z+s*u-c*w-tile.z)*10)])
    contour={prior:stamp,path,planes:r[12]}
    rebase(r,path)
    r[1]=path
    details.delete(id)
  }
  const p=corners(r[1],tile)
  const route=observed?.walls??input.path
  assert.equal(edge.length,p.length)
  for(const [k,[u,w]] of route.entries()){
    const [px,pz]=p[k]
    assert(Math.hypot(x+c*u+s*w-px,z+s*u-c*w-pz)<.072)
    const zones=[edge[k]].flat()
    assert(zones.length&&zones.every(k=>roofs[k]))
    for(let v=0;v<=20;v++){
      const [a,d]=route[(k+1)%p.length]
      const f=u+(a-u)*v/20,g=w+(d-w)*v/20
      assert(zones.some(n=>{
        const [[l,r,a,b]]=roofs[n]
        return f>=l-.09&&f<=r+.09&&g>=a-.09&&g<=b+.09
      }),'Uncovered edge '+[id,k,v])
    }
  }
  // Keep the earlier unshifted survey as the authorisation for this
  // overlay. Its slope coefficients are carried to the new origin by
  // the same translation used in the walking and distance loaders.
  const [,,floor,eaves,peak,,type,floors,style]=origin
  const source=[floor,eaves,peak,type,floors,style,r[12]]
  assert(['archIron','panTiles'].includes(input.material))
  // In U,W the outward normal to a directed joint is (dw,-du).
  // Confirm it points towards the lower, exposed side of the step.
  for(const [above,below,a,b,u,w] of joints){
    const [[l,r,p,q]]=roofs[above]
    const nx=(w-b)/Math.hypot(u-a,w-b),nz=(a-u)/Math.hypot(u-a,w-b)
    const X=(a+u)*.5,Z=(b+w)*.5
    const outside=t=>Math.max(l-X-t*nx,X+t*nx-r,p-Z-t*nz,Z+t*nz-q)
    // A measured wall can be recessed from its drip edge. Check the
    // outward normal against the allowed projection of this roof.
    const reach=observed?.overhang??.12
    assert(reach>0&&reach<=.95&&outside(reach)>outside(-.12),'Inward facing join '+[id,above,below])
  }
  const peakHeight=Number(sectionPeak(roofs).toFixed(3))
  assert(peakHeight>=wall&&peakHeight<wall+6)
  const sections={base,levels,wall,roofs,joints,peakHeight,material:input.material}
  if(input.oblique){
    assert(observed?.overhang&&observed.elevation)
    sections.underlap=observed.eaves??[]
    for(const [upper,lower,x,z,u,w] of sections.underlap){
      const [[l,r,a,b]]=roofs[upper]
      assert(roofs[lower]&&upper!==lower&&Math.hypot(u-x,w-z)>.15)
      assert(x>=l&&u<=r&&z>=a&&w<=b)
    }
  }
  if(observed?.elevation){
    const {faces,period,rim}=observed.elevation
    assert(['modern','bevel','brick','villa','bungalow'].includes(period))
    function apertures(record,length){
      for(const [l,r,sill,head,lights,rail] of record.lights){
        assert(l>.06&&r-l>.25&&r<length-.06)
        assert(head>sill+.28&&sill>0&&head<peakHeight)
        assert(lights>=1&&lights<=6&&Number.isInteger(lights))
        assert(rail==null||rail>sill+.095&&rail<head-.095)
      }
    }
    for(const [side,record] of Object.entries(faces)){
      const [a,b]=p[+side],[u,v]=p[(+side+1)%p.length]
      const length=Math.hypot(a-u,b-v)
      apertures(record,length)
      if(record.post){
        const [station,depth,head,width]=record.post
        assert(record.door&&station>width/2&&station<length-width/2&&depth>0)
        assert(width>.06&&width<.3&&head>2.1&&head<peakHeight)
      }
      if(record.soffit){
        const [l,r,d,h]=record.soffit
        const [station,depth,head]=record.post
        assert(l>=0&&r<=length&&station>l&&station<r&&depth<d&&d<2.5&&head===h)
      }
      if(record.suspended){
        const [start,depth,h]=record.suspended
        const [station,d,head]=record.post
        assert(start>.1&&start<length-.1&&depth>0&&depth<2.5&&h>record.door.head)
        assert(Math.abs(station-start)<.12&&Math.abs(d-depth)<.12&&Math.abs(head-h)<.04)
      }
    }
    for(const [index,record] of Object.entries(observed.elevation.returns??{})){
      const [upper,lower,a,b,u,v]=joints[index]
      const width=Math.hypot(u-a,v-b)
      apertures(record,width)
      for(const [l,r,sill,head] of record.lights){
        for(let k=0;k<=20;k++){
          const t=(l+(r-l)*k/20)/width,x=a+t*(u-a),z=b+t*(v-b)
          const at=i=>Math.min(...roofs[i][1].map(([h,c,s])=>h+c*x+s*z))
          assert(sill>at(lower)+.14&&head<at(upper)-.16)
        }
      }
    }
    for(const [u,w,v,d,h,width] of observed.elevation.garden??[]){
      assert(Math.hypot(u-v,w-d)>.35&&h>0&&h<4&&width>.2&&width<3)
    }
    sections.elevation={...observed.elevation,origin:base}
    sections.rim=rim
  }
  views.push({id,stamp:structureStamp(r),source,edge,sections,contour})
}
assert.equal(details.size,0,'No matching section for the oblique registration')
const text=views.map(q=>'  '+JSON.stringify(q)).join(',\n')
writeFileSync(out,'// Generated by scripts/auckland/register-sections.mjs. See roof-sections.md.\n'+
  'export const sectionData=[\n'+text+'\n]\n')
console.log(views.length,'surveyed roofs')
