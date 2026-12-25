// node test/roof-facets.mjs [--all] [--cells | --paired | --extended]
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {archived} from '../scripts/auckland/roof-halls-mesh.mjs'
import {previous} from '../scripts/auckland/roof-spans.mjs'
import {entranceModel} from '../src/auckland/architecture-entry-facets.js'
import {facadeModel} from '../src/auckland/architecture-primary.js'
import {applyFacets} from '../src/auckland/architecture-facet-plan.js'
import {facetPages} from '../src/auckland/architecture-facet-data.js'
import {facetTag,shallowFacets} from '../src/auckland/architecture-facet-planes.js'
import {cellFaces} from '../src/auckland/architecture-cell-facets-data.js'
import {extendedFaces,extendedFacetPage} from '../src/auckland/architecture-extra-facets.js'
import {pairedFaces} from '../src/auckland/architecture-paired-data.js'
import {readCellFaces,cellFacetPage,pairedFacetPage} from '../src/auckland/architecture-cell-facets.js'
import {encodeFaces} from '../scripts/auckland/roof-cell-table.mjs'
import {pitchStamp} from '../src/auckland/architecture-hips.js'
import {corners,edges,openingHeight,eaveDrop} from '../src/auckland/roofs.js'
import {measuredHeight} from '../src/auckland/architecture-ridges.js'

// Two off-axis pitches with a flat return. Translating the plan across
// the survey origin must preserve every height, including the valley.
const pitch=[facetTag,1200,3,2200,-700,7100,-1900,1000,12200,0,0,1700,3,4]
assert(!shallowFacets(pitch))
assert(shallowFacets([facetTag,410,1,800,-700,3100,1]))
for(const [dx,dz] of [[0,0],[-23147.2,15103.6]]){
  const path=[[dx,dz],[dx,dz+6],[dx+10,dz+6],[dx+10,dz]]
  const y=measuredHeight(pitch,path,2.7)
  for(let x=0;x<10;x+=.23)for(let z=0;z<6;z+=.29){
    const expected=2.7+Math.max(.17,Math.min(.22*x-.07*z+.71,-.19*x+.1*z+1.22))
    assert(Math.abs(expected-y(x+dx,z+dz))<1e-9)
  }
  assert(edges(path).some(e=>y.bends(e).length>2))
}

