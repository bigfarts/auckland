// The two campaign fountains occupy the blind end bays of the north
// wings. Both replace the whole wall, including in the distant mesh.
// See scripts/auckland/monuments.md for survey and section controls.
import {lionSpout} from './architecture-memorial-relief.js'
import {wings,landings,bowlFoot} from './architecture-memorial-wings.js'
const stone=0xc7c2b6,coping=0xd9d3c3,recess=0xaaa69c,base=0x9f9d94,grey=0x84847f
const datum=77.5

// Clip each corner at 45 degrees. Each tread has a separate nosing
// and reaches back exactly to the riser above it.
function stairs(face){
  let prior
  for(const [i,[r,height]] of landings.entries()){
    const h=height-datum,d=(Math.SQRT2-1)*r
    const low=(landings[i+1]?.[1]??height-.83)-datum
    const ring=[[-r,h,0],[-r,h,d],[-d,h,r],[d,h,r],[r,h,d],[r,h,0]]
    for(let j=0;j<5;j++){
      const a=ring[j],c=ring[j+1]
      face(base,[a[0],low,a[2]],[c[0],low,c[2]],c,a)
      if(prior)face(stone,a,c,[prior[j+1][0],h,prior[j+1][2]],[prior[j][0],h,prior[j][2]])
      else face(stone,[0,h,0],a,c)
    }
    prior=ring
  }
}

// A half profile terminating against its wall, including the inner
// return at the basin lip. Projecting the bowl onto a cylinder would
// leave a spurious solid lid over the pool.
function turned(face,n,z,profile,fill){
  let prev
  for(const [h,r,col] of profile){
    const ring=[]
    for(let i=0;i<=n;i++){
      const a=Math.PI*i/n
      ring.push([-r*Math.cos(a),h,z+r*Math.sin(a)])
      if(!i)continue
      if(prev)face(col,prev[i-1],prev[i],ring[i],ring[i-1])
      if(fill&&h===profile.at(-1)[0]){
        const a=ring[i-1],c=ring[i]
        face(fill,[0,h,z],a,c,null,'cityRill',[r,0,r+a[0],-a[2],r+c[0],-c[2]])
      }
    }
    prev=ring
  }
}
function letters(b,p){
  const west=p===wings[0]
  const names=west?['ROMANI','BIR EL ABD','EL ARISH','MAGDHABA','RAFA','GAZA','BEERSHEBA',
    'AYUN KARA','KHURBET HADRAH','JERUSALEM','JERICHO','AMMAN','JORDAN VALLEY']:
    ['THE LANDING','25TH DAY OF APRIL 1915','SHRAPNEL GULLY','WALKER’S RIDGE','QUINN’S POST',
    'RUSSELL’S TOP','KRITHIA','SARI BAIR','POPE’S','LONE PINE','CHUNUK BAIR','APEX','KAIAJIK AGHALA','HILL 971']
  const row=(text,y,w,h)=>b.label(text,0,y,-.247,w,h,0x70685b,coping,'incised')
  row(p.title,6.52,1.807,.284)
  row(west?'1916   1918':'1915',6.198,west?.864:.38,.138)
  names.forEach((s,k)=>{
    const small=!west&&k===1
    row(s,5.763-3.232*k/(names.length-1),s.length*(small?.086:.143),small?.122:.181)
  })
}

function relief(b,p,face,box){
  // Urn, plinth, and the framed oculus over each inscription.
  box(-1.52,1.52,7.082,8.077,-.169,-.32,recess)
  box(-1.52,1.52,8.077,8.236,.077,-.35,coping)
  box(-.51,.51,8.236,8.531,.046,-.34,stone)
  turned(face,b.level?8:16,-.333,[
    [8.53,.411],[8.696,.332,coping],[8.813,.22,stone],[9.019,.28,recess],
    [9.418,.484,stone],[9.978,.543,recess],[10.077,.393,coping],
    [10.409,.362,stone],[10.454,.432,coping],[10.546,.42,stone],[10.58,.104,base]])
  if(b.level>1)return
  b.at(p.x,datum,p.z,p.yaw,()=>{
    const circle=(x,y,z,r,d,c)=>b.pipe([x,y,z],[x,y,z+d],r,c,'plaster',r*.942,b.level?8:14)
    circle(0,7.574,-.178,.281,.145,coping)
    circle(0,7.574,-.04,.207,.012,0x514f45)
    for(const s of [-1,1]){
      circle(s*.724,7.574,-.171,.143,.077,stone)
      circle(s*.724,7.574,-.098,.067,.028,base)
      b.box(s*1.247,7.57,-.114,.235,.907,.15,stone)
      b.box(s*1.247,7.924,-.053,.281,.111,.15,coping)
      b.box(s*.52,10.224,-.14,.078,.743,.097,stone)
      b.box(s*.421,10.555,-.14,.257,.111,.109,coping)
    }
    b.box(0,1.608,-.173,.708,.817,.206,0xafa99b,'ashlar')
    lionSpout(b)
    letters(b,p)
    for(const sign of [-1,1]){
      b.box(.991*sign,7.574,-.146,.03,.526,.082,base)
      for(const y of [7.293,7.851])b.box(.502*sign,y,-.149,.987,.031,.089,base)
      for(const y of [8.029,8.216])b.box(.707*sign,y,-.047,1.41,.044,.297,base)
    }
    for(const y of [9.468,9.932,10.069]){
      const r=y>10?.422:.534
      b.pipe([0,y,-.33],[0,y+.066,-.33],r,base,'ashlar',r+.004,14,false)
    }
    if(b.level)return
    for(let j=0;j<10;j++){
      const a=Math.PI*(j+.5)/10
      b.pipe([.307*Math.cos(a),9.062,-.334+.307*Math.sin(a)],
        [.485*Math.cos(a),9.411,-.334+.485*Math.sin(a)],.038,coping,'plaster',.073,5,false)
    }
  })
}

