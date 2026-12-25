// 221 Abbotts Way. The source checks, levels and limits of the room
// evidence are in scripts/auckland/village-wings.md.
import * as T from '../../vendor/three/three.module.js'
import {surfaceFacets,drawSurveyRoof} from './architecture-roof-survey.js'
import {wallSpans} from './architecture-survey-shell.js'
import {facade} from './architecture-survey-wall.js'
import {wallSeat} from './architecture-foundation.js'
import {elevationUV} from './architecture-elevation.js'
import {edges,corners} from './roofs.js'

const cream=0xe4dcc9,stone=0xc2b9a7,rim=0xa89a89,sash=0x393734,rail=0x383739
const pan={roof:0x84665a,cover:'tile'},liner={roof:0x47474b},sheet={roof:0xb6a88f}

function glazing(w,l,r,bottom,top,columns,rows,body,offset=0,form=6){
  const a=w.pos(l,bottom,offset),b=w.pos(r,bottom,offset)
  const c=w.pos(r,top,offset),d=w.pos(l,top,offset)
  if(w.far)w.b.panel(body,form,columns,rows,a,b,c,d)
  else{
    const code=(w.p.salt+Math.round((l+r)*17))&255
    w.b.face('urbanGlass',body,a,b,c,d,elevationUV(form,code,rows,columns),[.7,.7,.98,.98])
  }
}

function guard(w,l,r,y){
  if(w.far)return
  const offset=.048
  w.fill(l,r,y+.94,y+1.008,offset,rail,'paint')
  w.fill(l,r,y+.085,y+.119,offset,rail,'paint')
  if(w.b.level>=2)return
  const n=Math.ceil((r-l)/(w.close?.146:.385))
  for(let i=1;i<n;i++){
    const x=l+(r-l)*i/n,d=i%6?.013:.023
    w.fill(x-d,x+d,y+.117,y+.942,offset,rail,'paint')
  }
}

// Adjacent rail sections have the same setback, but meet at the
// intersection of the two offset faces, not at the slab vertices.
function terraceRail(b,p,run,y){
  if(b.level===3)return
  for(const [i,e] of run.entries()){
    const join=a=>a?-.237*(e.nz*a.nx-e.nx*a.nz)/(1+e.nx*a.nx+e.nz*a.nz):0
    const w=facade(b,e,p,.285),l=join(run[i-1]),r=e.w+join(run[i+1])
    guard(w,l,r,y)
    if(i&&b.level<2)w.bar(l,y,l,y+1.008,.048,.045,rail)
  }
}

// Openings follow the stationing of the transverse gables. Between
// groups are paired loggias extending through all four upper levels.
function loggia(w,l,r,a,h,n,arch){
  const d=-1.12,pitch=(h-a)/n
  glazing(w,l,r,a,h,1,n,0x685f54,d,5)
  w.poly([[l,a],[l,a,d],[l,h,d],[l,h]],stone)
  w.poly([[r,a,d],[r,a],[r,h],[r,h,d]],stone)
  const count=arch?w.b.level<2?10:4:1
  const soffit=t=>[l+(r-l)*t,h-.23-(arch?.446*(1-Math.sin(t*Math.PI)):0)]
  for(let j=0;j<count;j++){
    const [x,y]=soffit(j/count),[u,v]=soffit((j+1)/count)
    w.poly([[x,y],[u,v],[u,h],[x,h]])
    w.poly([[x,y],[x,y,d],[u,v,d],[u,v]],rim)
  }
  for(let i=0;i<n;i++){
    const y=a+i*pitch
    w.band(l,r,y-.102,y+.146,.116,d,rim,false)
    guard(w,l,r,y+.146)
  }
}

