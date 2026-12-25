// Auckland 2024, BA32 4706 and 4205. Each elliptical opening goes right
// through the stonework, including the oblique passages at Jellicoe Park.
import {monumentPoint} from './monument-sites.js'

const basalt='basaltWall',shade=0x433931,cap=0x645549
// Reddish, smaller scoria at Jellicoe Park, grey rough blocks under
// the tree cover at Marivare. Lichen lightens the raised areas further.
const red=[0x594438,0x653d30,0x493b33,0x50413b,0x694236,0x423734,0x61453a,0x4d4b3f]
const grey=[0x746854,0x565047,0x666051,0x524c3e,0x595443,0x4e463e,0x666354,0x545338]
const low=[.68,.69,1,.98]

export function scoriaGate(b,m){
  const {depth:d,top,shear:s,eave,wing}=m
  const tones=wing?red:grey,small=m.smallRubble
  const at=(u,h,v)=>monumentPoint(m,u-s*v,h,v)
  // Keep one metric projection across adjacent spandrel and pier
  // panels. Wrap the inside of each vault by cumulative arc length.
  function face(t,a,c,e,f,ao,finish=basalt,uv){
    if(!uv&&finish===basalt){
      const vertices=f?[a,c,e,f]:[a,c,e]
      const side=f&&a[0]===c[0]&&a[0]===e[0]
      const horizontal=f&&a[1]===c[1]&&f[2]!==a[2]&&!side
      uv=vertices.flatMap(([x,h,v])=>{
        const u=side?v:x,w=horizontal?v:h
        return [1.52*u+.31*w+.224*v,1.51*w-.37*u-.113*v]
      })
    }
    b.face(finish,t,at(...a),at(...c),at(...e),f&&at(...f),uv,ao)
  }
  // The front and back rims rise above the rubble-filled core.
  const crown=a=>eave+(top-eave)*Math.max(0,1-Math.abs(a)/(wing?2.445:1.052))
  const stone=wing?0x42332c:0x474337
  function block(l,r,v,w,base,y,tilt=0){
    const a=[l,y+tilt,w],c=[r,y+tilt,w],e=[r,y,v],f=[l,y,v]
    face(stone,[l,base,w],[r,base,w],c,a,low)
    face(shade,[r,base,v],[l,base,v],f,e,low)
    face(shade,[r,base,w],[r,base,v],e,c,low)
    face(shade,[l,base,v],[l,base,w],a,f,low)
    face(cap,a,c,e,f)
  }
  let seed=wing?587:1421
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  // Broad, interlocking faces against a continuous mortar bed. Keep
  // the ridge shallow, with shaded undercuts at the bottom of each rock.
  function rock(u,h,v,w,r,sign,angle=0,coping=false,clip=null){
    const c=Math.cos(angle),q=Math.sin(angle)
    const point=(x,y,t)=>{
      const local=x*w*c-y*r*q,high=x*w*q+y*r*c
      if(coping)return [u+local,h+t,v+high]
      // The dressed edges of the smaller arch return almost flush to
      // the pier. Keep its facing stones inside the jambs and coping.
      if(clip)return [Math.max(clip[0]-.008,Math.min(clip[1]+.008,u+local)),
        Math.min(h+high,clip[2]-.009),v+sign*t]
      return [u+local,Math.min(h+high,top-.026),v+sign*t]
    }
    const tint=tones[Math.floor(random()*tones.length)]
    const relief=(.064+random()*(wing?.066:.079))*(small?.422:1)
    const left=point(-.68+random()*.29,random()*.44-.17,relief)
    const right=point(.383+random()*.326,random()*.48-.211,relief*(.611+random()*.506))
    const corner=(x,y)=>point(x*(.84+random()*.312),y*(.843+random()*.312),-.006)
    const edge=[corner(1,.28),corner(.65,1),corner(-.78,.97),corner(-1,-.33),
      corner(-.63,-1),corner(.813,-.91)]
    const tri=(a,c,e,i)=>sign>0?face(tint,a,c,e,null,i):face(tint,c,a,e,null,i)
    for(let i=0;i<6;i++)tri(edge[i],edge[(i+1)%6],i>0&&i<4?left:right,
      [i>2?.559:.791,i>2?.616:.848,1])
    tri(edge[1],left,right,[.812,1,1])
    tri(edge[4],right,left,[.537,1,1])
  }
  function rubble(l,r,y,inside,sign){
    for(let base=.013;base<y-.07;){
      const dy=(small?.245:wing?.321:.355)*(sign<0?1.423:1)*(.727+random()*.58)
      const h=base+dy/2
      for(let a=l;a<r-.072;){
        const span=(small?.307:wing?.556:.431)*(sign<0?1.258:1)*(.629+random()*.793)
        const w=r-a-span<.157?r-a:span,x=a+w/2
        // Undulate adjacent courses together. On the deep piers of
        // the single arch the joints turn almost fully across a row.
        const t=h+(.073*Math.sin(x*4.66+h)+dy*(random()-.5)*.37)*(small?.663:wing?.89:1.38)
        if(t>=inside(x)){
          if(small){
            if(t<y-.036)rock(x,t,sign*d,w*.578,dy*.603,sign,random()-.5,false,[l,r,y])
          }else rock(x,t,sign*d,w*.68,dy*.711,sign,(random()-.5)*(wing?.881:1.88))
        }
        a+=w
      }
      base+=dy
    }
  }
  for(const [l,r] of m.piers){
    const end=wing&&Math.abs(l+r)>12
    const y=end?wing:eave
    block(l,r,-d,d,-.563,y)
    if(!b.level)for(const sign of [1,-1])rubble(l,r,y,()=>0,sign)
  }
  for(const [u,riseRadius,spring,rise] of m.arches){
    const side=u!==0
    const count=b.level===3?8:b.level===2?12:b.level?18:24
    const point=(i,v)=>[u-riseRadius*Math.cos(Math.PI*i/count),spring+rise*Math.sin(Math.PI*i/count),v]
    if(!b.level){
      const vault=x=>spring+rise*Math.sqrt(Math.max(0,1-((x-u)/riseRadius)**2))+.23
      for(const sign of [1,-1])rubble(u-riseRadius,u+riseRadius,side?wing:eave,vault,sign)
    }
    let roll=spring
    for(let i=0;i<count;i++){
      const a=point(i,d),c=point(i+1,d),e=point(i+1,-d),f=point(i,-d)
      const h=side?wing:crown(a[0]),j=side?wing:crown(c[0])
      const p=[a[0],h,d],q=[c[0],j,d],t=[e[0],j,-d],w=[f[0],h,-d]
      face(stone,a,c,q,p,low)
      face(stone,e,f,w,t,low)
      const next=roll+Math.hypot(c[0]-a[0],c[1]-a[1])
      face(shade,f,e,c,a,[.76,.69,.81,.84],basalt,
        [-d*1.744,roll*1.51,-d*1.744,next*1.51,d*1.744,next*1.51,d*1.744,roll*1.51])
      roll=next
      face(cap,p,q,t,w)
      if(b.level>=2)continue
      const dx=c[0]-a[0],dy=c[1]-a[1],length=Math.hypot(dx,dy)
      const along=Math.atan2(dy,dx)
      const scale=.106+random()*.048
      const x=(a[0]+c[0])/2-scale*dy/length,y=(a[1]+c[1])/2+scale*dx/length
      for(const sign of [1,-1])rock(x,y,sign*d,length*.663,.148+random()*.085,sign,along)
    }
  }
  for(const [u,v,w,r,h] of m.returns){
    block(u-w,u+w,v-r,v+r,-.385,h,wing?-.298:-.094)
    if(!b.level&&!wing){
      const n=Math.ceil(r*2/.268)
      for(let k=0;k<n;k++){
        const t=(k+.5)/n
        rock(u,h-.094*t,v-r+2*r*t,w*1.28,.184,-1,random()*.28-.14,true)
      }
    }
  }
  if(b.level===3)return
  // Tapered inset tablets with contrasting surrounds. No inscriptions.
  function stoneTablet(u,y,v,w,h,tint){
    const panel=(half,height,z,t)=>face(t,[u-half*.81,y-height,z],[u+half*.81,y-height,z],
      [u+half,y+height,z],[u-half,y+height,z],null,'ashlar')
    block(u-w*.818,u+w*.818,v-.04,v+.144,y-h,y+h)
    panel(w+.022,h+.025,v+.149,shade)
    panel(w,h,v+.156,tint)
  }
  if(m.tablet)return stoneTablet(...m.tablet)
  if(wing){
    stoneTablet(0,4.394,d,.474,.426,0x898378)
    for(const [a,v] of m.bollards){
      const point=h=>at(a,h,v)
      b.pipe(point(-.248),point(.968),.047,0x373639,'metal',.043,b.level?6:10)
      if(b.level<2){
        b.pipe(point(.765),point(.842),.048,0xb8b7ac,'metal',.048,8)
        b.pipe(point(.959),point(.997),.055,0x4b4947,'metal',.037,8)
      }
    }
    const [a,v]=m.returns[0]
    face(0x48423d,[a-.48,.239,v+.27],[a+.48,.239,v+.27],
      [a+.48,.473,v-.35],[a-.48,.473,v-.35],null,'metal')
  }else{
    stoneTablet(0,2.848,d,.478,.329,0x706c64)
    for(const [x,z,w,r] of m.lights){
      stoneTablet(Math.sign(x)*1.906,2.148,d,.368,.409,0xaaa599)
      b.at(m.x,m.y,m.z,m.yaw,()=>{
        b.box(x,.252,z,w*2,.636,r*2,0x99988c,basalt)
        // Slender galvanised mesh guards over a tilted floodlight.
        // The daylight between the wires is open on all four sides.
        b.box(x,.609,z,.258,.064,.201,0x504d48,'metal')
        b.at(x,.749,z,0,()=>{
          b.box(0,0,0,.29,.167,.162,0x4b4945,'metal')
          b.box(0,.089,0,.249,.024,.141,0xbac1b9,'metal')
        },.473)
        if(!b.level){
          function wire(a,c,e,f){
            b.face('metal',0xc4c5bc,a,c,e,f)
            b.face('metal',0x888984,f,e,c,a)
          }
          const q=.234,f=.003
          b.at(x,.585,z,0,()=>{
            for(let j=0;j<4;j++)b.at(0,0,0,j*Math.PI/2,()=>{
              for(let i=-6;i<=6;i++){
                const u=i*q/6,h=u+q
                wire([u-f,0,q],[u+f,0,q],[u+f,2*q,q],[u-f,2*q,q])
                wire([-q,h-f,q],[q,h-f,q],[q,h+f,q],[-q,h+f,q])
                if(j<2)wire([-q,2*q,u+f],[q,2*q,u+f],[q,2*q,u-f],[-q,2*q,u-f])
              }
            })
          })
        }
      })
    }
  }
}
