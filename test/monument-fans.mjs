// Verify the actual walking and AKV2 instances at the two memorials.
// Stamp checks protect unrelated returns after the next survey refresh.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {PlantingSite,resolvedTrees} from '../src/auckland/vegetation-sites.js'
import {falsePeak} from '../src/auckland/vegetation-returns.js'
import {parkFans,parkPeaks} from '../src/auckland/vegetation-park-fans.js'
import {missingCanopies} from '../src/auckland/vegetation-recovery.js'
import {treeForm} from '../src/auckland/vegetation-packet.js'
import {fittedTree} from '../src/auckland/forest.js'
import {forest} from '../src/auckland/outlook-build.js'
import {crowns} from '../src/auckland/outlook-canopy.js'

const {world,area}=district()
let near=0,far=0,removed=0
for(const [i,j,n] of [[2,5,15],[6,8,2]]){
  const select=(x,z)=>Math.floor(x/1200)===i&&Math.floor(z/1200)===j
  const fans=parkFans.filter(t=>select(t.x,t.z))
  assert.equal(fans.length,n)
  area(fans[0].x,fans[0].z,231)
  const file=new URL('../Auckland-data/outlook/'+i+'_'+j+'.js',import.meta.url)
  const raw=gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
  const page=new DataView(raw.buffer,raw.byteOffset,raw.byteLength)
  const trees=forest(i,j,page.getUint32(8,true),page)
  const {stem,kind}=trees
  const mesh=crowns({i,j,trees})
  const {survey}=mesh.geometry.attributes
  const frames=new Map()
  for(const {x,z,y,h,key,form} of fans){
    for(const level of [0,1,2]){
      const size=level===2?120:60
      const u=Math.floor(x/size)*size,v=Math.floor(z/size)*size
      const block=[u,v,level].join(',')
      if(!frames.has(block)){
        const site=new PlantingSite(new District(world,u,v,size,level,1),4)
        frames.set(block,{site,list:[...resolvedTrees(site)]})
      }
      const {site,list}=frames.get(block)
      const matches=list.filter(t=>t.key===key)
      assert.equal(matches.length,1,'walking owner '+[x,z,level])
      const t=fittedTree(site,matches[0])
      assert(t&&treeForm(t)===form&&t.h===h,'walking form '+[x,z,level])
      assert(Math.hypot(t.x-x,t.z-z)<.04&&Math.abs(t.y-y)<.2,'root shift '+[x,z,level])
      assert(site.clear(x,z,.185,.52)&&!site.paved(x,z)&&!world.blocked(x,z,.18),'path '+[x,z,level])
      assert(Math.hypot(t.dx,t.dz)<h*.0681)
      near++
    }
    const row=[]
    for(let k=0;k<stem.length;k+=4)if(Math.hypot(stem[k]-x,stem[k+2]-z)<.04)row.push(k)
    assert.equal(row.length,1,'packed owner '+[x,z])
    const k=row[0]
    assert(kind[k]===7&&Math.abs(stem[k+3]-h)<=.1251)
    assert.equal(survey.getY(k/4),form==='fanTall'?17:16)
    far++
  }
  for(const [a,b,c] of parkPeaks)if(select(a,b)){
    const x=a+.5,z=b+.5,h=c*.2
    const source=[...world.trees(x,z,.22)].find(t=>t.x===x&&t.z===z)
    assert(source&&falsePeak(source))
    assert(!falsePeak({x,z,h:h+.2})&&!falsePeak({x,z,h,tagged:true}))
    for(const {list} of frames.values())assert(!list.some(t=>t.key===source.key))
    for(let k=0;k<stem.length;k+=4)
      assert(Math.hypot(stem[k]-x,stem[k+2]-z)>.012||stem[k+3]!==Math.round(h*4)/4)
    removed++
  }
  // The next full rebuild contains palms directly. No extra copies.
  const fresh=new DataView(new ArrayBuffer(16+14*n))
  fans.forEach(({x,z},k)=>{
    const offset=16+14*k
    fresh.setUint16(offset,Math.round((x-1200*i+24)*50),true)
    fresh.setUint16(offset+2,Math.round((z-1200*j+24)*50),true)
    fresh.setUint8(offset+11,7)
  })
  assert(!missingCanopies(i,j,n,fresh).some(t=>t.kind===4))
  mesh.geometry.dispose()
  mesh.material.dispose()
}
assert(near===51&&far===17&&removed===14)
console.log('Surveyed fan palms',{near,far,removed})
