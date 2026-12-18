// Check the selected release's actual decoded outlines and structure stamps.
import assert from 'node:assert/strict'
import {existsSync, readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {gunzipSync} from 'node:zlib'

if(!process.argv[2]) throw new Error('Pass the release directory with Auckland-data and src')
const root=resolve(process.argv[2])
const code=file=>import(pathToFileURL(resolve(root,'src/auckland',file)))
const {structureStamp}=await code('architecture-plan-stamp.js')
const {corners,edges}=await code('roofs.js')
const {unpackSheet}=await code('archive.js')
const controls=JSON.parse(readFileSync(new URL('./controls.json',import.meta.url),'utf8'))
const cache=new Map()
function sheet(key){
  function load(kind){
    const file=resolve(root,'Auckland-data',kind,key+'.js')
    return existsSync(file)?gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64')):null
  }
  if(!cache.has(key)) cache.set(key,unpackSheet(load('sheets'),false,load('roofs'),load('earth')))
  return cache.get(key)
}
let virtual=0
for(const {fid,sheet:key,stamp,outline} of controls){
  const b=sheet(key).b.find(row=>row[0]===fid)
  assert(b,'No matching building '+fid)
  assert.equal(structureStamp(b),stamp,'Changed footprint or base '+fid)
  const [x,z]=key.split('_').map(i=>+i*1200)
  const ring=edges(corners(b[1],{x,z}))
  if(outline.index===-1){
    // The tower is set behind a wider podium. Only the parent plan is a survey edge.
    virtual++
    continue
  }
  const e=ring[outline.index]
  const distance=(a,b,p)=>Math.hypot(a-p[0],b-p[1])
  assert(e&&distance(e.x,e.z,outline.start)<.001&&distance(e.u,e.v,outline.end)<.001,
         'Broken edge correspondence '+fid)
}
console.log(controls.length+' exact structure stamps, '+(controls.length-virtual)+' outline edges, '+virtual+' independent upper wall')
