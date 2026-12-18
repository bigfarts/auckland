// node scripts/auckland/vegetation-forks.mjs [--check]
// Run after regenerating either set of carved trunks. Keep the canonical
// fork data out of the module graph and preserve every original byte.
import {readFile,writeFile} from 'node:fs/promises'
import {gzipSync,gunzipSync} from 'node:zlib'
import {shells as canopies} from '../../src/auckland/vegetation-sapwood.js'
import {shells as avenues} from '../../src/auckland/vegetation-sculpture.js'

const file=new URL('../../public/assets/groves/forks.bin',import.meta.url)
const table=[...Object.entries(canopies),...Object.entries(avenues)]
const header=Buffer.alloc(8)
header.write('AKF1')
header.writeUInt32LE(table.length,4)
const parts=[header]
for(const [name,levels] of table){
  if(!/^[a-zA-Z0-9]{1,63}$/.test(name)||levels.length!==2)throw Error('Unknown tree shell '+name)
  const [near,mid]=levels.map(s=>Buffer.from(s,'base64'))
  const record=Buffer.alloc(9+name.length)
  record.writeUInt8(name.length)
  record.writeUInt32LE(near.length,1)
  record.writeUInt32LE(mid.length,5)
  record.write(name,9,'ascii')
  parts.push(record,near,mid)
}
const data=Buffer.concat(parts)
if(process.argv.includes('--check')){
  if(!gunzipSync(await readFile(file)).equals(data))throw Error('Regenerate '+file.pathname)
}else await writeFile(file,gzipSync(data,{level:9}))
console.log(table.length*2,'tree shells,',data.length,'bytes before gzip')
