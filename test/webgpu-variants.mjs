// Run the actual material factories (including wet and dry passes) on CPU.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {surfaces} from '../src/wgsl/surfaces/index.js'
import {passes} from '../src/wgsl/passes.js'
import {reflectStage} from '../src/webgpu/layout.js'
import {createLibrary} from '../src/wgsl/index.js'

const dir=mkdtempSync(join(tmpdir(),'auckland-variants-'))
try{
  const audit=join(dir,'audit.json')
  const command=['scripts/auckland/wgsl/variants.mjs','--verify','--out',dir,'--audit',audit]
  const counts=JSON.parse(execFileSync(process.execPath,command))
  const recipes=JSON.parse(readFileSync(audit))
  const modules=JSON.parse(readFileSync(join(dir,'manifest.json')))
  assert.equal(counts.passes,Object.keys(passes).length)
  assert.equal(counts.surfaces,Object.keys(surfaces).length)
  assert.equal(counts.recipes,recipes.length)
  assert.equal(counts.stages,modules.length)
  assert.equal(counts.variants,new Set(recipes.map(r=>r.name+' | '+r.variant)).size)
  assert(counts.recipes>2200&&counts.stages>600)
  const source=modules.map(({filename})=>readFileSync(join(dir,filename),'utf8'))
  for(const {vertex,fragment} of recipes){
    assert.match(source[vertex],/@vertex\s+fn main\(/)
    assert.match(source[fragment],/@fragment\s+fn main\(/)
  }
  assert.equal(modules.length,new Set(recipes.flatMap(r=>[r.vertex,r.fragment])).size)
  const row=(id,q=1)=>{
    const entry=recipes.find(r=>r.id===id&&r.quality===q)
    assert(entry,id+' q'+q)
    return entry
  }
  const vert=(id,q)=>source[row(id,q).vertex]
  const frag=(id,q)=>source[row(id,q).fragment]
  const has=(id,q,flag)=>assert(row(id,q).variant.split(' ').includes(flag),id+' '+flag)
  for(const q of [0,1,2]){
    const sky=q===2?'sky512':'sky256'
    has('housePane',q,sky)
    has('stationPavers',q,'STATION_PAVERS')
    has('treeWoodPine2',q,'tinted')
    has('treeGarden0-depth',q,'cutout')
    // The macro photograph is only resident above the mobile setting.
    // Distant foliage and shadow draws must never sample it.
    for(const tier of [0,1,2])for(const side of ['','-depth']){
      const id='treeFlax'+tier+side
      const tissue=q>0&&tier===0&&!side
      assert.equal(modules[row(id,q).fragment].textures.some(t=>t.name==='leafTissue'),tissue)
      assert.equal(frag(id,q).includes('textureSampleGrad(leafTissueMap'),tissue)
    }
    for(const model of ['treeGriselinia','treeGriseliniaClose']){
      for(const pass of ['','-depth']){
        const id=model+pass
        if(q===0)assert(!recipes.some(r=>r.quality===q&&r.id===id))
        else{
          assert.equal(row(id,q).vertex,row('treeFlax0'+pass,q).vertex)
          assert.equal(row(id,q).fragment,row('treeFlax0'+pass,q).fragment)
        }
      }
    }
    has('coachPane-back',q,'back')
    has('coachPane',q,'instanced')
    has('coachPane',q,'TRAIN_GLAZING')
    has('ground-morph',q,'RIDGE_MORPH')
    assert.match(frag('marina.linkPaint',q),/texture_depth_2d/)
    for(const id of ['ferryGlass','pierGlass']){
      for(const side of ['', '-back'])for(const phase of ['-before-rain','']){
        const key='marina.'+id+phase+side
        const stage=modules[row(key,q).fragment]
        // Ferry passengers see the rain from inside. The fixed pier
        // panels shade drops on their outdoor face only.
        const drops=phase===''&&(!side||id==='ferryGlass')
        assert.equal(stage.textures.some(t=>t.name==='beadMap'),drops)
        assert.equal(row(key,q).variant.split(' ').includes('back'),!!side)
        has(key,q,sky)
      }
    }
    for(const [dry,wet] of [['marina.linkPaint','ropax-wet'],['marina.landing','deck-wet']]){
      assert.equal(vert(dry,q),vert(wet,q))
      assert.doesNotMatch(frag(dry,q),/deckMoisture/)
      assert.match(frag(wet,q),/deckMoisture:\s*f32/)
      has(wet,q,sky)
    }
  }
  for(const id of ['process','sky-3','sky-4']){
    assert.equal(new Set([0,1,2].map(q=>frag(id,q))).size,3,id)
  }
  assert.notEqual(frag('present',0),frag('present',1))
  for(const [mode,levels] of [['hdr',2048],['byte',255]]){
    assert(frag('meter-'+mode+'-adapt').includes('const levels = '+levels+'.0;'))
  }
  has('photo-display',1,'display')
  assert.match(frag('photo-develop'),/recordGain/)
  assert(modules[row('photo-focus').fragment].textures.some(t=>t.name==='depth'&&t.depth))
  has('ridge',1,'smooth')
  assert.equal(row('horizon-inner-ground').variant,'base')
  for(const [id,flag] of [['horizon-outer-ground','WIDE'],['horizon-hills','HILLS'],
    ['groves-shadow','CASTER'],['forest-ridge','RIDGE'],['shallows','SHALLOWS']]){
    has(id,1,flag)
  }
  for(const q of [1,2]){
    assert.match(vert('sign-shop',q),/letterLight/)
    assert.match(frag('sign-backlit',q),/signFlux/)
    assert.doesNotMatch(vert('sign-vinyl',q),/letterLight/)
  }
  assert.match(vert('stars'),/starCorner:\s*vec2f/)
  console.log(counts)
}finally{
  rmSync(dir,{recursive:true,force:true})
}

// Bind offsets must follow WGSL alignment and stride, including arrays of
// light records and matrix columns. Sampler-less loads use a single binding.
const wgsl=`
struct Lamp { rgb: vec3f, power: f32, }
struct Scene {
  @size(16) phase: f32,
  lamps: array<Lamp, 3>,
  basis: mat3x3<f32>,
  @align(32) clip: vec2f,
}
struct In { @location(2) point: vec3<f32>, }
@group(0) @binding(0) var<uniform> scene: Scene;
@group(1) @binding(0) var shadows: texture_depth_2d;
@group(1) @binding(1) var compare: sampler_comparison;
@group(1) @binding(2) var lookup: texture_2d<f32>;
@vertex fn main(v: In) -> @builtin(position) vec4f { return vec4f(v.point,1.0); }
`
const {block,attributes,textures}=reflectStage(wgsl,true,{point:'position'})
assert.equal(block.byteLength,160)
assert.deepEqual(block.fields.map(f=>[f.name,f.offset,f.count,f.arrayStride,f.matrixStride]),[
  ['phase',0,1,0,0],['lamps[0].rgb',16,3,16,0],['lamps[0].power',28,3,16,0],
  ['basis',64,1,0,16],['clip',128,1,0,0]
])
assert.deepEqual(attributes,[{name:'position',location:2,type:'vec3',count:1}])
assert.deepEqual(textures.map(t=>[t.name,t.binding,t.sampler,t.comparison,t.depth]),[
  ['shadows',0,1,true,true],['lookup',2,null,false,false]
])
assert.throws(()=>reflectStage(wgsl.replace('basis: mat3x3<f32>','basis: invalid'),true),/Unknown uniform/)
assert.throws(()=>reflectStage(wgsl.replace('binding(2)','binding(1)'),true),/resource slot/)
assert.throws(()=>reflectStage(wgsl.replace('binding(0)','binding(1)'),true),/uniform slot/)
assert.throws(()=>createLibrary().select({}),/Missing WGSL pass/)
assert.equal(createLibrary().select({wgslProgram:'unknown/pass'}).pair,undefined)
