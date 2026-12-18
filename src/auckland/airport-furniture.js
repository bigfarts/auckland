import {white,silver,steel,zinc,ink,navy} from './airport-frame.js'
import {apronHeight} from './airport-access.js'
import {seating} from './airport-seats.js'

const dark=0x262b2c,aluminium=0xc4cbcc,green=0x27875e
const tyre=0x27272a,azure=0x176396,metal='metal',anthracite=0x414645

// Nested free luggage trolleys. A tubular frame folds around a short
// rear basket and a lower platform that slides over the previous cart.
function trolley(b,detail,first,index){
  const wheel=(x,z,r)=>{
    b.pipe([x,r,z-.029],[x,r,z+.029],r,tyre,'paint',r,8)
    if(first)b.pipe([x,r,z-.034],[x,r,z+.034],r*.567,silver,metal,r*.567,6)
  }
  const rail=(a,c,r=.018,col=aluminium)=>b.pipe(a,c,r,col,metal,r,6,false)
  for(const s of [-1,1]){
    const z=.236*s
    rail([-.29,.188,z],[-.413,.997,z],.023)
    rail([-.288,.211,z],[.41,.211,z*.729],.018)
    if(detail){
      wheel(-.275,z,.094)
      rail([-.279,.112,z],[-.276,.242,z],.039,steel)
      rail([-.214,.67,z],[-.285,.237,z],.014,zinc)
    }
  }
  if(first||detail){
    if(first)wheel(.389,0,.085)
    b.box(.056,.198,0,.694,.034,.349,zinc,metal)
    if(first)for(let i=-2;i<=2;i++)b.box(.051,.222,.071*i,.68,.029,.029,aluminium,metal)
  }
  const colour=index%9===5?navy:azure
  rail([-.408,.99,-.276],[-.408,.99,.276],.029,ink)
  b.box(-.316,.752,0,.227,.206,.457,steel,metal)
  b.box(-.436,.768,0,.033,.163,.421,colour)
  if(detail){
    rail([-.355,.858,-.25],[-.355,.858,.25],.016)
    b.box(-.423,.66,0,.032,.031,.447,aluminium,metal)
    b.box(-.457,.787,0,.009,.023,.284,white)
    b.box(-.453,.738,0,.012,.012,.147,white)
  }
}

export function trolleyRow(f,b,t,d,height,count,sign=true){
  const u=f.b,pitch=.332,run=(count-1)*pitch,w=run+1.612
  b.obstacle(t,d,w,.866)
  b.place(t,height,d,0,()=>{
    for(const s of [-1,1]){
      const z=.414*s
      u.box(0,.475,z,w,.061,.049,zinc,metal)
      for(const a of [-1,1]){
        const x=a*w*.482
        u.box(x,.243,z,.074,.49,.071,steel,metal)
        if(b.full)u.box(x,.027,z,.149,.056,.157,dark)
      }
    }
    u.box(w*.484,.487,0,.052,.05,.848,steel,metal)
    if(b.full){
      for(let j=0;j<count;j++){
        const x=run*.5-j*pitch+.167
        u.at(x,0,0,0,()=>trolley(u,true,j===0,j))
      }
    }else{
      u.box(.094,.221,0,run+.737,.128,.499,steel,metal)
      for(let i=0;i<count;i++){
        const x=run*.5-i*pitch-.193
        u.box(x,.532,0,.046,.621,.463,zinc,metal)
        u.box(x,.886,0,.065,.086,.494,azure)
      }
    }
  })
  if(sign){
    const x=t+w*.428
    b.post(x,d+.318,height+.464,height+1.881,.057,steel)
    b.board(x,height+1.804,d+.257,1.459,.36,'Trolleys',white,navy)
  }
}

export function recycling(b,t,d,height){
  const h=height
  b.obstacle(t,d,1.267,.619)
  b.box(t,h+.054,d,1.197,.156,.559,ink)
  b.box(t,h+.504,d,1.261,.833,.591,anthracite)
  b.box(t,h+.974,d,1.295,.115,.612,zinc,metal)
  b.box(t,h+1.012,d+.272,1.278,.119,.07,steel)
  for(let i=0;i<2;i++){
    const x=t+(i-.5)*.618,col=i?0x3a80a8:0xcfac39
    b.box(x,h+.496,d-.297,.576,.781,.023,0x566064,metal)
    b.box(x,h+.892,d-.324,.573,.074,.043,col)
    b.box(x,h+.737,d-.319,.416,.135,.021,dark)
    b.box(x,h+1.034,d,.423,.016,.238,ink)
    if(b.full)b.label(x,h+.553,d-.326,.517,.115,i?'Recycling':'Rubbish',white,dark,-1,'shop')
  }
}

export function direction(b,t,d,h,title,sub,accent=green){
  const x=t,width=1.413
  b.obstacle(t,d,width,.398)
  b.box(x,h+.093,d,1.47,.214,.386,steel,metal)
  b.box(x,h+1.181,d,width,2.038,.29,ink)
  b.box(x,h+2.259,d,width+.012,.159,.313,accent,'archSign')
  for(const s of [-1,1]){
    const z=d+.158*s
    b.label(x,h+1.967,z,1.338,.194,title,white,ink,s)
    b.label(x,h+1.735,z,1.307,.132,sub,white,ink,s)
    b.box(x,h+1.531,z,1.199,.026,.033,accent,'archSign')
    // Small upright route diagram set into the wayfinding totem.
    b.box(x,h+1.021,z,.932,.737,.019,0xc2c6b7)
    if(!b.full)continue
    for(let i=-2;i<=2;i++){
      b.box(x+.179*i,h+1.008,z+.014*s,.147,.439,.015,0x8797a0)
    }
    b.box(x,h+.896,z+.022*s,.877,.047,.014,green)
    b.box(x+.377,h+1.022,z+.022*s,.045,.287,.016,green)
    b.box(x-.368,h+.832,z+.022*s,.045,.153,.017,green)
  }
}

export function waitingArea(f,b,international){
  const {i,w,door}=b
  const at=(fraction,d)=>[w*fraction,d,apronHeight(b,d,w*fraction)]
  if(door){
    const transfer=international?door===8:door===1
    if(transfer){
      const pose=international?at(.218,-3.819):at(.749,-2.104)
      direction(b,...pose,international?'Domestic terminal':'International terminal','Follow the green line')
    }
    const row=(international&&door!==11)||!international&&door!==1
    if(row)trolleyRow(f,b,...at(.832,-.989),5+(i%4))
    if(!transfer)recycling(b,...at(.201,-.746))
    return
  }
  const wide=international||i<6
  if(i%3===1)recycling(b,...at(.286,-.832))
  if(!international&&i===0)trolleyRow(f,b,...at(.707,-.99),8)
  if(international&&i===9)trolleyRow(f,b,...at(.539,-1.193),9)
  if(wide&&i%2===0){
    const t=w*.511,d=-.918
    seating(f,b,t,d,4,Math.PI,true,apronHeight(b,d,t))
  }
}
