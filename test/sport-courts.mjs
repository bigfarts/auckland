// node test/sport-courts.mjs [--all] [--diag]
// Verify the court polygons, paint and the exact generated net/post
// meshes, including their false-positive and obstruction filters.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import pages from '../src/auckland/streetscape-court-survey.js'
import {courts,courtAt,courtPosition,crossesCourt,playingSize,TENNIS,BASKET,NETBALL,VOLLEY,SINGLE} from '../src/auckland/streetscape-courts.js'
import {fieldTurfs} from '../src/auckland/streetscape-field-turfs.js'
import {sportPaving} from '../src/auckland/streetscape-court-paint.js'
import {sportsGrounds,courtKits} from '../src/auckland/streetscape-court-kit.js'
import {groundAt} from '../src/auckland/streetscape-height.js'

// A driveway or clump of grass at the other end of the same page
// must not trigger a building and road survey of every pitch.
for(const obstructed of [false,true]){
  const [code,text]=Object.entries(pages).find(([,v])=>atob(v).length===18)
  const bytes=Buffer.from(text,'base64'),i=Math.round(code/32768),j=code-i*32768
  const s={i,j,x:1200*i,z:1200*j}
  const x=s.x+bytes.readUInt16LE(4)*.025,z=s.z+bytes.readUInt16LE(6)*.025
  const far=s.x+(x>=s.x+600?120:1080)
  let checks=0
  const survey={at:()=>s,near:()=>[s],segments:()=>[],blocked(){checks++;return obstructed}}
  const path=u=>({ax:u-1,bx:u+1,az:z,bz:z,half:.6})
  assert.equal(crossesCourt(survey,path(far)),false)
  assert.equal(courtAt(survey,far,z),false)
  assert.equal([...courts(survey,far,z)].length,0)
  assert.equal(checks,0)
  assert.equal(crossesCourt(survey,path(x)),!obstructed)
  assert.equal(courtAt(survey,x,z),!obstructed)
  assert.equal([...courts(survey,x,z)].length,obstructed?0:1)
  assert.equal(checks,obstructed?3:9)
}

const {world,area,get}=district()
const full=process.argv.includes('--all'),diag=process.argv.includes('--diag')
const keys=Object.keys(pages).map(Number).sort((x,z)=>x-z)
const stats={sheets:0,records:0,pitches:0,tennis:0,basketball:0,netball:0,volleyball:0,
  frames:0,clearance:0,coverage:0,tennisNets:0,volleyNets:0,boards:0,rings:0,combination:0,shared:0,
  strokes:0,triangles:0,collisionBoxes:0,nominal:0,samples:0}
