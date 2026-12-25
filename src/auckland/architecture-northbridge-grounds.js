// In the Klein street elevations the existing Akoranga boundary alternates
// between pale wall panels and open rails with planting behind. Preserve
// every surveyed vertex and the mapped gate by the bend. The changes of
// material and planting extents, in metres along the facade, are estimates.
import {northbridge,turn,main,end} from './architecture-northbridge-plan.js'
import {structureStamp} from './architecture-plan-stamp.js'
import {fenceRecord} from './streetscape-fence-record.js'

const stamps=[4185993138,1432743915,656341855]
const panels=[[-91,-83],[-73,-63],[-54,-45],[-38,-30],[-24,-15],[-8,1],[14,24],[36,45]]
const limits=panels.flat()
const within=v=>panels.some(([l,r])=>v>=l&&v<=r)
function boundary(s){
  if(s?.i!==0||s.j!==-6||!northbridge.units.every(u=>s.b?.some(r=>northbridge.unit(r)===u)))return
  const paths=new Map()
  for(const [k,h,spec,p,sags] of s.l||[]){
    if(k!==4||h||spec||sags)continue
    const id=structureStamp([0,p,0])
    if(stamps.includes(id)&&!fenceRecord(4,p,s.x,s.z))paths.set(id,p)
  }
  if(paths.size===stamps.length)return paths
}

export function northbridgeFrontage(s){
  const paths=boundary(s)
  if(!paths)return
  const [x,z,a]=main.axis,sn=Math.sin(a),cs=Math.cos(a)
  const station=(x1,z1)=>(x-s.x-x1/10)*sn+(z1/10+s.z-z)*cs
  const result=new Map(),tint=new Map()
  for(const path of paths.values()){
    const parts=[]
    for(let j=2;j<path.length;j+=2){
      const X=path[j-2],Z=path[j-1],U=path[j],V=path[j+1]
      const l=station(X,Z),r=station(U,V)
      const breaks=limits.map(v=>(v-l)/(r-l)).filter(q=>q>.001&&q<.999).sort((a,b)=>a-b)
      let p=0
      for(const q of [...breaks,1]){
        const wall=within(l+(r-l)*(p+q)*.5)
        const line=[X+p*(U-X),Z+p*(V-Z),X+q*(U-X),Z+q*(V-Z)]
        parts.push([4,wall?18:17,wall?'wall':'bars',line])
        tint.set(line,(wall?5:6)<<8)
        p=q
      }
    }
    result.set(path,parts)
  }
  return {lines:s.l.flatMap(row=>result.get(row[3])||[row]),tint}
}

// Low planting only. Keep mature trees, existing route ends, crossing
// clearances, the garden walk and the passage under Hauraki untouched.
export function northbridgePlants(b,pot){
  const [x,z]=main.axis
  if(Math.abs(b.cx-x+11)>b.size*.5+66||Math.abs(b.cz-z+18)>b.size*.5+88)return
  if(!boundary(b.region.at(x,z)))return
  function bed(axis,u,l,r,h,along=false,clipped=false){
    const n=Math.ceil((r-l)/(clipped?.89:.78))
    for(let i=0;i<n;i++){
      const t=l+(r-l)*(i+.5)/n,k=Math.sin(t*2.81)
      const p=axis.point(along?[t,u]:[u,t])
      if(!b.covers(...p))continue
      const form=clipped?'hedge':k>.52?'astelia':k<-.61?'hebe':'sedge'
      pot(b,p,b.ground(...p)+.094,form,h*(1+(clipped?.066:.217)*k),
        clipped?.583:.432,[1.015+.095*k,1.054,.842],-axis.axis[2]+(along?0:Math.PI*.5),.421)
    }
  }
  for(const [l,r] of [[-82.9,-73],[-63,-54],[-44.9,-43.95],[-40.7,-38],[-30,-24],
    [-15,-8],[1,14],[24,36],[45,52.8]])bed(main,24.5,l,r,1.452,false,true)
  bed(main,-1.95,20.84,29.12,.711)
  bed(main,.37,-16.62,16.01,.854,false,true)
  bed(main,1.35,-16.65,16.04,.597)
  bed(main,-2.27,-29.97,-22.29,.838)
  bed(end,-3.78,-27.54,-19.76,.72)
  bed(end,-.01,-47.83,-29.36,.65)
  bed(end,.03,-14.78,-6.31,.81)
  bed(turn,.584,-38.7,-33.79,.719,true)
  bed(turn,.694,-29.26,-10.16,.813,true)
}
