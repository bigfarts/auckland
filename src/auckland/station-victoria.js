import {portal,kerb,rampPoint} from './station-victoria-grade.js'
import {entranceSign,beacon} from './station-entrance-details.js'

const steel=0x697176,pale=0xb5b1ad,rail=0xb3babc,dark=0x343a42
const glass=0x87a9af
const stone=[0x939697,0xb2b4b4,0x999da0,0x82888c,0x686f76,0xa3a5a7,0x747d82]

function rampPaving(b){
  const length=portal.z-kerb.z,cols=b.level?1:10,rows=b.level?1:74
  const at=(x,y,t,k=0)=>[x.x+(y.x-x.x)*t,x.y+k,x.z]
  const l=rampPoint(-1,1),r=rampPoint(1,1)
  b.face('pierFace',steel,at(l,r,1,-.29),at(l,r,0,-.29),at(l,r,0),at(l,r,1))
  for(let i=0;i<rows;i++){
    const a=i/rows,c=(i+1)/rows
    const p=rampPoint(-1,a),q=rampPoint(-1,c)
    const u=rampPoint(1,a),v=rampPoint(1,c)
    if(!b.level)b.face('pierFace',dark,at(p,u,0,-.005),at(p,u,1,-.005),at(q,v,1,-.005),at(q,v,0,-.005))
    const stagger=(i&1)*.5
    for(let j=0;j<cols+stagger;j++){
      const seed=Math.imul(i*(cols+1)+j,0x783c6a95)>>>16
      const shade=b.level?0x909598:stone[(seed^(seed>>5))%stone.length]
      const gap=b.level?0:.00019
      const l=Math.max(0,(j-stagger)/cols)+gap,r=Math.min(1,(j+1-stagger)/cols)-gap
      b.face('pierFace',shade,at(p,u,l),at(p,u,r),at(q,v,r),at(q,v,l),
        [l*3.14,a*length*.5,r*3.14,a*length*.5,r*3.14,c*length*.5,l*3.14,c*length*.5])
    }
  }
}

// The high footpath is above the sloping lower walk. Carry its glass
// along the top of the stone, with the low rail following the ramp.
function returnWall(b,side){
  const p=rampPoint(side,0),q=rampPoint(side,1)
  const start=t=>[p.x-side*t,p.y,p.z],end=t=>[q.x-side*t,q.y,q.z]
  const n=b.level?10:24
  for(let i=0;i<n;i++){
    const a=rampPoint(side,i/n),c=rampPoint(side,(i+1)/n)
    const pos=(p,h,d=0)=>[p.x-d*side,h,p.z]
    const high=p=>p.high+.181
    const wall=(p,k)=>Math.min(high(p),p.y-.306+k*.493)
    const band=(k,col)=>{
      const d=k<0?.064:.075
      const lo=p=>k<0?p.y-.31:wall(p,k),hi=p=>k<0?high(p):wall(p,k+1)
      const inset=k<0?0:.0027
      const u=k<0?a:rampPoint(side,(i+inset)/n),v=k<0?c:rampPoint(side,(i+1-inset)/n)
      const [l,r]=side<0?[u,v]:[v,u]
      // A course ends in a triangle where it meets the sloping cap.
      // Repeating its last point in a quad gives the panel a zero normal.
      const top=p=>hi(p)-(k<0?0:.004)
      const left=top(l)>lo(l),right=top(r)>lo(r)
      if(!left&&!right)return
      const end=right?r:l
      b.face('pierFace',col,pos(l,lo(l),d),pos(r,lo(r),d),
        pos(end,top(end),d),left&&right?pos(l,top(l),d):null,null,[.84,.84,.98,.98])
    }
    band(-1,b.level?pale:dark)
    if(!b.level)for(let k=0;k<11;k++)band(k,(i+3*k)%5?0xaaa8a4:0xb8b5b1)
    b.line(...pos(a,high(a)),...pos(c,high(c)),.065,.32,steel,'metal')
    b.face('screenGlass',glass,pos(a,high(a)),pos(c,high(c)),pos(c,high(c)+1.14),pos(a,high(a)+1.14))
    b.box(a.x,a.high+.683,a.z,.042,1.26,.047,steel,'metal')
    b.box(a.x-side*.139,a.y+.44,a.z,.063,.879,.068,steel,'metal')
    if(!b.level)b.box(a.x-side*.139,a.y+.081,a.z,.118,.162,.121,steel,'metal')
  }
  b.box(q.x,q.high+.69,q.z,.047,1.27,.057,steel,'metal')
  b.box(q.x-side*.139,q.y+.44,q.z,.063,.879,.068,steel,'metal')
  b.line(p.x,p.high+1.325,p.z,q.x,q.high+1.325,q.z,.06,.061,steel,'metal')
  const a=start(.144),c=end(.144)
  b.pipe([a[0],a[1]+.892,a[2]],[c[0],c[1]+.892,c[2]],.031,rail,'metal',.031,b.level?5:9)
  const length=Math.hypot(q.x-p.x,q.z-p.z)
  b.hit((p.x+q.x)*.5,(p.z+q.z)*.5,.181,length,Math.atan2(p.x-q.x,p.z-q.z))
}

export function victoriaEntrance(b,s){
  rampPaving(b)
  for(const side of [-1,1])returnWall(b,side)
  const {x,y,z,half,high}=portal
  b.at(x,y,z,Math.PI,()=>{
    const crown=high-y,w=half*2
    b.box(0,crown-.457,0,w+.31,1.377,.447,pale,'pierFace')
    b.box(0,3.383,0,w+.227,.188,.594,dark,'metal')
    for(const side of [-1,1]){
      const opening=2.206+side*(x-portal.axis)
      const depth=side>0?1.233:.597
      b.box(side*(half+opening)*.5,1.571,depth*.5-.203,half-opening+.096,3.727,depth,pale,'pierFace')
      b.box(side*opening,1.681,depth-.181,.122,3.392,.169,dark,'metal')
    }
    b.box(x-portal.axis,3.29,.215,4.42,.029,.155,0xffe8c2,'stationLight')
    entranceSign(b,s.title,0,3.938,.293,0,4.612)
    const lip=t=>rampPoint(-t,0).high+1.325-y
    b.face('screenGlass',glass,[-half,crown,0],[half,crown,0],[half,lip(1),0],[-half,lip(-1),0])
    b.line(-half,lip(-1),0,half,lip(1),0,.06,.061,steel,'metal')
    for(let i=1;i<5;i++){
      const t=i*.4-1,h=lip(t)-crown
      b.box(t*half,crown+h*.5,0,.047,h,.054,steel,'metal')
    }
    b.hit(0,0,w,.256)
  })
  beacon(b,x+half+.372,high+.11,z+.829,Math.PI)
  b.hit(x+half+.372,z+.829,.678,.517)
}
