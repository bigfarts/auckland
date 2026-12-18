import {stationStrip} from './night-lamps-strips.js'
import {ShapeUtils,Vector2} from '../../vendor/three/three.module.js'
import {localPoint,groundPoint,section,stations} from './station-index.js'
import {stationInterior} from './station-chambers.js'
import {sign} from './station-furniture.js'
import {guard} from './station-passages.js'
import {ribbon,owns} from './station-eastern-kit.js'
import {lift} from './station-frames.js'
import {ticketGates,entranceSign} from './station-entrance-details.js'
import {manukau as s,trainHall,stationLobby,mitAtrium,stairLength,
  stairAngle,campusRooms,lobby,terminal,atrium} from './station-manukau-access.js'

const at=(b,x,z)=>owns(b,s,x,z)
const pale=0xdedcd2,ash=0x8d9696,cement=0x908e84,charcoal=0x1c252d
const steel=0x60666b,silver=0xb3b5b4,navy=0x172640,red=0xab2823
const warm=0xffecd4,white=0xf8f5e9,brown=0x67422f
const half=Math.PI*.5
const surfaceTriangles=new Map(campusRooms.map(q=>[q,ShapeUtils.triangulateShape(
  q.ring.map(([u,v])=>new Vector2(u,v)),[])]))

// The upper slab has a diagonal notch for two escalators, a lift and
// stairs on both sides. Use its walk polygon for top and soffit.
function slab(b,q){
  const y=q.y
  const bottom=q===terminal?y-1.286:y-.563
  for(const tri of surfaceTriangles.get(q)){
    const p=tri.map(i=>q.ring[i])
    const [a,c,d]=p
    if(!at(b,(a[0]+c[0]+d[0])/3,(a[1]+c[1]+d[1])/3))continue
    const det=(c[0]-a[0])*(d[1]-a[1])-(c[1]-a[1])*(d[0]-a[0])
    if(det>0)p.reverse()
    b.face('mitFloor',pale,...p.map(([u,v])=>[u,y,v]),null,p.flatMap(([u,v])=>[u,v+49.118]))
    b.face('paint',0xb9b6ae,...p.reverse().map(([u,v])=>[u,bottom,v]))
  }
  for(let i=0;i<q.ring.length;i++){
    const [u,v]=q.ring[i],[l,r]=q.ring[(i+1)%q.ring.length]
    if(!at(b,(u+l)*.5,(v+r)*.5))continue
    b.face('paint',cement,[u,y,v],[l,y,r],[l,bottom,r],[u,bottom,v])
  }
}
function along(b,q,i,draw){
  const [u,v]=q.ring[i],[x,z]=q.ring[(i+1)%q.ring.length]
  if(!at(b,(u+x)*.5,(v+z)*.5))return
  b.at(u,q.y,v,Math.atan2(v-z,x-u),()=>draw(Math.hypot(x-u,z-v)))
}
function ticketRoom(b){
  const y=trainHall
  for(let i=0;i<terminal.ring.length;i++){
    if(terminal.open.has(i))continue
    along(b,terminal,i,w=>{
      if(i===7){
        guard(b,0,w,0,0,0,true)
        return
      }
      const height=5.531
      b.box(w*.5,height*.5,0,w,height,.328,0x717879,'metal',.514)
      b.box(w*.5,.138,.163,w,.276,.092,darkSkirt,'metal')
      b.box(w*.5,3.262,.181,w,.101,.098,silver,'metal')
      if(b.level===2)return
      for(let x=.631;x<w;x+=1.321){
        b.box(x,2.344,.166,.021,4.65,.026,charcoal,'metal')
        if(!b.level)b.box(x,3.239,.234,.082,.092,.043,pale,'metal')
      }
    })
  }
  if(!at(b,97.501,4.653))return
  b.at(101.219,0,1.461,stairAngle,()=>{
    ticketGates(b,-5.86,y,0,-half,7)
    for(const d of [-1,1]){
      const z=d*5.043
      const h=stationLobby-y
      b.box(stairLength*.5,y+h*.5-.312,z,stairLength+.009,h-.596,.158,0x666863,'metal')
      b.box(stairLength*.5,y+h-.196,z,stairLength+.034,.613,.213,ash,'metal')
      b.line(-.12,y+.03,z-d*.118,stairLength,stationLobby+.11,z-d*.118,.381,.109,charcoal,'metal')
      b.line(-.143,y+1.008,z-d*.113,stairLength,stationLobby+1.099,z-d*.113,.068,.113,pale,'metal')
      if(!b.level)for(let i=0;i<13;i++){
        const t=i/13,x=t*stairLength,m=y+(1+t)*h*.5
        b.box(x,m,z-d*.097,.019,(1-t)*h,.026,0x333434,'metal')
      }
    }
    // Bright red, glazed lift tower at the end of the platform wall.
    lift(b,-2.371,-6.294,y,mitAtrium,-half,{w:2.706,d:2.544,color:red})
    for(let d of [-1,1]){
      b.box(-2.371,y+4.767,-6.294+d*1.372,2.648,9.352,.09,red,'metal')
      if(!b.level)for(let i=1;i<22;i++)b.box(-2.371,y+i*.429,-6.294+d*1.411,2.697,.022,.024,0x81171c)
    }
    // Deep fascia under the atrium edge. Close the end grain between
    // the upper slab and the lower suspended timber ceiling.
    b.box(-5.023,28.998,.022,.529,1.632,10.094,0x834d31,'paint')
    b.box(-5.031,28.413,.019,.575,.107,10.124,0xd7bd92,'metal')
    b.box(-6.113,28.365,0,2.812,.763,10.078,0x76523b,'paint')
    for(const k of [-1,1]){
      b.box(-2.452,28.943,k*5.023,4.923,1.838,.217,0x674331,'paint')
    }
    for(let i=0;i<7;i++){
      const x=-4.71-i*.443
      b.box(x,27.817,0,.41,.171,9.746,i%2?0x865333:0x895d44,'paint')
      if(b.level===2||i%3!==0)continue
      for(let j=-2;j<=2;j++){
        const z=1.894*j
        b.pipe([x,27.697,z],[x,27.76,z],.13,0x232223,'metal',.137,9)
        b.pipe([x,27.689,z],[x,27.699,z],.093,warm,'stationLight',.094,9)
      }
    }
    b.at(-4.531,y+3.735,0,-half,()=>{
      b.box(0,0,0,5.127,.484,.15,navy,'metal')
      for(const x of [-1.893,1.893])b.box(x,.549,-.036,.069,.739,.064,silver,'metal')
      sign(b,'name','↑   Way out      ↑   MIT      ↑',1,0,0,.08,5.063,.442)
    })
    b.at(-4.77,mitAtrium+.737,0,half,()=>{
      b.box(0,0,0,4.827,.911,.068,0x30444d,'screenGlass')
      sign(b,'letters','↓ Trains',1,0,0,.047,4.299,.794)
    })
    for(const [x,h] of [[stairLength+.105,stationLobby],[-1.123,trainHall]]){
      const p=(d,t)=>[x+d,h+.008,t]
      b.face('mitFloor',white,p(0,-4.566),p(0,4.566),p(.6,4.566),p(.6,-4.566),
        [0,.374,9.132,.374,9.132,.974,0,.974])
    }
  })
}
const darkSkirt=0x393c3c

