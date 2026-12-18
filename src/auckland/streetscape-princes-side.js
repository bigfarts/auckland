// Crossing and entrances by Old Arts. Planted kerb extensions, split
// paved refuge, street trees, and the iron rail on the park boundary:
// KartaView 3315317, frames 1200378069, 1200377929 and 1200378357.
// Rim and stair positions are in the common ClockTower survey frame.
import {clockFrame,clockPoint,nearPrinces,princeCentre,parkBank,northBank,princesBeds} from './streetscape-princes.js'
import {panel} from './streetscape-signs.js'
import {groundAt} from './streetscape-height.js'
import {receptacle} from './streetscape-seat.js'
const white=0xdaddd0,iron=0x293034,grey=0x92918a
const [x0,z0,a]=clockFrame
const floor=(b,u,v)=>groundAt(b,...clockPoint(u,v))+.132
const place=(b,u,v,angle,draw)=>{
  const [x,z]=clockPoint(u,v)
  if(b.covers(x,z))b.at(x,groundAt(b,x,z)+.132,z,angle-a,draw)
}

function refuge(b,side){
  const start=side<0?5.087:18.816,end=side<0?10.383:13.208
  const [x,z]=clockPoint(princeCentre((start+end)*.5),(start+end)*.5)
  if(!b.covers(x,z))return
  const low=(x,z)=>groundAt(b,x,z)
  // A scooped, whitened nose at the receiving end of each island.
  const ring=[]
  const shape=(d,v)=>{
    const [x,z]=clockPoint(princeCentre(v)+d,v)
    ring.push({x,z,y:low(x,z)+.142})
  }
  const n=b.level?6:12
  for(let i=0;i<=n;i++){
    const t=i*Math.PI/n
    shape(.647*Math.cos(t),start+side*.646*Math.sin(t))
  }
  // Sides run parallel, with a sheared cut for the walking channel.
  for(const sign of [-1,1]){
    if(sign>0)shape(.746,end-.213)
    for(let i=sign>0?5:1;sign>0?i>=1:i<=5;i+=sign>0?-1:1){
      const t=i/6
      shape(.721*sign,start+(end-start)*t)
    }
    if(sign<0)shape(-.746,end+.213)
  }
  const [cx,cz]=clockPoint(princeCentre((start+end)*.5),(start+end)*.5)
  const centre=[cx,low(cx,cz)+.124,cz]
  let prev=ring.at(-1)
  for(const p of ring){
    const inner=q=>{
      const towardX=cx-q.x,towardZ=cz-q.z
      const scale=.136/Math.max(Math.abs(towardX),Math.abs(towardZ)*.354,.1)
      return [q.x+towardX*scale,q.y,q.z+towardZ*scale]
    }
    const l=inner(prev),r=inner(p)
    const at=(q,d)=>[q.x,q.y+d,q.z]
    b.face('kerb',white,at(prev,-.238),at(p,-.238),at(p,0),at(prev,0))
    b.face('kerb',0xe9ead9,at(prev,0),at(p,0),r,l)
    b.face('kerb',0x765d4a,l,r,centre)
    prev=p
  }
  if(b.level===2)return
  // Each support carries a single two-sided disc. The pair of posts
  // align in perspective when seen from the western traffic lane.
  const yaw=side<0?Math.PI+.007:.007
  const v=end+side*.823
  const [px,pz]=clockPoint(princeCentre(v),v)
  b.at(px,low(px,pz)+.132,pz,yaw-a,()=>{
    for(let i=0;i<8;i++){
      b.pipe([0,.3*i-(i?.003:.138),0],[0,.3*(i+1),0],.036,
        i%2?white:iron,'metal',.036,b.level?5:8,false)
    }
    b.pipe([0,2.398,0],[0,2.45,0],.039,iron,'metal')
    b.pipe([0,-.019,0],[0,.107,0],.083,grey,'metal')
    b.box(0,2.317,0,.103,.125,.068,iron,'metal')
    panel(b,{type:'beacon'},0,2.472,.009,.4,.4,true)
    b.hit(0,0,.145,.15)
  })
  const signV=start-side*.706,signU=princeCentre(signV)
  const [sx,sz]=clockPoint(signU,signV)
  b.at(sx,low(sx,sz)+.132,sz,yaw-a,()=>{
    b.box(0,.382,0,.042,.852,.041,grey,'metal')
    b.box(0,.572,.017,.353,.674,.026,0x174980)
    for(const y of [.411,.73])panel(b,{type:'left'},0,y,.053,.304,.304)
    b.hit(0,0,.367,.075)
  })
}

