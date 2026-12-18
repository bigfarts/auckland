// Project the regional glazing, stock and counters on the correct sides
// of the folded corner. Tenant names follow the local survey snapshot.
import {display} from './architecture-arcades.js'
import {atkinAxes,atkinPoint,north,join,edge,tail,back,shopline} from './architecture-atkin-plan.js'

const chalk=0xf5ead4,soot=0x2d3032,cream=0xd9d5c9,silver=0x9d9c97
const green=0x719542,blue=0x304247

// Name, type, inner sign, print and window framing.
const tenancies=[
  ['Toninos','restaurant',0x201f20,chalk,0x514336],
  ['New Zealand Natural','ice_cream',green,0xf7f4e6,cream],
  ['Kilala','bar',0x333134,chalk,soot],
  ['Auckland Fried Chicken','fast_food',0x9e392a,0xf0ebcf,0x393635],
  ['Belly Worship','cafe',0x27372c,0xf5f2e2,0x393733],
  ["Gimmy’s Hair Design",'hairdresser',0x873c46,0xfcf0e6,0x978b81],
  ['E-Sarn Wok','restaurant',0x39302b,0xffede1,0x342923],
  ['Tāmaki Liquor','alcohol',blue,0xeae3d2,0x4c4d4d]
]

function panel(b,x,y,d,w,h,text,bg,ink,mode='shopfront'){
  b.box(x,y,d-.042,w,h,.084,bg)
  if(b.level<2)b.label(text,x,y,d+.008,w-.088,h*.802,ink,bg,mode)
}
function lamp(b,t,y,z,power=.658){
  if(b.level>=2)return
  b.box(t,y+.034,z,.739,.063,.19,silver)
  b.box(t,y-.003,z,.619,.022,.138,0xfcedd5,'archLantern')
  const q=b.worldPoint(t,y-.024,z),e=b.m.elements
  ;(b.canopyLights??=[]).push([q.x,q.z,q.y,q.y-b.ground(q.x,q.z)-.132,Math.atan2(e[8],e[0]),power])
}
function cornice(b,w,projection,key){
  const [name,,colour,ink]=tenancies[key]
  const awning=key===4
  if(awning){
    const fall=.481,z=projection+.944,n=22
    for(let i=0;i<n;i++){
      const l=-w*.484+w*.968*i/n,r=l+w*.968/n
      const col=i%2?0x2c4834:0xc9ccc4
      b.face('paint',col,[l,5.444,projection],[l,5.444-fall,z],[r,5.444-fall,z],[r,5.444,projection])
      b.face('paint',col,[l,4.829,z],[r,4.829,z],[r,4.963,z],[l,4.963,z])
    }
    for(const side of [-1,1]){
      const x=side*w*.457
      b.pipe([x,5.626,projection],[x,4.949,z],.017,soot,'metal',.017,5)
    }
  }
  if(key===5){
    panel(b,.142,6.041,projection+.158,w*.793,1.159,'GIMMY’S',colour,ink)
    panel(b,.142,5.582,projection+.19,w*.797,.351,'H A I R   D E S I G N',colour,ink,'vinyl')
    b.box(.142,5.272,projection+.105,w*.891,.241,.22,0x76313c)
  }else if(key===6){
    panel(b,-.089,6.174,projection+.186,w*.696,.911,'E-SARN WOK',colour,ink)
    if(!b.level){
      b.label('THAI EATERY',-.089,5.755,projection+.2,1.736,.144,0xdb9a4a,0,'vinyl')
      const i=w*.415
      b.at(i,5.868,projection+.493,Math.PI*.5,()=>{
        b.box(0,.426,0,.848,.057,.069,0x313134,'metal')
        b.box(0,0,0,.802,.597,.083,colour)
        for(let s=0;s<2;s++)b.at(0,0,0,Math.PI*s,()=>b.label('E-SARN',0,0,.049,.743,.337,ink,0,'vinyl'))
      })
    }
  }else if(key===4)panel(b,-.1,6.032,projection+.136,w*.594,.761,name,cream,soot)
}

function frozenCase(b){
  // Two chilled counter modules behind the shopfront and a striped
  // valance under the canopy. Small bright labels sit behind the glass.
  b.box(0,5.048,.344,5.106,.036,.094,0xb1c383)
  for(const u of [-2.525,2.525])b.box(u,3.754,.199,.077,2.614,.063,green)
  if(b.level)return
  for(const t of [-1.172,-.839]){
    b.box(t,3.841,.241,.292,1.09,.048,0x403634)
    for(let j=0;j<9;j++)b.box(t,4.266-.102*j,.272,.136+(j%3)*.044,.018,.014,j%4?0xe9cfaa:0xbdb960)
  }
  const flavours=[0xf7e8d5,0xeaab96,0x826351,0xd5e5aa,0xd48a6a,0xf1cc87]
  for(const u of [.071,1.369]){
    b.box(u,2.881,.17,1.243,.688,.439,0xacb2b7,'metal')
    b.box(u,3.228,.201,1.241,.058,.421,silver,'metal')
    for(const side of [-1,1])b.box(u+side*.611,3.436,.187,.037,.453,.412,silver,'metal')
    for(let j=0;j<5;j++){
      b.box(u+(j-2)*.228,3.284,.235,.214,.053,.22,flavours[(j+(u>1?3:0))%6])
      b.box(u+(j-2)*.228,3.339,.328,.106,.074,.014,0xeaddbc)
    }
    b.face('screenGlass',0xdbedf2,[u-.6,3.24,.423],[u+.6,3.24,.423],[u+.6,3.656,.287],[u-.6,3.656,.287])
    b.box(u,3.656,.182,1.239,.048,.307,silver,'metal')
    b.box(u,3.598,.322,1.143,.015,.016,0xf3f4d3,'archLantern')
  }
}

