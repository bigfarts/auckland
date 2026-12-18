import {PlantingSite,resolvedTrees} from './vegetation-sites.js'
import {fittedTree} from './forest.js'
import {measuredRoots,rootConstraint} from './vegetation-contact.js'
import {treeAxes,treeForm} from './vegetation-packet.js'
import {maskWidth,rootShadows} from './vegetation-root-atlas.js'
import {parkingContact} from './vegetation-parking-kerbs.js'

// Interpolate each footprint just once per worker. A fourfold cache
// matches a roughly two-metre root flare at the finest terrain detail.
const masks=new Map(),size=maskWidth*4,mid=(size-1)*.5
function footprint(form){
  if(!masks.has(form)){
    const [radius,code]=rootShadows[form]
    const samples=Uint8Array.from(atob(code),c=>c.charCodeAt(0))
    const data=new Uint8Array(size*size)
    const step=(maskWidth-1)/(size-1)
    data.fill(255)
    for(let j=1;j<size-1;j++)for(let i=1;i<size-1;i++){
      const x=i*step,y=j*step,col=x|0,row=y|0,ix=row*maskWidth+col
      const dx=x-col,dy=y-row
      const l=samples[ix]*(1-dx)+samples[ix+1]*dx
      const h=samples[ix+maskWidth]*(1-dx)+samples[ix+maskWidth+1]*dx
      data[j*size+i]=255-Math.round(l*(1-dy)+h*dy)
    }
    masks.set(form,{radius,data})
  }
  return masks.get(form)
}

function* fittedRoots(b,mask,n,pad){
  const site=new PlantingSite(b,4)
  for(const t of resolvedTrees(site,4)){
    parkingContact(site,t,mask,n,pad)
    if(!t.mast&&measuredRoots(t)){
      const stem=fittedTree(site,t)
      const edge=rootConstraint(site,stem)
      yield edge?{...stem,rootForm:edge}:stem
    }
  }
}

// The walking patch has an unused alpha channel. Project each stem's sky
// occlusion through its instance transform, including any nonuniform
// scaling and lean, after kerb placement. Ground cuts keep their alpha.
export function rootContact(b,mask,n,pad,trees=fittedRoots(b,mask,n,pad)){
  const step=(b.size+2*pad)/n
  const x0=b.ox-pad+step*.5,z0=b.oz-pad+step*.5
  const clip=t=>Math.max(0,Math.min(n,Math.ceil(t)))
  const axes=new Float32Array(12)
  for(const t of trees){
    if(!measuredRoots(t))continue
    const form=treeForm(t),base=form.startsWith('road-')?form.slice(5):form
    const {radius,data}=footprint(rootShadows[form]?form:rootShadows[base]?base:'broad')
    treeAxes(axes,0,t,base)
    const a=axes[0],c=axes[2],d=axes[8],e=axes[10]
    const det=a*e-c*d
    if(Math.abs(det)<1e-5)continue
    // Ground is 77 mm above the mesh origin. Match the lean at the
    // ground plane used by the integrator, even on a scaled sapling.
    const shift=.077/axes[5]-.058
    const tx=axes[4]*shift,tz=axes[6]*shift
    const u=t.x-x0+tx,v=t.z-z0+tz
    const edge=t.rootForm>=3?(t.rootForm-3)%8192:0
    const bearing=(edge%64)*.09817477,room=Math.floor(edge/64)*.016
    const nx=edge?Math.cos(bearing):0,nz=edge?Math.sin(bearing):0
    const walk=edge&&t.walkEdge?t.walkEdge-3:0
    const side=(walk%64)*.09817477,limit=Math.floor(walk/64)*.016
    const wx=walk?Math.cos(side):0,wz=walk?Math.sin(side):0
    let sx=radius*Math.hypot(a,d),sz=radius*Math.hypot(c,e)
    if(edge){
      // A bent root can leave the original ellipse along its narrow
      // axis. It never gets farther from its trunk, so cover the disk
      // of the longest axis, allowing for the lean at this height.
      const trace=a*a+c*c+d*d+e*e
      const span=Math.sqrt(.5*(trace+Math.sqrt(Math.max(0,trace*trace-4*det*det))))
      sx=sz=radius*span+2*Math.hypot(tx,tz)
    }
    if(u+sx<0||u-sx>=n*step)continue
    const bottom=clip((v-sz)/step),top=clip((v+sz)/step)
    const inv=mid/(radius*det)
    const uu=e*inv,uv=-d*inv,vu=-c*inv,vv=a*inv
    // A horizontal slice through the transformed circle is an interval
    // centred on a line of slope (a*c+d*e)/(c*c+e*e). Clip once per
    // scanline, then step through the cached footprint in local space.
    const skew=edge?0:(a*c+d*e)/(c*c+e*e),radiusX=edge?sx:radius*radius*Math.abs(det)/sz
    const dp=uu*step,dq=vu*step
    for(let j=bottom;j<top;j++){
      const z=step*j-v,x=skew*z,half=radiusX*Math.sqrt(Math.max(0,1-z*z/(sz*sz)))
      const left=clip((u+x-half)/step),right=clip((u+x+half)/step)
      const start=step*left-u
      let p=mid+.5+uu*start+uv*z,q=mid+.5+vu*start+vv*z
      let k=4*(j*n+left)+3
      if(edge){
        // The wood shader squashes the normal distance from 0.64r up to
        // the boundary at r. Invert it here, retaining the unsquashed
        // coordinate along the wall or kerb. Beyond the edge there is
        // no projected root, so the existing ground cut stays intact.
        let dist=(start+tx)*nx+(z+tz)*nz
        const a=uu*nx+uv*nz,c=vu*nx+vv*nz
        let across=(start+tx)*wx+(z+tz)*wz
        const dx=uu*wx+uv*wz,dz=vu*wx+vv*wz,cosine=nx*wx+nz*wz
        for(let i=left;i<right;i++,k+=4,p+=dp,q+=dq,dist+=nx*step,across+=wx*step){
          // Undo a second press along a gate path in reverse order.
          let shift=0
          if(walk){
            if(across>=limit)continue
            const v=Math.max(0,across-.64*limit)
            shift=v*v/(limit-across)
          }
          const d=dist+shift*cosine
          if(d>=room)continue
          const lip=Math.max(0,d-.64*room)
          const push=lip*lip/(room-d)
          const x=p+a*push+dx*shift,y=q+c*push+dz*shift
          if(x<0||x>=size||y<0||y>=size)continue
          const alpha=data[(y|0)*size+(x|0)]
          if(alpha<mask[k])mask[k]=alpha
        }
        continue
      }
      for(let i=left;i<right;i++,k+=4,p+=dp,q+=dq){
        const alpha=data[(q|0)*size+(p|0)]
        if(alpha<mask[k])mask[k]=alpha
      }
    }
  }
}
