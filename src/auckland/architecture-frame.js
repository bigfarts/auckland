import {buildingAxes} from './architecture-towerlines.js'

// Shared local construction axes for the skyline and the walking meshes.
// Supply points as [along facade, height over site datum, setback].
export function frame(b,key,datum){
  const [x,z,theta]=typeof key==='string'?buildingAxes[key]:key
  const c=Math.cos(theta),s=Math.sin(theta)
  const pt=([u,y,v])=>[x+u*c-v*s,datum+y,z+u*s+v*c]
  const far=b.level===3
  function face(colour,a,p,q,r,mode=18){
    const old=b.mode
    if(far)b.mode=mode===26?23:mode===27?19:mode
    const material=mode===20?'archBeacon':mode===21?'archSign':mode===22?'plaster':mode===24?'brick':mode===25?'metal':
      mode===26?'archScreen':mode===27?'roof':'paint'
    // Project the roof plane onto its own eaves. The tip of a gable or
    // hip must keep the seam spacing of its lower edge on both LODs.
    let uv
    if(mode===27){
      const dx=p[0]-a[0],dy=p[1]-a[1],dz=p[2]-a[2]
      const w=Math.hypot(dx,dy,dz)||.001
      const axis=point=>{
        if(!point)return [0,0]
        const x=point[0]-a[0],y=point[1]-a[1],z=point[2]-a[2]
        const u=(dx*x+dy*y+dz*z)/w
        return [u/.615,Math.sqrt(Math.max(0,x*x+y*y+z*z-u*u))/.615]
      }
      uv=[0,0,w/.615,0,...axis(q),...axis(r)]
    }
    b.face(material,colour,pt(a),pt(p),pt(q),r&&pt(r),uv)
    if(far)b.mode=old
  }
  function glass(colour,form,cols,rows,a,p,q,r,salt=15){
    const A=pt(a),B=pt(p),C=pt(q),D=pt(r)
    if(far)b.panel(colour,Math.min(form,16),cols,rows,A,B,C,D)
    else{
      // Retail rooms are bounded by their true left and right jambs. The
      // upper bits still provide an independent lighting/merchandise key.
      const key=form>=16&&cols<64?cols+64*(Math.abs(Math.floor(salt))%8):salt
      const u=form*512,v=key*128
      b.face('urbanGlass',colour,A,B,C,D,[u,v,u+cols,v,u+cols,v+rows,u,v+rows],[.892,.892,.983,.983])
    }
  }
  function line(a,p,width,col,depth=width){
    b.line(...pt(a),...pt(p),width,depth,col)
  }
  function strip(a,p,w,col,normal,mode=18){
    const dx=p[0]-a[0],dy=p[1]-a[1],dz=p[2]-a[2]
    const [nx,ny,nz]=normal
    const i=dy*nz-dz*ny,j=dz*nx-dx*nz,k=dx*ny-dy*nx
    const scale=w*.5/Math.hypot(i,j,k)
    if(!Number.isFinite(scale))return
    const offset=(v,m)=>[v[0]+i*m,v[1]+j*m,v[2]+k*m]
    face(col,offset(a,-scale),offset(a,scale),offset(p,scale),offset(p,-scale),mode)
  }
  function box(u,y,v,w,h,d,col,top=col,base=false){
    const l=u-w/2,r=u+w/2,a=v-d/2,c=v+d/2,t=y+h
    face(col,[l,y,c],[r,y,c],[r,t,c],[l,t,c])
    face(col,[r,y,a],[l,y,a],[l,t,a],[r,t,a])
    face(col,[l,y,a],[l,y,c],[l,t,c],[l,t,a])
    face(col,[r,y,c],[r,y,a],[r,t,a],[r,t,c])
    face(top,[l,t,c],[r,t,c],[r,t,a],[l,t,a])
    if(base)face(col,[l,y,c],[l,y,a],[r,y,a],[r,y,c])
  }
  function shell(base,top,col,deck=null,side=18){
    const n=base.length
    for(let k=0;k<n;k++){
      const j=(k+1)%n
      face(col,base[k],base[j],top[j],top[k],side)
    }
    if(deck!=null)for(let k=2;k<n;k++)face(deck,top[0],top[k-1],top[k])
  }
  function beacon(a,size=.29){
    const [u,y,v]=a
    const red=0xfb3721,l=u-size,r=u+size
    face(red,[l,y,v],[r,y,v],[r,y+size*1.6,v],[l,y+size*1.6,v],20)
    face(red,[u,y,v-size],[u,y,v+size],[u,y+size*1.6,v+size],[u,y+size*1.6,v-size],20)
  }
  function mast(x,y,z,h,col=0xbec6c7){
    line([x,y,z],[x,y+h*.47,z],.31,col)
    line([x,y+h*.47,z],[x,y+h,z],.17,col)
    beacon([x,y+h,z],.234)
  }
  return {face,glass,line,strip,box,shell,beacon,mast,far,coarse:b.level>=2}
}

// Compact stroke lettering for solid rooftop signs. These keep their
// placement and parallax on long lenses without a high-resolution atlas.
const letters={
  A:'004980 2464',B:'0009698887766505 056584826000',C:'8879190801107081',D:'00096987826000',
  E:'89090080 0464',H:'0009 8089 0484',N:'00098089',O:'107081887919080110',
  Q:'107081887919080110 4380',M:'0009448980',F:'000989 0464',K:'0009 8903 3480',
  P:'00097987867505',S:'891907157483817010',V:'094089',W:'0910447089',Z:'09890080',
  R:'00097987867505 4580',T:'0989 4940',U:'090120608189',L:'090080',
  I:'2969 4940 2060',G:'891907011070818545',Y:'094489 4440'
}
export function word(f,name,at,h,w,colour,axis=[-1,0]){
  const [x,y,z]=at,[dx,dz]=axis
  const width=w/name.length
  const radius=Math.min(h*(name==='ASB'?.113:.083),width*.086)
  for(let j=0;j<name.length;j++){
    const letter=letters[name[j]]
    if(!letter)continue
    for(const path of letter.split(' ')){
      const points=[],vectors=[]
      for(let k=0;k<path.length;k+=2){
        const t=(j+.093+.098*(+path[k]))*width-w*.5
        const d=h*(+path[k+1])/9
        if(k){
          const [u,v]=points.at(-1),length=Math.hypot(t-u,d-v)
          vectors.push([(d-v)/length,(u-t)/length])
        }
        points.push([t,d])
      }
      // Mitre adjoining strokes in the plane of the sign. Equal-width
      // standalone quads leave visible gaps at verticals and diagonals.
      const closed=path.slice(0,2)===path.slice(-2)
      const edge=points.map(([t,d],i)=>{
        const a=vectors[i-1]||(closed?vectors.at(-1):vectors[0])
        const b=vectors[i]||(closed?vectors[0]:vectors.at(-1))
        const m=radius/Math.max(.448,1+a[0]*b[0]+a[1]*b[1])
        const u=(a[0]+b[0])*m,v=(a[1]+b[1])*m
        return [-1,1].map(sign=>[x+dx*(t+u*sign),y+d+v*sign,z+dz*(t+u*sign)])
      })
      for(let i=1;i<edge.length;i++)
        f.face(colour,edge[i-1][0],edge[i-1][1],edge[i][1],edge[i][0],21)
    }
  }
}
