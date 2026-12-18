// Match an OSM rooftop PV footprint to a single real, measured roof plane.
// Run after architecture-solar.py. The geometry test is made on the exact
// quantised centre, dimensions and angle that both mesh builders receive.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {District} from '../../src/auckland/batch.js'
import {hallRoof} from '../../src/auckland/architecture-podium.js'
import {profile} from '../../src/auckland/architecture-elevation.js'
import {ridgePlan} from '../../src/auckland/architecture-fold-plan.js'
import {crownProfiles} from '../../src/auckland/architecture-roof-crowns.js'
import {workshopVents} from '../../src/auckland/architecture-works.js'
import {outlook} from '../../src/auckland/outlook-build.js'
import {roofFixtures} from '../../src/auckland/outlook-roof-fixtures.js'
import {surveyedEaves} from '../../src/auckland/architecture-eaves.js'
import {recoverRoof} from '../../src/auckland/architecture-recovery.js'
import {solarPage,solarStamp,roofArrays} from '../../src/auckland/architecture-solar.js'
import {unpackSheet,bridgeClearances} from '../../src/auckland/archive.js'
import {nearSegment,within,pathBounds,noise} from '../../src/auckland/world.js'
import {corners,edges,ridge,openingHeight} from '../../src/auckland/roofs.js'
import {surveyFacets} from '../../src/auckland/architecture-roof-survey-data.js'
import {tierRecord} from '../../src/auckland/architecture-tier-plan.js'
import {landmark} from '../../src/auckland/architecture-landmarks.js'
import {attachedCandidate} from '../../src/auckland/architecture-attached.js'
import {terrace} from '../../src/auckland/architecture-terraces.js'
import {dwelling,housePeriod} from '../../src/auckland/architecture-front.js'
import {supportPlane,arrayPlan,solarCorners} from '../../src/auckland/architecture-solar-plan.js'

const statistics={}
const stat=(key,n=1)=>statistics[key]=(statistics[key]||0)+n
const cache=new Map()
function read(key,part){
  const path=new URL('../../Auckland-data/'+part+'/'+key+'.js',import.meta.url)
  if(existsSync(path))return gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64'))
}

function load(i,j){
  const key=i+'_'+j
  if(cache.has(key))return cache.get(key)
  const base=read(key,'sheets')
  let list=[]
  if(base){
    const s=unpackSheet(base,false,read(key,'roofs'))
    list=s.b.map(r=>({...pathBounds(r[1],.1,s.x,s.z),s,r,key,id:r[0]}))
  }
  if(cache.size>=7)cache.delete(cache.keys().next().value)
  cache.set(key,list)
  return list
}

function building(x,z){
  let selected
  for(let i=Math.floor((x-28)/1200);i<=Math.floor((x+28)/1200);i++)
    for(let j=Math.floor((z-28)/1200);j<=Math.floor((z+28)/1200);j++)
      for(const m of load(i,j)){
        if(m.a>x||m.b>z||m.c<x||m.d<z||!within(m.r[1],x-m.s.x,z-m.s.z,.1))continue
        if(selected&&selected.id!==m.id)return
        selected=m
      }
  return selected
}

