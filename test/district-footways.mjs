// Use the same optional grouped corrections as Archive.load. Reading
// one neighbouring sheet must not synchronously reread an entire group.
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {footwayGroup,footwayPacket} from '../src/auckland/terrain-footways.js'

const cache=new Map()
export function readFootways(key){
  const [i,j]=key.split('_').map(Number)
  const path=footwayGroup(i,j)
  if(!path)return
  if(!cache.has(path)){
    const file=new URL('../Auckland-data/'+path+'.js',import.meta.url)
    if(!existsSync(file))return
    const packed=Buffer.from(readFileSync(file,'ascii').split('"')[3],'base64')
    cache.set(path,footwayPacket(path,gunzipSync(packed)))
  }
  return cache.get(path)
}