function course(w,l,r,low,top,centres){
  const a=low+3.03,cols=Math.max(1,Math.round((r-l)/1.735))
  const plinth=0x978f83
  for(let j=0;j<cols;j++){
    const x=l+(r-l)*j/cols,z=l+(r-l)*(j+1)/cols
    const inset=(z-x)*.249
    w.fill(x,x+inset,low,a,0,plinth)
    w.fill(z-inset,z,low,a,0,plinth)
    glazing(w,x+inset,z-inset,low,a,1,1,plinth)
  }
  const slab=(u,v)=>{
    if(v-u<.042)return
    if(v-u<1.48)w.fill(u,v,a,top)
    else{
      const n=Math.max(1,Math.round((v-u)/2.406))
      for(let i=0;i<n;i++){
        const x=u+(v-u)*i/n,z=u+(v-u)*(i+1)/n
        const inset=Math.min(.704,(z-x)*.21)
        w.fill(x,x+inset,a,top)
        w.fill(z-inset,z,a,top)
        glazing(w,x+inset,z-inset,a,top,1,4,cream)
      }
    }
    if(!w.far)for(let i=1;i<4;i++){
      const y=a+(top-a)*i/4
      w.band(u,v,y-.088,y+.112,.098,0,rim,false,w.b.level<2)
    }
  }
  const recess=(u,v)=>{
    if(v-u<3.57||!centres){
      slab(u,v)
      return
    }
    const n=Math.max(1,Math.round((v-u)/3.28))
    for(let i=0;i<n;i++){
      const x=u+(v-u)*i/n,z=u+(v-u)*(i+1)/n
      w.fill(x,x+.186,a,top)
      loggia(w,x+.186,z-.186,a,top,4,true)
      w.fill(z-.186,z,a,top)
    }
  }
  let x=l
  for(const centre of centres||[]){
    const u=Math.max(x,centre-3.14),v=Math.min(r,centre+3.14)
    if(u>x+.56)recess(x,u)
    slab(u>x+.56?u:x,v)
    x=v
  }
  recess(x,r)
  if(!w.far)w.band(l,r,a-.097,a+.145,.127,0,rim,false,w.b.level<2)
}

function rooms(w,l,r,a,h,count){
  if(r-l<2.214){
    w.fill(l,r,a,h)
    return
  }
  const cols=Math.max(1,Math.round((r-l)/3.29))
  glazing(w,l,r,a,h,cols,count,cream)
  if(w.far)return
  for(let j=1;j<count;j++){
    const y=a+(h-a)*j/count
    w.band(l,r,y-.079,y+.109,.092,.001,rim,false,w.b.level<2)
  }
  if(!w.close)return
  for(let i=0;i<cols;i++)for(let j=0;j<count;j++){
    const x=l+(r-l)*(i+.5)/cols,half=(r-l)/cols*.375
    const y=a+(h-a)*(j+.26)/count
    w.band(x-half,x+half,y-.055,y+.007,.066,0,stone)
  }
}

function mainWindows(w,r,a,h,n,door){
  for(let i=0;i<n;i++){
    const l=r*i/n,u=r*(i+1)/n
    const m=.217
    w.fill(l,l+m,a,h)
    w.fill(u-m,u,a,h)
    for(let k=0;k<3;k++){
      const floor=a+(h-a)*k/3,top=a+(h-a)*(k+1)/3
      w.window(l+m,u-m,floor,top-.265,{sill:floor+(k?.336:.035),top,
        rise:k===2?.412:0,door:!k&&door,depth:.251,lights:3,
        seed:w.p.salt+i+k*9,room:true,sash,trim:cream})
    }
  }
  for(let k=1;k<3;k++){
    const y=a+(h-a)*k/3
    w.band(0,r,y-.103,y+.127,.174,0,stone)
  }
}

function terraceLights(w,width,low,top,n,doors){
  for(let j=0;j<n;j++){
    const l=width*j/n,r=width*(j+1)/n
    const margin=(r-l)*.5-(doors?.698:.785)
    w.fill(l,l+margin,low,top)
    w.fill(r-margin,r,low,top)
    w.window(l+margin,r-margin,low,low+2.206,{sill:low+(doors?.047:.784),top,lights:2,
      depth:.18,sash,trim:stone,room:true,door:doors,seed:w.p.salt+j})
  }
}

