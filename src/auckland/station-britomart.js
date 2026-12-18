import {stations,groundPoint} from './station-index.js'
import {stationInterior} from './station-chambers.js'
import {entranceSign,exitSign,ticketGates,beacon} from './station-entrance-details.js'
import {guard} from './station-passages.js'

const [s]=stations.get('Waitemata')
const floor=3.696,cream=0xe1ddcf,trim=0xc7c3b8,iron=0x3f474d
const dark=0x213343,steel=0x9ea6a9,warm=0xf3e5d3
const at=(b,x,v)=>b.covers(...groundPoint(s,x,v))
const glass=0x759399
const centre=9.824
const posts=[-171.223,-162.567,-153.911,-145.255,-136.599]
const aisles=[-1.816,5.286,14.362,21.464]

function dome(b,x,y,z,r){
  // A curved leaded-glass ceiling panel. Radial and circumferential
  // came are geometry, so the apparent shape changes under the dome.
  const sides=b.level?24:64,steps=b.level?4:9
  const point=(k,i,d=0)=>{
    const a=k/sides*Math.PI*2,u=i/steps*Math.PI*.5
    const radius=Math.max(.001,r*Math.cos(u))
    return [x+radius*Math.cos(a),y+r*.38*Math.sin(u)+d,z+radius*Math.sin(a)]
  }
  const palette=[0x729db6,0x6e9cb4,0x5d91ac,0x60899d,0x619bb0,0x5f97b1]
  for(let j=0;j<sides;j++)for(let i=0;i<steps;i++){
    const ray=j%Math.round(sides/8)===0
    const tone=(j*31+i*13)%6
    const motif=(i===3||i===5)&&j%8>2&&j%8<6
    const col=motif?(j%2?0x326d65:0x285789):palette[tone]
    b.face('stationLight',col,point(j,i),point(j+1,i),point(j+1,i+1),point(j,i+1))
    const w=ray?.091:.012
    if(ray||!b.level)b.line(...point(j,i,-.018),...point(j,i+1,-.018),w,w,ray?trim:iron,'metal')
    if(!b.level||i===0)b.line(...point(j,i,-.013),...point(j+1,i,-.013),.015,.014,iron,'metal')
  }
  b.pipe([x,y-.24,z],[x,y,z],r+.08,trim,'paint',r+.08,sides,false)
  b.pipe([x,y-.289,z],[x,y-.247,z],r+.237,cream,'paint',r+.19,sides,false)
}

function ceilingBay(b,x){
  const h=floor+8.869
  const v=centre
  const left=x-4.328,right=x+4.328
  const radius=Math.abs(x+158.23)<.671?3.001:2.319
  for(let d of [-1,1]){
    const w=4.384-radius
    b.box(x+d*(radius+w*.5),h+.176,v,w,.359,8.896,cream)
    b.box(x,h+.176,v+d*(radius+w*.5),radius*2+.03,.359,w,cream)
  }
  const n=b.level?16:40
  for(let j=0;j<n;j++){
    const point=(k,r)=>{
      const a=2*Math.PI*k/n
      return [x+Math.cos(a)*r,h,v+Math.sin(a)*r]
    }
    const outer=k=>radius/Math.max(Math.abs(Math.sin(k*2*Math.PI/n)),Math.abs(Math.cos(k*2*Math.PI/n)))
    b.face('paint',cream,point(j,radius),point(j+1,radius),point(j+1,outer(j+1)),point(j,outer(j)))
  }
  dome(b,x,h+.018,v,radius)
  for(let d of [-1,1]){
    b.box(x,h+.146,v+d*10.296,8.673,.311,11.559,cream)
    b.box(x,h-.235,v+d*4.506,8.682,.554,.674,cream)
    b.box(x,h-.521,v+d*4.506,8.677,.088,.801,trim)
    b.box(x,h-.244,v+d*11.629,8.676,.452,.562,cream)
    b.box(x,h-.511,v+d*11.629,8.677,.119,.703,cream)
    b.box(x,h-.016,v+d*8.119,5.63,.071,.207,warm,'stationLight')
  }
  for(const u of [left,right]){
    b.box(u,h-.304,v,.696,.56,28.56,cream)
    b.box(u,h-.61,v,.813,.086,28.73,trim)
  }
}
function CPO(b){
  for(let i=1;i<posts.length;i++){
    const x=(posts[i]+posts[i-1])*.5
    if(at(b,x,centre))ceilingBay(b,x)
  }
  for(const u of posts)for(const v of aisles){
    if(!at(b,u,v))continue
    b.pipe([u,floor+.44,v],[u,floor+8.188,v],.431,cream,'paint',.367,b.level?9:16)
    b.box(u,floor+.19,v,1.109,.383,1.108,trim,'pierFace',.55)
    b.box(u,floor+8.206,v,1.222,.37,1.225,cream)
    if(b.level===2)continue
    for(let k=0;k<3;k++){
      const r=.462+k*.071
      b.pipe([u,floor+7.75+k*.144,v],[u,floor+7.894+k*.144,v],r,cream,'paint',r+.047,12)
      b.pipe([u,floor+.417+k*.059,v],[u,floor+.476+k*.059,v],.552-k*.054,trim,'paint',.545-k*.054,12)
    }
  }
  if(at(b,-153.1,centre)){
    // The upper façade, clock, arched windows and corner returns are
    // built by the heritage pass. Leave its street-facing doors open.
    for(const v of [-4.29,23.86]){
      b.box(-154.22,floor+4.417,v,43.74,8.838,.388,cream,'pierFace')
      b.box(-154.22,floor+.563,v+(v>0?-.2:.2),43.74,1.215,.215,trim)
      for(let i=0;i<5;i++){
        const u=-171+i*8.477
        b.box(u,floor+2.226,v+(v>0?-.27:.27),5.666,3.486,.111,iron)
        b.box(u,floor+2.212,v+(v>0?-.333:.333),5.367,3.151,.062,0x375365,'metal')
        b.box(u,floor+1.136,v+(v>0?-.483:.483),5.681,.294,.636,trim)
      }
    }
    for(const u of [-173.857,-134.115])b.box(u,floor+8.782,centre,5.467,.363,28.814,cream)
    b.box(-166.526,floor+3.354,centre,.138,.58,4.143,dark)
    entranceSign(b,s.title,-166.589,floor+3.354,centre,-Math.PI/2,4.624)
    exitSign(b,'Queen Street',-166.397,floor+3.354,centre,Math.PI/2,-1)
    for(let d of [-1,1])b.box(-166.526,floor+5.954,centre+d*1.831,.076,4.779,.142,iron)
    ticketGates(b,-140.839,floor,centre,Math.PI/2,6)
  }
}

