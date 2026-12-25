// The photo-aligned approach belongs to the registered building, including
// the shallow paved margin, staggered treads and measured low garden beds.
import {ridgePoint,ridgeSite} from './architecture-ridge-plan.js'
import {groundAt} from './streetscape-height.js'

function nearby(b,pad){
  const r=b.size*.5+pad
  if(Math.abs(b.cx+1964)>r+23||Math.abs(b.cz-1176)>r+18)return
  return b.region?.at?.(-1964,1176)
}

function* registered(sheet){
  if(sheet?.i!==-2||sheet.j!==0)return
  for(const r of sheet.b){
    const s=ridgeSite(r)
    if(s)yield s
  }
}

const way=[[3.93,.29],[5.49,.29],[5.49,-.73],[6.481,-2.94],[3.267,-2.94],[3.928,-.73]]
const lane=[[-1.31,-.45],[13.58,-5.67],[13.6,-8.26],[-1.27,-2.92]]
const rear=[[1.65,16.56],[10.201,16.56],[10.201,18.83],[1.65,18.83]]
const returnWay=[[7.96,10.71],[9.274,10.71],[9.274,16.56],[7.96,16.56]]
const gate=[[-2.58,.539],[-.49,.539]]
export function ridgePaving(g,b,far=false){
  const sheet=far?b:nearby(b,2)
  if(!sheet)return
  for(const s of registered(sheet)){
    const {left:l,right:r,front:v,edge:e}=s
    const platform=[[l,e-.08],[r,e-.08],[r,v+.14],[l,v+.14]]
    const places=s.timber?[lane,way,platform]:[returnWay,rear,platform]
    for(const path of places){
      g.beginPath()
      for(let k=0;k<path.length;k++){
        const [x,z]=ridgePoint(s,...path[k])
        const X=far?x-sheet.x:x,Z=far?z-sheet.z:z
        if(k)g.lineTo(X,Z)
        else g.moveTo(X,Z)
      }
      g.closePath()
      g.fillStyle=far?'#d70000':path===lane?'#00edff':'#00edbf'
      g.fill()
    }
  }
}

// The walkway shares the 132 mm footpath lift of the active terrain.
// Brick fan to the stair. Match vertices to the active terrain triangles.
// Course UVs stay in site metres even if the streaming density changes.
function walk(g,l,r,a,c,nextLeft=l,nextRight=r){
  const {s,b,face}=g,delta=b.level?.88:.49
  const nx=Math.ceil(Math.max(r-l,nextRight-nextLeft)/delta)
  const nz=Math.ceil(Math.abs(c-a)/delta)
  const at=(x,z)=>{
    const f=z/nz,u=l+f*(nextLeft-l),v=r+f*(nextRight-r)
    const t=u+(v-u)*x/nx,p=a+f*(c-a)
    return [t,groundAt(b,...ridgePoint(s,t,p))+.162,p]
  }
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const corners=[at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)]
    face(0xbed4d9,...corners,'brick',corners.flatMap(([x,,z])=>[x/.993,z/1.38]))
  }
}

function fence(g,from,to){
  const {s,face,b,line,mid}=g
  const [p,q]=from,du=to[0]-p,dv=to[1]-q,w=Math.hypot(du,dv)
  const point=(d,y)=>{
    const x=p+du*d/w,v=q+dv*d/w
    return [x,groundAt(b,...ridgePoint(s,x,v))+.122+y,v]
  }
  const [x,z]=ridgePoint(s,p+du*.5,q+dv*.5)
  const angle=Math.atan2(s.c*dv-s.d*du,s.c*du+s.d*dv)
  if(b.hit)b.hit(x,z,w,.07,angle)
  const count=Math.round(w/.142),white=0xe6e7e0
  for(let j=0;j<Math.ceil(w/2);j++){
    const l=j*2,r=Math.min(w,l+2)
    for(const y of [.164,.663])line(point(l,y),point(r,y),.06,white,.055)
    if(!mid)line(point(l,.45),point(r,.45),.661,0xd7d6cd,.05)
  }
  if(!mid)return
  for(let k=0;k<count;k++){
    const a=(k+.5)*w/count-.047,c=a+.094
    const A=point(a,.731),B=point(c,.731),top=point((a+c)*.5,.843)
    const L=point(a,.046),R=point(c,.046)
    const front=([u,y,v])=>[u+dv*.032/w,y,v-du*.032/w]
    const U=front(L),V=front(R),C=front(A),D=front(B),T=front(top)
    // Close both sides. Seen from the footpath the side fence presents
    // its opposite face to the short return at the front of the house.
    face(white,A,B,R,L)
    face(white,top,B,A)
    face(white,U,V,D,C)
    face(white,C,D,T)
    if(g.fine){
      face(0xd2cfc1,L,U,C,A)
      face(0xd2cfc1,V,R,B,D)
      face(white,A,C,T,top)
      face(white,D,B,top,T)
    }
  }
}

export function ridgeGrounds(g){
  const {s,b,far}=g
  if(far||!b.region?.terrain)return
  if(s.timber){
    walk(g,3.235,6.505,-2.95,-.725,3.883,5.526)
    walk(g,3.883,5.526,-.725,.245)
  }else{
    walk(g,7.898,9.31,10.68,16.55)
    walk(g,1.62,10.238,16.55,18.87)
    fence(g,...gate)
    fence(g,gate[0],[-2.58,16.12])
  }
}

export function ridgeBeds(b,pot){
  const sheet=nearby(b,1.5)
  if(!sheet)return
  for(const s of registered(sheet)){
    if(!s.timber)continue
    const neutral=[.92,.989,.891],gold=[1.216,1.033,.762],deep=[.794,.842,.815]
    const plant=(u,v,form,h,r,hue=neutral)=>{
      const p=ridgePoint(s,u,v)
      if(b.covers(...p))pot(b,p,groundAt(b,...p),form,h,r,hue,s.axis[2]+u*2.78)
    }
    // The higher left bed is present below the tree canopy in both the
    // spring photos and the 2024 data. Species are inferred.
    plant(2.842,-.976,'shrub',1.541,.918)
    plant(2.232,-.557,'hebe',1.184,.768,gold)
    plant(1.708,-.474,'shrub',.957,.603,deep)
    plant(7.631,-.698,'hebe',1.293,.793)
    plant(6.965,-1.081,'shrub',1.106,.786,deep)
    for(const [j,x]of [1.69,2.63,3.34,6.052,6.857,7.84].entries()){
      const v=j<3?-1.873:-1.78-.194*(j-3)
      plant(x,v,'hebe',.581+.156*Math.cos(j),.452,j%2?neutral:deep)
      plant(x-.173,v+.227,'astelia',.529,.374,gold)
      if(!b.level)plant(x+.03,v-.25,'flowers',.327,.302)
    }
  }
}