// The roof of the recessed wing is a continuation of the cafe deck.
// Cut the green panels out of the surface. Stacked colour decals here
// would collapse onto the slab after skyline quantisation.
function upperCourt(b,lines,pt,top){
  const edge=lines.slice(2,13).map(e=>[e.x,e.z])
  const turf=[
    [[60.39,-18.5],[64.75,-18.5],[67.85,-15.27],[67.85,-10.55],[64.73,-10.55]],
    [[77.67,-15.35],[83.91,-15.35],[87.8,-19.39],[92.81,-14.5],[88.90,-10.53],[77.67,-10.53]],
    [[90.86,-22.02],[94.88,-26.19],[99.24,-21.95],[95.19,-17.8]],
    [[59.46,-12.68],[62.69,-7.29],[62.69,-2.85],[59.46,-2.85]],
    [[66.25,-7.05],[79.71,-7.05],[79.71,-2.76],[66.25,-2.76]]
  ].map(q=>q.map(([u,v])=>pt(u,v)))
  const plate=(outer,inner,y,colour,up=true)=>{
    const all=[outer,...inner].flat()
    const vec=q=>q.map(([x,z])=>new T.Vector2(x,z))
    const at=i=>[all[i][0],y,all[i][1]]
    for(const [i,j,k] of T.ShapeUtils.triangulateShape(vec(outer),inner.map(vec))){
      const tri=up?[at(i),at(k),at(j)]:[at(i),at(j),at(k)]
      b.face('plaster',colour,...tri,null,tri.flatMap(([x,,z])=>[x*.57,z*.57]))
    }
  }
  plate(edge,[],top-.32,stone,false)
  plate(edge,turf,top,0xbaaaa1)
  for(const ring of turf)plate(ring,[],top,0x727d56)
}

function pier(w,x,foot,top,slabs){
  const column=(low,high,d,tone)=>{
    w.band(x-d,x+d,low,high,d,-d,tone)
    w.poly([[x+d,low],[x-d,low],[x-d,high],[x+d,high]],tone,-d)
  }
  column(foot,top+1.144,.394,cream)
  column(top+1.144,top+1.254,.467,stone)
  if(!w.far)for(const y of slabs){
    column(y-.444,y-.32,.467,rim)
    column(y-.32,y-.261,.443,stone)
  }
}

function gardenFixtures(b,plane,top){
  // Dark transverse screen runs, at the positions of the raised
  // returns on the two long sides of the path and across the turf.
  const box=(u,v,x,z,rise,depth,colour,base=top)=>{
    const w=plane(u,v,x,z),d=w.e.w
    w.band(0,d,base,base+rise,depth,-depth,colour)
    w.poly([[d,base],[0,base],[0,base+rise],[d,base+rise]],colour,-depth)
  }
  for(const [a,f,c,d] of [
    [60.69,-17.82,64.55,-10.84],[59.26,-13.02,62.79,-7.52],
    [65.08,-10.47,68.05,-10.47],[77.87,-10.43,86.36,-10.43],
    [66.92,-7.32,73.48,-7.32],[75.04,-7.32,79.81,-7.32],
    [88.44,-19.64,94.98,-13.25],[91.09,-21.63,94.61,-18.13],
    [97.08,-21.75,101.52,-17.41],[95.91,-16.91,99.51,-13.46]
  ]){
    const n=Math.ceil(Math.hypot(a-c,f-d)/2.74)
    const t=i=>[a+(c-a)*i/n,f+(d-f)*i/n]
    for(let j=0;j<n;j++)box(...t(j+.04),...t(j+.96),1.03,.128,0x465c58)
  }
  if(b.level>=2)return
  for(const [u,v] of [[71.28,-12.54],[74.72,-14.35],[75.56,-11.93]]){
    box(u-.88,v,u+.88,v,.397,.307,0x8e7f70)
  }
  // Low returns and the orthophoto locate the groups. The individual
  // chairs and table construction are estimates at the walking level.
  for(const [u,v,w] of [[65.22,-14.31,0],[70.81,-4.13,0],[76.31,-5.28,0],
    [87.41,-15.46,.775],[95.8,-21.6,.775]]){
    const at=(a,d,t)=>[u+a*Math.cos(t)-d*Math.sin(t),v+a*Math.sin(t)+d*Math.cos(t)]
    box(...at(-.104,0,w),...at(.104,0,w),.649,.097,rail)
    box(...at(-.491,0,w),...at(.491,0,w),.067,.471,0xd2c5b3,top+.649)
    if(b.level)continue
    for(let j=0;j<4;j++){
      const a=w+j*Math.PI*.5
      box(...at(-.187,.79,a),...at(.187,.79,a),.442,.169,0x827c71)
      box(...at(-.187,.961,a),...at(.187,.961,a),.555,.045,0xaf9e86,top+.345)
    }
  }
}

