// Manurewa Central. Keep the open walk and the upper lights separate
// from the wall polygon. Share the same roof planes across all distances.
import {schoolShades} from './architecture-rewa-sails.js'
import {frame} from './architecture-frame.js'
import {facade} from './architecture-survey-wall.js'
import {rewaBlock,schoolAxes,schoolPoint} from './architecture-rewa-plan.js'

const verandaHigh=[40.88,41.267,41.769,40.976,42.194,42.454]
const roof=0x416258,green=0x315448,fascia=0x294a40,soffit=0xb6b7a9
const frameColour=0x323b3a,cream=0xd8d7c8,plinth=0x949791,white=0xe1e2da

// A folded edge and a real underside are important below the link.
function cover(f,colour,a,b,c,d,thickness=.132){
  f.face(colour,a,b,c,d,27)
  const top=[a,b,c,d],low=top.map(([u,y,v])=>[u,y-thickness,v])
  f.face(soffit,low[3],low[2],low[1],low[0])
  for(let k=0;k<4;k++){
    const j=(k+1)%4
    f.face(fascia,low[k],low[j],top[j],top[k])
  }
}

function roofs(f,q){
  const upper=v=>q.high+.3235*v,lower=v=>q.low-.1035*v
  const porch=v=>verandaHigh[q.index]-.121*v
  const lay=(l,r,a,b,h,tone,d=b)=>{
    const p=(u,v)=>[u,h(v),v]
    cover(f,tone,p(l,b),p(r,d),p(r,a),p(l,a))
  }
  // The eastern turf-facing classroom has the lightest rear sheet.
  lay(-12.59,12.59,-8.862,0,upper,q.index===4?0x77958a:0x4b6d64)
  lay(-13.12,-6.16,-.74,7.41,lower,roof)
  lay(-6.16,11.72,-.74,6.30,lower,roof)
  // The verandah roof tucks under the main eave. Jog at the service bay.
  lay(-13.12,-6.16,6.77,9.04,porch,green)
  lay(-6.16,-3.46,5.61,9.04,porch,green,7.88)
  lay(-3.46,11.72,5.61,7.88,porch,green)
  if(!f.coarse){
    const rim=(l,r,v,y)=>f.box((l+r)*.5,y-.161,v,r-l,.167,.138,fascia,green)
    rim(-12.59,12.59,-8.89,upper(-8.862))
    rim(-13.12,-6.16,7.42,lower(7.41))
    rim(-6.16,11.72,6.324,lower(6.3))
    for(const [u,a,c] of [[-11.7,-8.29,-8.89],[11.7,-8.29,-8.89],[-6.06,5.76,6.33],[10.77,5.76,6.33]]){
      const t=(a>0?lower(c):upper(c))-.094
      f.line([u,q.floor-.79,a],[u,t-.361,a],.078,green)
      f.line([u,t-.361,a],[u,t,c],.078,green)
    }
  }
  if(q.index!==2)return
  // Two banks over Rimu. Use shallow raised panels rather than a
  // second roof plane through the smaller gap between the banks.
  for(const [l,r] of [[-10.47,-.33],[.26,9.72]]){
    const p=(u,v)=>[u,upper(v)+.057,v]
    const a=-7.73,b=-.61
    f.face(0x313a42,p(l,b),p(r,b),p(r,a),p(l,a),25)
    if(f.coarse)continue
    for(let i=0;i<=10;i++){
      const u=l+(r-l)*i/10
      f.strip([u,upper(a)+.067,a],[u,upper(b)+.067,b],.021,0x747e7b,[0,1,-.3235])
    }
    for(let i=0;i<=4;i++){
      const v=a+(b-a)*i/4
      f.line(p(l,v),p(r,v),.023,0x78817e)
    }
  }
}

