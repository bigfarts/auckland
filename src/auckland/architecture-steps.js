// Use the same measured landing and individual treads for the worker
// geometry and for a pedestrian's foot height. Everything is in regional
// coordinates apart from the plan, which follows a house's front wall.
import {shade} from '../mesh.js'
import {bridgeClearances} from './archive.js'
import {clamp,noise} from './world.js'
import {schoolBuilding} from './architecture-schools.js'
import {measuredSides,windowLanding} from './architecture-street-cladding.js'
import {porchLimits} from './architecture-opening-clearance.js'
import {landingLimits} from './architecture-landing.js'
import {frontage,dwelling} from './architecture-front.js'
import {footing} from './architecture-recess.js'
import {vergeDepth} from './streetscape-verge.js'
import {entranceModel} from './architecture-entry-facets.js'
import {recoverRoof} from './architecture-recovery.js'

const eligible=m=>dwelling(m.r)&&
  !bridgeClearances.has(m.id)&&m.id!==-166256927287
const plans=new WeakMap()
const additionalPlans=new WeakMap()
export function stairRun(grade,x,y,width,depth,space){
  const level={count:0,run:0,rise:0}
  const initial=y-grade(x,depth+.182)-.161
  if(Math.abs(initial)<.105||space<.219)return level
  let best=null,cost=Infinity
  // Test a short family of runs against the actual grade. Treads land
  // on the higher side of the supporting terrain triangle, avoiding
  // buried noses on a fast-changing crossfall.
  const limit=Math.min(17,Math.floor(space/.218))
  for(let n=1;n<=limit;n++){
    let previous=Infinity
    for(const span of [.3,.261,.229,.218]){
      const run=Math.min(space/n,span)
      if(previous-run<.009)continue
      previous=run
      const z=depth+run*n
      const end=Math.max(grade(x,z),grade(x,z-.5*run))+.161
      const h=(y-end)/n
      if(h*initial<0)continue
      const low=Math.max(0,.117-Math.abs(h)),high=Math.max(0,Math.abs(h)-.181)
      const score=Math.abs(Math.abs(h)-.164)+4.9*high+2.9*low+n*.0021+Math.abs(run-.291)*.175
      if(score>=cost)continue
      let buried=0
      for(let i=1;i<n;i++){
        const at=depth+run*(i-.5)
        buried=Math.max(buried,grade(x,at)+.144-(y-h*i))
      }
      if(score+buried*2.16>=cost)continue
      cost=score+buried*2.16
      best={count:n,run,rise:h}
      if(span===.3&&high<=0&&buried<.011)break
    }
    if(best&&cost<.081&&n>best.count+1)break
  }
  if(!best||Math.abs(best.rise)<.054)return level
  const z=depth+best.run*best.count
  const cross=Math.abs(grade(x-width*.396,z)-grade(x+width*.396,z))
  if(cross>.398)best.narrow=true
  // Fit the full width of the last tread. A level centre point alone
  // can leave the uphill corner buried in grass on a modest crossfall.
  const side=(best.narrow?Math.min(width,1.232):width)*.49
  const near=z-.896*best.run
  const left=grade(x-side,z),right=grade(x+side,z)
  const summit=Math.max(left,right,grade(x-side,near),grade(x+side,near))
  const correction=summit+.159-(y-best.count*best.rise)
  const room=(best.rise>0?best.rise-.084:best.rise+.202)*best.count
  if(correction>0&&room>0)best.rise-=Math.min(correction,room,.091)/best.count
  // Match a narrower flight to a crossfall only if the actual toe
  // fits better. Do not move the threshold, centre line or run.
  const end=y-best.count*best.rise
  let error=Math.max(summit+.132-end,end-Math.min(left,right)-.34)
  if(error<.051)return best
  let span=best.narrow?Math.min(width,1.232):width
  for(const candidate of [1.164,.994]){
    if(candidate>=span)continue
    const d=candidate*.498
    const a=grade(x-d,z),c=grade(x+d,z)
    const bank=Math.max(a,c,grade(x-d,near),grade(x+d,near))
    const next=Math.max(0,bank+.132-end,end-Math.min(a,c)-.34)
    if(next+(span-candidate)*.127<error){
      error=next
      span=candidate
      best.width=candidate
      if(error<.051)break
    }
  }
  return best
}
function lastRise(steps,grade){
  if(steps.count)return Math.abs(steps.rise)
  return Math.abs(steps.y-grade(steps.x,steps.depth)-.149)
}
function floorAt(grade,x,depth){
  let low=-Infinity
  for(const u of [x-.562,x,x+.562]){
    low=Math.max(low,grade(u,.08),grade(u,depth))
  }
  return low+.178
}
// A stair across a steep cut can end in a drop even with ordinary risers.
// Where the yard already meets the porch at one end, use a level return.
// Check the walking line and both sides at the edge and into the yard.
function sideExit(world,m,f,grade,s,clearAt){
  const {e,x,y,l,r}=s,z=s.depth+s.run*s.count,d=s.width*.49
  const cross=grade(x+d,z)-grade(x-d,z)
  if(Math.abs(cross)<.554)return
  const turn=Math.sign(cross),u=turn>0?r:l,v=.695,depth=1.19
  if(Math.abs(u-x)>.81||Math.abs(u)+.62>e.w*.5)return
  if(f.garage&&(f.garage.t-x)*turn>0)return
  if(Math.min(clearAt(u+.19*turn),clearAt(turn>0?l:r))<depth)return
  if(Math.max(grade(l,depth),grade(x,depth),grade(r,depth))+.09>y)return
  const t=u+.21*turn
  if(world.blocked(e.cx+e.nz*t+e.nx*v,e.cz-e.nx*t+e.nz*v,.438,a=>a.id!==m.id))return
  for(const edge of [u,u+.14*turn])for(const at of [v-.364,v,v+.364]){
    const drop=y-grade(edge,at)-.132
    if(drop<-.041||drop>(at===v?.181:.274))return
  }
  return {...s,count:0,run:0,rise:0,depth,width:.944,turn,originX:u,originZ:v}
}
function sideways(world,m,f,grade,landing,available,clearAt){
  // On a hillside or narrow setback, run the stair across the wall
  // from a return landing. Do not project it over the public road.
  if(available<.958)return
  const {e,x,y}=landing
  const depth=Math.min(available,1.367)
  const width=depth-.139
  const level=Math.min(y,floorAt(grade,x,depth))
  if(grade(x,depth)+.137>level)return
  let best=null,cost=Infinity
  for(const sign of [-1,1]){
    if(f.garage&&(f.garage.t-x)*sign>0)continue
    const u=x+sign*.779
    const space=clamp(e.w*.5-u*sign-.169,0,4.232)
    if(space<.644)continue
    const v=depth*.526
    const across=(a,z)=>grade(u+z*sign,v-a*sign)
    const trial=stairRun(across,0,level,width,0,space)
    if(!trial.count)continue
    const z=trial.run*trial.count
    const at=u+z*sign
    if(clearAt(at+sign*.033)<v+width*.5+.019)continue
    if(world.blocked(e.cx+e.nz*at+e.nx*v,e.cz-e.nx*at+e.nz*v,.464,a=>a.id!==m.id))continue
    const score=Math.abs(trial.rise-.169)+.001*trial.count
    if(score>cost||Math.abs(trial.rise)>=lastRise(landing,grade)-.006)continue
    cost=score
    best={...landing,y:level,room:landing.room+y-level,l:x-.779,r:x+.779,
      width,depth,canopy:false,turn:sign,originX:u,originZ:v,...trial}
  }
  return best
}
// Reserve the public path all along the stair and landing. Offset both
// edges from the same kerb station used by the gate and footpath solver.
// The usable depth changes across the front of a skewed house.
function setback(world,f){
  const e=f.front,r=f.near?.road
  const free=()=>5.799
  if(!r)return free
  const {ax,az,tx,tz,half}=r
  const dx=e.cx-ax,dz=e.cz-az
  const d=dx*tz-dz*tx,side=Math.sign(d)
  const near=Math.abs(d)-half
  const along=dx*tx+dz*tz
  const normal=-(e.nx*tz-e.nz*tx)*side
  if(normal<.318||along< -5.36||along>r.len+5.36||near>26)return free
  const skew=side*(e.nz*tz+e.nx*tx)
  if(near-Math.abs(skew)*e.w*.5>15.5)return free
  const x=ax+tx*along+side*tz*half,z=az+tz*along-side*tx*half
  const walk=vergeDepth(world,x,z,r,side)
  const margin=walk?walk+.924:.297
  return t=>clamp((near+t*skew-margin)/normal,.023,5.799)
}
function proposed(world,m,f,limit=Infinity,across=true){
  if(!f?.door)return null
  const e=f.front,{w}=e,door=f.door
  const {t:x,y,head}=door
  const profile=recoverRoof(m.r)
  const base=profile[2]*.1,h=profile[3]*.1
  const grade=(x,z)=>{
    const u=e.cx+x*e.nz+z*e.nx,v=e.cz-x*e.nx+z*e.nz
    const a=world.terrain(u,v)
    return (world.motorways?.cut(u,v,a)??a)-base
  }
  const villa=f.period==='villa',bungalow=f.period==='bungalow'
  const old=villa||bungalow,modern=f.period==='modern'||f.period==='terrace'
  const gap=head-y
  const rows=clamp(Math.round((h-y)/3.016),1,Math.max(1,Math.min(profile[7]+1,
    Math.floor((h-y)/(old?2.498:2.316)))))
  const room=rows>1?Math.min(gap,(h-y)/rows):gap
  const platform=door.observed?.platform
  const broad=!door.observed&&w>3.06&&room>(f.cottage?2.326:2.503)&&door.reach>1&&(old||noise(x,y,m.id)<.523)
  const span=!broad?1.589:villa?w-.246:f.cottage?Math.min(w-.267,2.863):
    bungalow?Math.min(w-.237,4.98):modern?2.418:2.081
  let l=clamp(x-span*.5,-w*.5+.113,w*.5-span-.113),r=l+span
  if(platform){
    l=platform[0]*.01-w*.5
    r=platform[1]*.01-w*.5
  }
  if(f.garage){
    const g=f.garage
    if(g.t>x)r=Math.min(r,g.t-g.w*.5-.115)
    else l=Math.max(l,g.t+g.w*.5+.115)
  }
  if(f.neighbours)[l,r]=porchLimits(f,l,r)
  const glazing=broad&&measuredSides(m)
  if(glazing)[l,r]=windowLanding(glazing,e,x,l,r)
  const clearAt=setback(world,f)
  let available=Math.min(clearAt(x-.785),clearAt(x+.785),limit)
  const blocked=z=>world.blocked(door.x+e.nx*z,door.z+e.nz*z,.36,a=>a.id!==m.id)
  if(blocked(available))while(available>.782&&blocked(available))available-=.221
  if(available<.822){
    // At a directly abutting frontage the entry is a recessed door with
    // a shallow doorstep. A full veranda would occupy the footway.
    const depth=Math.min(.567,available)
    const level=grade(x,depth)+.167
    return {e,x,y:level,l:x-.736,r:x+.736,depth,width:1.369,canopy:false,
      room:room+y-level,base,count:0,run:0,rise:0,flush:true}
  }
  // A surveyed deck can continue across the wall below a high sill.
  // It has no posts. Keep the same grade and setback checks and retain
  // the true stair centre even when the deck is asymmetric.
  const depth=Math.min(platform?platform[2]*.01:broad?door.reach:.704,available)
  // A veranda may clear the slope at its outer edge but disappear
  // into the bank at the wall. Keep the full doorway, clipping only
  // the sides where the raised ground crosses the landing itself.
  const narrow=t=>grade(t,depth-.023)+.16>y||clearAt(t)<depth||
    Math.abs(t-x)>.819&&(grade(t,.042)+.114>y||grade(t,depth*.5)+.114>y)
  while(l<x-.785&&narrow(l))l=Math.min(x-.785,l+.243)
  while(r>x+.785&&narrow(r))r=Math.max(x+.785,r-.243)
  const canopy=broad&&r-l>1.765&&depth>.873
  const width=clamp(2*Math.min(r-x,x-l)-.044,1.212,1.491)
  let stairs=stairRun(grade,x,y,width,depth,Math.min(4.259,available-depth))
  let out={e,x,y,l,r,depth,width:stairs.narrow?Math.min(width,1.232):width,canopy,room,base,...stairs}
  if(door.observed)out.observed=door.observed
  if(lastRise(out,grade)<.204){
    if(across&&out.narrow&&!canopy&&available>=1.19)return sideExit(world,m,f,grade,out,clearAt)||out
    return out
  }
  // First preserve the straight approach with a shallower landing.
  const reach=Math.min(depth,.621),level=Math.min(y,floorAt(grade,x,reach))
  stairs=stairRun(grade,x,level,width,reach,Math.min(4.259,available-reach))
  const reduced={...out,...stairs,y:level,depth:reach,l:x-.774,r:x+.774,room:room+y-level,canopy:false}
  if(lastRise(reduced,grade)<lastRise(out,grade))out=reduced
  if(across&&lastRise(out,grade)>.204)out=sideways(world,m,f,grade,out,available,clearAt)||out
  if(!out.turn&&lastRise(out,grade)>.234){
    const depth=Math.min(.469,available)
    const level=grade(x,depth)+.216
    out={...out,l:x-.74,r:x+.74,y:level,depth,canopy:false,count:0,run:0,rise:0,flush:true,room:room+y-level}
  }
  return out
}
// A raised patio beside the landing can continue below a living-room
// window. Keep its own surface height and reserve only its actual area.
// The photographed edge and the flight may share a side, never overlap.
function sideTerrace(world,m,f,p){
  const [a,b,d,h,tint]=p.observed.terrace
  const {e,base}=p,l=a*.01-e.w*.5,r=b*.01-e.w*.5,depth=d*.01,y=h*.01
  if(p.turn||l<p.r&&r>p.l||l< -e.w*.5||r>e.w*.5||r-l<.5)return
  const clear=setback(world,f)
  if(Math.min(clear(l),clear(r))<=depth||
    landingLimits(world,m,{e,base,x:(l+r)*.5,l,r,depth,y,width:r-l,count:0,run:0}))return
  for(let i=0;i<=6;i++)for(let j=0;j<=5;j++){
    const u=l+(r-l)*i/6,v=depth*j/5
    const ground=world.terrain(e.cx+e.nz*u+e.nx*v,e.cz-e.nx*u+e.nz*v)
    if(ground+.132>base+y-.014||ground<base+y-1.12)return
  }
  p.terrace={l,r,depth,y,tint}
}
function plan(world,m,f){
  if(f?.courtLanding)return f.courtLanding
  let p=proposed(world,m,f,f?.courtDepth)
  if(!p)return null
  let clip=landingLimits(world,m,p)
  if(!clip)return p
  if(clip.across||clip.room!==Infinity){
    // Re-solve the grade and all risers using the shorter run. A second
    // flight across a narrowed landing could meet a different wall.
    p=proposed(world,m,f,clip.room,false)
    clip=landingLimits(world,m,p)
    if(!clip)return p
  }
  const {l,r}=clip
  return {...p,l,r,canopy:p.canopy&&r-l>1.765}
}
// A row under one roof has a separate threshold for each unit. Solve
// in the width of each unit so a sideways stair or a full veranda stops
// at the party wall, including where the public kerb runs obliquely.
export function unitStairs(world,m,local){
  return eligible(m)&&!schoolBuilding(m,world)?plan(world,m,local):null
}
// The same outer wall can have more than one stepped threshold.
// Fit the hidden rises to the actual street slope independently.
function displayStairs(world,m,f,q){
  const e=f.front,base=m.r[2]*.1
  const grade=(x,d)=>world.terrain(e.cx+x*e.nz+d*e.nx,e.cz-x*e.nx+d*e.nz)-base
  const clear=setback(world,f),steps=[]
  for(const unit of q.run){
    const [u,v,y]=unit.slice(4,7)
    const x=(u+v-e.w)*.5,width=v-u+.344,depth=.36
    const l=x-width*.5,r=x+width*.5
    if(l<=-e.w*.5||r>=e.w*.5)return
    const flight=stairRun(grade,x,y,width,depth,.99)
    const length=depth+flight.run*flight.count
    // Share any crossfall at the toe over all rises, so the downhill
    // edge doesn't end in a large drop to the surrounding court.
    const toe=Math.min(grade(l,length),grade(x,length),grade(r,length))
    if(flight.count)flight.rise=(y-toe)/(flight.count+1)
    if(length>Math.min(clear(l),clear(r))||flight.rise>.187||flight.narrow||
       [l,x,r].some(t=>Math.abs(y-flight.count*flight.rise-grade(t,length))>.19||
         world.blocked(e.cx+t*e.nz+length*e.nx,e.cz-t*e.nx+length*e.nz,.24,a=>a.id!==m.id)))return
    steps.push({e,x,y,l,r,width,depth,base,canopy:false,room:f.door.head-y,
      observed:f.door.observed,...flight})
  }
  return steps
}