function easternGallery(b,lines,site,p,pt,plane,top){
  const {base}=p,{posts,inset}=site.east
  upperCourt(b,lines,pt,top)
  for(const e of lines.slice(6,12)){
    const w=facade(b,e,p)
    w.fill(0,e.w,top-.32,top,0,rim)
    if(!w.far)w.band(0,e.w,top-.116,top+.012,.051,-.008,stone)
  }
  terraceRail(b,p,lines.slice(6,14),top)
  for(const [u,v] of posts){
    const turn=u>84
    pier(plane(u,v,u+1,turn?v+1:v),0,base-1.49,top,[top])
  }
  // The lower wall is recessed behind the open arcade. Ground hits
  // extend more than a metre past the lip at the middle court.
  for(let j=0;j<inset.length-2;j+=2){
    const w=plane(...inset.slice(j,j+4)),r=w.e.w
    const floor=base+(j>=8?2.53:1.95)
    w.fill(0,r,base-1.51,floor,0,rim)
    terraceLights(w,r,floor,top-.32,Math.max(1,Math.round(r/3.42)),j===4)
  }
  // A sloping return between the bank and the low court. Use a
  // retaining face below the measured lip instead of burying glazing.
  const level=u=>base+2.37-.064*(u-48)
  const on=(u,v,h)=>{const [x,z]=pt(u,v);return [x,h,z]}
  const path=[[46,-15.12],[48.4,-17.52],[58.95,-17.53],[58.95,-19.21],[47.4,-19.21],[45.95,-16.2]]
  const at=([u,v])=>on(u,v,level(u))
  for(let i=1;i<path.length-1;i++)b.face('paint',stone,at(path[1]),at(path[i+1]),at(path[(i+2)%path.length]))
  for(let i=2;i<path.length;i++){
    const a=path[i],c=path[(i+1)%path.length]
    const floor=base-1.51
    b.face('paint',rim,on(...a,floor),on(...c,floor),at(c),at(a))
    if(b.level>=2||i===2)continue
    const w=plane(...a,...c)
    const left=level(a[0]),right=level(c[0])
    w.bar(0,left+.978,w.e.w,right+.978,.012,.05,rail)
    const n=Math.ceil(w.e.w/(b.level?.39:.162))
    for(let j=1;j<n;j++){
      const x=w.e.w*j/n,y=left+(right-left)*j/n
      w.fill(x-.016,x+.016,y,y+.978,.012,rail,'paint')
    }
  }
  gardenFixtures(b,plane,top)
}

