// Student Union Quad: Clough & Associates, University of Auckland
// Student Centre & Library archaeological assessment (September 2026),
// figs 37 and 38. Exact movable tables and plant positions are inferred
// from photographs. Keep clear of the shade sail feet, food-court doors
// and the separate lower and upper pedestrian routes.
import {campusLayout,campusLitter} from './streetscape-campus.js'
import {relativeGround,seat} from './streetscape-seat.js'
import {quad,quadPots} from './streetscape-campus-paving.js'
import {hash,noise} from './world.js'

const steel=0x596461,zinc=0xabb1af,dark=0x373b3b,slate=0x242f32,white=0xece8dc
const timber=[0x73523e,0x694c36,0x7a563a,0x655043,0x734d36,0x896148]
const at=(b,x,z,y,h,r,w,col)=>b.pipe([x,y,z],[x,h,z],r,col,'metal',w,b.level?7:16)
function planter(b){
  const n=b.level?9:22
  const profile=(a,h,l,r,col,id='aggregate',solid=false)=>
    b.pipe([0,a,0],[0,h,0],l,col,id,r,n,solid)
  profile(-.069,.086,.386,.402,0x918f83)
  profile(.082,.714,.402,.529,0xefece1)
  profile(.692,.75,.533,.532,white,'paint')
  profile(.75,.719,.483,.461,0x8f8c7d)
  profile(.72,.729,.485,.485,0x583723,'aggregate',true)
  if(!b.level){
    // Inner rim is a ring so the brown compost and low foliage stay
    // visible between stems, even looking down from the gallery.
    for(let j=0;j<n;j++){
      const p=(i,r)=>[Math.cos(i*2*Math.PI/n)*r,.749,Math.sin(i*2*Math.PI/n)*r]
      b.face('paint',white,p(j,.532),p(j,.48),p(j+1,.48),p(j+1,.532))
    }
  }
  b.hit(0,0,.91,.91)
}

function table(b,seed,family){
  const w=family?1.972:1.824,height=.771
  const board=(x,y,z,w,d,i)=>{
    const col=timber[(seed+i)%timber.length]
    b.box(x,y,z,w,.061,d,col,'paint',.672)
    if(b.level)return
    b.box(x,y+.029,z,w-.012,.011,d-.011,col,'aggregate')
    for(const side of [-1,1])
      at(b,x+side*(w*.5-.261),z,y+.033,y+.039,.009,.008,zinc)
  }
  const top=b.level?1:6
  for(let i=0;i<top;i++)board(0,height-.036,((i+.5)/top-.5)*.768,w,.768/top-.007,i)
  for(const sign of [-1,1]){
    const u=sign*(w*.5-.262),spread=family?.683:.659
    const count=b.level?1:3
    for(let j=0;j<count;j++)board(0,.416,sign*(spread+((j+.5)/count-.5)*.321),w,.32/count-.008,j+6)
    const frame=family?0x515651:0x483b31
    b.box(u,.352,0,.095,.078,1.605,frame)
    b.box(u,.677,0,.092,.066,.718,frame)
    for(const hand of [-1,1]){
      const y=relativeGround(b,u,hand*.645)
      b.line(u,y+.024,hand*.645,u,.669,hand*.198,.101,.093,frame,'metal')
      b.box(u,y+.017,hand*.645,.143,.041,.157,frame,'metal')
      if(b.level)continue
      b.line(u,.341,hand*.481,u,.611,hand*.295,.049,.064,steel,'metal')
      b.line(u,.35,hand*.378,0,.685,hand*.15,.053,.047,steel,'metal')
    }
  }
  b.hit(0,0,w,1.649)
}

