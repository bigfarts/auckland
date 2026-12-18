import {druryLotAt,druryMasts,druryBays,dropOff} from './station-drury-bays.js'
import {druryLot,lotPoint} from './station-drury-grade.js'
import {groundAt} from './streetscape-height.js'
import {panel} from './streetscape-signs.js'

const basalt=0x313b43,alloy=0x949894,cap=0xa5abad
const parkFace=Math.atan2(druryLot.c,druryLot.s)
function mast(b,{x,z,y,yaw,h,heads}){
  if(!b.covers(x,z))return
  const skirt=groundAt(b,x,z)+.132-y
  b.hit(x,z,.348,.348,yaw)
  b.at(x,y,z,yaw,()=>{
    b.pipe([0,-.04,0],[0,h+.134,0],.104,basalt,'metal',.068,b.level?5:9)
    b.box(0,skirt+.093,0,.398,.303,.398,0xaaa696,'kerb',.72)
    if(!b.level){
      b.box(0,skirt+.251,0,.277,.027,.277,basalt,'metal')
      for(const a of [-.112,.112])for(const d of [-.112,.112])
        b.box(a,skirt+.274,d,.029,.033,.029,alloy,'metal')
      b.pipe([0,skirt+.244,0],[0,1.277,0],.139,basalt,'metal',.116,9)
      b.box(.002,.981,.118,.117,.332,.017,0x414c58,'metal')
      b.box(.002,1.032,.129,.047,.033,.007,0xc8b56c,'metal')
    }
    for(const head of heads)b.at(0,h,0,head[4]-yaw,()=>{
      b.box(0,.062,.482,.067,.081,.891,basalt,'metal')
      b.box(0,.075,1.021,.349,.129,.556,basalt,'metal')
      b.box(0,0,1.026,.298,.021,.491,0xfff7ea,'stationLight')
      if(!b.level){
        b.box(0,.149,1.024,.308,.031,.511,0x444f58,'metal')
        b.line(0,-.218,0,0,.033,.626,.043,.052,basalt,'metal')
      }
    })
  })
}

function plate(b,u,v,yaw,disabled,arrow){
  const [x,z]=lotPoint(u,v)
  if(!b.covers(x,z))return
  const y=groundAt(b,x,z)+.132
  const face={type:'park',msg:disabled?'':'5',extra:{disabled,arrow,time:disabled?'':'8am – 6pm'}}
  b.hit(x,z,.093,.093,yaw)
  b.at(x,y,z,yaw,()=>{
    b.pipe([0,-.069,0],[0,2.096,0],.031,alloy,'metal',.027,b.level?5:9)
    panel(b,face,0,1.897,.057,.316,disabled?.461:.552)
    if(!b.level){
      b.pipe([0,-.022,0],[0,.047,0],.074,0x707474,'metal',.065,9)
      b.pipe([0,2.094,0],[0,2.118,0],.031,cap,'metal',.027,9)
      for(const h of [1.747,2.011])b.box(0,h,.016,.113,.042,.047,cap,'metal')
    }
  })
}

// A low concrete nib follows the actual edge of the paved shape. Open
// the full eastern driveway, western paths and southern drop-off. At
// each open end feather the final pour down to the drainage channel.
const faceShape=[[0,-.044],[0,.098],[.019,.121],[.143,.121],[.163,.107],[.163,-.049]]
const pourColours=[0xa6a495,0xc4c2b5,0xccc8ba,0xb9b6ac,0x96958d]
function perimeter(b,sheet){
  if(b.level>1)return
  const p=sheet.a[34][2]
  const xy=i=>[sheet.x+p[i*2]*.1,sheet.z+p[i*2+1]*.1]
  const edge=(i,t=0)=>{
    const [x,z]=xy(i),[u,v]=xy(i+1),d=Math.hypot(u-x,v-z)
    return [x+t*(u-x)/d,z+t*(v-z)/d]
  }
  // Normals point out from this clockwise boundary towards grass.
  function lay(points){
    const normals=[]
    for(let i=1;i<points.length;i++){
      const dx=points[i][0]-points[i-1][0],dz=points[i][1]-points[i-1][1]
      const d=Math.hypot(dx,dz)
      normals.push([-dz/d,dx/d,d])
    }
    const joins=points.map((_,j)=>{
      const a=normals[j-1]||normals[0],c=normals[j]||normals.at(-1)
      const dot=1+a[0]*c[0]+a[1]*c[1]
      return [(a[0]+c[0])/dot,(a[1]+c[1])/dot]
    })
    for(let i=0;i<normals.length;i++){
      const [x,z]=points[i],[u,v]=points[i+1],d=normals[i][2]
      const [nx,nz]=joins[i],[mx,mz]=joins[i+1]
      const n=Math.round(d/2.82)||1
      const slices=b.level?2:4
      const section=t=>{
        const a=x+(u-x)*t,c=z+(v-z)*t
        const h=groundAt(b,a,c)+.132
        const height=Math.min(1,i?1:d*t*1.34,i+1===normals.length?d*(1-t)*1.34:1)
        return faceShape.map(([w,r])=>[a+(nx+t*(mx-nx))*w,h+(r<0?r:r*height),c+(nz+t*(mz-nz))*w])
      }
      let last
      for(let j=0;j<n;j++){
        const ends=b.level?[0,.5,1]:[0,.25,.5,.75,.995,1]
        let t=j/n
        for(let k=1;k<ends.length;k++){
          const f=(j+ends[k])/n,mid=(t+f)*.5
          if(b.covers(x+(u-x)*mid,z+(v-z)*mid)){
            const next=section(f)
            last??=section(t)
            for(let l=0;l<5;l++){
              const tint=k>slices?0x77766c:pourColours[l]
              b.face('kerb',tint,last[l],last[l+1],next[l+1],next[l])
            }
            last=next
          }else last=null
          t=f
        }
      }
    }
  }
  lay([edge(5,46.69),xy(6),xy(7),xy(8),xy(9),edge(9,32.77)])
  lay([edge(9,41.977),xy(0),xy(1),xy(2),edge(2,2.32)])
}

export function druryParkingFixtures(b){
  const sheet=druryLotAt(b,4)
  if(!sheet)return
  perimeter(b,sheet)
  for(const p of druryMasts())mast(b,p)
  if(b.level>1)return
  // Paired signs are beyond the footway, away from passenger doors
  // and the open ends of the four yellow transfer strips.
  for(const p of druryBays())if(p.use==='mobility'&&!(p.index%2)){
    const v=p.b+(p.index===8?p.pitch*.5:p.pitch+.65)
    plate(b,-1.743,v,parkFace,true,0)
  }
  const {u,pitch,count}=dropOff
  for(const d of [0,.5,1])plate(b,u+d*count*pitch,-3.757,parkFace+Math.PI*.5,false,2*d-1)
}