export function stepPlan(world,m,layout){
  if(!eligible(m)||schoolBuilding(m,world))return null
  if(!plans.has(m)){
    const f=layout||frontage({region:world},m)
    const display=f?.door?.observed?.display
    const flights=display&&!f.units&&displayStairs(world,m,f,display)
    if(flights){
      const primary=flights[display.primary]
      plans.set(m,{...primary,flights})
      additionalPlans.set(m,flights.filter(q=>q!==primary))
    }else if(f?.units){
      const primary=f.units.find(unit=>unit.door===f.door)
      plans.set(m,primary.steps)
      additionalPlans.set(m,f.units.filter(q=>q!==primary).map(q=>q.steps))
    }else{
      const p=plan(world,entranceModel(m),f)
      if(p?.observed?.terrace)sideTerrace(world,m,f,p)
      plans.set(m,p)
    }
  }
  return plans.get(m)
}
export function stoopHeight(world,m,x,z){
  if(!eligible(m)||x<m.a-6||x>m.c+6||z<m.b-6||z>m.d+6)return null
  const layout=stepPlan(world,m)
  if(!layout)return null
  const y=landingHeight(layout,x,z)
  if(y!=null)return y
  const units=additionalPlans.get(m)
  if(units)for(const steps of units){
    const y=landingHeight(steps,x,z)
    if(y!=null)return y
  }
  return null
}
function landingHeight(layout,x,z){
  const {e,l,r,depth,base,width,count,run,rise,y}=layout
  const u=(x-e.cx)*e.nz-(z-e.cz)*e.nx
  const v=(x-e.cx)*e.nx+(z-e.cz)*e.nz
  const heel=layout.heel
  if(heel&&u>=heel.turn&&u<=r&&v>=-heel.behind&&v<0)return base+y
  const patio=layout.terrace
  if(patio&&u>=patio.l&&u<=patio.r&&v>=0&&v<=patio.depth)return base+patio.y
  const deck=layout.veranda
  if(deck&&u>=r-deck.extension&&u<=r&&v>=-deck.return&&v<0)return base+y
  if(v<-.015||v>depth+(layout.turn?0:count*run)+.023)return null
  if(v<=depth+.017&&u>=l&&u<=r)return base+y
  const lateral=layout.turn?v-layout.originZ:u-(heel?.mid??layout.x)
  const travel=layout.turn?(u-layout.originX)*layout.turn:v-depth
  if(!count||Math.abs(lateral)>width*.5+.009||travel<-.016||travel>count*run+.023)return null
  const step=clamp(Math.ceil(travel/run),1,count)
  return base+y-rise*step
}
const nearby=new WeakMap()
export function porchHeight(world,x,z){
  const sheet=world.at(x,z)
  if(!sheet)return null
  let cells=nearby.get(sheet)
  if(!cells)nearby.set(sheet,cells=new Map())
  const i=Math.floor((x-sheet.x)/16),j=Math.floor((z-sheet.z)/16)
  const key=i*80+j
  let houses=cells.get(key)
  if(!houses){
    houses=[]
    const a=sheet.x+i*16+8,c=sheet.z+j*16+8
    for(const m of world.houses(a,c,14.1,true))if(eligible(m))houses.push(m)
    cells.set(key,houses)
  }
  let height=null
  for(const m of houses){
    const h=stoopHeight(world,m,x,z)
    if(h!=null&&(height==null||h>height))height=h
  }
  return height
}

