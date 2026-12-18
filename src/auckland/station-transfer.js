import {stations,section,surface,groundPoint,localPoint} from './station-index.js'

// New footbridges, stairs and transfer decks follow the same local
// metre frame and NZVD levels as the platform. Keep a frame for each
// projecting arm of a station, even when its platform curves away.
export function interchange(connect,name,order=0){
  const strips=stations.get(name),s=strips[order]
  const end=(u,v,i=order)=>{
    const q=strips[i],p=section(q,u)
    if(v==null)v=(p.a+p.b)*.5
    return [...(i!==order?localPoint(s,...groundPoint(q,u,v)):[u,v]),surface(p,v)]
  }
  const walk=(p,q,w,options={})=>connect(s,p,q,w,{glass:true,...options})
  const steps=(p,q,w,options={})=>walk(p,q,w,{stairs:true,...options})
  const escalators=(p,q,w,options={})=>steps(p,q,w,{escalator:2,...options})
  const floor=(l,r,a,b,y,doors={},options={})=>{
    const m=(a+b)*.5,guards=[]
    const close=(key,lo,hi,side,along)=>{
      if(doors[key]===true)return
      let start=lo
      for(const [i,j] of [...(doors[key]||[]),[hi,hi]]){
        const p=Math.max(start,lo),q=Math.min(i,hi)
        if(q>p+.013){
          guards.push(along?[p-l,side-m,q-l,side-m]:[side-l,p-m,side-l,q-m])
        }
        start=Math.max(start,j)
      }
    }
    close('l',a,b,l,false);close('r',a,b,r,false)
    close('a',l,r,a,true);close('b',l,r,b,true)
    return walk([l,m,y],[r,m,y],b-a,{landing:true,rails:0,guards,...options})
  }
  return {s,strips,end,walk,steps,escalators,floor}
}

// Miter adjacent segments so a continuous handrail follows the actual
// turn radius. Use the same cross-section in the visual and walk meshes.
export function curvedRamp(walk,points,width,options={}){
  const angles=[],lengths=[]
  let length=0
  for(let i=1;i<points.length;i++){
    const dx=points[i][0]-points[i-1][0],dz=points[i][1]-points[i-1][1]
    angles.push(Math.atan2(dz,dx))
    lengths.push(length+=Math.hypot(dx,dz))
  }
  const slope=i=>i===0||i===angles.length?0:Math.tan((angles[i]-angles[i-1])*.5)
  const h=points[0][2],rise=points.at(-1)[2]-h
  const at=i=>[points[i][0],points[i][1],points[i][2]??h+rise*lengths[i-1]/length]
  for(let i=0;i<angles.length;i++){
    const opts=typeof options==='function'?options(i,angles.length):options
    walk(at(i),at(i+1),width,{...opts,miter:[slope(i),-slope(i+1)]})
  }
}

// A pair of sloping escalators, two stairs at the centre and lifts at
// the sides open onto the Jasmax overbridge above the existing tracks.
export const puhinuiHall=27.512
export function puhinuiAccess(connect){
  const {end,walk,steps,escalators,floor}=interchange(connect,'Puhinui')
  const h=puhinuiHall
  const flights=[
    [-1.47,-3.578,-4.768,-2.289],
    [.933,2.184,.983,3.448]
  ]
  for(const [a,b,l,r] of flights){
    steps(end(-59.438,a),[-69.092,b,h],1.938)
    floor(-84.67,-69.045,l,r,h,{l:true,r:[[b-1.051,b+1.051]]})
  }
  escalators(end(-67.593,-.684),[-84.589,-.684,h],3.138)
  floor(-93.929,-84.587,-19.923,19.156,h,{
    r:[[-18.298,-14.372],[-4.77,3.455],[13.556,17.52]],b:[[-89.723,-87.041]]
  })
  escalators([-69.134,15.548,19.81],[-84.668,15.548,h],3.692)
  walk([-60.637,19.54,19.542],[-69.228,15.548,19.81],4.321,{rails:0})
  escalators([-67.072,-16.343,20.497],[-84.658,-16.343,h],3.692)
  walk([-60.955,-19.861,20.422],[-67.136,-16.343,20.497],4.343,{rails:0})

  // The outside stair doubles back on the western facade.
  floor(-94.003,-87,19.151,21.627,h,{a:[[-89.722,-87.005]],r:true})
  steps([-87.035,20.465,h],[-79.714,20.465,23.582],2.195)
  floor(-79.757,-76.937,19.172,24.291,23.582,{l:true})
  steps([-79.726,22.983,23.582],[-87.472,22.983,19.449],2.195)
}
