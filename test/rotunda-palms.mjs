import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {correctedTrees} from '../src/auckland/vegetation-sites.js'
import {palmPeak,registeredPalms} from '../src/auckland/vegetation-palms.js'
import {seasonalFamily} from '../src/auckland/canopy-calendar.js'
import {readCanopyChanges} from '../src/auckland/canopy-changes.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {crowns} from '../src/auckland/outlook-canopy.js'

const controls=[
  [2296,287,92,2295.89,287.96,19.3],
  [2274,299,92,2274.43,300.03,19.5],
  [2282,315,88,2281.56,315.94,18.6],
  [2298,315,92,2297.77,316.39,19.1]
]
const {world,area}=district()
area(2290,303,145)
const changes=readCanopyChanges(gunzipSync(readFileSync(
  new URL('../public/assets/groves/changes.bin',import.meta.url))))
const file=new URL('../Auckland-data/outlook/1_0.js',import.meta.url)
const raw=gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
const section=outlook(raw,false,changes)
const mesh=crowns(section)
const {stem}=section.trees
for(const level of [0,1,2]){
  const rows=[]
  for(const x of [2220,2280])for(const z of [240,300]){
    const b=new District(world,x,z,60,level,1)
    rows.push(...correctedTrees(b))
  }
  for(const [u,v,height,x,z,h] of controls){
    const peak={x:u+.5,z:v+.5,h:height*.2}
    assert(palmPeak(peak,'leafy'))
    assert(!palmPeak(peak,'kauri')&&!palmPeak({...peak,h:peak.h+.2},'leafy'))
    const matches=rows.filter(t=>Math.hypot(t.x-x,t.z-z)<2)
    assert.equal(matches.length,1)
    const [t]=matches
    assert(Math.hypot(t.x-x,t.z-z)<.03&&Math.abs(t.h-h)<.04)
    assert.equal(t.form,'palm')
    assert.equal(t.palmSource,3)
    assert.equal(seasonalFamily(t.form),0)
    assert(Math.abs(t.rx-t.rz)<.01&&t.rx>=3.37&&t.rx<3.9)
    assert(Math.hypot(t.dx,t.dz)<1.14)
    if(level)continue
    let observed=0
    for(let k=0;k<stem.length;k+=4){
      const d=Math.hypot(stem[k]-x,stem[k+2]-z)
      if(d>2)continue
      assert(d<.03&&Math.abs(stem[k+3]-h)<.13)
      assert.equal(mesh.geometry.attributes.survey.getY(k/4),7)
      observed++
    }
    assert.equal(observed,1)
  }
}
mesh.geometry.dispose()
mesh.material.dispose()

// Do not add the matched palms after a source height or point tag changes.
const absent={cx:2290,cz:303,region:{at:()=>({p:[]}),*trees(){}}}
assert(![...registeredPalms(absent,19)].length)
console.log('Pukekawa bandstand palms',controls.length,'registered shafts across three walking levels and AKV2')
