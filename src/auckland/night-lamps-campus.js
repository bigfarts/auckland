import {princesPosts} from './night-lamps-campus-sites.js'
import {campusPathLights,alfredPosts} from './night-lamps-campus-paths.js'
import {chevron} from './night-lamps-chevron.js'
import {groundAt} from './streetscape-height.js'
import {V,rgb} from '../mesh.js'

// The two bronze-framed wall lamps flanking the Princes Street entrance.
// The stone corbel is part of the host wall. Build each leaded glass
// panel, frame and bracket about the measured centre of its backplate.
const bronze=0x453a2d,ridge=0x7a6548,patina=0x4d5044,bracket=0x372f28
export function bronzeLantern(b,x,y,z,yaw){
  if(b.level===3)return
  const d=.184
  b.at(x,y,z,yaw,()=>{
    b.box(0,0,.018,.112,.384,.047,bracket,'metal')
    for(const h of [-.221,.221]){
      b.box(0,h,.051,.053,.053,.147,bronze,'metal')
      if(!b.level)b.line(0,h*.57,.03,0,h,.128,.021,.018,patina,'metal')
    }
    const edge=(h,r,r2,t,col)=>b.pipe([0,h,d],[0,h+t,d],r,col,'metal',r2,8)
    const p=(i,r,h)=>[r*Math.sin(i*Math.PI*.25),h,d+r*Math.cos(i*Math.PI*.25)]
    for(let j=0;j<8;j++){
      const i=j-.5
      const honey=[0xe9cb91,0xeacc8b,0xdfbb82,0xe1c28c][j%4]
      b.face('archSign',honey,p(i,.093,-.231),p(i+1,.093,-.231),p(i+1,.093,.247),p(i,.093,.247))
      b.pipe(p(i,.093,-.239),p(i,.093,.247),.011,bronze,'metal',.012,5,false)
      if(!b.level){
        b.pipe(p(i,.104,-.226),p(i,.104,.242),.0037,ridge,'metal',.0037,4,false)
        for(const h of [-1,1]){
          const u=h>0?.244:-.227
          b.pipe(p(i,.096,u),p(i+.5,.091,u-h*.057),.005,bronze,'metal',.004,4,false)
          b.pipe(p(i+1,.096,u),p(i+.5,.091,u-h*.057),.005,bronze,'metal',.004,4,false)
        }
      }
    }
    edge(-.302,.028,.114,.049,bronze)
    edge(-.253,.114,.109,.027,patina)
    edge(.242,.106,.119,.027,patina)
    edge(.269,.119,.029,.057,bronze)
    edge(.326,.034,.013,.047,ridge)
    edge(-.371,.013,.036,.069,ridge)
    if(!b.level){
      for(const h of [-.252,.263])edge(h,.121,.121,.008,ridge)
      edge(-.361,.024,.024,.022,bronze)
      edge(.333,.029,.019,.016,patina)
    }
    const at=b.worldPoint(0,0,d)
    b.canopyLights??=[]
    b.canopyLights.push([at.x,at.z,at.y,2.41,yaw,1,6])
  })
}

const galvanised=0x9da4a4,collar=0x677476,enamel=0x25282a,white=0xe5e1d6

// The two faces of the flat orange disc face approaching traffic.
// Its clamp sits to the footpath side of the striped post, leaving
// the outreach over the first lane unobstructed.
function belisha(b){
  const z=-.277,h=2.624
  const side=(r,x1,x2,col)=>b.pipe([x1,h,z],[x2,h,z],r,col,'paint',r,b.level?10:24)
  side(.204,-.009,.009,collar)
  side(.2,-.013,.013,0xff6519)
  if(!b.level){
    for(const y of [h-.088,h+.09]){
      b.pipe([0,y-.016,0],[0,y+.016,0],.089,collar,'metal',.089,10)
      b.box(0,y,-.087,.013,.029,.126,collar,'metal')
      b.pipe([-.026,y,-.117],[.026,y,-.117],.007,galvanised,'metal',.007,6)
    }
  }
}

function outreach(b,{angle,h,reach},yaw,base,small,local){
  b.at(0,0,0,angle-yaw,()=>{
    const top=h+.101,finish=reach-.301
    const r=small?.059:.05,n=b.level?4:8,sides=b.level?5:8
    let prior=[0,base-.015,0]
    // Quadratic bend tangent to the pole and the raised spigot.
    for(let j=1;j<=n;j++){
      const t=j/n
      const y=base+(top-base)*(1-(1-t)**2)-finish*t*(1-t)*.407
      const q=[0,y,finish*t*t]
      b.pipe(prior,q,r-.014*(j-1)/n,galvanised,'metal',r-.014*t,sides,false)
      prior=q
    }
    // Keep the underside exactly coincident with the deferred optic.
    const cover=small?0x687174:0x777e80
    b.box(0,h+.073,reach-.033,.32,.094,.628,cover,'metal')
    b.box(0,h+.018,reach,.269,.026,.402,collar,'metal')
    if(local){
      // A streamed pole carries its own optical centre. The surveyed
      // Princes Street poles instead use their city-wide light records.
      b.box(0,h+.008,reach,.21,.016,.328,0xf4f4dc,'archLantern')
      const p=b.worldPoint(0,h,reach)
      b.canopyLights??=[]
      b.canopyLights.push([p.x,p.z,p.y,h,angle,1.094,9])
    }else b.box(0,h+.008,reach,.21,.016,.328,small?0xf6f5db:0xd5d9ce)
    if(b.level)return
    b.box(0,h+.131,reach-.036,.238,.036,.463,galvanised,'metal')
    b.box(0,h+.105,reach+.267,.236,.037,.103,cover,'metal')
    b.box(0,h+.045,reach-.262,.203,.054,.127,collar,'metal')
    b.pipe([0,top-.014,finish-.123],[0,top+.021,finish+.038],r+.017,collar,'metal',r+.024,8)
    b.pipe([0,h+.148,reach-.182],[0,h+.183,reach-.182],.031,0x344450,'paint',.035,8)
    for(let i=-3;i<=3;i++)b.box(0,h+.155,reach+.056+i*.039,.201,.014,.012,cover,'metal')
  })
}