function dining(b){
  // Narrow powder-coated cafe seats under the shade canopy. Pull some
  // forward and turn them around the stamped table pedestal.
  const shape=(x,y,z,r,h,col)=>at(b,x,z,y,y+h,r,r,col)
  shape(0,-.083,0,.275,.114,steel)
  shape(0,.02,0,.05,.652,zinc)
  shape(0,.662,0,.202,.061,dark)
  shape(0,.708,0,.403,.062,0xa19682)
  shape(0,.767,0,.397,.011,0xdbd3bf)
  const key=b.worldPoint(0,0,0),turn=noise(key.x,key.z,80)
  b.hit(0,0,.772,.772)
  for(const j of [0,1,2]){
    const angle=j*2.094+turn*.832
    const d=.701+.109*noise(key.x,j,14)
    b.at(-d*Math.sin(angle),0,-d*Math.cos(angle),angle+.126*Math.cos(1+j),()=>{
      const back=.306
      const coat=[0x52716f,0x6f7473,0x865143,0x44494a][hash(j,key.z,626)%4]
      for(const side of [-1,1]){
        const x=.18*side
        if(b.level)b.box(x,.194,0,.028,.419,.314,coat,'metal')
        else{
          b.pipe([x,0,.189],[x,.416,.155],.013,dark,'metal',.013,6)
          b.pipe([x,0,-.205],[x,.823,-.229],.013,dark,'metal',.013,6)
        }
      }
      b.box(0,.422,0,.437,.045,.405,coat,'metal')
      b.box(0,.692,-.216,.448,back,.032,coat,'metal')
      if(!b.level)for(const y of [.641,.699,.757])
        b.box(0,y,-.215,.272,.014,.037,0x323b3b)
      b.hit(0,0,.449,.451)
    })
  }
}

function panelEnclosure(b,rows){
  const f=campusLayout(b,quad)
  for(const [a,v,c,t] of rows){
    const angle=Math.atan2(t-v,c-a),len=Math.hypot(c-a,t-v),n=Math.ceil(len/5.77)
    for(let i=0;i<n;i++){
      const r=(i+.5)/n,w=len/n
      f.place(a+(c-a)*r,v+(t-v)*r,angle,()=>{
        const h=2.387,k=.176
        b.box(0,1.041,0,w+.022,h+.32,k,0x595d63,'metal')
        for(const y of [.156,h+.027,1.438])
          b.box(0,y,-k*.5,w+.011,.083,.092,0x837d70)
        if(!b.level){
          b.label(String(i),0,1.283,.096,w+.005,2.233,white,steel,'mural')
          for(const side of [-1,1]){
            b.box(side*w*.5,1.221,.089,.026,2.479,.058,0xb8a892,'metal')
            b.box(side*w*.5,1.225,-.129,.084,2.518,.089,0xa49472)
          }
        }else b.box(0,1.285,.085,w,2.234,.017,[0x5b8294,0x87a587,0xa68855][i%3])
        b.box(0,2.433,0,w+.011,.067,.247,zinc,'metal')
        b.hit(0,0,w,.303)
      })
    }
  }
}

function cabinet(b,w){
  const shade=0x436653,trim=0x233b38
  b.box(0,.018,0,w+.082,.162,.765,0x807869,'aggregate')
  b.box(0,.794,0,w,1.462,.659,shade,'metal')
  b.box(0,1.553,0,w+.027,.069,.712,trim,'metal')
  for(const side of [-1,1]){
    b.box(side*w*.248,.831,.335,w*.486,1.288,.034,0x456a58,'metal')
    b.box(side*.058,.81,.357,.036,.142,.052,trim,'metal')
    if(!b.level)for(let j=0;j<8;j++)
      b.box(side*w*.251,.234+j*.021,.354,w*.348,.013,.017,trim,'metal')
  }
  b.hit(0,0,w,.706)
}

