import {PlantingSite,resolvedTrees} from './vegetation-sites.js'
import {fittedTree} from './forest.js'
import {measuredRoots} from './vegetation-contact.js'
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
    if(!t.mast&&measuredRoots(t))yield fittedTree(site,t)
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
    const sx=radius*Math.hypot(a,d),sz=radius*Math.hypot(c,e)
    // Ground is 77 mm above the mesh origin. Match the lean at the
    // ground plane used by the integrator, even on a scaled sapling.
    const shift=.077/axes[5]-.058
    const u=t.x-x0+axes[4]*shift,v=t.z-z0+axes[6]*shift
    if(u+sx<0||u-sx>=n*step)continue
    const bottom=clip((v-sz)/step),top=clip((v+sz)/step)
    const inv=mid/(radius*det)
    const uu=e*inv,uv=-d*inv,vu=-c*inv,vv=a*inv
    // A horizontal slice through the transformed circle is an interval
    // centred on a line of slope (a*c+d*e)/(c*c+e*e). Clip once per
    // scanline, then step through the cached footprint in local space.
    const skew=(a*c+d*e)/(c*c+e*e),radiusX=radius*radius*Math.abs(det)/sz
    const dp=uu*step,dq=vu*step
    for(let j=bottom;j<top;j++){
      const z=step*j-v,x=skew*z,half=radiusX*Math.sqrt(Math.max(0,1-z*z/(sz*sz)))
      const left=clip((u+x-half)/step),right=clip((u+x+half)/step)
      const start=step*left-u
      let p=mid+.5+uu*start+uv*z,q=mid+.5+vu*start+vv*z
      let k=4*(j*n+left)+3
      for(let i=left;i<right;i++,k+=4,p+=dp,q+=dq){
        const alpha=data[(q|0)*size+(p|0)]
        if(alpha<mask[k])mask[k]=alpha
      }
    }
  }
}
