// St Mary's, Northcote. Twelve roof hips above a continuous circular
// plan. The 1 m surface survey also picks up the south gallery canopy.
// https://commons.wikimedia.org/wiki/File:St_Mary%27s_Catholic_Church%2C_Northcote%2C_from_left.jpg
import {shade} from '../mesh.js'
import {elevation} from './architecture-elevation.js'
import {field,sill} from './architecture-public-foyer.js'
import {mary} from './architecture-public-walk.js'

const wool=0xdad8cc,frame=0xc1c4bf,brick=0x9b5038,steel=0x6b6d6e
const bronze=0x704531,graphite=0x45433f,deep=0x323c41
const edge=7.184,mid=3.633,peak=12.534

function windows(b,w,a,h,seed){
  const l=-w*.5,r=-l,k=(h+a)*.5
  field(b,l-.07,r+.07,a-.038,h+.039,.023,deep)
  elevation(b,l,a,r,h,.037,16,seed,deep,1,3,.466)
  if(b.level>1)return
  for(let i=0;i<=3;i++)sill(b,l+w*i/3,k,.044,h-a,.067,frame)
  for(let i=1;i<=2;i++)sill(b,0,a+(h-a)*i/3,w,.031,.052,frame)
  sill(b,0,a,w+.141,.079,.128,frame)
}
function face(b,e,i,base){
  const l=-e.w*.5,r=-l
  const floor=Math.min(-.587,b.ground(e.cx+.279*e.nx,e.cz+.279*e.nz)-base-.386)
  field(b,l,r,floor,mid,.001,brick,'archBrick',[.599,.599,.946,.946])
  field(b,l,r,mid,edge,.002,wool,'plaster',[.836,.836,.717,.717])
  sill(b,0,mid-.031,e.w+.042,.164,.192,0x855943)
  if(i===19){
    windows(b,1.901,.136,2.782,13)
    sill(b,0,.378,1.896,.296,.069,bronze)
    for(const sign of [-1,1])sill(b,sign*.096,1.187,.034,.523,.061,steel,.143)
  }else if(i%3===1){
    windows(b,1.231,.381,mid-.132,i*15+171)
    windows(b,1.262,mid+.094,edge-.098,i*15+172)
  }
}

function roof(b){
  const radius=12.113
  const pt=(a,r,y)=>[r*Math.sin(a),y,r*Math.cos(a)]
  const apex=[0,peak,0]
  const end=(a)=>pt(a,radius,edge)
  for(let i=0;i<12;i++){
    const t=(i-.036)*Math.PI/6,u=t+Math.PI/6
    const p=end(t),q=end(u),width=Math.hypot(p[0]-q[0],p[2]-q[2])
    const len=Math.hypot(radius,peak-edge)
    b.face('roof',i%2?0x9c9d9a:0x929899,p,q,apex,null,[0,0,width/.615,0,width/1.23,len/.615])
    b.face('paint',shade(frame,.74),p,pt(t,11.294,edge-.068),pt(u,11.294,edge-.068),q)
    b.line(...p,...q,.106,.144,steel)
    b.line(...p,...apex,.089,.102,graphite)
    if(b.level)continue
    for(let k=1;k<=9;k++){
      const x=p[0]+(q[0]-p[0])*k/10,z=p[2]+(q[2]-p[2])*k/10
      b.line(x,edge+.023,z,.123*x,peak-(peak-edge)*.123+.027,.123*z,.026,.031,steel)
    }
  }
  const top=peak+2.736
  b.pipe([0,peak-.136,0],[0,peak+.516,0],.571,steel,'paint',.452,12,true)
  for(let j=0;j<12;j++){
    const t=j*Math.PI/6
    b.pipe(pt(t,.516,peak+.236),pt(t,.786,peak+.875),.039,steel,'paint',.068,5,true)
  }
  b.box(0,top-1.117,0,.109,2.314,.095,graphite)
  b.box(0,top-.716,0,1.841,.104,.095,graphite)
}

function portico(b,base){
  const {half:w,end:d}=mary,low=2.899
  for(const s of [-1,1]){
    const x=s*w
    const p=b.worldPoint(x,0,d-.254)
    const grade=b.ground(p.x,p.z)-base-.216
    b.box(x,(low+grade)*.5,d-.254,.503,low-grade,.551,brick,'archBrick')
    b.box(x,low-.179,d*.5,.257,.314,d+.229,bronze,'paint',.647)
    b.box(x,low-.043,d*.5,.333,.179,d+.318,steel)
    for(let i=0;i<4;i++){
      const z=d*(i+.5)/4
      b.box(x*.872,low-.211,z,.14,.213,.176,bronze)
    }
  }
  b.box(0,low-.047,d*.5,2*w+.276,.169,d+.254,0x838886,'roof')
  b.box(0,low-.179,d+.081,2*w+.603,.431,.189,0x543527)
  if(b.level<2){
    for(let j=1;j<=6;j++)b.box(0,low-.173,d*j/7,2*w,.098,.131,bronze)
    for(let j=0;j<3;j++)b.box(0,low-.19,d*(j+.5)/3,.529,.056,.137,0xddcba8,'archLantern')
  }
  if(!b.level)b.label('MY SOUL GLORIFIES THE LORD',0,low-.192,d+.189,
    2*w+.383,.309,0xf0ce87,bronze,'vinyl')
}

export function northcoteChurch(b,m,lines,base){
  for(const [i,e] of lines.entries())b.at(e.cx,base,e.cz,e.yaw,()=>face(b,e,i,base))
  b.at(m.x,base,m.z,0,()=>roof(b))
  b.at(mary.x,base,mary.z,0,()=>portico(b,base))
  return true
}
