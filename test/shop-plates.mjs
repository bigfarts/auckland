// Reconstruct the named ground-floor openings in the walking meshes.
// With --all the script also checks the active commercial pages.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {streetEntrances} from '../src/auckland/architecture-lobby-entry.js'
import {customers,inventory} from '../src/auckland/architecture-arcades.js'
import {markedStreet} from '../src/auckland/architecture-shop-street.js'
import {pairShopNumbers} from '../src/auckland/architecture-shop-numbers.js'
import {publicShell} from '../src/auckland/architecture-public-data.js'
import {registeredFront} from '../src/auckland/architecture-survey-plan.js'
import {surveyRoof} from '../src/auckland/architecture-roof-survey.js'
import {addresses} from '../src/auckland/architecture-front.js'
import {within,pathBounds} from '../src/auckland/world.js'

const {world,area,get,keys}=district()
const samples=[
  ['-4_0',3923144,'Point Superette','346','confirmed'],
  ['-4_0',3931751,'P K Superette','228'],
  ['-3_3',3975874,'School Dairy','111'],
  ['-5_2',3758367,'Julie Ann Dairy','2'],
  ['-6_5',3724303,'Hutchinson Superette','24'],
  ['-5_-6',3792376,'Rangatira Superette','227'],
  ['-12_-10',2665210,'Riverhead Mini Market','1053','moved'],
  ['-8_-6',4678959,'Hobby Hair','8','added'],
  ['-6_-43',3913597,'Warkworth Museum OP Shop','24','confirmed']
]
const full=process.argv.includes('--all')
const review=full?keys:[...new Set(samples.map(q=>q[0]))]
const stats={pages:review.length,matched:0,added:0,moved:0,low:0,dairy:0,absent:0,missing:0}
const checked=new Set(),sites=new Set(),suburbs=new Set()
function controls(m,q){
  // An address point alone, another unit's number or a renamed
  // business must not license a new plate.
  const label=q.label,streetName=markedStreet(label).street,number=q.unit.number
  for(const patch of [{access:false},{above:[label]},{number:'99A'},
    {label:{...label,name:'Renamed'}},{label:{...label,x:label.x+2}}]){
    const unit={...q.unit,...patch}
    delete unit.plate
    if(!patch.number)delete unit.number
    const face={streetName,street:true,retail:true,units:[unit]}
    const fronts=new Map([[q.e,face]])
    pairShopNumbers(world,m,{kind:4},fronts,[unit.label])
    assert.equal(unit.plate,undefined)
    assert.equal(unit.number,patch.number)
  }
  for(const extra of [{number,label:{name:'Occupied'}},{number,above:[label]}]){
    const unit={...q.unit}
    delete unit.plate
    delete unit.number
    const face={streetName,street:true,retail:true,units:[unit,extra]}
    pairShopNumbers(world,m,{kind:4},new Map([[q.e,face]]),[label])
    assert.equal(unit.number,undefined)
    assert.equal(extra.number,number)
  }
}
const daily=q=>q.label.k===2&&q.unit.w<=14&&/^(convenience|dairy)$/.test(q.label.detail)&&inventory(q.label,true,0)===1
for(const key of review){
  const s=get(key)
  for(const r of s.b){
    const cases=samples.filter(q=>q[1]===r[0])
    if(!full&&!cases.length)continue
    if((r[6]!==4&&r[6]!==5)||publicShell(r)||registeredFront(r))continue
    const m={s,r,id:r[0],...pathBounds(r[1],.1,s.x,s.z)}
    if(Math.max(m.c-m.a,m.d-m.b)>95.6||surveyRoof(m))continue
    const {x,z}=m
    area(x,z,165)
    if(!customers({region:world},m).some(q=>markedStreet(q)?.number||/^(convenience|dairy)$/.test(q.detail)))continue
    const rows=streetEntrances(world,m)
    if(!rows.some(q=>q.unit.plate||daily(q)))continue
    const tile=new District(world,x-.01,z-.01,.02,0,1)
    homes(tile)
    const {labels,parts}=tile.finish()
    if(cases.length)assert(parts.every(p=>p.p.every(Number.isFinite)))
    const civic=[...addresses(world,x,z,78)].filter(v=>within(r[1],v.x-s.x,v.z-s.z,.1))
    for(const q of rows){
      const {unit,label,e}=q
      const dairy=daily(q)
      if(!unit.plate&&!dairy)continue
      const item=cases.find(v=>v[2]===label.name)
      const fascia=labels.find((a,i)=>{
        if(a[9]==='shopfront')return a[0]===label.name&&a[6]>.25
        if(a[9]!=='vinyl'||a[6]<.23)return false
        const next=labels[i+1]
        return a[0]===label.name||next?.[9]==='vinyl'&&a[1]===next[1]&&a[3]===next[3]&&
          a[0]+' '+next[0]===label.name
      })
      if(!fascia){stats.absent++;continue}
      assert(unit.access&&unit.threshold)
      assert(Math.hypot(q.x-unit.threshold.x,q.z-unit.threshold.z)<.002)
      const plates=labels.filter(a=>a[9]==='number'&&a[0]===unit.number&&
        Math.hypot(a[1]+tile.ox-q.x,a[3]+tile.oz-q.z)<.808)
      if(dairy)stats.dairy++
      if(item){
        assert.equal(unit.number,item[3])
        assert.equal(unit.plate,item[4])
        assert(fascia[5]<unit.w&&fascia[6]<.72)
        checked.add(item)
        if(item[4])controls(m,q)
      }
      if(!unit.plate)continue
      const info=markedStreet(label)
      assert(info.number&&!info.level)
      assert.equal(String(info.number),unit.number)
      const points=civic.filter(v=>v.street===info.street&&v.number===unit.number)
      assert.equal(points.length,1)
      if(!plates.length){stats.missing++;continue}
      assert.equal(plates.length,1)
      const [,u,y,v]=plates[0]
      assert(Math.abs((u+tile.ox-q.x)*e.nz-(v+tile.oz-q.z)*e.nx)<.003)
      assert(y-unit.grade>=1.88&&y-unit.grade<2.271)
      const low=y-unit.grade+.183-.149<=1.927
      if(item?.[1]===3913597)assert(low)
      if(unit.plate==='confirmed'){
        stats.matched++
        if(low)stats.low++
      }else stats[unit.plate]++
      if(unit.plate!=='confirmed'||low){
        sites.add(m.id)
        if(points[0].suburb)suburbs.add(points[0].suburb)
      }
    }
  }
}
assert.deepEqual(samples.filter(q=>!checked.has(q)),[])
console.log({...stats,changed:sites.size,suburbs:suburbs.size})