function streetPost(b,p,local=false){
  const {x,z,yaw,heads,crossing}=p
  const y=local?groundAt(b,x,z)+.132:p.y
  const top=local?5.942:crossing?4.423:6.805
  const n=b.level?5:10
  const stem=(a,d,r,t,tint)=>b.pipe([0,a,0],[0,d,0],r,tint,'metal',t,n,false)
  b.at(x,y,z,yaw,()=>{
    if(crossing){
      // NZTA's 300 mm bands continue behind the side-mounted disc.
      stem(-.21,0,.108,.092,collar)
      for(let j=0;j<9;j++)
        stem(j*.3,(j+1)*.3,.092-.002*j,.09-.002*j,j&1?white:enamel)
      stem(2.7,top,.074,.059,galvanised)
      belisha(b)
    }else{
      stem(-.267,top,.113,.064,galvanised)
      stem(-.073,.257,.132,.118,collar)
      if(!b.level){
        b.box(0,.886,.097,.126,.484,.028,collar,'metal')
        b.box(0,.886,.112,.113,.466,.016,galvanised,'metal')
        b.box(0,.709,.123,.02,.016,.012,enamel)
        b.box(0,1.896,.101,.062,.139,.01,white)
        for(let i=0;i<4;i++)b.box(0,1.86+i*.017,.107,.043,.009,.004,collar)
      }
    }
    stem(top-.085,top+.036,.081,.076,collar)
    for(const head of heads)outreach(b,head,yaw,top,crossing,local)
    b.hit(0,0,.218,.218)
  })
}

// Opal globes at the Library forecourt and beside Old Government House.
// Keep the sphere closed and carry smooth normals through the close
// version. A slightly darker heel seats it in the steel retaining ring.
const globes=[
  [1779.303,-552.754,3.788,.268],
  [1778.168,-565.691,3.61,.256],
  [1869.411,-722.038,2.884,.236],
  [1854.150,-743.233,2.884,.236]
]
function opal(b,x,z,h,r){
  const y=groundAt(b,x,z)
  const green=0x2b3836,iron=0x202826,sides=b.level?8:16,rows=b.level?5:10
  b.at(x,y,z,0,()=>{
    const heel=h-.883*r
    function turned(a,d,r,t,col){
      b.pipe([0,a,0],[0,d,0],r,col,'metal',t,b.level?6:10)
    }
    turned(-.155,.119,.102,.087,iron)
    turned(.119,.272,.087,.055,green)
    turned(.272,heel-.063,.055,.046,green)
    turned(heel-.063,heel-.028,.046,.542*r,iron)
    turned(heel-.028,heel,.542*r,.562*r,green)
    if(!b.level){
      turned(.117,.145,.094,.094,iron)
      turned(.382,.397,.063,.063,iron)
      turned(heel-.006,heel+.009,.561*r,.549*r,collar)
      b.box(0,.861,.051,.067,.249,.017,iron,'metal')
      b.box(0,.859,.057,.057,.231,.014,green,'metal')
    }
    const batch=b.batch('archSign'),tint=rgb(0xffefd4)
    const start=batch.p.length/3
    for(let j=0;j<=rows;j++){
      const angle=-1.105+(1.105+Math.PI*.5)*j/rows
      const q=Math.sin(angle),m=Math.cos(angle)
      for(let i=0;i<sides;i++){
        const a=2*Math.PI*i/sides
        const n=V(m*Math.sin(a),q,m*Math.cos(a))
        b.vert(batch,V(r*n.x,h+r*q,r*n.z),n,tint,i/sides,j/rows,.927+.083*q)
        if(!j)continue
        const p=start+j*sides+i,next=start+j*sides+(i+1)%sides
        batch.i.push(p-sides,next-sides,p)
        if(j<rows)batch.i.push(next-sides,next,p)
      }
    }
    b.hit(0,0,.161,.161)
    b.canopyLights??=[]
    b.canopyLights.push([x,z,y+h,h,0,r,7])
  })
}

export function campusLampPosts(b){
  const pad=b.size*.5
  if(b.cx<1630-pad||b.cx>1985+pad||b.cz< -839-pad||b.cz> -368+pad)return
  for(const p of princesPosts)if(b.covers(p.x,p.z))streetPost(b,p)
  for(const p of alfredPosts)if(b.covers(p.x,p.z))streetPost(b,p,true)
  for(const [x,z,h,r] of globes)if(b.covers(x,z))opal(b,x,z,h,r)
  campusPathLights(b)
  chevron(b)
}
export {glennLights} from './night-lamps-glenn.js'
export function houseLantern(b){
  if(b.level>=2)return
  const at=b.worldPoint(0,41.464,-3.647)
  b.canopyLights??=[]
  b.canopyLights.push([at.x,at.z,at.y,3.223,Math.PI-.94133,.873,6])
}