// A terrace inferred as a small separate pitched house from above.
// Its ends follow the returns of the three-storey building behind it.
// The two balcony slabs share the same open front and four piers.
export function villageTerrace(b,m,site,lines){
  const {origin,axis:[c,t],front,piers,recess}=site
  const base=m.r[2]*.1+.3,top=base+site.deck,middle=base+site.middle
  const p={base,body:cream,material:'plaster',salt:61}
  const pt=(u,v)=>[m.s.x+origin[0]+c*u-t*v,m.s.z+origin[1]+t*u+c*v]
  const plane=(u,v,x,z)=>facade(b,edges([pt(u,v),pt(x,z)])[0],p)
  easternGallery(b,lines,site,p,pt,plane,top)
  // The cafe has its own lower slab. Recover its original return for
  // the soffit and keep the join at the upper walking level open.
  lines=edges([...lines.slice(0,3),...lines.slice(12)].map(e=>[e.x,e.z]))
  for(const y of [middle,top]){
    const at=({x,z},height)=>[x,height,z]
    // Fan from the right hand return. The left end is concave.
    for(let i=3;i<=6;i++){
      const a=lines[2],d=lines[i%6],f=lines[(i+1)%6]
      b.face('paint',0xb8a9a0,at(a,y),at(d,y),at(f,y))
      b.face('paint',stone,at(f,y-.32),at(d,y-.32),at(a,y-.32))
    }
    for(const e of lines.slice(y===top?3:2,5)){
      const w=facade(b,e,p)
      w.fill(0,e.w,y-.32,y,0,rim)
      if(w.far)continue
      w.band(0,e.w,y-.116,y+.012,.051,-.008,stone)
    }
    if(y===middle)terraceRail(b,p,lines.slice(2,5),y)
  }
  // The wall underneath is set back. Do not seal the walking strip
  // between the piers and the glazing with a floor-to-ceiling panel.
  const cut=e=>{
    const v=c*(e.z-m.s.z-origin[1])-t*(e.x-m.s.x-origin[0])
    const d=(front+recess-v)/(-c*e.nx-t*e.nz)
    return {point:[e.x+d*e.nz,e.z-d*e.nx],d}
  }
  const left=cut(lines[1]),right=cut(lines[4])
  const wall=facade(b,edges([left.point,right.point])[0],p)
  // Short exposed return before the main entrance cuts diagonally back.
  const end=facade(b,lines[4],p)
  end.fill(right.d,end.e.w,base-1.51,middle-.32)
  end.fill(right.d,end.e.w,middle,top-.32)
  const floor=base-.31
  wall.fill(0,wall.e.w,base-1.51,floor,0,rim)
  terraceLights(wall,wall.e.w,floor,middle-.32,7,true)
  terraceLights(wall,wall.e.w,middle,top-.32,7,false)
  const w=plane(46,front,23,front)
  for(const u of piers)pier(w,46-u,base-1.49,top,[middle,top])
  // Two transverse dividers and the low furniture between them are
  // visible in the aerial and in both flight lines.
  const stand=(u,v,d,length,h,colour)=>{
    const a=plane(u,v,u,v+length)
    a.band(0,length,top,top+h,d,-d,colour)
    a.poly([[length,top],[0,top],[0,top+h],[length,top+h]],colour,-d)
  }
  for(const u of [30.99,40.18]){
    stand(u,-12.64,.139,3.79,1.064,0x405555)
    if(b.level<2)stand(u+(u<35?-.45:.45),-12.47,.245,3.48,.462,0x8d7768)
  }
  if(b.level<2)for(const u of [34.78,35.97,37.15])stand(u,-11.95,.29,2.16,.397,0x9f8270)
  return true
}