function edging(b,l,r,v){
  const width=r-l,n=Math.ceil(width/4.045)
  const pitch=width/n
  for(let i=0;i<n;i++){
    const t=l+pitch*(i+.5),lo=-pitch*.5,hi=pitch*.5
    campusLayout(b,quad).place(t,v,0,()=>{
      b.box(0,.057,0,hi-lo,.247,.361,0x9d583f,'archBrick')
      b.box(0,.169,0,hi-lo,.059,.393,0x845142,'aggregate')
      if(!b.level)for(let j=0;j<16;j++)
        b.box(lo+pitch*(j+.5)/16,.201,0,pitch/16-.011,.029,.379,0x9b5944,'aggregate')
      b.hit(0,0,pitch,.374)
    })
  }
}

function seatingCourt(b){
  const {place}=campusLayout(b,quad)
  for(const [u,v] of quadPots)place(u,v,0,()=>planter(b))
  for(const [u,v,a] of [[-26.14,13.35,.11],[-19.96,13.28,-.056],[-12.11,13.52,-.103],
    [-24.81,22.64,.164],[-14.738,22.404,-.107],[-5.598,22.981,.078],[-4.144,17.897,1.363],
    [1.31,19.683,1.378],[2.086,10.19,.073]]){
    place(u,v,a,()=>table(b,hash(u,v,139),u<0))
  }
  for(const [u,v] of [[5.173,9.183],[8.173,6.712],[10.34,9.308],
    [6.49,13.168],[10.057,14.289],[3.054,15.272],[6.334,17.294],
    [10.128,18.87],[5.62,21.581],[9.649,22.861],[2.233,23.632]])
    place(u,v,0,()=>dining(b))
  for(const u of [-29.281,-21.387,-14.476,-3.354])place(u,10.938,0,()=>seat(b,1.862))
  for(const [u,v,blue] of [[-.526,22.986],[10.449,25.219],[-33.813,12.463],[-33.813,13.244,1]])
    place(u,v,-.628,()=>campusLitter(b,blue))
  panelEnclosure(b,[[-35.045,10.477,-.943,10.477]])
  for(const [u,w] of [[-8.269,1.47],[-6.954,.976]])
    place(u,11.123,0,()=>cabinet(b,w))
  edging(b,-31.58,-10.72,11.545)
  edging(b,-26.16,-18.218,24.183)
  edging(b,-16.954,-10.113,24.183)
  for(const v of [11.934,14.473,17.005,19.546,22.075,24.614]){
    place(-35.632,v,0,()=>{
      at(b,0,0,-.095,.952,.074,.071,slate)
      at(b,0,0,.787,.862,.074,.074,white)
      b.hit(0,0,.162,.162)
    })
  }
}