// Preserve surveyed plant including its insulated flashing, and the
// possible seasonal flue on an older house. The chimney builder derives
// the same centre independently of the facade palette and detail level.
function clearances(m,outline,lines){
  const {id,r,s}=m
  const avoid=[]
  const plant=r[13]
  for(let k=1;k+4<(plant?.length||0);k+=5){
    const x=s.x+plant[k]*.1,z=s.z+plant[k+1]*.1
    const margin=Math.max(.778,.107+.05*Math.hypot(plant[k+2],plant[k+3]))
    avoid.push([x,z,margin])
  }
  if(r[6]>=3)return avoid
  const seed=noise(m.x,m.z,id+82)
  if(plant||seed>.486||!r[8])return avoid
  const period=housePeriod(null,m)
  if(period==='modern'||period==='terrace'||period==='shed')return avoid
  const {c,s:v,xmin,xmax,zmin,zmax}=ridge(outline,lines,r[8])
  const a=xmin+(xmax-xmin)*(seed<.348?.334:.683)
  const b=zmin+(zmax-zmin)*((id&2)?.362:.63)
  const x=a*c-b*v,z=a*v+b*c
  if(within(r[1],x-s.x,z-s.z,.1)&&!lines.some(e=>nearSegment(x,z,e.x,e.z,e.u,e.v)<.94))avoid.push([x,z,.804])
  return avoid
}
function allowed(m){
  const {id,r}=m
  if(m.support)return m.support
  const shed=[3,4,6,7].includes(r[6])&&r[8]&&r[4]-r[3]>=2
  if(!dwelling(r)&&!shed)return 'other'
  if(r[10]?.length||r[11]?.length||bridgeClearances.has(id)||surveyFacets[id]||
     landmark(m.x,m.z,id)||attachedCandidate(r)||terrace(m))return 'special'
  const outline=corners(r[1],m.s)
  if(tierRecord(m,outline))return 'tier'
  const lines=edges(outline)
  const avoid=clearances(m,outline,lines)
  if(!shed){
    const fitted=surveyedEaves(m.s,recoverRoof(r))
    return m.support={height:openingHeight({...m,r:fitted},lines),avoid,lines}
  }
  // Only regular pitched envelopes. A plant deck, glazed nursery or
  // dedicated upper storey needs its own registration against that surface.
  const p=profile(m)
  if(p.hall||p.special||p.central||crownProfiles(r))return 'custom'
  const fitted=surveyedEaves(m.s,r),wall=fitted[3]*.1,peak=fitted[4]*.1
  if(peak-wall<.2||ridgePlan(m,wall,peak)?.nursery)return 'special'
  const b=new District(null,0,0,60,2,1)
  const height=hallRoof(b,m,outline,[],lines,wall,peak,r[8],0xffffff)
  if(!height.style)return 'special'
  if(r[6]===6)workshopVents(m,height,p.seed,(x,z,angle,cabinet)=>{
    avoid.push([x,z,cabinet?1.236:.432])
  })
  return m.support={height,avoid,lines}
}
function intersects(a,b){
  for(const [u,v] of [[a.c,a.s],[-a.s,a.c],[b.c,b.s],[-b.s,b.c]]){
    const radius=q=>Math.abs(u*q.c+v*q.s)*q.w*.5+Math.abs(v*q.c-u*q.s)*q.d*.5
    if(Math.abs((a.x-b.x)*u+(a.z-b.z)*v)>radius(a)+radius(b)+.007)return false
  }
  return true
}

// Approximate module divisions only. The measured perimeter, orientation
// and support points do not depend on this estimate. Count tags constrain
// simple rectangles where the mapper supplied a separate module count.
function divisions(q,plane,count){
  const w=q.w*Math.hypot(1,plane.du),d=q.d*Math.hypot(1,plane.dv)
  let result=null,loss=Infinity
  for(const [l,h] of [[1.06,1.758],[1.758,1.06]]){
    for(let i=Math.max(1,Math.floor(w/l)-2);i<=Math.ceil(w/l)+2;i++){
      for(let j=Math.max(1,Math.floor(d/h)-2);j<=Math.ceil(d/h)+2;j++){
        if(i*j>160||count&&i*j!==count)continue
        const a=w/i/l,b=d/j/h
        const score=Math.log(a)**2+Math.log(b)**2
        if(score<loss&&Math.min(a,b)>.7&&Math.max(a,b)<1.3){
          result={cols:i,rows:j,longU:l>h};loss=score
        }
      }
    }
  }
  return result
}

const accepted=new Map()
const source=JSON.parse(readFileSync(process.argv[2]))
const group=([,,x,z])=>Math.floor(x/1200)*1000+Math.floor(z/1200)
source.sort((a,b)=>group(a)-group(b)||a[0]-b[0])