function tubular(b,p){
  return !b.level&&(p.eraStyle==='postwar'||p.eraStyle==='ranch'&&p.salt%3!==0)
}
function terraceFloor(b,{l,r,depth,y,tint},grade){
  const low=Math.min(grade(l,0),grade(r,0),grade(l,depth),grade(r,depth))-.097
  const mid=(l+r)*.5,w=r-l
  // Keep the weather edge above the inset boards. Downhill this
  // reveals the shadow under the coping without a floating corner.
  const height=y-low-.074,reveal=shade(tint,.054)
  b.box(mid,y-.073-height*.5,depth*.5,w-.207,height,depth-.206,reveal,'paint',.54)
  b.box(mid,y-.037,depth*.5,w,.074,depth,tint,'paint',.669)
  b.box(mid,y-.118,depth*.5,w-.042,.102,depth-.042,shade(tint,.448),'paint',.58)
  for(let v=.253;v<height+.074;v+=.114){
    const sun=.227+.171*clamp(1-v/height,0,1)
    b.box(mid,y-v,depth*.5,w-.157,.092,depth-.156,shade(tint,sun),'paint',.697)
  }
  if(b.level)return
  const n=Math.round(depth/.134)
  for(let k=1;k<n;k++)b.box(mid,y,k*depth/n,w-.026,.005,.007,shade(tint,.539))
}
export function landing(b,p,s,grade){
  if(s.terrace)terraceFloor(b,s.terrace,grade)
  if(s.heel){
    // The rear corner of the platform returns to the recessed wall.
    const {mid,turn,behind}=s.heel
    const width=s.r-turn,x=turn+width*.5
    const bottom=Math.min(grade(turn,-behind),grade(s.r,-behind))-.12
    b.box(x,(s.y+bottom)*.5-.03,-behind*.5,width-.03,s.y-bottom-.06,behind,
      0x77756d,'plaster',.611)
    b.box(x,s.y-.049,-behind*.5,width,.089,behind,0xafaca4)
    // Continue the outside rail onto the exposed landing and
    // seat both ends on top of the concrete.
    const tube=tubular(b,p)
    const u=mid+s.width*.5-(tube?.065:.052),a=-behind+.16,c=s.depth-(tube?.006:0)
    const tint=tube?(p.salt%4?0x3b4141:p.trim):(p.modern?0x373b3b:p.trim)
    const y=s.y+.939
    if(tube){
      b.pipe([u,s.y-.03,a],[u,y,a],.018,tint,'paint',.018,6)
      b.box(u,s.y+.009,a,.074,.028,.071,tint)
      b.pipe([u,y,a],[u,y,c],.026,tint,'paint',.026,8)
      b.line(u,y-.611,a,u,y-.611,c,.021,.023,tint)
      for(let i=1;i<5;i++)b.box(u,y-.305,a+(c-a)*i/5,.014,.611,.018,tint)
    }else{
      b.box(u,y-.5,a,.074,1.04,.076,tint)
      b.box(u,y-.005,(a+c)*.5,.069,.074,c-a,tint)
    }
    b.hit(u,(a+c)*.5,.08,c-a)
    return flight(b,p,{...s,x:mid},grade)
  }
  if(!s.turn)return flight(b,p,s,grade)
  const {turn,originX:u,originZ:v,y,l,r,depth}=s
  const across=(a,z)=>grade(u+z*turn,v-a*turn)
  const stairReturn=s.stairSide*turn<0?depth-v-s.width*.5:0
  b.at(u,0,v,turn*Math.PI*.5,()=>flight(b,p,{...s,x:0,depth:0,stairReturn},across))
  if(s.court||s.deckRail)return
  const tint=p.modern?0x373b3b:p.trim
  const back=turn>0?l+.046:r-.046
  const exposed=y-grade(back,depth)>.571
  const guard=y-grade(s.x,depth)>.571
  const post=(x,z)=>b.box(x,y+.464,z,.078,.971,.077,tint)
  if(guard){
    for(const x of [l+.046,r-.046])post(x,depth-.031)
    b.box(s.x,y+.927,depth-.031,r-l,.078,.08,tint)
    b.hit(s.x,depth-.037,r-l,.064)
  }
  // The downhill return faces the bank opposite the walkway.
  if(exposed){
    if(!guard)post(back,depth-.031)
    post(back,.059)
    b.box(back,y+.927,depth*.5,.08,.078,depth-.05,tint)
    b.hit(back,depth*.5,.064,depth-.05)
  }
}
// Slim welded balustrades and a rounded terminal return suit post-war
// concrete stoops. The toes follow the front of each real tread.
function steelRails(b,p,s){
  const {x,y,depth,width,count,run,rise}=s
  const colour=p.salt%4?0x3b4141:p.trim
  const end=depth+count*run
  const h=z=>y+.939-(z-depth)*rise/run
  const posts=Math.max(1,Math.ceil(count*run/1.329))
  for(const side of [-1,1]){
    const u=x+side*(width*.5-.065)
    const a=depth-.006,c=end-.089
    for(let j=0;j<=posts;j++){
      const z=a+(c-a)*j/posts
      const step=clamp(Math.ceil((z-depth)/run),0,count)
      const sole=y-step*rise
      b.pipe([u,sole-.078,z],[u,h(z),z],.018,colour,'paint',.018,6,false)
      b.box(u,sole+.009,z,.074,.028,.071,colour)
    }
    const H=h(c)
    b.pipe([u,h(a),a],[u,H,c],.026,colour,'paint',.026,8)
    let prev=[u,H,c]
    for(let j=1;j<=4;j++){
      const t=j*Math.PI/4
      const next=[u,H+(Math.cos(t)-1)*.073,c+Math.sin(t)*.073]
      b.pipe(prev,next,.023,colour,'paint',.023,6,false)
      prev=next
    }
    const clear=width>1.091&&count>3
    const d=clear?.611:.148
    b.line(u,h(a)-d,a,u,H-d,c,.021,.023,colour)
    if(clear)for(let j=0;j<count;j++){
      const z=depth+(j+.421)*run
      b.line(u,h(z)-d,z,u,h(z),z,.014,.018,colour)
    }
    b.hit(u,(depth+end)*.5,.081,end-depth)
  }
}
// Concrete treads have a small chamfer over the shadowed formwork.
// On timber steps the same edge is a painted board over the stringer.
// The top remains the exact horizontal surface used by landingHeight.
function tread(b,p,l,r,z,a,y,finish,i){
  const front=a+.023,lip=front-.011,h=y-.052
  const id=p.old?'paint':'plaster'
  const left=l+.004,right=r-.004
  const tint=p.old?finish:shade(finish,1.138)
  const phase=(i*.3947+p.salt*.118)%1
  const u=(r-l)*.577,v=phase+(lip-z)*.617
  b.face(id,tint,[l,y,lip],[r,y,lip],[r,y,z],[l,y,z],
    [0,phase,u,phase,u,v,0,v],[.991,.991,.691,.691])
  b.face('paint',finish,[l,y-.011,front],[r,y-.011,front],[r,y,lip],[l,y,lip])
  b.face(id,tint,[l,h,front],[r,h,front],[r,y-.011,front],[l,y-.011,front],
    null,[.461,.461,.824,.824])
  b.face('paint',shade(finish,.37),[left,h,z],[right,h,z],[right,h,front],[left,h,front])
  for(const [x,A,C] of [[l,z,front],[r,front,z]]){
    b.face(id,tint,[x,h,A],[x,h,C],[x,y,C],[x,y,A],null,[.629,.629,.847,.847])
  }
  if(p.old||a-z<.147)return
  // Thin cast shadow on each riser just beneath the projecting lip.
  b.face('paint',shade(finish,.394),[left,h-.027,a+.002],[right,h-.027,a+.002],
    [right,h,a+.002],[left,h,a+.002],null,[.956,.956,.463,.463])
}

