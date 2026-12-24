// Rebuild from immutable baseline (the checkout before these bands).
// node scripts/auckland/register-bands.mjs BASE WORK/fitted.json WORK OUT
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {crossing} from './cross-frontages.mjs'

const [base,input,work,out]=process.argv.slice(2).map(v=>resolve(v))
const moduleAt=(dir,name)=>import(pathToFileURL(join(dir,name+'.js')).href)
const source=name=>moduleAt(base,'src/'+name)
const {unpackSheet}=await source('auckland/archive')
const {corners,edges}=await source('auckland/roofs')
const {structureStamp}=await source('auckland/architecture-plan-stamp')
const {hash,pathBounds}=await source('auckland/world')
const {withSeed}=await source('mesh')
const {finishes}=await source('auckland/architecture-residence')
const {housePeriod}=await source('auckland/architecture-front')
const {roofColour}=await source('auckland/homes')
const {streetCladding}=await source('auckland/architecture-street-cladding-data')
// Photographs constrain only observed elevations. Store all opening widths
// and offsets relative to their own wall. A renderer never infers a match
// to another house based on address, construction type or street.
const observations=['terrace-openings','terrace-bays'].map(file=>
  JSON.parse(readFileSync(new URL(file+'.json',import.meta.url))))
const cm=v=>Math.round(v*100)
const pair=xy=>xy.map(cm)
const coat=raw=>{
  // Neutralise cast in the common shadow, retaining the photographed hue.
  // Paint brightness and the colour of occluded panels remain estimates.
  const gain=Math.min(2.12,201/Math.max(...raw))
  return raw.reduce((n,t)=>n*256+Math.round(t*gain),0)
}
function trace(id,edge,wing,walls){
  const obs=observations.find(o=>o.id===id)
  const recorded=[]
  if(!obs)return recorded
  const {panels,profile:p,block}=obs
  const meanU=e=>(e.cx-obs.origin[0])*obs.forward[0]+(e.cz-obs.origin[1])*obs.forward[1]
  const meanV=e=>(e.cx-obs.origin[0])*obs.right[0]+(e.cz-obs.origin[1])*obs.right[1]
  const finish=({doorSwatches,doorSample})=>{
    if(doorSample)return coat(doorSample.at(-1))
    return coat([0,1,2].map(i=>doorSwatches.reduce((a,s)=>a+s.at(i-3),0)/doorSwatches.length))
  }
  for(const [j,k] of edge.entries()){
    const [,,,,heel,ridge,gable,index]=wing[k>>2]
    const e=walls[j], face=k%4
    if(!index)continue
    if(gable&&face===0){
      const panel=panels[index-1],l=cm(panel.centreU-meanU(e))
      assert(Math.abs(l)<=13&&Math.abs(cm(panel.ridgeY)-ridge)<=7)
      const [first,last]=pair(p.windowDU)
      const bars=cm(p.windowMullionDU)
      const windows=panel.dy.map(([y,top,topRight],n)=>
        [first,last,cm(y),cm(top),cm(topRight??top),bars,n===2?cm(p.upperTransomDY):null])
      recorded.push([j,[{x:l,y:cm(panel.floorY),windows,
        door:[...pair(p.doorLeafDU),...pair(p.doorLeafDY),cm(p.doorHeadDY),finish(panel)],
        recess:[...pair(p.recessDU),0,cm(p.recessHeadDY),cm(p.recessDepth)],
        post:cm(p.postDU)}]])
    }else if(block&&face===0){
      const datum=block.floorY
      const relative=ys=>ys.map(y=>cm(y-datum))
      assert.equal(index,panels.length)
      const entries=panels.map(panel=>{
        const x=cm(panel.centreU-meanU(e)),y=cm(datum)
        const pane=(range,dy,bar)=>{
          const [sill,head]=relative(dy)
          return [...pair(range),sill,head,head,cm(bar),null]
        }
        const windows=[pane(p.lowerOpeningDU,p.lowerOpeningY,p.lowerMullionDU),
          ...[p.middleY,p.topY].map(ys=>pane(p.upperOpeningDU,ys,p.upperMullionDU))]
        const bands=[p.creamUpright,p.creamBridge].map(q=>[...pair(q.du),...relative(q.Y)])
        const d=block.dividers
        return {x,y,windows,bands,cream:coat(panel.creamSample.at(-1)),
          board:coat(panel.infillSample?.at(-1)??panel.creamSample.at(-1)),
          divider:panel.index<index?[cm(d.centresU[panel.index-1]-meanU(e))-x,...relative(d.Y)]:null,
          door:[...pair(p.doorDU),...relative(p.doorLeafY),cm(p.doorTopY-datum),finish(panel)],
          recess:[...pair(p.lowerRecessDU),...relative(p.lowerRecessY),10]}
      })
      recorded.push([j,entries])
    }else if(block&&face===3&&block.endOpening){
      const {V,Y,planeU}=block.endOpening
      assert(Math.abs(meanU(e)-planeU)<.12)
      const [sill,head]=pair(Y)
      const [l,r]=V.map(v=>cm(v-meanV(e)))
      assert(Math.max(-l,r)<e.w*50)
      recorded.push([j,[{x:0,y:0,windows:[[l,r,sill,head,head,null,null]]}]])
    }
  }
  assert.equal(recorded.flatMap(q=>q[1]).filter(p=>p.door).length,panels.length)
  return recorded
}
const useCross=process.argv[6]==='--cross'
const cfg=JSON.parse(readFileSync(input))
const edits=useCross?crossing(JSON.parse(readFileSync(new URL('terrace-frontages.json',import.meta.url))),cfg):cfg
const {sheet:key,keep,drop}=edits
const read=where=>gunzipSync(Buffer.from(readFileSync(
  join(base,'Auckland-data',where,key+'.js'),'utf8').split('"')[3],'base64'))