function gardens(b){
  if(b.level===2)return
  // Low enamel-white border along flower beds and wheel guard.
  for(const p of princesBeds){
    let [x,z]=p.at(-1)
    for(const [u,v] of p){
      if(b.covers((x+u)*.5,(z+v)*.5)){
        const y=groundAt(b,x,z)+.162,h=groundAt(b,u,v)+.162
        b.line(x,y,z,u,h,v,.154,.115,white,'kerb')
      }
      x=u;z=v
    }
  }
}

function brace(b,u,v,y,high,post){
  const h=high-y
  const r=post?.063:.024
  b.box(u,y+h*.5,v,r,h,r,iron,'metal')
  if(post&&!b.level){
    b.box(u,high-.056,v,r*1.37,.061,r*1.37,iron,'metal')
    b.pipe([u,high-.008,v],[u,high+.087,v],.046,iron,'metal',.017,5)
  }
}

function wrought(b,u,v,q,t,y0,y1,h=.87){
  const n=Math.max(1,Math.round((t-v)/.143))
  const p=i=>[u+(q-u)*i/n,y0+(y1-y0)*i/n,v+(t-v)*i/n]
  for(const d of [.089,h-.074])b.line(u,y0+d,v,q,y1+d,t,.034,.029,iron,'metal')
  if(b.level===2)return
  for(let j=0;j<n;j++){
    if(b.level&&j%2)continue
    const [x,y,z]=p(j)
    brace(b,x,z,y+(j?.069:-.047),y+h+(j?.008:.084),!j)
    if(!b.level&&j&&j%3===2){
      const d=.052,m=y+h*.66
      b.line(x,m-d,z,x,m,z-d,.017,.016,iron,'metal')
      b.line(x,m,z-d,x,m+d,z,.017,.016,iron,'metal')
      b.line(x,m+d,z,x,m,z+d,.017,.016,iron,'metal')
      b.line(x,m,z+d,x,m-d,z,.017,.016,iron,'metal')
    }
  }
}

function parkSide(b){
  b.at(x0,0,z0,-a,()=>{
    for(const bank of [parkBank,northBank])for(let j=1;j<bank.length;j++){
      const [start,x,,y]=bank[j-1],[end,z,,h]=bank[j],n=Math.ceil((end-start)/2.437)
      const loc=i=>[start+(end-start)*i/n,x+(z-x)*i/n,y+(h-y)*i/n+.255]
      for(let i=0;i<n;i++){
        const [v,u,low]=loc(i),[t,q,high]=loc(i+1)
        if(!b.covers(...clockPoint((u+q)*.5,(t+v)*.5)))continue
        wrought(b,u,v,q,t,low,high,bank===parkBank?.782:.564)
        if(!b.level){
          b.line(u+.053,low-.139,v,q+.053,high-.139,t,.098,.082,0xb4aa8f,'aggregate')
          b.line(u+.064,low-.199,v,q+.064,high-.199,t,.061,.135,0x999078,'aggregate')
        }
      }
    }
    for(const [l,r,left,right] of [[9.74,21.778,-41.35,-41.66],[30.46,79.674,-41.96,-42.28]]){
      const n=Math.ceil((r-l)/2.53)
      const loc=i=>[l+(r-l)*i/n,left+(right-left)*i/n]
      for(let i=0;i<n;i++){
        const [v,u]=loc(i),[t,q]=loc(i+1)
        if(!b.covers(...clockPoint((u+q)*.5,(v+t)*.5)))continue
        wrought(b,u,v,q,t,floor(b,u,v)-.018,floor(b,q,t)-.018,1.179)
        b.hit((u+q)*.5,(t+v)*.5,.058,t-v)
      }
    }
  })
  if(b.level===2)return
  for(const [u,v] of [[-42.032,23.622],[-42.292,25.712],[-42.47,27.887],[-42.61,29.846]]){
    place(b,u,v,0,()=>{
      b.box(0,.337,0,.176,.862,.178,0x926e46,'siding')
      b.box(0,.76,0,.18,.04,.18,0xb39976,'siding')
      b.box(0,.624,0,.179,.088,.185,0xede0c3)
      b.hit(0,0,.185,.185)
    })
  }
  place(b,-37.259,18.957,Math.PI*.5,()=>receptacle(b,17381))
}
export function princesDetail(b){
  if(!nearPrinces(b.cx,b.cz,b.size*.5+6))return
  refuge(b,-1)
  refuge(b,1)
  gardens(b)
  parkSide(b)
}