function frontDesk(b){
  if(!at(b,114.13,11.7))return
  b.at(114.154,stationLobby,10.79,Math.PI-.184,()=>{
    b.box(0,.549,1.429,6.987,1.092,.912,0x323233,'metal')
    b.box(0,1.134,1.628,7.157,.093,1.224,0x908775,'paint')
    b.box(0,2.647,.821,7.694,3.108,.391,0x38373b,'metal')
    b.box(0,1.901,1.15,6.787,1.486,.113,0x5c666a,'metal')
    for(const d of [-1,0,1]){
      b.box(d*2.244,1.403,1.418,.633,.476,.112,charcoal,'metal')
      b.box(d*2.244,1.414,1.482,.58,.421,.026,0x75a7cb,'stationLight')
      b.box(d*2.244-.647,1.994,1.35,.042,1.656,.056,silver,'metal')
      b.box(d*2.244-.352,2.58,1.441,1.456,.036,.127,warm,'stationLight')
    }
    b.box(0,3.003,1.268,8.142,.497,.52,navy,'metal')
    sign(b,'name','Customer Service Centre',0,0,3.017,1.537,6.37,.433)
    for(const x of [-1.011,1.011]){
      b.box(x,3.862,1.039,1.751,.963,.219,charcoal,'metal')
      b.box(x,3.87,1.163,1.653,.847,.024,0x5682af,'stationLight')
      if(!b.level)for(let i=0;i<7;i++)b.box(x,3.64+i*.084,1.181,1.471-i%3*.104,.032,.018,white,'stationLight')
    }
  })
}

