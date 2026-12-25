// node test/vegetation-norfolk.mjs --all
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {crowns} from '../src/auckland/outlook-canopy.js'
import {forest} from '../src/auckland/outlook-build.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {fittedTree} from '../src/auckland/forest.js'
import {whorledCrowns,whorledConifer} from '../src/auckland/vegetation-norfolk.js'
import {treeForm} from '../src/auckland/vegetation-packet.js'
import {candidates} from '../src/auckland/vegetation-species.js'
import {PlantingSite,correctedTrees} from '../src/auckland/vegetation-sites.js'
import {seasonalFamily} from '../src/auckland/canopy-calendar.js'

const {world,area}=district(),all=process.argv.includes('--all')
const seen=new Set(),pages=new Set(),forms=new Set()
const park=gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/outlook/2_5.js',import.meta.url),'utf8').split('"')[3],'base64'))
const packed=forest(2,5,park.readUInt32LE(8),new DataView(park.buffer,park.byteOffset,park.byteLength))
const skyline=crowns({i:2,j:5,trees:packed})
let matched=0
let count=0
for(const [i,[x,z,h,slot]] of whorledCrowns.entries()){
  assert([x,z,h].every(Number.isInteger)&&h>=70&&h<256)
  const code=x*262144+z
  assert(!seen.has(code),'duplicate cell '+[x,z])
  seen.add(code)
  const t={x:x+.5,z:z+.5,h:h*.2,rx:4,rz:4,kind:3}
  const form=whorledConifer(t)
  const expected=slot??(t.h>=28?13:5)
  assert(expected===5||expected===13)
  assert.equal(form.whorlProfile,expected)
  assert.equal(form.form,'norfolk')
  for(const prop of ['x','z','h','rx','rz'])assert.equal(form[prop],t[prop])
  for(const q of [{grove:true},{x:x+.75},{h:(h+1)*.2},{kind:4}])
    assert.equal(whorledConifer({...t,...q}),undefined)
  const onehunga=x>=2541&&x<=2579&&z>=6814&&z<=6817
  if(!all&&i%17&&!onehunga)continue

  const u=Math.floor(x/60)*60,v=Math.floor(z/60)*60
  area(u+30,v+30,147)
  const b=new District(world,u,v,60,0,1),label='at '+[x,z]
  const peak=[...world.trees(t.x,t.z,.3)].filter(raw=>whorledConifer(raw))
  assert.equal(peak.length,1,'missing peak '+label)
  const key=peak[0].key
  const local=[...candidates(b)].filter(q=>q.key===key)
  assert.equal(local.length,1,'candidate count '+label)
  assert.equal(local[0].form,'norfolk')
  const owners=[...correctedTrees(b)].filter(q=>q.key===key)
  assert.equal(owners.length,1,'owner count '+label)
  const crown=owners[0]
  assert.equal(crown.form,'norfolk')
  assert.equal(crown.h,peak[0].h)
  assert(Number.isFinite(crown.y)&&!crown.mast)
  assert(Math.hypot(crown.dx,crown.dz)<=.02301*crown.h,'lean '+label)
  assert(Math.hypot(crown.x-t.x,crown.z-t.z)<=2.841,'root offset '+label)
  assert(!world.blocked(crown.x,crown.z,.17),'trunk in building '+label)
  const fitted=fittedTree(new PlantingSite(b),crown)
  assert(fitted,'lost at walking distance '+label)
  assert.equal(treeForm(fitted),expected===13?'norfolkTall':'norfolk')
  if(onehunga){
    const {stem,spread,kind}=packed
    const at=[]
    for(let k=0;k<stem.length;k+=4)
      if(Math.hypot(crown.x-stem[k],crown.z-stem[k+2])<.02)at.push(k)
    assert.equal(at.length,1,'regional owner '+label)
    const k=at[0]
    assert.equal(kind[k],5)
    assert.equal(skyline.geometry.attributes.survey.getY(k/4),expected)
    assert.equal(stem[k+3],Math.round(crown.h*4)*.25)
    assert(Math.abs(stem[k+1]-crown.y)<.04)
    assert.deepEqual([...spread.subarray(k,k+4)],
      [10*crown.rx,10*crown.rz,128+12*crown.dx,128+12*crown.dz].map(Math.round))
    assert(new PlantingSite(b).clear(crown.x,crown.z,.53,.58),'path '+label)
    matched++
  }
  // The distant page compresses the height and azimuth. A newly moved
  // root must retain the original apex profile across that hand-off.
  const trees={
    stem:Float32Array.of(Math.round(crown.x*50)/50,crown.y,
      Math.round(crown.z*50)/50,Math.round(crown.h*4)/4),
    kind:Uint8Array.of(5,0,Math.round(crown.key*.00421*128/Math.PI)&255,0)
  }
  const mesh=crowns({i:Math.floor(x/1200),j:Math.floor(z/1200),trees})
  assert.equal(mesh.geometry.attributes.survey.getY(0),expected,'skyline '+label)
  mesh.geometry.dispose()
  mesh.material.dispose()
  forms.add(treeForm(fitted))
  pages.add(Math.floor(x/1200)+'_'+Math.floor(z/1200))
  count++
}
assert.equal(forms.size,2)
assert.equal(matched,3)
skyline.geometry.dispose()
skyline.material.dispose()
for(const name of forms)assert.equal(seasonalFamily(name),0)
console.log(count+' measured whorled crowns across '+pages.size+' sheets. Height, ownership, evergreen family and upright leaders verified.')