const areaOf=q=>q.panel.w*q.panel.d
function register(way,count,x,z,code,boxes){
  const candidates=new Map()
  const angle=code*Math.PI/65536,c=Math.cos(angle),s=Math.sin(angle)
  for(const [left,top,right,bottom] of boxes){
    const a=(left+right)*.5,b=(top+bottom)*.5
    const u=x+a*c-b*s,v=z+a*s+b*c
    const w=right-left,d=bottom-top
    const m=building(u,v)
    if(!m){stat('noOwner');continue}
    const site=allowed(m)
    if(typeof site==='string'){stat(site);continue}
    const {lines,height,avoid}=site
    const {id,r}=m
    const registered=accepted.get(id)
    let reason
    function attempt(L,R,T,B){
      const cx=u+.5*((L-R)*c-(T-B)*s),cz=v+.5*((L-R)*s+(T-B)*c)
      const X=Math.round((cx-m.s.x)*50),Z=Math.round((cz-m.s.z)*50)
      const W=Math.floor((w-L-R-.063)*100),D=Math.floor((d-T-B-.063)*100)
      if(W<68||D<68||W*D<.756*w*d*1e4)return
      const q=arrayPlan(m.s.x+X*.02,m.s.z+Z*.02,code,W*.01,D*.01)
      const plane=supportPlane(q,height)
      if(!plane){reason='pitch';return}
      for(const [x,z,radius] of avoid){
        const dx=x-q.x,dz=z-q.z
        const du=Math.abs(dx*c+dz*s)-q.w*.5,dv=Math.abs(dz*c-dx*s)-q.d*.5
        if(Math.hypot(Math.max(0,du),Math.max(0,dv))<=radius){reason='plant';return}
      }
      if(registered?.panels.some(({panel})=>intersects(q,panel))){reason='overlap';return}
      const cols=Math.ceil(q.w/.23),rows=Math.ceil(q.d/.23)
      for(let i=0;i<=cols;i++)for(let j=0;j<=rows;j++){
        const du=(i/cols-.5)*q.w,dv=(j/rows-.5)*q.d
        const X=q.x+du*c-dv*s,Z=q.z+du*s+dv*c
        if(!(i&&i<cols&&j&&j<rows)){
          if(!within(r[1],X-m.s.x,Z-m.s.z,.1)||
             lines.some(e=>nearSegment(X,Z,e.x,e.z,e.u,e.v)<.112**2)){reason='edge';return}
        }
        if(Math.abs(plane.y+plane.du*du+plane.dv*dv-height(X,Z))>.036){reason='crossing';return}
      }
      const grid=divisions(q,plane,boxes.length===1?count:0)
      if(!grid){reason='division';return}
      return {panel:{...q,...grid},way,x:X,z:Z,w:W,d:D,code,plane}
    }
    let q=attempt(0,0,0,0)
    const firstReason=reason
    // A roof outline is decimetre quantised and a hip may start a little
    // too early. Trim to the supported part of the mapped array only,
    // never move it onto a neighbouring roof pitch to obtain a larger fit.
    for(let k=1;k<=7&&!q;k++){
      const e=.065*k
      for(const trim of [[e,0,0,0],[0,e,0,0],[0,0,e,0],[0,0,0,e]]){
        q=attempt(...trim)
        if(q)break
      }
    }
    // Some rows run right up to a hip at each end. Look for a smaller
    // common bearing on both sides, still inside the same mapped outline.
    if(!q&&['pitch','edge','crossing'].includes(firstReason)){
      for(let k=2;k<=10&&!q;k++){
        for(let t=Math.max(1,k-6);t<=Math.min(6,k-1)&&!q;t++){
          const a=.065*t,b=.065*(k-t)
          q=attempt(a,b,0,0)||attempt(0,0,a,b)||attempt(a,0,b,0)||attempt(a,0,0,b)||
            attempt(0,a,b,0)||attempt(0,a,0,b)
        }
      }
      if(q)stat('paired')
    }
    // On a long row, one entire end module may fall beyond a hip. If
    // the mapped module count is unspecified, retain the complete ranks
    // whose individual spacing survives removing that column.
    if(!q&&!count&&Math.max(w,d)>4.9){
      const gradient={du:(height(u+.2*c,v+.2*s)-height(u-.2*c,v-.2*s))/.4,
                      dv:(height(u-.2*s,v+.2*c)-height(u+.2*s,v-.2*c))/.4}
      const full=divisions({w,d},gradient,0)
      if(full){
        for(const axis of [0,1]){
          const n=axis?full.rows:full.cols
          if(n<5)continue
          const step=(axis?d:w)/n
          for(const side of [0,1]){
            const trim=[0,0,0,0]
            trim[axis*2+side]=step
            const fit=attempt(...trim)
            if(fit&&fit.panel.longU===full.longU&&fit.panel.cols===full.cols+axis-1&&
               fit.panel.rows===full.rows-axis){
              q=fit
              stat('endColumn')
              break
            }
          }
          if(q)break
        }
      }
    }
    if(!q){stat(firstReason||'small');continue}
    if(firstReason)stat('trimmed')
    if(!candidates.has(id))candidates.set(id,{id,key:m.key,r,panels:[],area:0})
    const candidate=candidates.get(id)
    if(candidate.panels.some(({panel})=>intersects(q.panel,panel)))continue
    candidate.panels.push(q)
    candidate.area+=areaOf(q)
  }
  // A mapped polygon belongs to one roof. Never distribute a single
  // installation across neighbouring buildings, even at a party wall.
  return [...candidates.values()].sort((a,b)=>b.area-a.area)[0]
}
const required=new Map()
for(const [way,count,x,z,code,...options] of source){
  const [choice]=options.map(boxes=>register(way,count,x,z,code,boxes)).filter(Boolean)
    .sort((a,b)=>b.area-a.area||a.panels.length-b.panels.length)
  if(!choice)continue
  const {id,key,r,panels,area}=choice
  // Omit tiny unsupported remnants of an otherwise rejected installation.
  // Fraction measured relative to the original outline, before trimming.
  const total=options[0].reduce((a,[l,t,r,b])=>a+(r-l)*(b-t),0)
  const minimum=.66*total
  if(area<minimum){stat('fragment');continue}
  if(count&&panels.reduce((n,q)=>n+q.panel.cols*q.panel.rows,0)!==count){stat('count');continue}
  required.set(way,count?area-.0001:minimum)
  if(!accepted.has(id))accepted.set(id,{id,key,r,panels:[]})
  accepted.get(id).panels.push(...panels)
}

