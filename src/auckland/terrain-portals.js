// SH18 emerges obliquely under the SH1 connector. The LiDAR face runs
// about 1.10 m along the bore for each transverse metre. Use the actual
// upper road edge for the rear bearing and keep the already-lit bore,
// running surface, bank and traffic axis in their original frames.
const northExit=966648934
const stone=0xb8b5a9,light=0xc9c7be,base=0xa8a699,shadow=0x77746a
const slope=1.096
const reach=d=>Math.max(.042,.054+slope*(d+4.602))
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)

// A second cut lies just outside the western wall. The terrain return
// there belongs to the bore. Extrapolate the intact bank 13 m out,
// falling from 51.8 m to 45.4 m, up to the actual structural wing.
export function northernBank(x,z,h){
  const dx=x+2054.5,dz=z+11938.33
  const u=.9744*dz-.2248*dx,d=-.9744*dx-.2248*dz
  const w=ease((d-4.708)/.782)*ease((15-d)/3)*ease((u+13)/3.18)*ease((14-u)/5.2)
  if(!w)return h
  const shoulder=47.67-.344*u+1.244*ease((13.34-d)/8.2)
  return h+w*Math.max(0,Math.min(52.068,shoulder)-h)
}

export function overpassMouth(b,seg){
  if(seg.route.id!==northExit||seg.i!==1)return false
  const {a:p}=seg,fw=b.region.motorways,road=fw.routes.get(617017714)
  if(!road||road.count!==22)return false
  const top=[]
  for(let i=19;i>=10;i--){
    const q=fw.station(road.first+i),dx=q.x+q.nx*q.left-p.x,dz=q.z+q.nz*q.left-p.z
    top.push({u:dz*p.nx-dx*p.nz,d:dx*p.nx+dz*p.nz,y:q.y+q.bank*q.left+.016})
  }
  const vertex=(u,d,y)=>[p.x-p.nz*u+p.nx*d,y,p.z+p.nx*u+p.nz*d]
  const section=d=>{
    const i=top.findIndex(a=>a.d>d)
    const a=top[i-1],c=top[i]
    const t=(d-a.d)/(c.d-a.d)
    const start=a.u+t*(c.u-a.u),end=reach(d)
    // The adjacent grass plane is 132 mm above the raw earth sample.
    const crown=a.y+t*(c.y-a.y)+.184
    const soffit=p.y+.052+5.58+d*p.bank+end*.041
    return {
      back:vertex(start-.035,d,crown),front:vertex(end,d,crown-.057),
      slab:vertex(end,d,soffit),inner:vertex(-.026,d,soffit-end*.041),
      lip:vertex(end+.106,d,crown-.071),drip:vertex(end+.063,d,soffit+.132),
      toe:vertex(end,d,p.y-.331),rear:vertex(start-.035,d,p.y-.876)
    }
  }
  const limits=[-5.973,-4.602,-2.708,-.834,1.047,2.926,4.732,5.485]
  let a=section(limits[0])
  const shade=[.483,.483,.926,.926]
  for(const d of limits.slice(1)){
    const c=section(d)
    b.face('pierFace',stone,a.slab,c.slab,c.front,a.front,null,shade)
    b.face('aggregate',0xb0aca0,a.back,a.front,c.front,c.back)
    b.face('pierFace',0x8e8a82,a.inner,c.inner,c.slab,a.slab)
    b.line(...a.lip,...c.lip,.217,.349,light,'pierFace')
    b.line(...a.drip,...c.drip,.216,.258,base,'pierFace')
    if(!b.level)b.line(...a.lip,...a.drip,.022,.035,shadow,'metal')
    a=c
  }
  for(const d of [limits[0],limits.at(-1)]){
    const f=section(d)
    b.face('pierFace',base,f.toe,f.rear,f.back,f.front,null,shade)
    b.line(...f.back,...f.lip,.177,.312,stone,'pierFace')
  }
  const west=section(limits[0]),foot=section(limits[1])
  b.face('pierFace',stone,west.toe,foot.toe,foot.slab,west.slab,null,shade)
  return true
}

// The east wall falls away over the first forty metres. Its inner face
// is just inside the alpha-cut edge, behind the median barrier. Bank
// triangles outside the cut cannot overlap the face as they descend.
export function overpassWing(b,seg,side,at){
  if(seg.route.id!==northExit)return false
  const {a,b:c}=seg
  const east=side>0
  if(a.len>(east?44:24))return false
  const row=p=>{
    const d=east?p.left:-p.right
    const high=east?52.898-.164*Math.max(0,p.len-10.494):52.228-.346*p.len
    const h=Math.max(.478,high-at(p,d)[1])
    const pt=(r,y)=>at(p,d+side*r,y)
    return {h,low:pt(-.116,-.446),face:pt(-.116,h),back:pt(.513,h),foot:pt(.513,-.698),
      lip:pt(-.183,h-.093),wedge:pt(-.161,.164)}
  }
  const l=row(a),r=row(c)
  const shade=[.414,.414,.955,.955]
  b.face('pierFace',stone,l.low,r.low,r.face,l.face,null,shade)
  b.face('pierFace',light,l.face,r.face,r.back,l.back)
  b.face('pierFace',base,l.foot,r.foot,r.back,l.back,null,shade)
  b.line(...l.lip,...r.lip,.224,.243,light,'pierFace')
  if(!b.level&&l.h>1.23){
    b.line(...l.lip,...l.wedge,.039,.036,shadow,'metal')
    b.line(...l.wedge,...r.wedge,.224,.138,0x969387,'pierFace')
  }
  if(seg.i===1){
    b.face('pierFace',stone,l.low,l.foot,l.back,l.face)
    b.line(...l.wedge,...l.lip,.321,.469,light,'pierFace')
    const foot=(p,y)=>at(p,(east?p.left:-p.right)-.29*side,y)
    b.line(...foot(a,.377),...foot(c,.384),.808,.351,stone,'pierFace')
    b.line(...foot(a,.786),...foot(c,.792),.089,.376,light,'pierFace')
  }
  return true
}