function outer(b,p,roof,e,i,site){
  const {base}=p,w=facade(b,e,p)
  for(const g of wallSpans(roof,e,base+9)){
    const {l,r,low}=g
    // The northern apartments have four upper levels over a low
    // service plinth. Its datum is higher than the central courts.
    const tower=low-base>16.9
    const floor=base+(tower?2.63:-.246)
    const foot=b.level===3?base-5:wallSeat(b,e,Math.min(floor,
      b.ground(e.x,e.z),b.ground(e.u,e.v),b.ground(e.cx,e.cz))-.37)
    if(i>=68&&i<=74){
      w.fill(l,r,base+3.67,low,0,cream)
      w.band(l,r,base+3.71,base+3.83,.177,0,stone)
    }else{
      w.fill(l,r,foot,floor,0,rim)
      if(tower&&[55,57,59].includes(i)){
        w.fill(l,r,floor,low)
        for(let j=1;j<5;j++){
          const y=floor+(low-floor)*j/5
          w.band(l,r,y-.091,y+.112,.096,0,rim,false,b.level<2)
        }
      }else if(tower&&i>=54&&i<=61)course(w,l,r,floor,low,site.raised[i])
      else if(i===65){
        // Top rooms along the back of the cafe terrace. Keep the
        // lower wall closed even if the outlying deck changes survey.
        const sill=base+5.74
        w.fill(l,r,floor,sill)
        terraceLights(w,r-l,sill,low,8,true)
      }else if(i===66||i===67||i===76)mainWindows(w,r,floor,low,Math.max(1,Math.round(r/3.22)),false)
      else rooms(w,l,r,floor,low,tower?5:Math.round((low-floor)/3.02))
    }
    for(const {a,b:c,y0,y1} of g.parts){
      if(y0>low+.00001&&y1>low+.00001)w.poly([[a,low],[c,low],[c,y1],[a,y0]])
      else if(y0>low+.00001)w.poly([[a,low],[c,low],[a,y0]])
      else if(y1>low+.00001)w.poly([[a,low],[c,low],[c,y1]])
      if(b.level<2&&c-a>.166)w.bar(a,y0-.06,c,y1-.06,.058,.129,stone)
    }
  }
}

function portico(b,m,roof,site,p,lines){
  const {o,axis:[c,t],posts}=site.port
  const {base}=p
  const at=(u,v,y)=>[m.s.x+o[0]+c*u-t*v,base+y,m.s.z+o[1]+t*u+c*v]
  for(const {a,b:d,c:f} of roof.faces){
    if(Math.max(a[1],d[1],f[1])>=base+5.6)continue
    b.face('paint',stone,...[a,f,d].map(([x,,z])=>[x,base+3.67,z]))
  }
  for(const [u,v] of posts){
    const pier=(lo,hi,w,colour)=>{
      const path=[[-w,-w],[-w,w],[w,w],[w,-w]]
      for(let i=0;i<4;i++){
        const [a,d]=path[i],[j,k]=path[(i+1)%4]
        b.face('paint',colour,at(u+a,v+d,lo),at(u+j,v+k,lo),at(u+j,v+k,hi),at(u+a,v+d,hi))
      }
      if(lo>0)b.face('paint',rim,...path.slice().reverse().map(([x,z])=>at(u+x,v+z,lo)))
      if(hi<1)b.face('paint',stone,...path.map(([x,z])=>at(u+x,v+z,hi)))
    }
    pier(-1.46,3.69,.327,cream)
    pier(3.09,3.674,.415,stone)
    pier(-.69,.283,.382,rim)
  }
  const a=lines[67],f=lines[75]
  const [e]=edges([[a.u,a.v],[f.x,f.z]])
  const w=facade(b,e,p)
  w.fill(0,e.w,base-2,base-.26,0,rim)
  mainWindows(w,e.w,base-.26,base+9.932,2,true)

  // The lantern over the octagonal foyer is above the entrance roof.
  const ring=Array.from({length:8},(_,j)=>{
    const theta=-Math.PI*.25*j
    return [2.94+2.58*Math.cos(theta),10.43+2.58*Math.sin(theta)]
  })
  const tip=at(2.94,10.43,14.04)
  for(let i=0;i<8;i++){
    const a=ring[i],q=ring[(i+1)%8]
    const x=at(...a,12.8),y=at(...q,12.8)
    b.face('paint',sash,at(...a,10.53),at(...q,10.53),y,x)
    b.face('paint',0x44525d,x,y,tip)
    b.line(...x,...tip,.063,.073,rim)
    b.line(...x,...y,.087,.084,rail)
  }
}