// The late fixture batch mounts on the final packed skyline geometry.
// Keep a placement only if every walking corner agrees with that second,
// independently quantised support. A changed historic envelope may
// otherwise cause a row of panels to hover as the block changes detail.
function certify(key,homes){
  const raw=read(key,'outlook')
  if(!raw)return []
  const {city,i,j}=outlook(raw)
  const sheet={x:i*1200,z:j*1200,b:[],solar:[]}
  const expected=new Map()
  const signature=p=>p.flatMap(([x,,z])=>[x,z]).join(',')
  for(const {r,panels} of homes){
    const {x,z}=pathBounds(r[1],.1,sheet.x,sheet.z)
    for(const q of panels){
      const due=(r[2]+Math.round(q.plane.y*10))*.1
      const owner={i:Math.floor(x/60),j:Math.floor(z/60)}
      sheet.solar.push({...owner,panel:q.panel,due})
      const absolute={...q.plane,y:r[2]*.1+q.plane.y}
      const ring=solarCorners(q.panel,absolute).map(([x,y,z])=>
        [Math.round((x-sheet.x-600)*32),y,Math.round((z-sheet.z-600)*32)])
      expected.set(signature(ring),{q,ring,...owner})
    }
  }
  const result=roofFixtures(sheet,city)
  if(!result)return []
  const fitted=new Set()
  const {position:p,owner}=result
  for(let k=0;k<p.length;k+=12){
    const ring=Array.from({length:4},(_,n)=>[p[k+n*3],p[k+n*3+1]/32,p[k+n*3+2]])
    const entry=expected.get(signature(ring))
    assert(entry&&entry.i===owner[k/3*2]&&entry.j===owner[k/3*2+1])
    const delta=Math.max(...ring.map((v,n)=>Math.abs(v[1]-entry.ring[n][1])))
    if(delta<=.085){
      entry.q.packedError=delta
      fitted.add(entry.q)
    }
  }
  const keep=[]
  for(const home of homes){
    const areas=new Map()
    for(const q of home.panels)if(fitted.has(q))areas.set(q.way,(areas.get(q.way)||0)+areaOf(q))
    const panels=home.panels.filter(q=>fitted.has(q)&&areas.get(q.way)>=required.get(q.way))
    stat('unsupportedShell',home.panels.length-panels.length)
    if(panels.length)keep.push({...home,panels})
  }
  return keep
}

