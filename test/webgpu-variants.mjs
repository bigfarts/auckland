// Offline source coverage and reproducibility. Run from the app root with
// Node 22.15+ and the vendored Three files, with no GPU, server or browser.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {tmpdir} from 'node:os'

const tool=resolve(import.meta.dirname,'../scripts/auckland/wgsl/variants.mjs')
const temp=mkdtempSync(join(tmpdir(),'auckland-variants-'))
const read=file=>JSON.parse(readFileSync(file,'utf8'))
function generate(label,...args){
  const out=join(temp,label),audit=out+'.json'
  const result=execFileSync(process.execPath,[tool,'--out',out,'--audit',audit,...args],{encoding:'utf8'})
  console.log(result.trim())
  return {out,audit:read(audit),rows:read(join(out,'manifest.json'))}
}
function hash(s){
  let h=2166136261
  for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619)
  return (h>>>0).toString(16).padStart(8,'0')
}
const stages=['vert','frag']
const readPair=(out,id)=>stages.map(stage=>readFileSync(join(out,id+'.'+stage),'utf8'))
function index({out,rows}){
  const table=new Map()
  for(const [id,vs,fs] of rows){
    const pair=readPair(out,id)
    assert.deepEqual(pair.map(s=>s.length),[vs,fs])
    const key=pair.map(hash).join('-')
    assert(!table.has(key),key)
    table.set(key,id)
  }
  return table
}
try{
  const all=generate('all')
  const table=index(all)
  assert.deepEqual(new Set(all.audit.map(q=>q.key)),new Set(table.keys()))
  for(const [id,define] of [
    ['housePane','USE_SHADOWMAP'],['stationPavers','STATION_PAVERS'],
    ['treeWoodPine2','USE_INSTANCING_COLOR'],['treeGarden0-depth','USE_INSTANCING'],
    ['coachPane-back','FLIP_SIDED'],['coachPane','TRAIN_GLAZING'],
    ['ground-morph','RIDGE_MORPH'],['marina.linkPaint','USE_SHADOWMAP']
  ]){
    for(const quality of [0,1,2]){
      const entry=all.audit.find(row=>row.id===id&&row.quality===quality)
      assert(entry,id)
      const pair=readPair(all.out,table.get(entry.key))
      assert(pair.some(text=>text.includes('#define '+define)),id)
      if(id==='housePane'){
        assert(pair[1].includes('#define ENVMAP_SIZE '+(quality===2?512:256)+'.0'))
      }
      if(id==='coachPane'){
        assert(!pair[0].includes('#define USE_INSTANCING_COLOR'))
      }
    }
  }

  for(const [mode,levels] of [['hdr',2048],['byte',255]]){
    const meter=all.audit.find(row=>row.id==='meter-'+mode+'-adapt')
    assert(meter,mode)
    const fragment=readPair(all.out,table.get(meter.key))[1]
    assert(fragment.includes('const float levels='+levels+'.0;'))
  }

  for(const id of ['ferryGlass','pierGlass'])for(const quality of [0,1,2]){
    for(const side of ['', '-back']){
      for(const phase of ['-before-rain','']){
        const row=all.audit.find(r=>r.quality===quality&&r.id==='marina.'+id+phase+side)
        assert(row,id+phase+side)
        const fragment=readPair(all.out,table.get(row.key))[1]
        assert.equal(fragment.includes('uniform sampler2D beadMap'),phase==='')
        assert.equal(fragment.includes('#define FLIP_SIDED'),side!== '')
        assert(fragment.includes('#define ENVMAP_SIZE '+(quality===2?512:256)+'.0'))
      }
    }
  }

  const star=all.audit.find(row=>row.id==='stars')
  assert(star)
  const [vert,frag]=readPair(all.out,table.get(star.key))
  assert.match(vert,/attribute vec2 starCorner/)
  assert.doesNotMatch(vert+frag,/gl_Point(?:Coord|Size)/)

  // A partially observed catalogue must produce exactly the missing
  // keys, including aliases for a species that may arrive first.
  const captured=join(temp,'capture')
  mkdirSync(captured)
  const selected=all.rows.filter((_,i)=>i%2===0)
  for(const [id] of selected){
    for(const stage of stages){
      const filename=id+'.'+stage
      writeFileSync(join(captured,filename),readFileSync(join(all.out,filename)))
    }
  }
  writeFileSync(join(captured,'manifest.json'),JSON.stringify(selected))
  const partial=generate('missing','--captures',captured)
  const expected=new Set(table.keys())
  for(const key of index({out:captured,rows:selected}).keys())expected.delete(key)
  assert.deepEqual(new Set(index(partial).keys()),expected)
  for(const row of partial.audit)assert.equal(row.known,!expected.has(row.key))
  const covered=generate('covered','--captures',captured,'--captures',partial.out)
  assert.equal(covered.rows.length,0)
  assert(covered.audit.every(row=>row.known))
  console.log('All material variants recovered from two disjoint inputs')
}finally{
  rmSync(temp,{recursive:true,force:true})
}