function store(b,f,a,d,key,top,access=true,projection=0){
  const [u,v]=a,[x,z]=d,w=Math.hypot(x-u,z-v)
  if(f.far){
    f.glass(0x404548,16,Math.max(2,Math.round(w/1.471)),1,[u,2.081,v],[x,2.081,z],[x,top,z],[u,top,v],key)
    return
  }
  const [name,detail,sign,ink,trim]=tenancies[key]
  const origin=atkinPoint((x+u)*.5,(z+v)*.5)
  const yaw=-atkinAxes[2]-Math.atan2(z-v,x-u)
  const grade=b.ground(origin[0],origin[1])
  const label={name,detail,k:key===5||key===7?2:1}
  const seed=22243+key*981
  const unit={t:0,w,grade,x:origin[0],z:origin[1],label:access?label:null,sign:[sign,ink],access}
  if(!access)unit.stock=key===6?26:29
  if(key===1)unit.entry=0
  const p={seed,salt:seed,trim,body:cream,podium:3}
  const facade={units:[unit],depth:0,head:top-.356,frame:trim,thickness:.348,retail:true}
  b.at(origin[0],0,origin[1],yaw,()=>{
    display(b,unit,top,0,p,facade,0,true)
    b.box(0,1.711,-.072,w,1.577,.105,0x595751)
    if(key===1&&access)frozenCase(b)
    if(!access)return
    if(key===0){
      const y=5.443,d=1.849
      b.face('paint',0x2b2422,[-w*.462,y,.06],[-w*.462,y-.36,d],[w*.462,y-.36,d],[w*.462,y,.06])
      panel(b,0,y-.487,d,w*.925,.257,'TONINOS',0x282627,0xffedda)
    }
    if(projection>0){
      cornice(b,w,projection,key)
      lamp(b,w*.114,top-.069,projection*.528)
    }
  })
}
function lowerColumns(b,f){
  const base=[[19.097,14.426],[19.09,20.566],[19.066,25.611],[19.06,28.665],[19.04,34.356],[14.186,34.358]]
  for(const [i,[u,v]] of base.entries()){
    const colour=i===3?0xc8c4b1:0x888071
    if(f.coarse){
      f.box(u,2.017,v,.295,3.312,.296,colour)
      continue
    }
    const [x,z]=atkinPoint(u,v)
    const y=b.ground(x,z)
    b.at(x,0,z,-atkinAxes[2],()=>{
      const post=(a,d,rad,shade=colour)=>b.pipe([0,a,0],[0,d,0],rad,shade,'plaster',rad,10,true)
      post(y-.103,5.272,.146)
      post(y, y+.307,.164,0x797164)
      post(4.989,5.076,.185)
      post(5.064,5.257,.211)
      b.box(0,5.209,0,.52,.168,.519,colour)
      b.hit(0,0,.323,.323)
      if(!b.level&&(i===1||i===4)){
        b.line(.074,4.645,.011,.326,4.645,.011,.033,.035,soot)
        b.box(.297,4.688,.007,.138,.048,.139,soot)
        const at=t=>[.297,4.842-.139*Math.cos(t),.01]
        for(let j=0;j<7;j++){
          const a=j*Math.PI/7,d=(j+1)*Math.PI/7
          b.pipe(at(a),at(d),.141*Math.sin(a),0xffefca,
            'archLantern',.141*Math.sin(d),10,false)
        }
      }
    })
  }
}
export function atkinSouthShops(b,f){
  const lines=[join,20.537,25.595,28.71,back]
  for(let i=0;i<lines.length-1;i++){
    const key=[7,4,5,6][i]
    store(b,f,[shopline,lines[i+1]],[shopline,lines[i]],key,5.27,true,edge-shopline)
  }
  store(b,f,[tail,back],[shopline,back],6,5.267,false)
  lowerColumns(b,f)
  f.box((shopline+edge)*.5,5.218,back-.049,edge-shopline,.111,.105,cream)
}
export function atkinNorthShops(b,f){
  const [left,,backB,knee,right]=north
  const x=7.435,h=12.863
  store(b,f,[x,left[1]],left,0,5.619)
  store(b,f,[h,left[1]],[x,left[1]],1,5.619)
  store(b,f,right,[h,left[1]],2,5.619)
  store(b,f,knee,right,3,5.619,false)
  const bend=[backB[0],8.733]
  store(b,f,bend,knee,3,5.619)
  store(b,f,backB,bend,3,5.619,false)
  if(f.far)return
  const [a,d]=atkinPoint(10.397,-2.957)
  b.at(a,0,d,Math.PI-atkinAxes[2],()=>{
    panel(b,0,5.893,.241,5.37,.791,'New Zealand Natural',green,0xf8f4dc)
    b.box(0,5.544,.255,5.336,.049,.014,0xd2eeb4)
  })
}