// Delta-code zigzag IDs arithmetically. Provisional footprint identifiers
// can be wider than the 32-bit integers used in a bitwise expression.
const zigzag=n=>n<0?-2*n-1:2*n
function encode(key,homes){
  const data=[]
  const byte=v=>{assert(Number.isInteger(v)&&v>=0&&v<=255);data.push(v)}
  const word=v=>{byte(v%256);byte(Math.floor(v/256))}
  let last=0
  homes.sort((a,b)=>zigzag(a.id)-zigzag(b.id))
  for(const {id,r,panels} of homes){
    let delta=zigzag(id)-last
    last+=delta
    while(delta>=128){
      byte(delta%128+128)
      delta=Math.floor(delta/128)
    }
    byte(delta)
    const stamp=solarStamp(r)
    word(stamp&65535);word(stamp>>>16)
    byte(panels.length)
    for(const q of panels){
      word(q.x+1200);word(q.z+1200);word(q.code);word(q.w);word(q.d)
      byte(q.panel.cols+(q.panel.longU?128:0))
      byte(q.panel.rows)
      byte(Math.round(q.plane.y*10))
    }
  }
  const encoded=Buffer.from(data).toString('base64')
  const [i,j]=key.split('_').map(Number)
  const page=solarPage(i*1200,j*1200,encoded)
  assert.equal(page.size,homes.length)
  for(const {r,panels} of homes){
    const actual=roofArrays(page,r)
    assert.deepEqual(actual,panels.map(q=>({...q.panel,rise:Math.round(q.plane.y*10)*.1})))
  }
  return encoded
}

const pages=new Map(),audit=[],rows=[]
for(const item of accepted.values()){
  if(!pages.has(item.key))pages.set(item.key,[])
  pages.get(item.key).push(item)
}
for(const key of [...pages.keys()].sort()){
  const homes=certify(key,pages.get(key))
  if(!homes.length)continue
  rows.push('  '+JSON.stringify(key)+':"'+encode(key,homes)+'"')
  for(const {id,r,panels} of homes){
    stat(r[6]<3?'homes':'works')
    for(const q of panels)audit.push({key,id,base:r[2],form:r[8],measured:!!r[12]?.length,...q})
  }
}
const file='// Rooftop photovoltaic polygons © OpenStreetMap contributors, via Geofabrik.\n'+
  '// Generated by scripts/auckland/architecture-solar.{py,mjs}.\n'+
  'export const arrays={\n'+rows.join(',\n')+'\n}\n'
console.log(statistics,{pages:rows.length,rectangles:audit.length,
  footprints:new Set(audit.map(q=>q.way)).size,bytes:Buffer.byteLength(file),gzip:gzipSync(file).length})
writeFileSync(process.argv[3],file)
if(process.argv[4])writeFileSync(process.argv[4],JSON.stringify(audit))
