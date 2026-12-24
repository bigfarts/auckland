import {readdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
// Export the walking solver's own house-side landing, road and legal chord.
// Supply the pre-survey layout, so this update never feeds back into itself.
if(!process.argv[2])throw Error('Pass the baseline viewer directory')
const source=resolve(process.argv[2])
const load=name=>import(pathToFileURL(resolve(source,name)))
const {district}=await load('test/district.mjs')
const {District}=await load('src/auckland/batch.js')
const {frontagePlan}=await load('src/auckland/streetscape-access.js')
const {world,area}=district()
const rows=readdirSync(resolve(source,'Auckland-data/detail')).filter(name=>name.endsWith('.js'))
  .map(name=>name.slice(0,-3).split('_').map(Number)).sort((a,b)=>Math.hypot(...a)-Math.hypot(...b)||a[0]-b[0]||a[1]-b[1])
const quant=x=>+x.toFixed(3)
let count=0,k=0
for(const [i,j] of rows){
  const x=i*1200,z=j*1200
  area(x+600,z+600,756)
  const b=new District(world,x,z,1200,0,1)
  const rows=[]
  for(const m of world.houses(b.cx,b.cz,600)){
    if(m.r[6]!==1&&m.r[6]!==2||!b.covers(m.x,m.z))continue
    const q=frontagePlan(b,m)
    if(!q?.foot||q.foot.joined||!q.path||!(q.road.flags&128)||q.depth<q.rim+1.5||
       q.observed||q.unit||!q.lot||q.lot.outline.length!==2||q.shared||q.f.court)continue
    const {nx,nz,foot:p,drive:g}=q
    const {ax,az,bx,bz,tx,tz,length}=q.lot.guide
    if(length<6||length>31.7)continue
    const side=Math.sign(tx*nz-tz*nx)
    const at=(X,Z)=>[(X-ax)*tx+(Z-az)*tz,((Z-az)*tx-(X-ax)*tz)*side]
    const [a,h]=at(p.ax,p.az),[c,d]=at(p.bx,p.bz)
    if(h<2.26||d>-.47||d< -3.7||Math.abs(a-c)>3.77)continue
    const crossing=g?[...at(g.ax,g.az),...at(g.bx,g.bz),g.half]:[]
    const row=[m.id,q.road.id,ax,az,bx,bz,side,a,h,c,d,...crossing].map(quant)
    rows.push([row,q.lot.guide.profile?.planted])
    count++
  }
  if(rows.length)process.stdout.write(JSON.stringify([i,j,rows])+'\n')
  if(++k%20===0)console.error(k,count)
}
console.error(count,'candidates')
