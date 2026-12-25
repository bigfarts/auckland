// An unconnected shutter can face a steep bank or a neighbouring home.
// Replay the existing front and service layouts without changing a path.
import {readFileSync,writeFileSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {yardGradeCheck} from '../../test/yard-grade-clearance.mjs'
import {clearShutter} from './driveway-shutter.mjs'
import {homes} from '../../src/auckland/homes.js'
import {District} from '../../src/auckland/batch.js'
import {frontage} from '../../src/auckland/architecture-front.js'
import {entryPositions} from '../../src/auckland/architecture-threshold.js'
import {edges,corners} from '../../src/auckland/roofs.js'
import {frontagePlan} from '../../src/auckland/streetscape-access.js'
import {storagePair,yardStamp} from '../../src/auckland/architecture-yard-opening.js'
import grades from '../../src/auckland/architecture-yard-grade-data.js'

const [input,output,index,report]=process.argv.slice(2)
const {world,get}=district()
const counts={},count=k=>counts[k]=(counts[k]||0)+1
const accepted=[],pages={}
grades.clear()

function choose(q){
  if(!q.survey)return
  const [,[n,fraction,h,spread,green,uniform],[old],other]=q.evidence
  if(n<5||fraction<.75||h<1.84||h>3.78||spread>.97||uniform<.56)return
  if(green>.41&&(fraction<.88||spread>.52||uniform<.78))return
  // Reject even partial evidence of another vehicle entrance. A strip
  // along a second wall can be a lane without an explicit road record.
  const paved=([grass,paving,inner,outer,low,high])=>low>=.4&&paving>=.35&&
    Math.min(inner,outer)>=.22&&high<.56
  if(paved(old))return
  for(const [k,,lane] of q.alternatives){
    const r=other[k]?.[0]
    if(lane||!r||paved(r))return
  }
  const {roof,blocks,yard,tone}=q.survey
  if(roof[1]<.76||roof[2]<1.86||roof[2]>3.86)return
  // A visible lawn by itself is inconclusive. Require a sustained
  // slope over every tested car centre on the bare-earth survey
  // and in the viewer. Require one clear, nearly level approach on a
  // different side of the same structure.
  if(q.steep&&q.grade){
    const sign=q.grade[0]>.82&&q.heights[3][0]>.88?1:
      q.grade[1]<-.82&&q.heights[3][1]<-.88?-1:0
    const [,plant,grass,hard,near,far,,inner,outer]=yard
    if(sign&&plant>=.9&&grass>=.66&&hard<.1&&Math.min(near,far)>=.8&&
      Math.max(inner,outer)<.2&&tone[0]>=.19&&tone[1]>=.14&&tone[2]>=48){
      const clear=q.alternatives.filter(([k])=>{
        const [green,pave,,,low,high,top,slope]=other[k][0]
        return green>=.76&&pave<.18&&low>=.8&&high<=.1&&top<1.68&&slope<=.23
      })
      if(clear.length===1)return {proof:[0,sign,clear[0][0]],role:'slope'}
    }
  }
  if(!q.blocked||!q.door||Math.abs(q.door[2]-q.garage[2])>1.16||old[5]<.52||old[4]>.32)return
  // The same standing house must cover the entire corridor of car
  // centres. Check the exposed ground separately from its roof.
  for(const block of blocks){
    const [owner,stamp,gap,cells,up,seen,hard,green,height]=block
    if(gap>2.46||cells<4||up<.84||height<2.26)continue
    if(seen>=4&&hard<=.26&&green>=.44)return {proof:[owner,stamp],role:'wall',block}
  }
}

for(const line of readFileSync(input,'utf8').trim().split('\n')){
  const [key,rows]=JSON.parse(line)
  const pending=new Map()
  for(const row of rows){
    const selection=choose(row)
    if(row.control){
      count(row.control)
      if(selection)count(row.control+'_'+selection.role)
      continue
    }
    if(!selection)continue
    if(row.mapped.some(([name])=>name!=='shed'&&name!=='hut')){count('mapped');continue}
    count('try_'+selection.role)
    pending.set(row.id,{...row,key,...selection})
  }
  if(!pending.size)continue
  const s=get(key)
  world.tiles.clear()
  world.tiles.set(key,s)
  const b=new District(world,s.x,s.z,1200,0,1)
  const houses=()=>world.houses(s.x+600,s.z+600,600)
  for(const m of houses()){
    const q=pending.get(m.id)
    if(!q)continue
    const f=frontage(b,m),layout=frontagePlan(b,m)
    if(!f?.garage||layout?.foot||layout?.drive||layout?.observed||q.stamp!==yardStamp(m,f))continue
    const lines=edges(corners(m.r[1],m.s))
    const e=q.role==='slope'?lines[q.proof[2]]:f.front
    const {service}=entryPositions(world,m,lines,e,null,null,'shed',null)
    if(!service||q.role==='slope'&&Math.abs(service.t)>.04){count('noLanding');continue}
    const visible=[0,1].every(level=>{
      const v=new District(world,m.x-.01,m.z-.01,.02,level,1)
      homes(v)
      const p=v.finish()
      return clearShutter(p,m,f.garage)&&p.gardenSteps?.some(s=>s.lip)
    })
    if(!visible){count('missing');continue}
    q.old=f.garage
    let profile=-4
    if(e.w>=3.26){
      const pair=storagePair(world,m,service)
      if(pair&&Math.abs(service.t)+pair.w*.5+.23<=e.w*.5)profile=-3
    }
    q.record=[q.stamp,profile,...q.proof]
    grades.set(q.id,q.record)
  }
  world.tiles.set(key,{...s,houses:undefined,houseMasks:undefined,lots:undefined})
  for(const m of houses()){
    const q=pending.get(m.id)
    if(!q?.old)continue
    const why=yardGradeCheck(world,m,q.old,q.record)
    if(why){count('skip_'+q.role+'_'+why);continue}
    const f=frontage(new District(world,m.x-.01,m.z-.01,.02,0,1),m)
    q.now=f.service
    q.street=f.street
    if(q.now.paired)count('paired')
    count(q.role)
    if(q.steep)count('steep')
    if(q.old.w>4)count('wide')
    accepted.push(q)
    ;(pages[key]??=[]).push(m.id)
  }
  grades.clear()
}
accepted.sort((a,b)=>a.id-b.id)
console.log({...counts,sites:accepted.length,pages:Object.keys(pages).length})
if(!accepted.length||new Set(accepted.map(r=>r.id)).size!==accepted.length)throw Error('Invalid owners')
const lines=accepted.map(q=>'  ['+q.id+',['+q.record+']],')
writeFileSync(output,'// Generated by register-yard-grade.mjs. Contains OpenStreetMap data, ODbL 1.0.\n'+
  '// Opening stamp, profile, neighbour and stamp or zero, grade sign and new side.\n'+
  'export default new Map([\n'+lines.join('\n')+'\n])\n')
writeFileSync(index,'{\n'+Object.entries(pages).map(([key,ids])=>'  "'+key+'":['+ids+']').join(',\n')+'\n}\n')
if(report)writeFileSync(report,JSON.stringify(accepted))
for(const role of ['slope','wall']){
  const list=accepted.filter(q=>q.role===role)
  const sum=rows=>rows.reduce((a,r)=>r.map((x,i)=>x+(a[i]||0)),[])
  const check=sum(list.map(q=>q.survey.check))
  const neighbours=sum(list.map(q=>q.block?.slice(9)??[]))
  const deltas=list.filter(q=>q.grade&&q.grade[2]!=null)
  const next=role==='slope'?sum(list.map(q=>q.evidence[3][q.proof[2]][1])):null
  console.log({role,count:list.length,owner:check.slice(0,2),low:check.slice(2,4),next,
    yard:check.slice(4),neighbours,grade:role==='slope'?
      [deltas.filter(q=>q.grade[2]*q.proof[1]>.38).length,deltas.length]:null})
}
