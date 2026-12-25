// Locate crossfalls, then compare the survey against the graded grid.
// See walk-heights.md. All measurements here are offline.
import {readFileSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {readFootways} from '../../test/district-footways.mjs'
import {gradeFootways} from '../../src/auckland/terrain-footways.js'
import {nativeGrid,onSlope,datum,edge} from '../../src/auckland/contours.js'
import {sealDistance} from '../../src/auckland/road-footprint.js'
import {trackNear} from '../../src/auckland/streetscape-track-grade.js'
import {nearCut} from '../../src/auckland/streetscape-retaining.js'
import {trunkInPath} from '../../src/auckland/vegetation-measured.js'
import {walkingLanes} from './walk-observations.mjs'
import applied from './walk-grade-data.js'
import {fitSide} from './terrain-crossfall.mjs'

const {world,get}=district()
const adjusted=new Int16Array(edge*edge)

// Undo only our previous observations for a repeatable survey. Preserve
// older crossfall controls and the independently checked street returns.
function page(key){
  const s=get(key)
  world.tiles.clear()
  world.tiles.set(key,s)
  adjusted.fill(0)
  gradeFootways(adjusted,s.i,s.j,readFootways(key))
  for(const [,,,,points] of applied[key]||[]){
    for(let j=0;j<points.length;j+=3){
      const k=points[j],source=points[j+1],d=points[j+2]
      if(s.mesh[k]+datum*64===source+d&&adjusted[k]===d){
        s.mesh[k]-=d
        adjusted[k]=0
      }
    }
  }
  return s
}

// A page may have acquired newer road widths or building controls
// since the previous relief survey. Rebuilding that page would disturb
// unrelated prior grades. Defer it to a dedicated survey of those edges.
function stable(s){
  const before=s.mesh
  try{
    s.mesh=before.slice()
    for(let i=0;i<adjusted.length;i++)s.mesh[i]-=adjusted[i]
    fitSide(world,s)
    for(let i=0;i<adjusted.length;i++)if(before[i]!==s.mesh[i])return false
    return true
  }finally{
    s.mesh=before
  }
}

function scan(key){
  const s=page(key),out=[]
  if(!nativeGrid(s.mesh))return
  for(const {id,kind,ax,az,bx,bz,half,n,tx,tz,step,stamp} of walkingLanes(world,s)){
    const d=Math.min(half*.84,.713)
    let first=-1,peak=0
    function finish(end){
      if(first<0)return
      if(end-first>=3&&peak>.168)out.push([kind,id,ax,az,bx,bz,half,step,first,end,peak,stamp])
      first=-1
      peak=0
    }
    for(let j=0;j<n;j++){
      const t=(j+.5)*step
      const x=ax-s.x+tx*t,z=az-s.z+tz*t
      if(x<6||z<6||x>1194||z>1194){finish(j);continue}
      const a=onSlope(s.mesh,x+d*tz,z-d*tx),b=onSlope(s.mesh,x-d*tz,z+d*tx)
      const tilt=Math.abs(a-b)/(2*d)
      if(tilt<.14||a<1||b<1){finish(j);continue}
      if(first<0)first=j
      peak=Math.max(peak,tilt)
    }
    finish(n)
  }
  if(out.length)console.log(JSON.stringify([key,out]))
}

const clamp=x=>Math.max(0,Math.min(1,x))
function fit(s,row,points,reserved){
  const [,id,ax,az,bx,bz,half,step,a,b,,stamp]=row
  const length=Math.hypot(bx-ax,bz-az),tx=(bx-ax)/length,tz=(bz-az)/length
  const low=a*step,high=b*step,cross=Math.min(.713,half*.84)
  if(high-low<1.12)return
  const grid=s.mesh,eligible=[]
  for(const [k,value] of points){
    if(adjusted[k])continue
    if(reserved.has(k))return
    const x=k%edge+s.x,z=Math.floor(k/edge)+s.z
    const u=x-ax,v=z-az,w=u*tx+v*tz,d=u*tz-v*tx
    if(w< -1||w>length+1)continue
    const trim=clamp(Math.min(w-low+1.95,high-w+1.95)/1.86)
    const lateral=clamp((half+.85-Math.abs(d))/.91)
    const seal=sealDistance(world,x,z,3)
    const weight=trim*lateral*clamp((seal-.23)/.55)
    if(seal<.3||weight<.06)continue
    const prior=grid[k]+datum*64
    if(Math.abs(value-prior)>25||Math.abs(prior/64-world.terrain(x,z))>.04)continue
    if(trackNear(world,x,z,4.2)||world.blocked(x,z,1.3)||nearCut(world,x,z,1.18))continue
    if(world.roadAt(x,z,.42,r=>(r.k===21||r.k===9)&&!(r.flags&6)))continue
    if(trunkInPath(x,z,x,z,.43,world))continue
    if(world.roadAt(x,z,1.62,r=>(r.flags&6)||r.k===16||r.k<3))continue
    eligible.push({k,prior,value,weight})
  }
  if(eligible.length<3)return
  const sample=(t,d)=>onSlope(grid,ax-s.x+tx*t+tz*d,az-s.z+tz*t-tx*d)

  // Include both shoulders and 3.21 m of the untouched approaches.
  // Sample at different distances from the ones used in discovery.
  function scores(){
    let max=0,sum=0,n=0,along=0,flank=0,rough=0,rise=0
    const slopes=[]
    for(let u=low-3.21;u<=high+3.22;u+=.157){
      const l=Math.abs(sample(u,-cross)-sample(u,cross))/(cross*2)
      const d=Math.abs(sample(u+.51,0)-sample(u-.51,0))/1.02
      const m=sample(u,0),q=Math.abs(sample(u+.33,0)-m)
      const z=Math.max(Math.abs(sample(u+.47,.47)-sample(u-.47,.47)),
        Math.abs(sample(u+.47,-.47)-sample(u-.47,-.47)))/.94
      const j=Math.abs(sample(u-.36,0)+sample(u+.36,0)-2*m)
      if(u>=low&&u<=high){max=Math.max(max,l);sum+=l;n++}
      along=Math.max(along,d)
      flank=Math.max(flank,z)
      rough=Math.max(rough,j)
      rise=Math.max(rise,q)
      slopes.push([l,d,z,q,j])
    }
    return {max,mean:sum/n,along,flank,rise,rough,slopes}
  }
  const old=scores()
  let winner
  for(const strength of [1,.76,.54]){
    const change=[]
    for(const {k,prior,value,weight} of eligible){
      const delta=Math.round(Math.max(-8,Math.min(8,(value-prior)*weight*strength)))
      if(!delta)continue
      change.push(k,prior,delta)
      grid[k]+=delta
    }
    const next=scores()
    for(let j=0;j<change.length;j+=3)grid[change[j]]-=change[j+2]
    if(change.length<9||next.max>.172||next.mean>old.mean*.76||next.max>old.max-.027)continue
    if(next.rise>Math.max(.079,old.rise+.004)||next.along>Math.max(.181,old.along+.01))continue
    if(next.flank>Math.max(.21,old.flank+.015)||next.rough>Math.max(.061,old.rough+.007))continue
    if(next.slopes.some(([x,y,z,q,j],i)=>{
      const [x0,y0,z0,q0,j0]=old.slopes[i]
      return x>Math.max(.165,x0+.029)||y>Math.max(.168,y0+.052)||z>Math.max(.195,z0+.061)||
        q>Math.max(.075,q0+.014)||j>Math.max(.056,j0+.021)
    }))continue
    const cost=next.max+next.mean+next.along*.18+next.rise*.3+next.rough*.2
    if(!winner||cost<winner.cost)winner={cost,change}
  }
  if(!winner)return
  const {change}=winner
  for(let j=0;j<change.length;j+=3){
    const k=change[j]
    for(let i=-4;i<=4;i++)for(let h=-4;h<=4;h++)reserved.add(k+i*edge+h)
  }
  return [id,stamp,a,b,change]
}

const [action,file]=process.argv.slice(2)
if(action==='scan'){
  for(const key of Object.keys(JSON.parse(readFileSync(file,'utf8'))))scan(key)
}else if(action==='fit'){
  console.log('// Generated by walk-heights.mjs fit.\nexport default {')
  for(const line of readFileSync(file,'utf8').trim().split('\n')){
    const [key,candidates]=JSON.parse(line),s=page(key),reserved=new Set()
    const rows=[]
    for(const [row,points] of candidates.sort((a,b)=>b[0][10]-a[0][10])){
      const q=fit(s,row,points,reserved)
      if(q)rows.push(q)
    }
    if(rows.length&&stable(s))console.log('  "'+key+'":[\n    '+rows.map(q=>JSON.stringify(q)).join(',\n    ')+'\n  ],')
  }
  console.log('}')
}else throw Error('Use scan <page list> or fit <measurements>')