const issues={},examples={},seen=new Set(),seenSupports=new Map()
function issue(kind,q,...fields){
  issues[kind]=(issues[kind]||0)+1
  const list=examples[kind]??=[]
  if(list.length<(diag?10:2))list.push([q.id,+q.x.toFixed(3),+q.z.toFixed(3),...fields])
}
function coords(...values){assert(values.every(Number.isFinite))}
const fieldColours=new Set(fieldTurfs.flatMap(row=>row.slice(9).map(colour=>'rgb('+colour+')')))
const brush={
  save(){},restore(){},setLineDash(){},beginPath(){},
  transform:coords,rect:coords,arc:coords,moveTo:coords,lineTo:coords,
  fillRect(a,c,w,h){
    coords(a,c,w,h)
    assert(w>0&&h>0)
    if(!fieldColours.has(this.fillStyle)&&!/^rgb\(11,208,\d+\)$/.test(this.fillStyle)){
      const [r,g,b]=this.fillStyle.match(/\d+/g).map(Number)
      assert((r===8||r>=10&&r<=45)&&g>=190&&g<=211&&b>=242&&b<=252)
    }
  },
  stroke(){assert(this.lineWidth>.042);stats.strokes++}
}
function probe(b,q){
  stats.pitches++
  if(seen.has(q.id))issue('duplicate pitch',q)
  seen.add(q.id)
  coords(q.x,q.z,q.width,q.length,q.radius,q.tx,q.tz)
  assert(q.width>3.6&&q.length>3.6&&q.radius<33&&q.colour<11)
  assert(Math.abs(q.tx*q.tx+q.tz*q.tz-1)<1e-6)
  assert(q.left>q.length*.5&&q.back>q.width*.5)
  assert(q.right>q.length*.5&&q.front>q.width*.5)
  for(const [kind,name] of [[TENNIS,'tennis'],[BASKET,'basketball'],[NETBALL,'netball'],[VOLLEY,'volleyball']]){
    if(!(q.kind&kind))continue
    stats[name]++
    const [l,w]=playingSize(q,kind)
    for(const s of [-1,0,1])for(const a of [-1,0,1]){
      const [x,z]=courtPosition(q,s*l,a*w)
      stats.samples++
      if(!courtAt(world,x,z,.01))issue('uncovered line',q)
    }
  }
  const centre=groundAt(b,q.x,q.z)
  if(!Number.isFinite(centre))issue('invalid grade',q)
  stats.nominal+=q.kind&(BASKET|NETBALL)?q.kind&SINGLE?1:2:1
}
function support(b,q,x,z){
  stats.clearance++
  if(world.blocked(x,z,.121)||world.roadAt(x,z,.087,r=>!(r.flags&6)&&(r.k<=14||r.k===21)))issue('blocked support',q)
  const key=Math.floor(x)*65536+Math.floor(z)
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    for(const s of seenSupports.get(key+65536*i+j)||[]){
      const d=Math.hypot(x-s.x,z-s.z)
      if(d<.201)issue('two posts',q,s.id,d)
    }
  }
  if(!seenSupports.has(key))seenSupports.set(key,[])
  seenSupports.get(key).push({x,z,id:q.id})
  if(!courtAt(world,x,z,.72))issue('outside run-off',q)
}
function check(b){
  const pitches=[...courts(world,b.cx,b.cz,b.size*.5)].filter(q=>b.covers(q.x,q.z))
  // The separately registered greens have no nets or painted boxes.
  // Their pigment and clearance checks are in test/bowling-greens.
  for(const q of pitches)if(!q.ink)probe(b,q)
  sportPaving(brush,b,2)
  for(const kit of courtKits(b)){
    stats.frames++
    const {q}=kit
    if(kit.net){
      stats[kit.tennis?'tennisNets':'volleyNets']++
      for(const sign of [-1,1])support(b,q,...courtPosition(q,0,kit.half*sign))
    }else{
      stats[kit.basketball?'boards':'rings']++
      if(kit.combo)stats.combination++
      if(kit.shared)stats.shared++
      support(b,q,kit.x,kit.z)
      if(Math.abs(kit.base-groundAt(b,kit.x,kit.z)-.132)>.001)issue('post grade',q)
    }
  }
  sportsGrounds(b)
  stats.collisionBoxes+=b.obstacles.length
  for(const [id,g] of b.batches){
    stats.triangles+=g.i.length/3
    if(g.p.some(a=>!Number.isFinite(a))||g.u.some(a=>!Number.isFinite(a))||g.c.some(a=>!Number.isFinite(a)))issue('invalid',{x:b.cx,z:b.cz},id)
    for(let i=0;i<g.n.length;i+=3){
      const length=g.n[i]**2+g.n[i+1]**2+g.n[i+2]**2
      if(!(length>.94&&length<1.052)){issue('normal',{x:b.cx,z:b.cz},id);break}
    }
  }
}

for(const code of keys){
  const i=Math.round(code/32768),j=code-32768*i,key=i+'_'+j
  if(!full&&!['-1_-1','-1_0','0_-1','1_-1','-2_-1','0_0','0_1','4_8','-5_-5','10_1'].includes(key))continue
  if(!get(key))continue
  const count=atob(pages[code]).length/18
  assert(Number.isInteger(count))
  stats.records+=count
  area(i*1200+600,j*1200+600,743)
  check(new District(world,i*1200,j*1200,1200,0,1))
  if(++stats.sheets%150===0&&diag)console.log(stats.sheets,stats.pitches,issues)
}
stats.coverage=+((stats.frames+stats.shared)/stats.nominal).toFixed(4)
assert(seen.has(710772121)&&seen.has(116438636))
console.log(JSON.stringify({stats,issues,examples}))
assert.deepEqual(issues,{})
assert(stats.frames>10&&stats.strokes>=stats.pitches&&stats.triangles>stats.frames*33)
assert(stats.pitches>stats.records*.87&&stats.coverage>.88)
assert(stats.tennisNets>0&&stats.boards>0&&stats.rings>0)
