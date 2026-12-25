// Several properties can share one long driveway. Keep the garage bays,
// side openings, apron and dropped kerb on one survey registration. See
// scripts/auckland/back-lanes.md for the measurement and limitations.
import parcels from './streetscape-parcel-lanes.js'
import {rebuiltCourtStamp} from './streetscape-rebuilt-courts.js'
import {meetStreet} from './streetscape-yard-survey.js'

const sheets={
  '-6_2':[{
    owners:[3704152,3705725,3705291,3705726],street:29171583,
    limits:[7430,9070,7770,9640],stamp:423892776,
    // Orthogonal W across, T down the lane towards the street.
    frame:[-6433.25,3319.8,.9,.435],
    // Measured ends, half width, tone, optional clipped slab, plan ID
    // only where a bay must face this particular end of the apron.
    aprons:[
      [-2.093,-7.318,2.75,-8.24,3.34,2,
        [[-2.67,-9.82],[-1.68,-4.72],[2.98,-4.94],[2.81,-8.76]],3704152],
      [6.22,14.48,6.28,18.84,2.22,2,
        [[4.18,14.48],[8.11,14.39],[7.84,18.96],[4.19,21.29]]],
      [2.93,19.66,4.69,19.66,1.51,2],
      [3.393,20.93,3.393,25.55,.462,2],
      [4.28,21.84,4.28,26.65,1.42,2,
        [[2.99,21.77],[3.75,21.77],[5.67,25.27],[2.99,25.27]]],
      [-.704,18.12,-.704,22.39,.765,1]
    ],
    // Adjoining longitudinal pours meet the angled kerb separately.
    mouths:[[1.516,-5.24,1.516,42,1.499,2],
      [4.304,25.16,4.304,43,1.323,2],[-1.117,22.1,-1.117,41,1.164,1]]
  }]
}

for(const [key,records] of Object.entries(parcels)){
  sheets[key]=sheets[key]?sheets[key].concat(records):records
}

// Only the parcel chords inside the survey window affect a measured
// passage. Ignore the order of recording and changes on unrelated lots.
export function laneParcels(s,limits){
  const bytes=s.parcels
  if(!bytes||bytes.length%10)return
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  const [a,b,c,d]=limits.map(v=>v*2),parts=[]
  for(let k=0;k<bytes.length;k+=10){
    const x=view.getInt16(k,true),z=view.getInt16(k+2,true)
    const u=view.getInt16(k+4,true),v=view.getInt16(k+6,true)
    if(Math.max(x,u)<a||Math.min(x,u)>c||Math.max(z,v)<b||Math.min(z,v)>d)continue
    parts.push([x,z,u,v,view.getUint16(k+8,true)])
  }
  let h=2166136261
  for(const row of parts.sort())for(const v of row)h=Math.imul(h^v,16777619)
  return h>>>0
}

export function registeredLane(world,s,q){
  if(q.guides!=null&&laneParcels(s,q.limits)!==q.guides)return
  if(rebuiltCourtStamp(s,q.owners,[q.limits],q.street)!==q.stamp)return
  const [x,z,u,v]=q.frame,L=Math.hypot(u,v),c=u/L,h=v/L
  const point=(w,t)=>[x+c*w-h*t,z+h*w+c*t]
  const run=([a,b,d,e,half,driveTone,corners,bay])=>{
    const [ax,az]=point(a,b),[bx,bz]=point(d,e)
    const slab=corners?.map(p=>point(...p))
    return {ax,az,bx,bz,half,driveTone,bay,slab,backLane:q.owners[0],
      enclosed:true,observed:true,drive:true,fullPaving:true}
  }
  // These long sides follow rather than cross the two boundaries. A
  // blanket path buffer would erase the two surviving lengths of fence.
  const paths=q.aprons.map(row=>({...run(row),joined:true,slot:true}))
  for(const mouth of q.mouths){
    const p=run(mouth)
    if(!meetStreet(world,p))return
    const hit=world.roadAt(p.bx,p.bz,2,r=>r.id===q.street&&!(r.flags&86)&&r.flags&128)
    if(!hit)return
    paths.push(p)
  }
  return paths
}

const bays=new Set()
for(const sites of Object.values(sheets))for(const site of sites){
  for(const row of site.aprons)if(row[7])bays.add(row[7])
}
export function backLaneBay(world,m){
  if(bays.has(m.id))return backLanes(world,m.s).find(p=>p.bay===m.id)
}

const cache=new WeakMap(),empty=[]
export function backLanes(world,s){
  let paths=cache.get(s)
  if(paths)return paths
  const rows=sheets[s.i+'_'+s.j]
  paths=rows?rows.flatMap(q=>registeredLane(world,s,q)||empty):empty
  cache.set(s,paths)
  return paths
}