// Long parallel cappings on two glazed atria. The light over the
// approach also turns down at its hipped end. Heights follow the same
// measured planes as the surrounding roof, including the slight falls.
function lights(b,m,site,base){
  function grid(o,[c,t],l,r,top,bottom,width,depth,height){
    const at=(u,v,d=.03)=>[m.s.x+o[0]+u*c-v*t,base+height(u,v)+d,m.s.z+o[1]+u*t+v*c]
    const trim=(u,v,a,z)=>b.line(...at(u,v,.072),...at(a,z,.072),.045,.05,0x92999a)
    const us=[l,...width,r],vs=[top,...depth,bottom]
    for(let i=1;i<us.length;i++)for(let j=1;j<vs.length;j++){
      const q=us[i-1],f=us[i],a=vs[j-1],h=vs[j]
      const pane=d=>[at(q,a,d),at(q,h,d),at(f,h,d),at(f,a,d)]
      b.face('paint',0x263643,...pane(.029))
      if(b.level<3)b.face('balustrade',0x59707f,...pane(.057))
    }
    if(b.level>=2)return
    const nu=Math.max(1,Math.round((r-l)/(width.length?2.88:.814)))
    const nv=Math.max(1,Math.round((bottom-top)/(width.length?.814:2.88)))
    for(let i=0;i<=nu;i++)for(let j=1;j<vs.length;j++){
      const x=l+(r-l)*i/nu
      trim(x,vs[j-1],x,vs[j])
    }
    for(let j=0;j<=nv;j++)for(let i=1;i<us.length;i++){
      const z=top+(bottom-top)*j/nv
      trim(us[i-1],z,us[i],z)
    }
  }
  grid(site.origin,site.axis,21.86,39.1,8.02,20.59,[],[14.299],
    (u,v)=>Math.min(-.004*u+.17*v+8.58,-.004*u-.158*v+13.27))
  grid([934.6,321.1],[.70186917,-.71230588],12.22,25.1,-37.77,-23.51,[18.57],[],
    (u,v)=>Math.min(.155*u+7.97,-.167*u+.001*v+13.98))
  grid(site.port.o,site.port.axis,2.83,7.95,-9.55,-.84,[5.23],[-7.61],
    (u,v)=>Math.min(.264*u+4.04,-.262*u-.007*v+6.78,-.020*u+.276*v+7.60,5.4))
}

export function villageWings(b,m,site,lines){
  const {vertices,faces,axis:[c,t]}=site
  const roof=surfaceFacets(m.s,vertices,faces,c,t)
  const p={base:m.r[2]*.1,salt:137,material:'plaster',body:cream}
  for(const [i,e] of lines.entries())outer(b,p,roof,e,i,site)
  for(const ring of m.r[11]){
    for(const e of edges(corners(ring,m.s).reverse()))outer(b,p,roof,e,-1,site)
  }
  portico(b,m,roof,site,p,lines)
  lights(b,m,site,p.base)
  const step=e=>{
    // Only the break behind the canopy meets the upper foyer. A one
    // centimetre quantisation seam along a tile skirt is a normal step.
    if(Math.max(e.low0,e.low1)>=p.base+5.6||Math.min(e.y0,e.y1)<p.base+9.94)return false
    const low=p.base+9.93
    b.face('paint',cream,[e.x,low,e.z],[e.u,low,e.v],[e.u,e.y1,e.v],[e.x,e.y0,e.z])
    return true
  }
  const finish=(slope,f)=>{
    const y=f.a[1]-p.base
    if(y>=11.83&&y<12.4&&slope<.04||y>15.17&&y<15.28&&slope<.04)return liner
    if(y>8.9&&y<11.36&&slope>.141&&slope<.182)return sheet
    return pan
  }
  drawSurveyRoof(b,roof,{body:cream,material:'plaster',finish,step,skin:'archDeck'})
  return true
}
