// Verify the DSM selection against raw geometry and match historical
// outlook shells once, offline. No survey archive is edited. Rebuilt
// outlook pages already omit the selected structures via unpackSheet.
import assert from 'node:assert/strict'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {replacement} from './architecture-renewal.mjs'
import {railDecks,railSamples} from './architecture-rail-decks.mjs'
import {packRoofs} from './packed-roofs.mjs'
import {recovered} from '../../src/auckland/architecture-recovery-data.js'
import {pathBounds} from '../../src/auckland/world.js'
import {shapeHash} from '../../src/auckland/architecture-clearance.js'
import structures from '../../src/auckland/structures.json' with {type:'json'}

const input=JSON.parse(readFileSync(process.argv[2],'utf8')).sort((a,b)=>a[0]-b[0])
const approved=readFileSync(new URL('./architecture-clearance.py',import.meta.url),'utf8').match(/REVIEW = '([a-zA-Z0-9]+)'/)[1]
const digest=createHash('sha256').update('['+input.map(r=>r[0]).join(', ')+']').digest('hex')
if(process.argv.includes('--write'))assert.equal(digest,approved,'Candidate IDs changed after visual review')
const source=(folder,cell)=>{
  const file='Auckland-data/'+folder+'/'+cell+'.js'
  if(!existsSync(file))return null
  return gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
}
// The surveyed library planting and the mainline rail decks have dedicated
// geometry. Neither should acquire an inferred replacement tree.
const civic=new Map([
  [-155258544382,['-9_1',[3131,11090,3008,11003,3046,10950,3168,11038],[110,59,72,5595224,1,2,2]]]
])
const entries=new Map(),crowns=[],reviewed={},sites={}
const missing=[]
let total=0,vertices=0
for(const [id,i,j,crown] of input){
  if(id< -100000000000&&!civic.has(id)&&!railDecks.has(id)){
    assert(id< -100000000000 && crown?.length===6 && crown.every(Number.isFinite))
    assert(crown[2]>2 && crown[3]>=2 && crown[4]>=2)
    crowns.push(crown)
  }
  const code=i+'_'+j
  if(!entries.has(code))entries.set(code,[])
  entries.get(code).push(id)
}
assert.equal(new Set(input.map(r=>r[0])).size,input.length)

function contiguous(block,p,n){
  const count=block.readUInt32LE(0)
  if(!count)return
  const coords=block.subarray(8,8+6*count)
  let start=-1
  outer:for(let k=0;k+count<=n;k++){
    if(p[k]!==coords[0]||p[n+k]!==coords[count])continue
    for(let a=0;a<6;a++){
      if(!p.subarray(a*n+k,a*n+k+count).equals(coords.subarray(a*count,(a+1)*count)))continue outer
    }
    assert(start===-1,'Ambiguous historical geometry')
    start=k
  }
  if(start>=0)return [start,count,shapeHash(p,n,start,count)]
}

function inspect(cell,ids){
  const [i,j]=cell.split('_').map(Number)
  const a=source('sheets',cell)
  const rows=JSON.parse(a.subarray(-a.readUInt32LE(16))).b
  const supplements=JSON.parse(source('roofs',cell)||'{}')
  const b=source('outlook',cell)
  const offset=16+14*b.readUInt32LE(8)
  const n=b.readUInt32LE(offset),size=b.readUInt32LE(offset+4)
  const p=b.subarray(offset+8)
  const spans=[]
  for(const id of ids){
    const r=rows.find(shape=>shape[0]===id)
    assert(r,'Missing source record '+id)
    const campus=id<0&&id>= -100000000000
    if(campus)assert(structures.omit.includes(id)&&r[6]===7)
    assert(!r.slice(campus?10:9).some(v=>v?.length)&&!recovered[id],'Named property, levels, courtyard or real measured roof '+id)
    const current=replacement(r,rows)
    if(railDecks.has(id)){
      railSamples(r,i,j)
    }else if(current){
      assert([1,3,9].includes(r[6])&&current[6]===3)
    }else if(!structures.omit.includes(id)){
      if(id<0)assert(r[6]===1&&r[4]>=46,'Wrong tree candidate '+id)
      else assert(!r[5]&&((r[6]===1&&r[3]===32&&r[4]===50)||(r[6]===9&&r[3]===30&&r[4]===30)))
    }
    const m=pathBounds(r[1],.1,i*1200,j*1200)
    if((m.c-m.a)*(m.d-m.b)<18)continue
    if(!campus&&r[6]!==3)r[9]=[0xbaadac,81,r[6]===9?10:12]
    if(supplements[id])r[12]=supplements[id]
    if(civic.has(id)){
      assert.deepEqual([cell,r[1],r.slice(2,9)],civic.get(id))
    }
    const fitted=packRoofs(i,j,[r])
    const span=contiguous(fitted,p,n)
    if(!span){
      missing.push([id,cell,fitted.readUInt32LE(0),r[6],r[4]])
      continue
    }
    spans.push(span)
    total++
    vertices+=span[1]
  }
  reviewed[cell]=ids
  if(!spans.length)return
  spans.sort((a,b)=>a[0]-b[0])
  const ranges=new Uint8Array(n)
  for(const [start,count] of spans){
    assert(start+count<=n&&!ranges.subarray(start,start+count).includes(1))
    ranges.fill(1,start,start+count)
  }
  // No retained triangle may have even a single removed vertex.
  let prev=0
  for(let k=0;k<size;k+=3){
    const a=ranges[prev+=p.readInt8(16*n+k)]
    const b=ranges[prev+=p.readInt8(16*n+k+1)]
    const c=ranges[prev+=p.readInt8(16*n+k+2)]
    assert(a===b&&b===c,'Mixed triangle in '+cell)
  }
  sites[cell]=[n,size,...spans.flat()]
}

for(const cell of [...entries.keys()].sort())inspect(cell,entries.get(cell))
console.log({omissions:input.length,trees:crowns.length,matched:total,vertices,pages:Object.keys(sites).length,missing:missing.length,digest})
if(missing.length)console.log(missing.slice(0,8))
if(process.argv.includes('--write')){
  assert(!missing.length,'Inspect unmatched historical shapes before writing')
  const top='// Generated by scripts/auckland/architecture-clearance.mjs.\n'
  const file=(name,body)=>writeFileSync('src/auckland/architecture-'+name+'.js',top+body)
  const dict=(name,src)=>'export const '+name+'={\n'+Object.entries(src)
    .map(([k,v])=>'  "'+k+'":'+JSON.stringify(v)).join(',\n')+'\n}\n'
  file('clearance-data',dict('reviewed',reviewed))
  file('clearance-sites',dict('sites',sites))
  file('crowns','// Metres east, south, height, east and south radii, NZVD at the trunk.\n'+
    'export const crowns=[\n'+crowns.map(a=>'  '+JSON.stringify(a)).join(',\n')+'\n]\n')
}
