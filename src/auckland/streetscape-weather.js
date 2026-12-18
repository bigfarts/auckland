// Slow, directional variation in the binder is stored in red. The shader
// supplies the small-scale aggregate, so the mask only needs the features
// tied to a particular road alignment. Overlapping coats stay above .66.
import {clamp,noise} from './world.js'
import {lanesAcross} from './streetscape-markings.js'

function layer(g,width,alpha){
  g.globalAlpha=alpha
  g.lineWidth=width
  g.stroke()
}

// A manhole repair or narrow trench cut through older chipseal. Keep
// the cut and the irregular overbanding at the edges on the road plane.
function repair(g,a,t,across,seed){
  const n=i=>noise(a.x,a.z,seed+i)
  const w=.392+n(14)*1.124
  const length=.957+n(15)*4.878
  const transverse=n(17)<.146
  g.save()
  g.translate(a.x+a.tx*t+a.tz*across,a.z+a.tz*t-a.tx*across)
  g.transform(a.tx,a.tz,a.tz,-a.tx,0,0)
  g.rotate((n(18)-.5)*.089+(transverse?Math.PI*.5:0))
  g.beginPath()
  for(const sign of [-1,1]){
    const k=5+Math.floor(n(19)*8)
    for(let i=0;i<=k;i++){
      const x=(i/k-.5)*length*sign
      const y=sign*(w*.5+(n(i+32+sign*13)-.5)*.083)
      g.lineTo(x,y)
    }
  }
  g.closePath()
  g.globalAlpha=.393+n(24)*.419
  g.fill()
  layer(g,.043+n(25)*.064,.674)
  g.restore()
}

// Keep every sample relative to the source segment, independent of
// which ground tile or rolling high-resolution mask is being painted.
function joint(s,a){
  const random=n=>noise(s.x,s.z,(a.id%997)+n)
  if(a.w<5.4||random(543)>.463)return
  const inset=1.415+random(38)*.71
  const length=s.len-2*inset
  const offset=(random(244)-.5)*Math.min(a.w-2.34,4.13)
  const steps=Math.ceil(length/.718)
  const points=[]
  for(let i=0;i<=steps;i++){
    const u=inset+length*i/steps
    const across=offset+.049*(random(573+i)-.5)+.072*Math.sin(u*.243)
    points.push(s.x+s.tx*u+s.tz*across,s.z+s.tz*u-s.tx*across)
  }
  return {points,width:.014+.029*random(359),weight:.287+.37*random(641)}
}

function wheelOffsets(item){
  const {count,median,pitch,single}=lanesAcross(item.w,item.lanes,item.flags,item.name,item.id)
  const offsets=[]
  const lean=(noise(item.id,13,74)-.5)*.183
  const add=x=>{
    const track=clamp(pitch*.231,.665,.812)
    for(const side of [-1,1]){
      const u=x+track*side+lean
      if(Math.abs(u)<item.w*.5-.348)offsets.push(u)
    }
  }
  if(single){
    for(let i=0;i<count;i++)add(pitch*(i+.5-count*.5))
  }else{
    for(let i=0;i<Math.max(1,count/2);i++)for(const s of [-1,1])
      add((median+(i+.5)*pitch)*s)
  }
  return offsets
}

function usable(w,a){
  return a.k>=3&&a.k<=8&&a.w>=4&&!(a.flags&6)&&!w.motorways?.ids.has(a.id)
}
function samples(item){
  const points=[]
  const {x,z,p}=item
  for(let i=0;i<p.length;i+=2){
    const u=x+p[i]*.05,v=z+p[i+1]*.05
    const prev=points.at(-1)
    if(prev){
      const dx=u-prev.x,dz=v-prev.z,len=Math.hypot(dx,dz)
      if(len<.036)continue
      prev.tx=dx/len;prev.tz=dz/len
      prev.len=len
    }
    points.push({x:u,z:v,drift:(noise(u,v,732)-.5)*.162})
  }
  if(points.length<2)return []
  for(let i=0;i<points.length;i++){
    const l=points[Math.max(0,i-1)],r=points[Math.min(i,points.length-2)]
    const den=Math.max(1.064,1+l.tx*r.tx+l.tz*r.tz)
    points[i].nx=(l.tz+r.tz)/den
    points[i].nz=-(l.tx+r.tx)/den
  }
  return points
}

