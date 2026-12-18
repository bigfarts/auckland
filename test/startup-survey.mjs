// Check published coverage and both possible response orders, without a
// network or a renderer.  Run with node test/startup-survey.mjs.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {Archive} from '../src/auckland/archive.js'
import {openSurvey} from '../src/auckland/walk.js'
import {Outlook} from '../src/auckland/outlook.js'

const read=name=>{
  const raw=readFileSync(new URL('../Auckland-data/'+name+'.js',import.meta.url),'ascii').split('"')[3]
  return JSON.parse(gunzipSync(Buffer.from(raw,'base64')))
}
const guide=read('guide').cells.map(([i,j])=>i+'_'+j)
const skyline=read('skyline').cells
assert.deepEqual([...skyline].sort(),guide.sort())

// Stand in for file: or static HTTP survey scripts. Hold one response
// until the nearer pages have already started.
const cells=[[-1,2],[0,2]],ids=cells.map(p=>p.join('_'))
const packet={guide:{cells},skyline:{cells:ids,skyline:[]},bridges:[]}
const enc=data=>gzipSync(JSON.stringify(data)).toString('base64')
const original=Archive.prototype.load
async function visit(held,{fail=false,disable=false}={}){
  const calls=[],pages=new Set()
  let resume,motorways
  globalThis.document={baseURI:new URL('../Auckland.html',import.meta.url).href,
    createElement:()=>({dataset:{},remove(){}}),
    head:{appendChild(el){
      const key=el.dataset.aucklandData
      calls.push(key)
      const release=()=>{
        document.currentScript=el
        globalThis.loadAuckland(key,enc(packet[key]??[]))
        document.currentScript=null
        el.onload?.()
      }
      // The regional elevations must be able to start even when
      // the much larger motorway response is still outstanding.
      if(key==='freeways'){motorways=release;return}
      if(key==='distant')queueMicrotask(motorways)
      if(key===held&&fail)queueMicrotask(()=>el.onerror())
      else if(key===held)resume=release
      else queueMicrotask(release)
    }}
  }
  Archive.prototype.load=async function(i,j){
    assert.ok(this.known)
    if(this.known.has(i+'_'+j))pages.add(i+'_'+j)
  }
  const opts=new URLSearchParams('here=-180,2990,0,0'+(disable?'&outlook=0':''))
  const timeout=setTimeout(()=>{throw Error('Waiting for both map responses')},3000)
  const archive=await openSurvey(opts,1)
  clearTimeout(timeout)
  assert.ok(archive)
  assert.deepEqual(pages,new Set(ids))
  assert.deepEqual(archive.known,new Set(ids))
  if(!disable&&!fail){
    // Outlook must receive the original packet, even if still in flight.
    let done
    const entered=new Promise(resolve=>{done=resolve})
    const outlook=Object.assign(Object.create(Outlook.prototype),{
      horizon:{ortho:{archive}},pending:new Set(),x:Infinity,
      worker:{postMessage(message,transfer){done(structuredClone(message,{transfer}))}}
    })
    outlook.begin('skyline')
    resume()
    const message=await entered
    assert.deepEqual(JSON.parse(new TextDecoder().decode(message.raw)),packet.skyline)
    assert.deepEqual(outlook.available,new Set(ids))
  }
  await archive.distant
  await archive.index('guide')
  assert.equal(calls.filter(k=>k==='guide').length,1)
  assert.equal(calls.filter(k=>k==='skyline').length,disable?0:1)
}
try{
  await visit('guide')
  await visit('skyline')
  await visit('skyline',{fail:true})
  await visit('skyline',{disable:true})
}finally{
  Archive.prototype.load=original
  delete globalThis.document
}
console.log('Matching Auckland sheet IDs:',guide.length,'· both map orders, fallback, opt-out, single transfer')
