// Survey the original walking layout. The input viewer predates these
// observations, so the fitter never uses its own changes as evidence.
import {readdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {walkFrame} from '../../src/auckland/streetscape-entrance-walks.js'

if(!process.argv[2])throw Error('Pass a viewer baseline')
const base=resolve(process.argv[2])
const load=name=>import(pathToFileURL(resolve(base,name)))
const {district}=await load('test/district.mjs')
const {frontagePlan}=await load('src/auckland/streetscape-access.js')
const {world,sheet}=district()
const pages=readdirSync(resolve(base,'Auckland-data/detail')).filter(k=>k.endsWith('.js'))
  .map(k=>k.slice(0,-3).split('_').map(Number)).sort(([i,j],[a,b])=>i-a||j-b)
let count=0,k=0
for(const [i,j] of pages.slice(Number(process.argv[4]||0))){
  const b=sheet(i+'_'+j),s=world.at(b.cx,b.cz)
  const ids=new Map(s.b.map((r,n)=>[r,n]))
  const rows=[]
  for(const m of world.houses(b.cx,b.cz,600)){
    if(m.r[6]!==1||m.s!==s||!b.covers(m.x,m.z))continue
    const q=frontagePlan(b,m)
    const f=q&&walkFrame(q)
    if(!f)continue
    const {h,a}=f,p=q.foot,g=q.drive
    const u=(x,z)=>(x-p.bx)*q.tx+(z-p.bz)*q.tz
    const v=(x,z)=>(x-p.bx)*q.nx+(z-p.bz)*q.nz
    const drive=g?[u(g.ax,g.az),v(g.ax,g.az),u(g.bx,g.bz),v(g.bx,g.bz),g.half]:[]
    const side=Math.sign(q.tx*q.nz-q.tz*q.nx)
    rows.push([m.id,q.road.id,ids.get(m.r),...[p.bx,p.bz,q.tx,q.tz,side,a,h,
      q.rim+v(q.x,q.z),...drive].map(x=>+x.toFixed(5))])
    count++
  }
  if(rows.length)process.stdout.write(JSON.stringify([i,j,rows])+'\n')
  if(++k%100===0)console.error(k,count)
  if(process.argv[3]&&k>=Number(process.argv[3]))break
}
console.error(k,'sheets',count,'candidates')
