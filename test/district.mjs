import {readFootways} from './district-footways.mjs'
// Exercise the same survey and worker layout used in the application.
import {readFileSync,existsSync,readdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Transport} from '../src/auckland/transport.js'
import {Freeways} from '../src/auckland/freeways.js'
import {Bridges} from '../src/auckland/bridges.js'
import {Region} from '../src/auckland/world.js'
import {District} from '../src/auckland/batch.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {resetStreets} from '../src/auckland/intersection.js'
import {decodeLedges} from '../src/auckland/shore-ledges.js'
import {ledgeSheets} from '../src/auckland/shore-ledge-index.js'
import {reefSheets} from '../src/auckland/shore-relation-index.js'

const url=name=>new URL('../Auckland-data/'+name+'.js',import.meta.url)
const read=name=>gunzipSync(Buffer.from(readFileSync(url(name),'utf8').split('"')[3],'base64'))
export function district(){
  const world=new Region(),cache=new Map()
  let reefs
  world.transport=new Transport(read('transport'))
  world.motorways=new Freeways(read('freeways'))
  world.bridges=new Bridges(JSON.parse(read('bridges').toString()),world.motorways)
  function get(key){
    if(cache.has(key))return cache.get(key)
    if(!existsSync(url('sheets/'+key)))return
    const s=unpackSheet(read('sheets/'+key),false,existsSync(url('roofs/'+key))?read('roofs/'+key):null,
      existsSync(url('earth/'+key))?read('earth/'+key):
      existsSync(url('grades/'+key))?read('grades/'+key):null,readFootways(key))
    if(existsSync(url('parcels/'+key)))s.parcels=read('parcels/'+key)
    if(ledgeSheets.has(key)&&existsSync(url('ledges/'+key)))s.ledges=decodeLedges(read('ledges/'+key))
    if(reefSheets.has(key)){
      reefs??=JSON.parse(read('reefs').toString())
      s.reefs=reefs[key]
    }
    cache.set(key,s)
    if(cache.size>21)cache.delete(cache.keys().next().value)
    return s
  }
  function area(x,z,r=525){
    world.tiles.clear()
    resetStreets(world)
    for(let i=Math.floor((x-r)/1200);i<=Math.floor((x+r)/1200);i++)
      for(let j=Math.floor((z-r)/1200);j<=Math.floor((z+r)/1200);j++){
        const key=i+'_'+j,s=get(key)
        if(s)world.tiles.set(key,s)
      }
  }
  const keys=readdirSync(new URL('../Auckland-data/sheets/',import.meta.url)).filter(k=>k.endsWith('.js')).map(k=>k.slice(0,-3))
  const sheet=key=>{
    const s=get(key)
    area(s.x+600,s.z+600,850)
    return new District(world,s.x,s.z,1200,0,1)
  }
  return {world,area,get,keys,sheet}
}
