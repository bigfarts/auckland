import {groundStep} from './streetscape-height.js'
import {hash} from './world.js'
import {pitSurvey} from './vegetation-pit-survey.js'

// The crown axis runs parallel to the pedestrian route. Use the same
// registered trunk even when neighbouring blocks arrive out of order.
export function* footpathTrees(site,r){
  const b=site.block
  for(const s of site.world.near(b.cx,b.cz,r+2)){
    const row=pitSurvey[s.x/1200+'_'+s.z/1200]
    if(!row)continue
    for(const [u,v,h,rx,rz,yaw,light,pit] of row){
      const x=u/10,z=v/10
      if(x<b.cx-r-2||x>=b.cx+r+2||z<b.cz-r-2||z>=b.cz+r+2)continue
      const form=h<71?'verge':h<107?'lime':'plane',key=hash(x,z,68237)
      const tree={x,z,y:b.ground(x,z),h:h/10,rx:rx/10,rz:rz/10,dx:0,dz:0,
        yaw:yaw*.001+(key&1?Math.PI:0),pit:pit*.01,form,light,key,
        beside:true,raised:true,reference:true,kind:1}
      site.reserve(tree)
      if(x>=b.cx-r&&x<b.cx+r&&z>=b.cz-r&&z<b.cz+r)yield tree
    }
  }
}

// Split along the actual terrain triangle boundaries. An unsplit plate
// can lose a whole row of bars where a ramp crosses the footway.
function clip(parts,axis,at){
  const next=[]
  for(const polygon of parts){
    const lower=[],upper=[]
    let a=polygon.at(-1),d=a[axis]-at
    for(const b of polygon){
      const e=b[axis]-at
      if(e< -1e-7&&d>1e-7||e>1e-7&&d< -1e-7){
        const t=d/(d-e)
        const p=a.map((v,i)=>v+t*(b[i]-v))
        lower.push(p);upper.push(p)
      }
      if(e<=1e-7)lower.push(b)
      if(e>=-1e-7)upper.push(b)
      a=b;d=e
    }
    if(lower.length>=3)next.push(lower)
    if(upper.length>=3)next.push(upper)
  }
  return next
}

// Lower flare of a pruned trunk at the top of the ironwork. Local
// radius decreases as height increases. Convert the height back into
// the normalised tree frame just as treeAxes does when placing it.
export function pitOpening(form,h,rx,rz,pit){
  const at=.096/(.097*h)
  const flare=form==='plane'?.186-.47*at:form==='lime'?.177-.516*at:0
  const root=.027+Math.max(rx,rz)*flare
  const inner=Math.max(Math.min(.683*(.5*pit-.039),.087+rx*.061),root)
  const d=Math.max(.5*pit,inner+.045)
  // If a ring of slots can no longer fit, leave soil right up to the rim.
  const edge=d-.039,open=inner+.056>edge
  return {inner:open?edge:inner,d,edge,open}
}

// A split cast grate follows the footpath grade. The slot widths are
// independent of the grate size, while a larger trunk needs a wider
// unsealed collar. Keep a solid lower plate for the low-detail level.
export function treeGrate(site,t){
  const b=site.block
  if(b.level>=2||!t.pit)return
  const c=Math.cos(t.yaw),s=Math.sin(t.yaw)
  const {inner,d,edge,open}=pitOpening(t.well?null:t.form,t.h,t.rx,t.rz,t.pit)
  const line=site.step??=groundStep(b)
  const corner=(u,v)=>{
    const x=t.x+c*u+s*v,z=t.z-s*u+c*v
    return [x,z,x+z]
  }
  function strip(u,v,w,q,h,col,id='paint'){
    const points=[corner(u,v),corner(u,v+q),corner(u+w,v+q),corner(u+w,v)]
    let parts=[points]
    for(let k=0;k<3;k++){
      const a=points.map(p=>p[k])
      const start=(Math.floor(Math.min(...a)/line)+1)*line
      for(let split=start;split<Math.max(...a);split+=line)parts=clip(parts,k,split)
    }
    for(const part of parts){
      const p=part.map(([x,z])=>[x,site.elevation(x,z)+.132+h,z])
      for(let i=1;i<p.length-1;i++){
        // Keep the clipped bed in the bare, packed part of the mulch
        // shader. Its fine surface scale stays in metre survey space.
        const uv=id==='plantBed'?[p[0],p[i],p[i+1]].flatMap(([x,y,z])=>
          [.314*(x-t.x)/d,.314*(z-t.z)/d]):null
        b.face(id,col,p[0],p[i],p[i+1],null,uv)
      }
    }
  }
  const graphite=t.key%3?0x383d40:0x383833
  strip(-d,-d,d*2,d*2,.009,b.level?0x363638:0x141818)
  strip(-inner,-inner,inner*2,inner*2,.014,0xfff4e2,'plantBed')
  for(const side of [-1,1]){
    const p=side>0?edge:-d,a=side>0?inner:-edge
    strip(p,-d,.039,d*2,.018,graphite)
    strip(-edge,p,edge*2,.039,.018,graphite)
    if(open||b.level)continue
    const q=side>0?inner:-inner-.023
    strip(q,-inner-.023,.023,2*inner+.046,.021,0x414042)
    strip(-inner,q,2*inner,.023,.021,0x424042)
    const n=Math.ceil(edge/.046)
    for(let i=0;i<n;i++){
      const pitch=edge/n
      const v=side>0?(i+.18)*pitch:-(i+.82)*pitch
      if(i*pitch<inner+.01){
        strip(-edge,v,edge-inner,.64*pitch,.019,graphite)
        strip(inner,v,edge-inner,.64*pitch,.019,graphite)
      }else strip(-edge,v,edge*2,.64*pitch,.019,graphite)
    }
    strip(a,-.016,edge-inner,.032,.022,0x49484b)
    for(const side2 of [-1,1])strip(side*(d-.02)-.007,side2*(d-.02)-.007,.014,.014,.021,0x1b211e)
  }
}

// Only the small number of 120 m ground tiles with a grate have to
// perform this extra check when emitting individual blades and stems.
export function plantedWells(x,z,size){
  const wells=[]
  for(let i=Math.floor((x-1)/1200);i<=Math.floor((x+size+1)/1200);i++){
    for(let j=Math.floor((z-1)/1200);j<=Math.floor((z+size+1)/1200);j++){
      const row=pitSurvey[i+'_'+j]
      if(!row)continue
      for(const [u,v,h,rx,rz,a,,pit] of row){
        const px=u/10-x,pz=v/10-z
        if(!pit||px< -1||pz< -1||px>size+1||pz>size+1)continue
        const form=h<71?null:h<107?'lime':'plane'
        const {d}=pitOpening(form,h*.1,rx*.1,rz*.1,pit*.01)
        wells.push([px,pz,Math.cos(a*.001),Math.sin(a*.001),d+.077])
      }
    }
  }
  if(!wells.length)return
  return (x,z)=>{
    for(const [u,v,c,s,r] of wells){
      const dx=x-u,dz=z-v
      if(Math.abs(dx*c-dz*s)<r&&Math.abs(dx*s+dz*c)<r)return true
    }
    return false
  }
}
