// Extend the walking model's roof profiles, storeys and corrected tree
// placements to the next few kilometres. Keep the much smaller set of
// tall buildings in a single skyline that can be seen across the harbour.
import {existsSync,mkdirSync,readFileSync,writeFileSync,renameSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {packRoofs} from './packed-roofs.mjs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {correctedTrees} from '../../src/auckland/vegetation-sites.js'
import {species} from '../../src/auckland/vegetation-species.js'
import {landmark} from '../../src/auckland/architecture-landmarks.js'
import {roofColour} from '../../src/auckland/homes.js'
import {housePeriod,dwelling} from '../../src/auckland/architecture-front.js'
import {finishes} from '../../src/auckland/architecture-residence.js'
import {pathBounds,hash,clamp} from '../../src/auckland/world.js'
import {withSeed} from '../../src/mesh.js'

const root=fileURLToPath(new URL('../../Auckland-data/',import.meta.url))
const folder=join(root,'outlook')
const options=new Set(process.argv.slice(2))
const flag=(key,fallback)=>Number([...options].find(e=>e.startsWith(key+'='))?.split('=')[1]??fallback)
const dry=options.has('--dry')
const treesOnly=options.has('--trees-only')
if(treesOnly&&(options.has('--keep-trees')||options.has('--pack')))
  throw Error('--trees-only updates existing canopy records and leaves buildings untouched')
const radius=flag('--radius',Infinity)
const max=flag('--count',Infinity)
const part=flag('--part',0),parts=flag('--parts',1)
if(!dry)mkdirSync(folder,{recursive:true})
const atlas=district()
const distance=key=>{
  const [i,j]=key.split('_').map(Number)
  return Math.hypot((i+.5)*1200,(j+.5)*1200)
}
const cells=atlas.keys.filter(a=>distance(a)<=radius).sort((a,b)=>distance(a)-distance(b)||a.localeCompare(b)).slice(0,max)
const rank=new Map()
for(const t of cells){
  const [i,j]=t.split('_').map(Number)
  const key=Math.floor(i/5)+'_'+Math.floor(j/5)
  if(!rank.has(key))rank.set(key,rank.size)
}
const order=id=>{
  const [i,j]=id.split('_').map(Number)
  return rank.get(Math.floor(i/5)+'_'+Math.floor(j/5))*10000+17*i+j
}
const formCodes={
  broad:0,podocarp:3,thicket:2,plane:1,lime:1,verge:1,fig:2,bush:2,kauri:3,pine:4,cedar:4,
  norfolk:5,poplar:6,nikau:7,nikauYoung:7,palm:7,fan:7,fanTall:7,
  ti:8,fern:8,coast:9,rock:9,manawa:10,manawaTree:10,scrub:11,shrub:11,topiary:11
}
function plants(s,world){
  const out=[]
  for(let z=s.z;z<s.z+1200;z+=60)for(let x=s.x;x<s.x+1200;x+=60){
    const b=new District(world,x,z,60,2,1)
    for(const t of correctedTrees(b)){
      if(t.h<1.45&&!t.wet)continue
      const kind=formCodes[species(t)]??0
      const angle=((t.yaw??t.key*.00421)%(Math.PI*2))*128/Math.PI
      out.push([t.x-s.x,t.y,t.z-s.z,t.h,t.rx,t.rz,t.dx,t.dz,kind,
        clamp(t.light,0,15)|(t.grove?16:0)|(t.wet?32:0)|(t.beside?64:0),Math.round(angle)&255])
    }
  }
  const data=Buffer.alloc(out.length*14)
  const val=(x,m=255)=>clamp(Math.round(x),0,m)
  let k=0
  for(const [x,y,z,h,rx,rz,dx,dz,shape,tint,angle] of out){
    if(!Number.isFinite(x+y+z+h+rx+rz+dx+dz+shape+tint+angle))throw Error('Invalid canopy measurement')
    data.writeUInt16LE(val((x+24)*50,65535),k)
    data.writeUInt16LE(val((z+24)*50,65535),k+2)
    data.writeInt16LE(Math.round(y*32),k+4)
    data[k+6]=val(h*4)
    data[k+7]=val(rx*10)
    data[k+8]=val(rz*10)
    data[k+9]=val(128+dx*12)
    data[k+10]=val(128+dz*12)
    data[k+11]=shape
    data[k+12]=tint
    data[k+13]=angle
    k+=14
  }
  return data
}

function town(s,world){
  const street=[],high=[]
  for(const r of s.b){
    const id=r[0]
    if(id===3972670||id===-1041821932||id===3951925||id===3951926||r[1].length<6)continue
    const m={...pathBounds(r[1],.1,s.x,s.z),id,s,r}
    const k=r[6],mark=landmark(m.x,m.z,id)
    const tall=mark||r[3]>220||r[10]?.some(p=>p[0]>220)
    if(!tall&&(k===11||k===13||(m.c-m.a)*(m.d-m.b)<18))continue
    const data=r.slice(0,15)
    // Preserve the geometric survey. Only the facade palette and roof
    // colour change, exactly as in the detailed house a visitor walks past.
    withSeed(hash(m.x,m.z,id),()=>{
      data[5]=roofColour(r[5])
      if(k===9||dwelling(r)){
        // Store the base swatch. Both loaders apply the finish at runtime.
        const p=finishes(m,housePeriod(world,m),data[5],true)
        data[9]=[p.body,p.salt,p.shed?10:p.period==='villa'?11:p.brick?15:p.bungalow?13:12]
      }
    })
    if(tall)high.push(data)
    else street.push(data)
  }
  return [street,high]
}

function put(dir,name,raw){
  const data=gzipSync(raw,{level:5})
  const file=join(dir,name+'.js')
  const text='globalThis.loadAuckland("'+name+'","'+data.toString('base64')+'");\n'
  if(!dry){
    writeFileSync(file+'.part',text)
    renameSync(file+'.part',file)
  }
  return text.length
}
function get(id){
  const data=readFileSync(join(folder,id+'.js'),'utf8')
  return gunzipSync(Buffer.from(data.split('"')[3],'base64'))
}
function header(raw){
  const start=16+raw.readUInt32LE(8)*14
  const first=raw.readUInt32LE(12)
  return JSON.parse(raw.toString('utf8',start+first))
}
let total=0,trees=0,houses=0,written=0
const t0=performance.now()
// Rebuild just the changed portions of the survey without losing the
// other sheets in the shared skyline index.
const group=[...options].find(v=>v.startsWith('--cells='))
const only=group?new Set(group.slice(8).split(',')):null
if(only)for(const t of only)if(!cells.includes(t))throw Error('Unknown sheet '+t)
const sequence=cells.filter((id,i)=>i%parts===part&&(!only||only.has(id))).sort((a,b)=>order(a)-order(b))
if(!options.has('--pack'))for(const id of sequence){
  if(options.has('--resume')&&existsSync(join(folder,id+'.js'))&&get(id).readUInt32BE(0)===0x414b5632)continue
  const s=atlas.get(id)
  atlas.area(s.x+600,s.z+600,758)
  if(treesOnly){
    // Refit a changed canopy without replacing measured roofs or the
    // skyline. The AKV2 building payload begins after all 14-byte stems.
    const old=get(id),start=16+old.readUInt32LE(8)*14
    if(old.readUInt32BE(0)!==0x414b5632||start+old.readUInt32LE(12)>old.length)
      throw Error('Invalid outlook record in '+id)
    const next=plants(s,atlas.world)
    if(!next.equals(old.subarray(16,start))){
      old.writeUInt32LE(next.length/14,8)
      total+=put(folder,id,Buffer.concat([old.subarray(0,16),next,old.subarray(start)]))
      written++
    }
    trees+=next.length/14
    continue
  }
  const [street,tall]=town(s,atlas.world)
  let a
  if(options.has('--keep-trees')){
    const last=get(id)
    if(last.readUInt32BE(0)!==0x414b5632)throw Error('Canopy format changed in '+id)
    a=last.subarray(16,16+last.readUInt32LE(8)*14)
  }else a=plants(s,atlas.world)
  const first=packRoofs(s.i,s.j,street),last=Buffer.from(JSON.stringify(tall))
  const h=Buffer.alloc(16)
  h.write('AKV2')
  h.writeInt16LE(s.i,4)
  h.writeInt16LE(s.j,6)
  h.writeUInt32LE(a.length/14,8)
  h.writeUInt32LE(first.length,12)
  total+=put(folder,id,Buffer.concat([h,a,first,last]))
  trees+=a.length/14
  houses+=street.length
  written++
  if(written<=3||written%100===0||written===sequence.length)
    console.log({part,id,written,trees,houses,MiB:(total/1048576).toFixed(1),seconds:Math.round((performance.now()-t0)/1000)})
}
if(treesOnly)console.log({part,written,trees,MiB:(total/1048576).toFixed(2)})
if(!dry&&!treesOnly&&(parts===1||options.has('--pack'))){
  const skyline=[]
  let buildings=0,plants=0,monuments=0
  for(const name of cells){
    const raw=get(name),tall=header(raw)
    plants+=raw.readUInt32LE(8)
    if(tall.length)skyline.push([raw.readInt16LE(4),raw.readInt16LE(6),tall])
    buildings+=tall.length
    for(const r of tall)if(landmark(0,0,r[0]))monuments++
  }
  const len=put(root,'skyline',Buffer.from(JSON.stringify({cells,skyline})))
  console.log({cells:cells.length,buildings,monuments,plants,bytes:len})
}