function lobbyWalls(b){
  const top=34.712
  for(const q of [lobby,atrium]){
    for(let i=0;i<q.ring.length;i++){
      if(q.open.has(i))continue
      if(q===atrium&&(i===2||i===3))continue
      const [u,v]=q.ring[i],[x,z]=q.ring[(i+1)%q.ring.length]
      const w=Math.hypot(x-u,z-v)
      const inner=q===lobby?i>=10&&i<=14:i===4||i===5
      if(inner){
        along(b,q,i,w=>guard(b,0,w,0,0,.027,true))
        continue
      }
      if(q===lobby&&i<6||q===atrium&&i!==1&&i!==7){
        ribbon(b,s,[u,v,q.y,top],[x,z,q.y,top],Math.ceil(w/2.041),
          {post:charcoal,glass:0x59828e,tint:0xd9ded9,band:1.046})
        continue
      }
      along(b,q,i,w=>{
        b.box(w*.5,(top-q.y)*.5,0,w,top-q.y,.214,0x47484a,'metal')
        if(b.level<2)for(let x=1.624;x<w;x+=1.624){
          b.box(x,2.133,.113,.049,4.243,.041,charcoal,'metal')
        }
      })
    }
  }
  for(const [q,k] of [[lobby,1],[lobby,4],[atrium,10]]){
    along(b,q,k,w=>{
      const h=top-q.y
      for(let d of [-1,1]){
        const x=w*.5+d*(w*.5-.682)
        b.box(x,1.469,.071,1.183,2.951,.198,0x678f97,'screenGlass')
        b.box(x,.214,.069,1.193,.416,.213,post,'metal')
        b.box(x,1.216,.07,1.173,.044,.231,white,'paint')
        for(let i of [-1,1])b.box(x+i*.611,1.486,.081,.089,2.981,.236,post,'metal')
      }
      b.box(w*.5,(h+2.95)*.5,0,w,h-2.942,.202,0x6f8992,'screenGlass')
      b.box(w*.5,3.035,.084,w,.347,.292,post,'metal')
      entranceSign(b,'Manukau',w*.5,3.127,-.143,Math.PI,Math.min(4.278,w-.19))
    })
  }
}
const post=0x48535a

// Section through the open trench. Follow both platform backs, whose
// spacing narrows on the curve. A row of steel ties hangs each canopy
// from a precast beam, leaving the entire platform free of columns.
const [,second]=stations.get('Manukau')
function backs(u){
  const p=section(s,u),q=section(second,u+.087)
  const [,v]=localPoint(s,...groundPoint(second,q.u,q.b))
  return [[p.a,p.ay,p.b],[v,q.by,localPoint(s,...groundPoint(second,q.u,q.a))[1]]]
}
function trench(b){
  const left=-45.538,right=43.827,span=(right-left)/7
  const axis=x=>27.478+(x+45.54)*.00948
  for(let i=0;i<8;i++){
    const u=left+i*span,Y=axis(u)
    if(!at(b,u,6))continue
    const sides=backs(u)
    b.box(u,Y+.193,6,.542,1.137,18.415,0xbdb7ab,'pierFace',.579)
    b.box(u,Y-.387,6,.574,.088,18.414,0x827e74,'pierFace')
    for(const [v,y,z] of sides){
      const d=v<4?1:-1
      b.box(u,Y-.189,v+d*.069,.592,.862,.755,0x8b8983,'pierFace')
      b.line(u,Y-.114,v+d*.664,u,y+3.668,z-d*.067,.031,.037,0x62696c,'metal')
      const c=z+d*1.536
      const base=y+4.574
      if(b.level<2){
        b.line(u,Y-.341,c,u,base,c,.067,.072,steel,'metal')
        b.box(u,base+.161,c,.199,.141,.226,charcoal,'metal')
        b.line(u,Y-.421,c+.887*d,u,base+.212,c,.047,.067,silver,'metal')
      }
      if(!b.level)for(const step of [1.157,2.797,3.922]){
        b.box(u,Y+.684,v+d*step,.119,.108,.141,steel,'metal')
      }
    }
  }
  for(const [l,r,n] of [[-88.314,-57.022,7],[-57.022,left,3],[left,right,21],[right,88.382,12]]){
    for(let i=0;i<n;i++){
      const u=l+(r-l)*(i+.5)/n,w=(r-l)/n
      if(!at(b,u,6))continue
      const h=axis(u),side=backs(u)
      const roof=u<right&&u>left
      const group=u>right?stationInterior(b):b
      const bounded=u>right||u> -56.919&&u<left
      const top=u>right?28.872:bounded?27.439:h
      if(bounded){
        group.box(u,top,6.036,w,.157,17.685,0xbdbcb6,'metal')
        group.box(u-w*.5,top-.096,6.036,.073,.12,17.688,ash,'metal')
        if(u>right)for(const [v,y,z] of side){
          const d=v<4?1:-1
          group.box(u,top-.328,z+d*1.512,.055,.724,.067,steel,'metal')
          group.box(u,top-.608,z+d*1.512,.227,.074,.344,silver,'metal')
        }
      }
      for(const [v,y,z] of side){
        const d=v<4?1:-1
        const x=v+d*.026
        const wall=bounded?top:h-.091
        group.box(u,(wall+y)*.5,x,w+.027,wall-y+.141,.159,roof?0x716e69:0x858581,'pierFace',.549)
        group.box(u,y+.112,x+d*.081,w,.208,.103,0x353b3d,'metal')
        group.box(u-w*.5,(wall+y)*.5,x+d*.083,.059,wall-y,.046,steel,'metal')
        if(u< -57)continue
        const soffit=y+3.473
        const mid=(v+z)*.5
        const height=roof?soffit:Math.min(soffit,top-.359)
        if(roof){
          group.box(u,height+.103,mid,w,.209,4.979,pale,'metal')
          group.box(u,height+.241,mid,w,.074,5.086,ash,'metal')
          group.box(u,height+.084,z-d*.029,w,.251,.184,0xc3c2be,'metal')
        }
        if(!b.level)group.box(u-w*.5,height+.053,mid,.039,.111,4.96,silver,'metal')
        if(!roof){
          group.box(u,height+.074,mid,w,.154,4.954,0x888988,'metal')
          group.box(u,(height+top)*.5,z-d*.118,w,top-height,.194,0x6b7172,'metal')
        }
        const skin=z-d*.922
        if(b.level<2){
          group.pipe([u,height-.013,skin],[u,height+.015,skin],.168,charcoal,'metal',.173,10)
          if(roof)stationStrip(b,u,height-.022,skin,.197,.021,.185,white,y)
          else group.pipe([u,height-.023,skin],[u,height-.012,skin],.121,white,'stationLight',.12,10)
          group.box(u,height-.043,v+d*.181,w,.088,.131,ash,'metal')
        }
        if((i+1)%3===0){
          group.at(u,y,x,d>0?0:Math.PI,()=>{
            group.box(0,2.471,.106,3.309,.503,.092,navy,'paint')
            sign(group,'name','Manukau',d>0?2:1,0,2.471,.156,3.28,.483)
            if(b.level===0){
              group.box(0,2.727,.121,3.351,.033,.111,silver,'metal')
              group.box(1.487,1.658,.133,.407,.998,.086,navy)
              sign(group,'route','Manukau',d>0?2:1,1.485,1.666,.181,.393,.965)
            }
          })
        }
      }
    }
  }
  // The lower service stair ends on the opposite sides of this bridge.
  if(at(b,-51.124,6.21)){
    for(const v of [-3.933,16.024]){
      guard(b,-53.116,-45.811,27.935,27.935,v,false)
    }
    b.at(-45.562,0,-3.948,-half,()=>guard(b,0,19.948,27.93,27.93,0,false))
    b.at(-56.961,0,.315,-half,()=>guard(b,0,11.746,27.93,27.93,0,false))
    b.box(-50.017,29.403,5.73,6.439,2.943,10.061,0x737879,'metal')
    b.box(-50.017,30.957,5.73,6.747,.191,10.373,charcoal,'metal')
    for(const d of [-1,1]){
      const v=5.73+d*5.087
      b.box(-51.146,29.007,v,1.321,2.086,.099,steel,'metal')
      if(!b.level)for(let i=0;i<16;i++)b.box(-48.526,28.974+i*.071,v,2.704,.029,.134,silver,'metal')
    }
  }
}