export function memorialWing(b,e){
  const p=wings.find(q=>Math.abs(q.cx-e.cx)<.04&&Math.abs(q.cz-e.cz)<.04&&Math.abs(q.w-e.w)<.04)
  if(!p)return false
  const point=([u,h,v])=>[p.x+p.c*u+p.s*v,datum+h,p.z-p.s*u+p.c*v]
  const face=(col,a,c,d,f,id='ashlar',uv,ao)=>b.face(id,col,point(a),point(c),point(d),f&&point(f),uv,ao)
  const box=(l,r,y,h,z,v,col)=>{
    const a=[l,y,z],c=[r,y,z],d=[r,h,z],f=[l,h,z],g=[l,y,v],j=[r,y,v],k=[r,h,v],m=[l,h,v]
    face(col,a,c,d,f,'ashlar',null,h-y>1?[.742,.742,.926,.926]:[.818,.818,1,1])
    face(col,c,j,k,d)
    face(col,g,a,f,m)
    face(col,f,d,k,m)
    face(col,g,j,c,a)
    if(h>15)face(col,j,g,m,k)
  }
  const {l,r}=p
  box(l,r,-1.23,16.63,-.352,-.64,recess)
  for(const s of [-1,1]){
    const bay=(a,c,y,h,z,col)=>box(...(s<0?[-c,-a]:[a,c]),y,h,z,-.362,col)
    bay(1.528,3.018,-.38,12.081,.073,stone)
    bay(3.018,4.164,-.38,12.081,-.278,recess)
    bay(4.164,s===1?r:-l,-.38,12.081,.023,stone)
    if(b.level>1)continue
    bay(1.474,3.072,11.562,11.983,.137,stone)
    bay(1.431,3.117,11.983,12.103,.257,coping)
    for(const y of [2.004,7.04,8.076])bay(3.018,4.164,y,y+.123,-.163,stone)
    bay(3.114,4.068,7.256,7.878,-.234,stone)
  }
  box(l,r,-.866,1.073,.238,-.368,base)
  box(l,r,.389,.839,.287,.179,stone)
  box(-1.528,1.528,1.073,7.082,-.261,-.355,stone)
  box(-1.528,1.528,1.999,2.133,-.139,-.29,coping)
  box(-1.528,1.528,7.018,7.112,-.094,-.29,coping)
  box(l,r,12.081,14.917,.041,-.38,stone)
  box(l,r,14.917,16.63,-.092,-.38,stone)
  box(l,r,12.081,12.273,.347,-.012,coping)
  box(l,r,14.597,14.918,.909,-.343,coping)
  box(l,r,16.398,16.63,.319,-.263,coping)
  if(b.level<2){
    // Mortar shadows cross the flat masonry in courses, stopping at
    // each change of depth. The outer joints are staggered in bond.
    const joint=(a,c,h,y,v)=>face(0xa19b8e,[a,h,v],[c,h,v],[c,y,v],[a,y,v])
    for(let j=0;j<17;j++){
      const y=1.252+.606*j
      for(const sign of [-1,1]){
        const [a,c]=sign<0?[l,-4.164]:[4.164,r]
        joint(a,c,y,y+.008,.026)
        const dx=sign<0?-3.018:1.528
        if(j%2===0)joint(dx,dx+1.49,y,y+.007,.076)
        for(let t=a+(j%2?.788:1.576);t<c-.031;t+=1.576)
          joint(t,t+.008,y,y+.606,.026)
      }
    }
    box(l,r,14.324,14.597,.547,.018,stone)
    box(l,r,14.227,14.331,.214,.019,coping)
    box(l,r,14.878,14.966,.953,-.169,stone)
    box(l,r,16.264,16.399,.123,-.161,stone)
    box(l,r,1.073,1.199,.133,-.366,stone)
    for(let i=0;i<33;i++){
      const x=l+(r-l)*(i+.5)/33
      box(x-.096,x+.096,14.101,14.26,.411,.019,coping)
    }
  }
  if(b.level<3)relief(b,p,face,box)
  stairs(face)
  turned(face,[28,16,10,6][b.level],0,[
    [-.04,bowlFoot],[.179,bowlFoot,base],[.247,2.109,coping],[.392,2.043,base],
    [.397,2.064,stone],[.786,2.064,stone],[.827,2.023,coping],[.827,1.637,coping],
    [.558,1.625,grey]],0x5c655f)
  return true
}
