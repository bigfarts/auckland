// Ko Awatea 2. The north photograph gives a level view of the window
// centres, diagonal curtain wall and stepped entrance. The alley faces
// and service returns are less certain. See ko-awatea.md.
import {frame} from './architecture-frame.js'
import {facade} from './architecture-survey-wall.js'
import {awateaBeds} from './architecture-awatea-grounds.js'
import {awateaPlan,axis,point,west,east,front,back,recess,left,right,
  porch,rear,court,split,main,hall,passage,lobby} from './architecture-awatea-plan.js'

const rib=0xd8dcdb,flashing=0xb1b9bb,sash=0x353a40,board=0xeaa523,shadow=0x643a0c
const grade=8.72,foot=6.81,head=11.53,parapet=21.44,roof=0xe3e2de
function wall(b,l,t,r,d,body=rib){
  const [x,z]=point(l,t),[u,v]=point(r,d),w=Math.hypot(u-x,v-z)
  return facade(b,{x,z,w,nx:(z-v)/w,nz:(u-x)/w},{
    kind:7,teaching:true,base:grade,frame:sash,trim:body===board?sash:flashing,
    body,material:body===board?'paint':'batten',salt:59
  })
}

function sheet(f,l,t,r,d,plane,sideways=false){
  const p=(u,v)=>[u,plane(u,v),v]
  const a=p(l,t),b=p(l,d),c=p(r,d),e=p(r,t)
  if(sideways)f.face(roof,b,c,e,a,27)
  else f.face(roof,a,b,c,e,27)
}

// Turn the taller wall caps back down to the pitched sheet on the inside.
function upstand(f,l,t,r,d,plane,top){
  const corners=[[l,t],[l,d],[r,d],[r,t]]
  for(let i=0;i<4;i++){
    const [u,v]=corners[i],[x,z]=corners[(i+1)%4]
    f.face(0x939693,[x,plane(x,z),z],[u,plane(u,v),v],[u,top,v],[x,top,z])
  }
}

// The glazed atrium sees the same open room through successive bays.
// Use the curtain wall shader and a shared floor datum over the whole
// triangle rather than fitting a classroom to each cut pane.
function curtain(w,l,r,base,h1,h2,d,index){
  const p=(u,y)=>w.pos(u,y,d),u=index+.067,v=index+.933
  const low=42*128+.238,scale=.596/(19.21-head)
  w.b.face('urbanGlass',0x31506b,p(l,base),p(r,base),p(r,h2),p(l,h1),
    [u,low,v,low,v,low+(h2-base)*scale,u,low+(h1-base)*scale],[.83,.83,.95,.95])
}

// Each vertical light stops at the sloping head. Add a transom only
// where it crosses that particular light. No opaque wall behind the glass.
function diagonal(w){
  const end=w.e.w-.35,top=x=>11.81+x*(19.21-11.81)/end
  const rail=[12.43,15.34,16.39]
  const cuts=[0,1.33,2.36,3.56,4.53,5.72,6.91,7.71,8.94,10.19,11.41,12.63,
    13.26,14.26,15.47,16.76,17.89,18.98,20.18,21.46,22.68,23.92,end]
  for(let k=0;k<cuts.length-1;k++){
    const l=cuts[k],r=cuts[k+1]
    if(w.far){
      w.poly([[l,head],[r,head],[r,top(r)],[l,top(l)]],0x415060,-.05,'paint')
      continue
    }
    curtain(w,l,r,head,top(l),top(r),-.046,k)
    w.band(l,l+.086,head,top(l),.018,-.054,sash)
  }
  for(const h of rail){
    const l=(h-top(0))*end/(top(end)-top(0))
    w.fill(l,end,h-.044,h+.044,.022,sash,'paint')
  }
  w.band(0,end,head-.055,head+.066,.045,-.06,sash,false)
  w.fill(end-.068,end,head,top(end),.029,sash,'paint')
  w.poly([[0,top(0)],[end,top(end)],[end,top(end)+.075],[0,top(0)+.075]],sash,.024,'paint')
  w.poly([[0,top(0),-.058],[end,top(end),-.058],[end,top(end),.024],
    [0,top(0),.024]],sash,0,'paint')
  w.poly([[end,head,.029],[end,head,-.058],[end,top(end),-.058],
    [end,top(end),.029]],sash,0,'paint')
  // Fill the cladding above the diagonal around the upper openings.
  let last=0
  for(const [l,r,sill,cap,n] of [[1.34,2.61,12.99,15.23,1],[8.13,11.96,16.44,19.19,3],
    [14.68,19.13,18.48,19.25,2]]){
    const plain=(l,r,h)=>w.poly([[l,top(l)],[r,top(r)],[r,h],[l,h]])
    plain(last,l,parapet)
    plain(l,r,sill)
    if(n===1){
      w.window(l,r,sill,cap,{top:16.44,depth:.205,lights:1,meeting:.88})
      w.window(l,r,16.44,19.19,{top:parapet,depth:.205,lights:1,meeting:.91})
    }else w.window(l,r,sill,cap,{top:parapet,depth:.211,lights:n,seed:70+n})
    last=r
  }
  w.poly([[last,top(last)],[end,top(end)],[end,parapet],[last,parapet]])
  w.fill(end,w.e.w,head,parapet)
  if(!w.far){
    w.band(0,15.35,16.28,16.36,.048,-.01,flashing)
    w.band(0,w.e.w,parapet-.092,parapet,.05,-.168,flashing)
  }
}