function walls(b,q){
  const {point,floor,high,low,index}=q,base=floor+.146
  const side=(l,t,r,d,body=cream,mat='batten')=>{
    const [x,z]=point(l,t),[a,c]=point(r,d),w=Math.hypot(a-x,c-z)
    return facade(b,{x,z,nx:(z-c)/w,nz:(a-x)/w,w},{
      body,frame:frameColour,trim:white,kind:7,teaching:true,
      material:mat,salt:137*index+23,base
    })
  }
  // Inferred fenestration follows the module spacing in the school
  // drawing. Keep the shallow masonry base clear of the glass doors.
  function wall(w,left,right,slots=[],lo=base,head=base+2.416){
    const n=w.e.w,top=Math.min(left,right)
    if(lo===base)w.fill(0,n,floor-1,base,0,plinth,'plaster',[.57,.57,.9,.9])
    let start=0
    for(const [a,r,sill,lights,seed] of slots){
      w.fill(start,a,lo,top)
      if(w.far){
        w.fill(a,r,lo,lo+sill)
        w.fill(a,r,lo+sill,head,0,0x374547)
        w.fill(a,r,head,top)
      }else w.window(a,r,lo,head,{sill:lo+sill,top,door:!sill,room:true,depth:.116,
        seed:w.p.salt+seed,lights,meeting:.789})
      start=r
    }
    w.fill(start,n,lo,top)
    if(left!==right)w.poly(left<right?[[0,top],[n,top],[n,right]]:[[0,top],[n,top],[0,left]])
    if(b.level<2){
      w.poly([[0,left-.201],[n,right-.201],[n,right-.128],[0,left-.128]],white,.008,'paint')
      for(const [x,h] of [[0,left],[n-.085,right]])w.fill(x,x+.085,lo,h-.18,.014,white,'paint')
    }
  }
  const near=high-.74*.3235-.126,back=high-8.13*.3235-.126
  const front=low-5.6*.1035-.128,ext=low-6.77*.1035-.128,step=low-.053
  wall(side(11.74,-8.13,-11.72,-8.13),back,back,[
    [.74,5.47,.756,5,1],[6.47,11.16,.756,5,2],
    [12.3,16.99,.756,5,3],[17.99,22.72,.756,5,4]
  ])
  wall(side(-11.72,-8.13,-11.72,-.74),back,near,[[.82,4.79,.786,4,5]])
  wall(side(11.74,-.74,11.74,-8.13),near,back,[[2.6,6.57,.786,4,6]])
  wall(side(-11.72,-.74,-12.72,-.74),step,step)
  wall(side(10.91,-.74,11.74,-.74),step,step)
  wall(side(-12.72,-.74,-12.72,6.77),step,ext,[[.82,3.03,1.63,3,7],[3.87,6.14,1.63,3,8]])
  wall(side(10.91,5.6,10.91,-.74),front,step,[[.87,5.41,.615,4,9]])
  wall(side(-6.16,6.77,-6.16,5.6),ext,front)
  wall(side(-12.72,6.77,-6.16,6.77,0x58786a),ext,ext,[
    [.65,2.15,0,2,10],[3.03,5.74,1.55,3,11]
  ])
  wall(side(-6.16,5.6,10.91,5.6),front,front,[
    [.38,2.38,0,2,12],[2.56,5.49,.415,3,12],[5.92,11.1,.415,5,13],
    [11.53,14.51,.415,3,14],[14.69,16.69,0,2,14]
  ])
  const clear=side(-11.72,-.74,11.74,-.74,white,'paint')
  wall(clear,near,near,Array.from({length:5},(_,j)=>[
    .19+j*4.61,4.66+j*4.61,.158,4,21+j
  ]),low-.106,near-.13)
}

function support(b,f,point,u,v,top,w=.108){
  const [x,z]=point(u,v)
  const y=f.far?top-3.82:b.ground(x,z)-.04
  f.box(u,y,v,w,top-y,w,fascia)
  if(!f.far)b.hit(x,z,w,w)
  if(!f.coarse)f.box(u,y+.035,v,w+.037,.133,w+.037,plinth)
}
function veranda(b,f,q){
  const h=verandaHigh[q.index]
  for(const [l,r,v,a] of [[-12.89,-6.32,8.78,3],[-4.89,11.39,7.64,5]]){
    const top=h-.121*v-.086
    f.box((l+r)/2,top-.182,v,r-l,.182,.13,fascia,fascia,true)
    for(let i=0;i<a;i++){
      const u=l+.085+(r-l-.17)*i/(a-1)
      support(b,f,q.point,u,v,top-.15)
      if(b.level===0)f.line([u,top-.13,v],[u,top+.029,a===3?6.83:5.68],.085,fascia)
    }
  }
}

function links(b,index){
  const f=frame(b,schoolAxes,0)
  // Join the steps of adjacent verandas. Each cover belongs to
  // exactly one building as its district enters and leaves view.
  if(index===0)cover(f,green,[-4.7,39.58,18.16],[.27,39.73,17.26],[.27,40.02,14.98],[-4.7,39.84,15.84])
  if(index===4){
    const p=(u,v)=>[u,40.993+.1058*(u-107)+.0726*(v-21),v]
    cover(f,green,p(107.44,23.79),p(113.55,22.59),p(113.36,20.56),p(107.08,21.81))
  }
  if(index>1)return
  const u=index?56.06:24.65,v=index?15.78:16.05,y=index?40.42:39.91
  cover(f,green,[u,y,v],[u+6.91,y+.432,v+1.158],[u+6.91,y+.71,v-1.275],[u,y+.278,v-2.425])
  if(index)return
  cover(f,green,[27.21,39.892,38.11],[29.64,40.187,38.11],[29.64,40.187,16.19],[27.21,39.892,15.78])
  for(const v of [17.6,22.3,27.13,31.96,36.82]){
    for(const u of [27.39,29.46])support(b,f,schoolPoint,u,v,u<28?39.783:40.052)
  }
}

export function rewaClassrooms(b,r){
  const q=rewaBlock(r)
  if(!q)return false
  const f=frame(b,q.axis,0)
  roofs(f,q)
  walls(b,q)
  veranda(b,f,q)
  links(b,q.index)
  if(q.index===0)schoolShades(b)
  return true
}
