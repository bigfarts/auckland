// node test/terrace-levels.mjs [--all]
// Compare adjacent bays on real survey sheets. Check the actual rain
// hood, the eave breaks, ground openings and every upper window cut.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {corners,edges,pitchStations} from '../src/auckland/roofs.js'
import {rimPoint} from '../src/auckland/architecture-lintels.js'
import {terracePages} from '../src/auckland/architecture-attached-data.js'
import {attachedPlan,attachedSides} from '../src/auckland/architecture-attached.js'
import {attachedRoof} from '../src/auckland/architecture-attached-roofs.js'
import {terraceOpenings,terraceCuts} from '../src/auckland/architecture-terrace-openings.js'

const {world,sheet}=district()
const all=process.argv.includes('--all')
const keys=new Set(['-11_-7','11_7','14_17','12_10'])
const totals={rows:0,bays:0,aligned:0,restored:0,lights:0,hoods:0,plates:0,rails:0}
const ground=f=>!f.storey
const usable=q=>q.w>=3.05&&q.h-q.y>=2.31&&(!q.side||q.w>3.91)

// Capture the emitted hood and its fixing plates, in the bay's frame.
// A plate on the sill can hide the lower edge of a pane from the street.
function checkHood(m,q,cuts,at){
  const b=new District(world,0,0,60,0,1)
  const {e}=q
  b.ground=(u,v)=>world.terrain(e.cx+e.nz*u+e.nx*v,e.cz-e.nx*u+e.nz*v)
  const box=b.box
  b.box=function(x,y,z,w,h,d,...rest){
    const hood=h===.067&&w>=.944&&d>.3
    const plate=h===.077&&w===.068&&d===.088
    const rail=h===.057&&w===.039
    if(hood||plate||rail){
      if(hood)totals.hoods++
      if(plate)totals.plates++
      if(rail)totals.rails++
      for(const f of cuts){
        if(f.storey!==1)continue
        const l=f.l-(f.shade<0?.567:.129),r=f.r+(f.shade>0?.567:.129)
        if(x+w*.5<=l||x-w*.5>=r)continue
        assert(y+h*.5<=f.a-(f.timber?.106:.069)-.01,'Stay or hood over a window at '+at)
      }
    }
    return box.call(this,x,y,z,w,h,d,...rest)
  }
  terraceOpenings(b,m,{...q,cut:true})
}

function checkRow(m,colour){
  const parts=attachedPlan(world,m)
  const b=new District(world,m.x,m.z,60,0,1)
  const p=corners(m.r[1],m.s),lines=edges(p)
  const skin=attachedRoof(b,m,p,lines,parts,colour)
  const depth=parts[0].style==='metal'&&parts[0].floors===3?.241:.116
  const runs=lines.map(e=>({e,points:pitchStations(e,skin).map(t=>{
    const a=rimPoint(e,skin,depth,t,!!skin.style)
    return {x:t*e.w,y:Math.min(a.y,a.outer)-(skin.style?.198:.147)}
  })}))
  let last
  totals.rows++
  for(const q of parts.concat(attachedSides(world,m))){
    if(!usable(q))continue
    const at=m.id+' '+q.index
    const cuts=terraceCuts(m,q),old=terraceCuts(m,{...q,upper:null})
    assert.deepEqual(cuts.filter(ground),old.filter(ground),'Threshold moved at '+at)
    if(q.french)assert.deepEqual(cuts,old,'Balcony moved at '+at)
    totals.bays++
    const n=q.upper?.n??q.floors
    if(q.upper){
      const first=q.h-q.upper.pitch*(n-1)
      assert(n>=q.floors&&n<=m.r[7]&&first-q.y>=2.27-1e-6,at)
      assert(q.upper.pitch>=2.27-1e-6,at)
      if(n>q.floors){
        assert(cuts.some(f=>f.storey===n-1),at)
        totals.restored++
      }
    }
    if(last&&q.wall===last.wall&&Math.abs(last.right-q.left)<.002&&Math.abs(q.y-last.y)<.1){
      assert.equal(n,last.upper?.n??last.floors,'Lost storey at '+at)
      if(q.upper&&q.upper.pitch===last.upper?.pitch)totals.aligned++
    }
    last=q
    if(q.front)checkHood(m,q,cuts,at)
    const {points}=runs.find(({e})=>e.x===q.wall.x&&e.z===q.wall.z)
    for(const f of cuts){
      if(f.storey>=q.floors)totals.lights++
      if(f.kind!=='light')continue
      const l=q.left+q.w*.5+f.l-.129,r=q.left+q.w*.5+f.r+.129
      const head=f.c+(q.style==='brick'?.169:f.timber?.106:.049)
      for(let j=1;j<points.length;j++){
        const a=points[j-1],d=points[j]
        if(d.x<=l||a.x>=r)continue
        assert(head<=Math.min(a.y,d.y),'Cut through soffit at '+at)
      }
      if(!f.storey)continue
      for(const t of cuts){
        if(t.storey!==f.storey-1||t.r+.129<f.l-.129||t.l-.129>f.r+.129)continue
        const top=t.c+(t.kind!=='light'?.067:q.style==='brick'?.169:t.timber?.106:.049)
        assert(top<=f.a-(f.timber?.106:.069)-.01,'Adjacent trims overlap at '+at)
      }
    }
  }
}

for(const [key,table] of Object.entries(terracePages)){
  if(!all&&!keys.has(key))continue
  const b=sheet(key)
  const houses=new Map([...world.houses(b.cx,b.cz,600)].map(m=>[m.id,m]))
  for(const entry of table.slice(2))checkRow(houses.get(entry[3]),entry[8])
}
assert(totals.restored>=3&&totals.aligned>0&&totals.lights>=4)
assert(totals.plates>0&&totals.rails>0&&totals.plates+totals.rails===2*totals.hoods)
console.log(totals)