function entrance(b,f){
  const w=wall(b,east,front,west,front)
  diagonal(w)
  w.fill(0,east-right,foot,head)
  const low=wall(b,left,recess,west,recess),span=low.e.w
  const door=3.92
  const glass=n=>low.far?undefined:(l,r,sill,top,d)=>{
    for(let i=0;i<n;i++){
      const x=l+(r-l)*i/n,z=l+(r-l)*(i+1)/n
      curtain(low,x,z,sill,top,top,d,Math.round(x))
      low.fill(x,x+.071,sill,top,d+.031,sash,'paint')
      if(!b.level)for(let j=0;j<9;j++){
        const u=x+(j+.5)*(z-x)/9
        low.fill(u-.021,u+.021,10.03,10.074,d+.007,0xe6e8e7,'paint')
      }
    }
    low.fill(r-.071,r,sill,top,d+.032,sash,'paint')
    for(const h of [sill,10.96,top-.07])low.fill(l,r,h,h+.07,d+.038,sash,'paint')
  }
  low.fill(0,.36,foot,head)
  low.window(.36,2.58,foot,head,{sill:8.96,depth:.18,insert:glass(2)})
  low.fill(2.58,2.71,foot,head)
  low.window(2.71,5.13,foot,head,{sill:8.77,depth:.18,insert:glass(2),door:true})
  low.fill(5.13,5.25,foot,head)
  low.window(5.25,span-.29,foot,head,{sill:8.97,depth:.18,insert:glass(6)})
  low.fill(span-.29,span,foot,head)
  low.band(door-1.28,door+1.28,8.62,8.77,.147,-.23,0x808380)
  f.face(0x7e8181,[west,head,recess],[west,head,front],[left,head,front],[left,head,recess])
  f.box(2.9,foot,front+.28,.57,head-foot,.46,0xc8cac6)
  if(!f.far)b.at(axis[0],0,axis[1],-axis[2],()=>b.hit(2.9,front+.28,.57,.46))
}

// Slightly staggered face joints on the golden high-pressure laminate.
// The name is on the return facing the entry path, absent at the front.
function panels(w,openings){
  const e=w.e.w,top=12.4
  let last=0
  for(const [l,r,sill] of openings){
    w.fill(last,l,foot,top)
    w.window(l,r,foot,11.09,{sill,top,depth:.094,lights:1,seed:12,meeting:.84})
    last=r
  }
  w.fill(last,e,foot,top)
  w.band(0,e,top-.137,top,.042,-.123,sash)
  if(w.b.level>1)return
  const seams=[8.51,9.04,9.81,10.42,11.09,11.69,11.97,12.26]
  for(let k=1;k<seams.length;k++){
    const a=seams[k-1],b=seams[k]
    let j=0
    for(const [l,r,sill] of [...openings,[e,e,0]]){
      if(sill>a||a>=11.09&&l<e)continue
      w.fill(j,l,b-.013,b,.006,shadow,'paint')
      for(let u=k%2?.86:2.95;u<l;u+=3.37)if(u>j)w.fill(u,u+.012,a,b,.005,shadow,'paint')
      j=r
    }
  }
}
function porchWalls(b,f){
  const width=right-left
  panels(wall(b,right,porch,left,porch,board),[[.96,3.21,8.94],[4.32,width,10.42]])
  const side=wall(b,left,porch,left,recess,board)
  panels(side,[[0,2.69,10.42]])
  panels(wall(b,right,front,right,porch,board),[])
  if(b.level<2){
    const {nx,nz}=side.e,[x,,z]=side.pos(2.63,11.51,.018)
    b.at(x,11.51,z,Math.atan2(nx,nz),()=>{
      b.label('KO AWATEA',0,0,0,3.62,.456,0x17191c,null,'shopfront')
      b.label('54',2.34,0,0,.441,.42,0xf4f6f6,0x0875a7,'number')
    })
  }
  sheet(f,left,porch,right,front,lobby)
  upstand(f,left,porch,right,front,lobby,12.36)
}

