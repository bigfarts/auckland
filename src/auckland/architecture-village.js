// 221 Abbotts Way. The source checks, levels and limits of the room
// evidence are in scripts/auckland/village-wings.md.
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
        // Cafe gallery and the open terrace in front of the rooms.
        const n=6
        for(let j=0;j<n;j++){
          const x=l+(r-l)*j/n,u=l+(r-l)*(j+1)/n
          w.fill(x,x+.19,floor,low)
          loggia(w,x+.19,u-.19,floor,low,3,false)
          w.fill(u-.19,u,floor,low)
        }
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