function glasshouse(b){
  const roof=18.861,top=roof-floor,left=-132.462,right=-112.151
  const l=-5.369,r=26.183
  if(!at(b,-122.28,10.3))return
  for(let j=0;j<=6;j++){
    const u=left+(right-left)*j/6
    const H=top-(u-left)*.071
    if(j<6){
      const len=(right-left)/6
      b.box(u+len*.5,floor+H-.122,10.41,len,.173,31.691,glass,'screenGlass')
      b.box(u+len*.5,floor+H-.334,10.41,len,.381,31.7,0x697478,'metal')
    }
    b.box(u,floor+H-.565,10.41,.19,.283,31.976,iron,'metal')
    for(const v of [l,r]){
      b.box(u,floor+H*.5,v,.151,H,.201,iron,'metal')
      if(j>0&&j<6&&j%2===0)b.box(u,floor+H*.5,v+(v<0?.557:-.557),.268,H,.271,steel,'metal')
    }
  }
  for(const v of [l,r]){
    b.face('screenGlass',glass,[left,floor,v],[right,floor,v],[right,roof-1.51,v],[left,roof,v])
    for(let j=0;j<7;j++)b.box((left+right)*.5,floor+j*2.022,v,right-left,.121,.125,iron,'metal')
  }
  for(let i=0;i<=10;i++){
    const v=l+i*(r-l)/10
    b.box(right,floor+6.552,v,.209,13.381,.133,iron,'metal')
  }
  for(const [a,c,h] of [[l,7.157,0],[7.157,13.647,4.115],[13.647,r,0]]){
    const H=13.318-h
    b.face('screenGlass',glass,[right,floor+h,a],[right,floor+h,c],[right,roof-1.51,c],[right,roof-1.51,a])
    for(let i=0;i<6;i++){
      const y=floor+i*1.908+1.897
      if(y<floor+h||y>floor+h+H)continue
      b.box(right,y,(a+c)*.5,.113,.098,c-a,steel,'metal')
    }
  }
  b.box(right,floor+4.207,10.427,4.719,.275,12.666,steel,'metal')
  entranceSign(b,'Waitematā',right+2.335,floor+4.051,10.427,Math.PI/2,6.661)
  beacon(b,right+3.381,floor,6.205,Math.PI/2)
  // Lined shaft under the light-filled atrium. The ramps and polished
  // floors are streamed separately using the same access routes.
  const inner=stationInterior(b)
  for(const v of [1.373,19.406]){
    inner.box(-114.331,-1.631,v,27.121,10.607,.211,0xbfbcb3,'pierFace',.534)
    inner.box(-114.331,-2.883,v+(v<10?.154:-.154),27.066,.442,.12,dark)
    inner.box(-114.331,.97,v+(v<10?.154:-.154),26.984,.091,.139,warm,'stationLight')
    guard(b,-127.817,-113.077,floor,floor,v,true)
  }
  inner.box(-127.991,-1.688,10.379,.253,10.735,18.187,0xb4afa8,'pierFace')
  inner.box(-106.778,2.811,10.379,12.576,.443,18.164,cream,'paint')
  inner.box(-106.246,2.476,10.38,10.443,.086,.225,warm,'stationLight')
  inner.box(-113.067,2.527,10.346,.083,.619,18.133,iron,'metal')
  inner.at(-113.073,0,0,-Math.PI/2,()=>guard(inner,1.364,19.41,floor,floor,0,true))
  for(const v of [2.327,7.091,13.063,17.774]){
    inner.box(-105.931,-2.199,v,11.017,.043,.112,warm,'stationLight')
    inner.pipe([-110.216,-6.961,v],[-110.216,3.117,v],.19,steel,'metal',.197,9)
  }
  exitSign(inner,'Queen Street',-100.721,-1.672,10.139,Math.PI/2,-1,3.311)
}

export function britomartEntrance(b){
  if(b.level===2&&Math.abs(b.cx-1584)>185)return
  if(Math.abs(b.cx-1584)>104||Math.abs(b.cz+1366)>82)return
  const hall=stationInterior(b)
  hall.at(s.x,0,s.z,s.yaw,()=>CPO(hall))
  b.at(s.x,0,s.z,s.yaw,()=>glasshouse(b))
}