function edgeCap(f,[x,z],[u,v],floor,top,w){
  const a=[x,floor(x,z),z],b=[u,floor(u,v),v]
  const c=[u,top(u,v),v],d=[x,top(x,z),z]
  const s=w*.5/Math.hypot(u-x,v-z)
  const shift=([p,h,q],k)=>[p+(z-v)*s*k,h,q+(u-x)*s*k]
  f.face(flashing,...[a,b,c,d].map(p=>shift(p,1)))
  f.face(flashing,...[b,a,d,c].map(p=>shift(p,-1)))
  f.face(rib,shift(d,1),shift(c,1),shift(c,-1),shift(d,-1))
}

function returns(b,f){
  const flank=wall(b,west,recess,west,back),top=wall(b,west,front,west,back)
  flank.fill(0,flank.e.w,foot,head)
  top.fill(0,top.e.w,head,parapet)
  wall(b,east,back,east,front).fill(0,back-front,foot,parapet)
  const rearWall=wall(b,west,back,east,back)
  rearWall.fill(0,east-west,foot,parapet)
  sheet(f,west,front,east,back,main)
  upstand(f,west,front,east,back,main,parapet)
  // The narrow continuation projects above the two lower roofs.
  const a=11.88,d=15.04
  const lift=(u,v)=>main(u,v)+.13
  sheet(f,a,back,d,14.73,lift)
  for(const x of [a,d]){
    const l=x===a?back:14.73,r=x===a?14.73:back
    f.face(rib,[x,13,l],[x,13,r],[x,lift(x,r),r],[x,lift(x,l),l])
  }
  f.face(rib,[a,13,14.73],[d,13,14.73],[d,lift(d,14.73),14.73],[a,lift(a,14.73),14.73])
  const bottom=(u,v)=>main(u,v)-.09,upper=(u,v)=>main(u,v)+1.18
  for(const [l,r] of [[west,a],[d,east]])edgeCap(f,[l,11.83],[r,11.83],bottom,upper,.38)
  for(const x of [a,d])edgeCap(f,[x,back],[x,14.64],bottom,upper,.26)
  edgeCap(f,[a,14.64],[d,14.64],bottom,upper,.28)
  edgeCap(f,[left,front+.13],[right,front+.13],main,()=>parapet,.28)
  sheet(f,west,back,split,rear,hall)
  const sides=[[west,back],[west,rear],[split,rear],[split,back]]
  const link=[[split,back],[split,rear],...court]
  for(const [points,plane] of [[sides,hall],[link,passage]]){
    for(let i=0;i<points.length-1;i++){
      const [x,z]=points[i],[u,v]=points[i+1]
      if(i===0&&plane===passage)continue
      f.face(rib,[x,foot,z],[u,foot,v],[u,plane(u,v),v],[x,plane(x,z),z],25)
    }
  }
  // The narrow strip has an angled end and a corner cutout.
  for(let i=0;i<court.length-1;i++){
    const [x,z]=court[i],[u,v]=court[i+1]
    const p=(x,z)=>[x,passage(x,z),z]
    f.face(roof,p(split,z),p(x,z),p(u,v),p(split,v),27)
    edgeCap(f,court[i],court[i+1],passage,()=>14.99,.284)
  }
  edgeCap(f,[split,back],[split,rear],(x,z)=>hall(x,z)-.24,(x,z)=>hall(x,z)+1.13,.25)
  f.box(7.67,15.8,16.03,1.06,.902,.922,flashing,rib)
  f.box(13.58,21.29,12.87,.92,1.026,.602,flashing,rib)
}

export function koAwatea(b,r){
  if(!awateaPlan(r))return false
  const f=frame(b,axis,0)
  entrance(b,f)
  porchWalls(b,f)
  returns(b,f)
  if(!f.far)awateaBeds(b,f)
  return true
}