// Two folded metal kiosks on each side of the Kate Edger court.
// BA32 3604/3704 roof edges, wall ends from 1088704331/32. Names
// from UoA Food & drink. The timber countertop, menus and concessions
// are illustrative details rather than a live record of the operator.
function kiosk(b,w,d,h,skin,name=''){
  const a=w*.5,z=d*.5,lip=h-.098,ink=0x282828
  b.box(0,.035,0,w-.083,.211,d-.095,dark,'metal')
  b.box(0,h*.5,-.383,w-.062,h-.16,d-.783,ink,'metal')
  b.box(0,h-.079,0,w,.159,d,skin,'metal')
  b.box(0,.49,z-.501,w-.16,.978,.621,skin,'metal')
  for(const i of [-1,1]){
    b.box(i*(a-.064),h*.501,0,.13,h-.008,d,skin,'metal')
    b.box(i*(a-.104),h*.483,z-.302,.122,h-.042,.493,skin,'paint')
    if(!b.level)b.box(i*(a-.014),.063,0,.039,.094,d+.019,steel,'metal')
  }
  b.box(0,lip-.338,z-.275,w-.21,.564,.127,skin,'paint')
  b.box(0,.988,z-.078,w-.231,.103,.653,dark,'metal')
  b.box(0,1.043,z-.066,w-.243,.037,.593,0xae8057,'paint')
  b.hit(0,.116,w,d+.225)
  if(b.level)return
  b.box(0,lip-.663,z-.371,w-.249,.054,.479,ink,'metal')
  b.box(0,lip-.702,z-.308,w-.443,.024,.119,0xeacf9d,'fluoro')
  b.box(0,lip-.654,z-.163,w-.304,.033,.049,zinc,'metal')
  b.box(0,lip-.763,z-.753,w-.357,.161,.153,zinc,'metal')
  b.box(0,1.585,z-.839,w-.343,.916,.061,0x444642,'metal')
  if(name)b.label(name,0,lip-.342,z-.197,w-.49,.394,skin===0xe7c444?ink:white,skin,'vinyl')
  for(let j=0;j<28;j++){
    const x=(j-13.5)*(w-.376)/28
    b.box(x,.537,z-.181,.024,.802,.023,skin,'metal')
  }
  // Hinged side panel and a card reader on the projecting service sill.
  b.box(-a+.562,1.583,z-.519,.646,.989,.067,0x414341,'metal')
  b.label('MENU',-a+.562,1.928,z-.477,.45,.153,white,slate,'vinyl')
  for(let j=0;j<6;j++){
    const y=1.796-.106*j,q=.197+.132*noise(j,w,48)
    b.box(-a+.321+q*.5,y,z-.479,q,.018,.018,0xc7baa2)
    b.box(-a+.792,y,z-.479,.101,.015,.02,white)
  }
  b.box(-a+.492,1.112,z+.039,.148,.103,.173,ink,'metal')
  b.box(-a+.492,1.134,z+.127,.127,.039,.014,0x628086,'metal')
  b.box(a-.884,1.215,z-.574,.929,.44,.449,zinc,'metal')
  b.box(a-.884,1.265,z-.343,.839,.215,.029,dark,'metal')
  for(let i=0;i<4;i++){
    const x=a-.643-i*.155
    at(b,x,z-.538,1.435,1.534+.054*(i%3),.054,.072,white)
    at(b,x,z-.538,1.534+.054*(i%3),1.55+.054*(i%3),.071,.073,dark)
  }
}

function stalls(b){
  const {place}=campusLayout(b,quad)
  for(const [l,r,u,v,a,z,h,left,right,name,other] of [
    [-2.386,8.377,70.115,-45.006,-.56,1.334,2.672,0xe7c444,0xd34b26,'',''],
    [-4.71,5.263,84.5,-41.6,1.716,-.131,2.992,0x98483a,0xdcb63a,'POP UP SPOT','BAGEL LOVE']]){
    const w=(r-l-2.82)*.5
    const local=(x,fn)=>place(u+Math.cos(a)*x-Math.sin(a)*z,v+Math.cos(a)*z+Math.sin(a)*x,a,fn)
    local(l+w*.5,()=>kiosk(b,w-.012,3.513,h,left,name))
    local(r-w*.5,()=>kiosk(b,w-.012,3.513,h,right,other))
    local(.5*(r+l),()=>{
      b.box(0,h*.483,0,2.818,h-.016,3.294,0x242323,'metal')
      b.box(0,h-.147,0,2.82,.187,3.423,slate,'metal')
      b.hit(0,0,2.82,3.311)
      if(b.level)return
      for(const s of [-1,1]){
        b.box(s*.649,h*.451,1.643,1.281,h*.872,.038,dark,'metal')
        b.box(s*.072,.996,1.675,.04,.166,.061,zinc,'metal')
        for(let j=0;j<13;j++)b.box(s*.648,h*.654+.022*j,1.662,1.169,.012,.038,steel,'metal')
      }
    })
  }
  place(71.07,-34.921,-1.029,()=>seat(b,1.815))
  place(70.11,-33.713,-.966,()=>campusLitter(b))
}

export function campusQuad(b){
  const r=b.size*.5
  if(b.cx<1614-r||b.cx>1839+r||b.cz< -543-r||b.cz> -408+r||b.level>=2)return
  seatingCourt(b)
  stalls(b)
}