const sheet=unpackSheet(read('sheets'),false,read('roofs'))
const byId=new Map(sheet.b.map(r=>[r[0],r]))
const plans=[],changes=[]
for(const {id,before,path,extra,wing,edge,joint,cross,sections} of keep){
  const old=byId.get(id)
  assert.equal(structureStamp(old),before)
  assert(!old[10]?.length&&!old[11]?.length&&!old[13]?.length&&!old[14]?.length&&old[6]===2)
  assert.equal(path.length,edge.length*2)
  const outline=corners(path,sheet)
  const walls=edges(outline)
  assert.equal(walls.length,edge.length)
  const main=wing?.filter(q=>q[7])
  const plate=cross?Math.round(28.8*10)-old[2]:Math.round(Math.min(...main.map(q=>q[4]))*.1)-old[2]
  const peak=cross?Math.max(...cross.bands.map(([index,l,r])=>{
    const [a,b,...other]=cross.planes[index]
    return index===1?Math.max(...other.filter((q,i)=>i>=4&&i%2===0)):Math.max(a+b*l,a+b*r)
  })):Math.max(...wing.map(q=>q[5]))*.01
  const top=Math.round(peak*10)-old[2]
  const replacement=path.reduce((a,x,k)=>k%2?a:[x,path[k+1],...a],[])
  const r=[id,replacement,old[2],plate,top,old[5],old[6],cross?2:3,cross?2:main[0][6]?2:3]
  const stamp=structureStamp(r)
  const m={id,r,s:sheet,...pathBounds(replacement,.1,sheet.x,sheet.z)}
  const archived=r.slice()
  withSeed(hash(m.x,m.z,id),()=>{
    archived[5]=roofColour(old[5])
    const p=finishes(m,housePeriod(null,m),archived[5],true)
    archived[9]=[p.body,p.salt,p.period==='villa'?11:p.brick?15:p.bungalow?13:12]
  })
  const mapped=streetCladding.find(q=>q[0]===id)
  const links=[]
  if(mapped){
    assert.equal(before,mapped[1])
    const prev=edges(corners(old[1],sheet))
    for(const [k,raw] of mapped[5].entries()){
      const prior=prev.findIndex(e=>[e.x,e.z,e.u,e.v].every((x,i)=>Math.round(x*10)===raw[i]))
      assert(prior>=0,'Missing measured edge')
      // Each main gable maps its front and the immediately preceding
      // return. The long end elevation is split at the change in storey.
      const targets=[]
      for(const [i,section] of edge.entries()){
        const [,,,,,,gable,bay]=wing[section>>2],face=section%4
        if(gable&&bay){
          if((face===0&&prior===4*bay-2)||(face===3&&prior===4*bay-3&&walls[i].w>=1))targets.push(i)
        }else if(!main[0][6]&&face===3&&prior===3&&(section>>2)<2)targets.push(i)
      }
      assert(targets.length,'Ambiguous wall '+id+' '+prior)
      for(const i of targets){
        const a=prev[prior],b=walls[i]
        assert(a.nx*b.nx+a.nz*b.nz>.976)
        const line=[b.x,b.z,b.u,b.v].map(x=>Math.round(x*10))
        links.push([k,...line])
      }
    }
  }
  const section=sections?.(walls)
  const records=section?.trace??trace(id,edge,wing,walls)
  const extraFaces=records.filter(([i])=>{
    const wall=walls[i]
    return !links.some(link=>[wall.x,wall.z,wall.u,wall.v].every((v,j)=>Math.round(v*10)===link[j+1]))
  }).length
  plans.push({id,before,stamp,original:old.slice(2),r,wing,extra,edge,joint,
    cross,observed:section?.walls,trace:records,extraFaces:section?0:extraFaces,links,owner:[Math.floor(m.x/60),Math.floor(m.z/60),archived[9][1]%59],archived})
  changes.push([id,old[1],replacement])
}
for(const [id,stamp] of drop){
  const r=byId.get(id)
  assert.equal(stamp,structureStamp(r))
  assert.equal(r[6],9)
  assert(!r.slice(9).some(q=>q?.length))
  changes.push([id,r[1],null])
}
mkdirSync(work,{recursive:true})
writeFileSync(join(work,'package.json'),'{"type":"module"}')
writeFileSync(join(work,'proposed.json'),JSON.stringify({[key]:changes}))
execFileSync(process.execPath,['scripts/auckland/architecture-registration.mjs',
  '--baseline='+base,'--changes='+join(work,'proposed.json'),'--output='+work,
  '--report='+join(work,'results.json')])
const report=JSON.parse(readFileSync(join(work,'results.json')))
assert.equal(report.registered,changes.length)
for(const k of ['towers','overrides','reserved','walkOnly','skipped'])assert.equal(report[k].length,0)
const {registeredPages}=await moduleAt(work,'architecture-registration-data')
const raw=registeredPages[key],page=typeof raw==='string'?JSON.parse(gunzipSync(Buffer.from(raw,'base64'))):raw
for(const span of page.slice(2))if(span[3]){
  const plan=plans.find(q=>q.id===span[3][0])
  assert(plan)
  span[3]=plan.archived
  delete plan.archived
}
const header='// Generated by scripts/auckland/register-bands.mjs from roof sections.\n'+
  (useCross?'// KartaView contributor 40982 and Grab, CC BY-SA 4.0. See terrace-frontages.json.\n':'')+
  '// See terrace-bands.md and public/credits.txt for sources and terms.\n'
const emit=x=>'{\n  '+JSON.stringify(key)+':'+JSON.stringify(x)+'\n}\n'
writeFileSync(out,header+'export const bandPages='+emit({plans,drop})+
  'export const bandSpans='+emit(page))
console.log('Terrace groups',plans.map(q=>[q.id,q.stamp,q.links.length,q.owner]),report)