const {get}=district(),all=process.argv.includes('--all')
const ids=new Set()
const extended=process.argv.includes('--extended')
const paired=extended||process.argv.includes('--paired')
const cells=paired||process.argv.includes('--cells')
const table=extended?extendedFaces:paired?pairedFaces:cells?cellFaces:facetPages
const direct=new Set(Object.values(facetPages).flatMap(p=>p.slice(2).map(q=>q[3][0])))
const subset=extended?Object.keys(extendedFaces).slice(0,6):paired?['-2_-6','1_8','9_31','9_10']:cells?['3_5','10_5','0_3','-1_3']:['18_22','11_12','-10_3','2_-5','6_10']
if(cells){
  assert.equal(cellFacetPage(900,900),undefined)
  assert.throws(()=>readCellFaces('gA=='),/Truncated/)
  assert.throws(()=>readCellFaces('gICAgIA='),/Invalid/)
}
let planes=0,probes=0,fixtures=0
for(const [key,record] of Object.entries(table)){
  const [i,j]=key.split('_').map(Number)
  if(!all&&!subset.includes(key))continue
  const page=extended?extendedFacetPage(i,j):paired?pairedFacetPage(i,j):cells?cellFacetPage(i,j):record
  if(cells)assert.equal(encodeFaces(page),record)
  delete table[key]
  const s=get(key)
  table[key]=record
  const {n,size,p}=archived(key)
  const spans=previous(i,j,p,n,size)
  const samples=page.slice(2)
  const baseline=samples.map(([,,,source,stamp])=>{
    const r=s.b.find(q=>q[0]===source[0])
    assert.equal(pitchStamp(r),stamp)
    return r
  })
  const original=extended&&baseline.map(r=>facadeModel({r}).r.slice())
  const changed=baseline.map(row=>{
    const r=row.slice()
    r[1]=row[1].slice()
    r[1][1]++
    return r
  })
  const unchanged=structuredClone(changed)
  applyFacets(i,j,changed,page)
  assert.deepEqual(changed,unchanged)
  applyFacets(i,j,baseline,page)
  for(const [k,[first,count,,source]] of samples.entries()){
    const r=baseline[k],id=r[0],data=r[12]
    if(cells)assert(!direct.has(id),'duplicate direct roof '+id)
    if(source[13])fixtures++
    assert(!ids.has(id))
    ids.add(id)
    assert.deepEqual(r[1],source[1])
    assert.deepEqual([r[2],r[3],r[4],r[6],r[7],r[8]],[source[2],source[3],source[4],source[6],source[7],source[8]])
    const ranges=spans.filter(q=>q.first<first+count&&q.end>first)
    assert.equal(ranges.length,1)
    const owner=ranges[0]
    assert.equal(owner.first,first)
    assert.equal(owner.end,first+count)
    assert.equal(owner.r[0],id)
    assert.deepEqual(owner.r[12],data)
    assert.equal(data[0],facetTag)
    assert(data.every(Number.isSafeInteger))
    assert(data[2]>=1&&data[2]<=15)
    if(paired){
      assert(data[2]<=(extended?4:2)&&[1,2].includes(r[6]))
      if(extended){
        assert(r[1].length>=8&&r[1].length<=48)
        assert.deepEqual(entranceModel({r,s,id}).r,original[k],'entry fit '+id)
      }
      else assert.equal(r[1].length,8)
      assert(r[7]>=1&&r[7]<=3)
      assert.deepEqual(data.slice(3+3*data[2]),[(1<<data[2])-1])
    }
    planes+=data[2]
    const masks=data.slice(3+3*data[2])
    assert(masks.length>0&&masks.length<=8)
    assert(masks.every(mask=>mask>0&&mask<1<<data[2]))
    assert.equal(masks.reduce((a,b)=>a|b,0),(1<<data[2])-1)
    const ring=corners(r[1],s),lines=edges(ring)
    const h=openingHeight({r,s,id},lines)
    const y=measuredHeight(data,ring,r[3]*.1,eaveDrop(r))
    for(const e of lines){
      for(const t of [0,.25,.5,.75,1,...y.bends(e)]){
        const x=e.x+t*(e.u-e.x),z=e.z+t*(e.v-e.z),level=h(x,z)
        assert(Number.isFinite(level)&&level>1.95&&level<=r[4]*.1+.17,id+' eave '+level)
        assert(Math.abs(level-y(x,z))<1e-7,id+' inconsistent elevation')
        probes++
      }
    }
  }
  // Rejection is local to the mismatched packed positions.
  const [a,b,,r]=samples[0]
  const stale=Buffer.from(p)
  stale[a+Math.floor(b/2)]^=1
  assert(!previous(i,j,stale,n,size).some(q=>q.r?.[0]===r[0]&&q.r[12]?.[0]===facetTag))
}
if(extended){
  assert(ids.size>0&&planes>=ids.size)
  if(all){
    assert.equal(Object.keys(table).length,748)
    assert.equal(ids.size,2717)
    assert.equal(planes,5790)
    assert.equal(fixtures,30)
  }
}else if(paired){
  assert(ids.has(3886358)&&ids.has(4050971))
  if(all){
    assert.equal(ids.size,2152)
    assert.equal(planes,3865)
    assert.equal(fixtures,0)
  }
}else if(cells){
  assert(ids.has(3915117)&&ids.has(3946766))
  if(all){
    assert.equal(ids.size,3595)
    assert.equal(planes,16653)
    assert.equal(fixtures,422)
    assert(ids.has(3732958)&&ids.has(4241932))
  }
}else{
  assert(ids.has(4203507)&&ids.has(4157245))
  if(all)assert.equal(ids.size,330)
}
console.log({roofs:ids.size,planes,probes,fixtures})