// Wheel wear and shoulder dirt have no sharp detail below about 12 cm.
// Rasterise them once at that spacing, independent of the high-resolution
// paint. Do not restroke a complete 1200 m survey sheet on a close-up.
export function weatherLayer(b,items,kerbs){
  const span=b.size+4
  const size=Math.min(576,Math.ceil(span*(b.level?3.7:7.5)))
  const layerMap=new OffscreenCanvas(size,size)
  const g=layerMap.getContext('2d',{alpha:false})
  const ppm=size/span,ox=b.ox-2,oz=b.oz-2
  g.fillStyle='#ff0000'
  g.fillRect(0,0,size,size)
  g.setTransform(ppm,0,0,ppm,-ox*ppm,-oz*ppm)
  g.strokeStyle=g.fillStyle='#ac0000'
  g.lineJoin='round'
  g.lineCap='round'
  const outside=(ax,az,bx,bz,d)=>ax<ox-d&&bx<ox-d||az<oz-d&&bz<oz-d||
    ax>ox+span+d&&bx>ox+span+d||az>oz+span+d&&bz>oz+span+d
  g.beginPath()
  for(const {x,z,rings} of kerbs)for(const ring of rings){
    let ax=x+ring[0]*.02,az=z+ring[1]*.02,connected=false
    for(let i=2;i<ring.length;i+=2){
      const bx=x+ring[i]*.02,bz=z+ring[i+1]*.02
      if(outside(ax,az,bx,bz,1))connected=false
      else{
        if(!connected)g.moveTo(ax,az)
        g.lineTo(bx,bz)
        connected=true
      }
      ax=bx;az=bz
    }
  }
  // The concrete water table covers the first 30 cm of seal. Leave
  // room for the tar overband and a silt fan on the asphalt beyond it.
  layer(g,1.857,.116)
  layer(g,1.261,.184)
  layer(g,.909,.318)
  layer(g,.713,.586)
  const repairs=[],joints=[],local=[]
  const radius=b.size*.5+6.3
  function tracks(a,p){
    for(const offset of wheelOffsets(a)){
      let ax,az,connected=false
      for(const {x,z,nx,nz,drift} of p){
        const bx=x+nx*(offset+drift),bz=z+nz*(offset+drift)
        if(ax==null||outside(ax,az,bx,bz,1))connected=false
        else{
          if(!connected)g.moveTo(ax,az)
          g.lineTo(bx,bz)
          connected=true
        }
        ax=bx;az=bz
      }
    }
  }
  function coat(strength){
    layer(g,1.217,.093*strength)
    layer(g,.786,.126*strength)
    layer(g,.393,.166*strength)
  }
  let arterial=false
  g.beginPath()
  for(const a of items){
    if(!usable(b.region,a))continue
    const p=samples(a)
    if(!p.length)continue
    if(a.k>=6&&a.flags&128&&!(a.flags&80)&&a.speed<=60&&a.lanes<=2)local.push(a,p)
    else{tracks(a,p);arterial=true}
    if(a.flags&64)continue
    for(const s of p){
      if(!(s.len>8.4)||outside(s.x,s.z,s.x+s.tx*s.len,s.z+s.tz*s.len,a.w*.5+4.3))continue
      // Older seal is often laid in parallel passes. The faint cold
      // joint does not run through every intersection or bend.
      const seam=joint(s,a)
      if(seam)joints.push(seam)
      const gap=45.36+noise(a.id,0,172)*78.92
      for(let d=5+noise(s.x,s.z,763)*gap;d<s.len-4;d+=gap){
        const x=s.x+s.tx*d,z=s.z+s.tz*d
        if(Math.abs(x-b.cx)>radius+a.w*.5||Math.abs(z-b.cz)>radius+a.w*.5)continue
        const seed=Math.round(d*11)
        const across=(noise(s.x,s.z,seed)-.5)*(a.w-2.1)
        repairs.push([s,d,across,seed])
      }
    }
  }
  // The 60 cm survey rarely shows two persistent dark tyre bands on
  // low-speed residential seal. Retain a faint polished track there.
  // Stroke each class together so overlapping ways cannot compound it.
  if(arterial)coat(1)
  if(local.length){
    g.beginPath()
    for(let i=0;i<local.length;i+=2)tracks(local[i],local[i+1])
    coat(.22)
  }
  return target=>{
    target.drawImage(layerMap,ox,oz,span,span)
    if(!repairs.length&&!joints.length)return
    target.save()
    target.strokeStyle=target.fillStyle='#ac0000'
    for(const {points,width,weight} of joints){
      target.beginPath()
      target.moveTo(points[0],points[1])
      for(let i=2;i<points.length;i+=2)target.lineTo(points[i],points[i+1])
      layer(target,width*3.6,weight*.19)
      layer(target,width,weight)
    }
    for(const patch of repairs)repair(target,...patch)
    target.restore()
  }
}
