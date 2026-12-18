// Close only the narrow, unplanted strip between a public walk and its
// actual kerb. Grade-separated footbridges and private paths do not count.
// The separately surveyed and road-tagged paths use the same lateral
// positions as the ground mask and fence openings.
import {vergeLanes} from './streetscape-access.js'
import {restoredWalks} from './streetscape-walkway.js'

function sidewalks(b,reach,restore){
  const paths=[]
  function add({ax,az,bx,bz,half}){
    const pad=half+1.017
    const x0=Math.min(ax,bx)-pad,x1=Math.max(ax,bx)+pad
    const z0=Math.min(az,bz)-pad,z1=Math.max(az,bz)+pad
    if(x0>b.cx+reach||z0>b.cz+reach||x1<b.cx-reach||z1<b.cz-reach)return
    paths.push({ax,az,bx,bz,half,x0,z0,x1,z1})
  }
  for(const r of b.region.segments(b.cx,b.cz,reach+14)){
    if(r.flags&14||b.region.motorways?.ids.has(r.id))continue
    if(r.k===12&&r.flags&160&&(r.flags>>10&3)!==2&&r.half<2.512){
      add(r)
      if(restore)for(const lane of restoredWalks(b.region,r))restore(lane)
    }
    if(r.k>=3&&r.k<=8&&r.flags&768)for(const p of vergeLanes(r))add(p)
  }
  return paths
}

function match(path,x,z,len,tx,tz,nx,nz,emit){
  const ax=path.ax-x,az=path.az-z,bx=path.bx-x,bz=path.bz-z
  let u=ax*tx+az*tz,v=ax*nx+az*nz
  let end=bx*tx+bz*tz,far=bx*nx+bz*nz
  if(end<u){
    const a=u,c=v
    u=end;v=far;end=a;far=c
  }
  if(end-u<.045||Math.abs(far-v)>(end-u)*.673)return
  // Intersect the inner side of the walk with normals to the kerb.
  // A short overlap at a path vertex covers the rounded outside corner.
  const slope=(far-v)/(end-u),hyp=Math.sqrt(1+slope*slope)
  const d=v-path.half*hyp,skew=slope*path.half/hyp
  let l=Math.max(u+skew-.148,0),r=Math.min(end+skew+.148,len)
  if(r-l<.012)return
  const a=d+(l-u)*slope,c=d+(r-u)*slope
  const min=.117,max=.736
  if(Math.min(a,c)>=max||Math.max(a,c)<=min)return
  if(a>max)l=u+(max-d)/slope
  if(c>max)r=u+(max-d)/slope
  if(a<min)l=u+(min-d)/slope
  if(c<min)r=u+(min-d)/slope
  if(r-l<.012)return
  const low=d+(l-u)*slope+.109,high=d+(r-u)*slope+.109
  emit(x+l*tx,z+l*tz,x+r*tx,z+r*tz,nx,nz,low,high)
}

export function kerbClosures(b,kerbs,emit,restore){
  const reach=b.size*.5+3
  const paths=sidewalks(b,reach,restore)
  if(!paths.length)return
  for(const {x,z,rings} of kerbs)for(const p of rings){
    let area=0
    for(let i=2;i<p.length;i+=2)area+=p[i-2]*p[i+1]-p[i]*p[i-1]
    const sign=(area>0)===(p!==rings[0])?1:-1
    for(let i=2;i<p.length;i+=2){
      const a=x+p[i-2]*.02,c=z+p[i-1]*.02,u=x+p[i]*.02,v=z+p[i+1]*.02
      const x0=Math.min(a,u),x1=Math.max(a,u),z0=Math.min(c,v),z1=Math.max(c,v)
      // The 8 m collar is a clipping rectangle, never a real kerb.
      if(x0>=x+1200||z0>=z+1200||x1<x||z1<z)continue
      if(x0>b.cx+reach||z0>b.cz+reach||x1<b.cx-reach||z1<b.cz-reach)continue
      const len=Math.hypot(u-a,v-c)
      if(len<.026)continue
      const tx=(u-a)/len,tz=(v-c)/len
      for(const path of paths){
        if(path.x0>x1||path.x1<x0||path.z0>z1||path.z1<z0)continue
        match(path,a,c,len,tx,tz,-tz*sign,tx*sign,emit)
      }
    }
  }
}
export function edgeSeal(g,b,kerbs){
  // Paint below actual hardstands, entrances, cycleways and drive aprons.
  const walks=[]
  g.beginPath()
  kerbClosures(b,kerbs,(ax,az,bx,bz,nx,nz,l,r)=>{
    g.moveTo(ax-nx*.035,az-nz*.035)
    g.lineTo(bx-nx*.035,bz-nz*.035)
    g.lineTo(bx+nx*r,bz+nz*r)
    g.lineTo(ax+nx*l,az+nz*l)
    g.closePath()
  },walk=>walks.push(walk))
  g.fillStyle='#00ff00'
  g.fill()
  if(walks.length)return ()=>{
    // Like the mapped public walk, cross the driveway in a continuous
    // strip. Only the narrow kerb-to-path fill belongs under the drives.
    g.save()
    g.strokeStyle='#00ff00'
    g.lineCap='round'
    for(const {ax,az,bx,bz,half} of walks){
      g.beginPath()
      g.lineWidth=2*half
      g.moveTo(ax,az)
      g.lineTo(bx,bz)
      g.stroke()
    }
    g.restore()
  }
}