function flight(b,p,s,grade){
  const {x,y,depth,width:w,count,run,rise}=s
  if(!count)return
  const finish=p.old?0x998775:0xaca8a1
  const edge=p.old?0x716455:0x7b7c77
  const l=x-w*.5,r=x+w*.5
  const finishZ=depth+count*run
  for(let i=0;i<count;i++){
    const z=depth+i*run,a=z+run,h=y-(i+1)*rise
    const bottom=Math.min(h-.069,grade(l,z),grade(r,z),grade(l,a),grade(r,a))-.117
    b.box(x,(h+bottom)*.5,z+.5*run,w-.037,h-bottom,run+.002,shade(finish,.713),'paint',.384)
    if(b.level){
      b.box(x,h-.025,z+.5*run+.012,w,.051,run+.033,finish,'paint',.707)
      continue
    }
    tread(b,p,l,r,z,a,h,finish,i)
    b.face('paint',edge,[l,h+.002,a-.026],[r,h+.002,a-.026],[r,h+.002,a-.041],[l,h+.002,a-.041])
  }
  footing(b,grade,l-.032,r+.032,finishZ+.011,.327,.597)
  if(count>1&&p.old&&!b.level&&rise>.092){
    const end=y-count*rise
    for(const t of [l+.031,r-.031]){
      const a=[t,y-.116,depth-.036],c=[t,end-.106,finishZ+.008]
      b.line(...a,...c,.132,.071,shade(edge,.848))
      b.line(t,y-.066,depth-.054,t,end-.051,finishZ+.025,.043,.076,p.trim)
    }
  }
  if(s.stairSide){
    // Only the supported side, starting at the adjacent veranda post.
    const v=x+s.stairSide*w*.5,span=run*(count-.46),a=depth+span
    const high=y+s.deckRail-.178,bottom=high-rise*span/run
    const low=y-count*rise-.11
    b.box(v,(bottom+low)*.5,a,.076,bottom-low+.061,.076,p.trim)
    b.line(v,high,depth-.053,v,bottom,a,.064,.082,0x69503a)
    // Join a narrow stair return to the corner post. Longer spans
    // already terminate in their own balusters.
    if(s.stairReturn>0&&s.stairReturn<.155)
      b.line(v,high,depth-.045,v+s.stairSide*(s.stairReturn+.046),high,depth-.123,.064,.073,0x69503a)
    b.hit(v,depth+span*.5,.08,span+.058)
    if(!b.level)for(let i=1,n=Math.ceil(span/.13);i<n;i++){
      const z=span*i/n,h=high-rise*z/run,l=y-rise*Math.ceil(z/run)-.056
      b.box(v,(h+l)*.5,depth+z,.037,h-l,.041,p.trim)
    }
  }
  if(count<3||s.court||s.veranda||s.deckRail)return
  if(tubular(b,p))return steelRails(b,p,s)
  const trim=p.modern?0x373b3b:p.trim
  for(const side of [-1,1]){
    const at=x+side*(w*.5-.052),n=Math.ceil(count/5)
    for(let k=0;k<=n;k++){
      const step=Math.max(0,Math.round(k*count/n)),z=depth+Math.max(0,step-.56)*run
      const top=y+.934-(z-depth)*rise/run
      b.box(at,top-.517,z,.074,1.047,.076,trim,'paint',.721)
    }
    b.line(at,y+.934,depth,at,y+.934-count*rise,finishZ,.069,.074,trim)
    if(!b.level&&count>4){
      b.line(at,y+.292,depth,at,y+.292-count*rise,finishZ,.046,.047,trim)
      for(let j=0;j<count;j++){
        const z=depth+(j+.417)*run
        b.box(at,y+.617-(j+.417)*rise,z,.036,.654,.036,trim)
      }
    }
    b.hit(at,(depth+finishZ)*.5,.09,finishZ-depth)
  }
}