function buffers(b){
  if(!at(b,87.66,6.045))return
  const y=trainHall-1.078
  for(const v of [4.27,8.041]){
    b.box(86.296,y+.839,v,.712,.382,1.964,0x453731,'metal')
    b.box(86.147,y+1.179,v,.434,.332,1.867,0x9d251e,'paint')
    b.box(85.929,y+1.124,v,.038,.181,.833,white,'stationLight')
    b.box(86.801,y+.411,v,1.726,.439,1.536,0xb3b0a8,'metal')
    for(const d of [-1,1]){
      b.line(85.117,y+.241,v+d*.472,86.506,y+.886,v+d*.472,.162,.123,0x737478,'metal')
      b.line(87.922,y+.367,v+d*.557,86.692,y+1.14,v+d*.557,.144,.141,steel,'metal')
      b.box(86.292,y+.451,v+d*.717,3.115,.088,.117,0xc4baa6,'metal')
      if(!b.level)b.pipe([85.673,y+.918,v+d*.707],[86.009,y+.918,v+d*.707],.191,darkSkirt,'metal',.191,10)
    }
  }
  b.box(88.312,trainHall-.557,6.141,.136,1.152,6.625,cement,'pierFace')
  b.box(88.317,trainHall+.236,6.141,.164,.431,6.636,0xabab9f,'metal')
}

export function manukauStation(b){
  if(Math.hypot(b.cx-s.x,b.cz-s.z)>154+b.size*.71)return
  b.at(s.x,0,s.z,s.yaw,()=>{
    trench(b)
    const hall=stationInterior(b)
    for(const q of campusRooms)slab(hall,q)
    buffers(hall)
    ticketRoom(hall)
    lobbyWalls(hall)
    frontDesk(hall)
  })
}
