// Wayfinding, lane markings and fittings on the two older sail piers.
// The crossing and loading bay are set out in the 7.5 cm Quay Street
// orthophoto. The centre of each bar follows the underlying pavement.
const silver=0xb7bbb7,navy=0x17263a,gate=0x1e2930,ochre=0xd3a244,steel=0x546167
const paint=0xddd9c9

function stripe(b,terrain,x,z,u,v,w,colour=paint){
  const d=Math.hypot(u-x,v-z),dx=(v-z)*.5*w/d,dz=(x-u)*.5*w/d
  const n=Math.ceil(d/(b.level?.904:.478))
  const p=(i,t)=>{
    const a=x+(u-x)*i/n+dx*t,c=z+(v-z)*i/n+dz*t
    return [a,terrain(a,c)+(b.level?.027:.016),c]
  }
  for(let j=0;j<n;j++)b.face('stripe',colour,p(j,1),p(j,-1),p(j+1,-1),p(j+1,1))
}

function crossing(b,height){
  for(let j=0;j<17;j++){
    const x=1507.027+j*.962,z=-1511.224+j*.248
    stripe(b,height,x-.289,z+1.091,x+.288,z-1.086,.462,j%5?0xe2ded1:0xd3d0c5)
  }
  stripe(b,height,1509.318,-1506.482,1515.548,-1507.084,.133,ochre)
  stripe(b,height,1515.548,-1507.084,1522.754,-1504.918,.133,ochre)
  for(const [x,z] of [[1506.331,-1512.644],[1508.536,-1509.317],[1522.998,-1505.286]]){
    const y=height(x,z)
    b.pipe([x,y-.073,z],[x,y+.893,z],.066,0x697376,'paint',.069,7)
    b.pipe([x,y+.792,z],[x,y+.849,z],.07,0xc8af63,'paint',.071,7)
    b.pipe([x,y+.88,z],[x,y+.917,z],.078,silver,'paint',.072,8)
    b.hit(x,z,.14,.14)
  }
}
function loadingBay(b,height){
  const x=1587.6,z=-1602.821,a=.34,s=Math.sin(a),c=Math.cos(a)
  const pt=(u,v)=>[x+c*u-s*v,z+s*u+c*v]
  for(const u of [-2.73,2.73])stripe(b,height,...pt(u,-4.18),...pt(u,4.18),.106,ochre)
  for(const v of [-4.18,.131,4.18])stripe(b,height,...pt(-2.73,v),...pt(2.73,v),.113,ochre)
  for(let k=0;k<4;k++)stripe(b,height,...pt(-2.734,-3.586+k*.881),...pt(-1.018,-4.074+k*.881),.101,ochre)
  // Stacks of low freight cages on the passenger terminal service quay.
  for(const [u,v,col] of [[-8.67,-3.47,0x728d74],[-7.44,-3.49,0x899884],[-8.648,-2.33,0x426f63],
    [-6.293,-3.466,0xb5945b],[-7.321,-2.279,0x648982],[-8.503,-1.057,0x98784b]]){
    const [i,j]=pt(u,v),y=height(i,j)
    if(y<2.48)continue
    b.at(i,y,j,-a,()=>{
      b.hit(0,0,1.12,.982)
      b.box(0,.125,0,1.081,.188,.965,0x5b5546)
      b.box(0,.601,0,.994,.756,.897,col,'plaster')
      b.box(0,.987,0,.925,.031,.824,0x90958c)
      for(const s of [-1,1]){
        b.box(.258*s,.608,0,.021,.819,.918,0x484f4c)
        b.box(.258*s,1.021,0,.023,.027,.914,0x525952)
      }
      b.box(.117,.731,.457,.208,.113,.017,0xd8d6bc)
    })
  }
}
function bench(b,x,z,a,y,n=4){
  b.at(x,y,z,a,()=>{
    const length=n*.522
    b.hit(0,0,length,.55)
    for(const s of [-1,1]){
      b.box(s*(length*.5-.216),.195,0,.089,.47,.377,0x545b5b)
      b.box(s*(length*.5-.216),.032,0,.152,.067,.472,0x393b3c)
    }
    b.box(0,.349,0,length,.083,.367,steel)
    for(let j=0;j<n;j++){
      const u=.522*(j-(n-1)*.5)
      b.box(u,.434,.001,.493,.082,.448,j%2?0x527077:0x5a737a)
      b.box(u,.672,-.208,.494,.411,.068,steel)
      if(!b.level)for(let t=0;t<5;t++)b.box(u,.533+t*.071,-.165,.444,.047,.018,silver)
    }
    for(let j=0;j<=n;j++){
      const u=.522*(j-n*.5)
      b.box(u,.481,-.014,.032,.312,.049,steel)
      b.box(u,.621,-.016,.035,.035,.338,silver)
    }
  })
}
function display(b,x,z,a,y,number){
  b.at(x,y,z,a,()=>{
    b.hit(0,0,1.12,.19)
    b.box(0,.039,0,1.139,.079,.332,steel)
    b.box(0,1.133,0,1.041,2.178,.112,navy)
    b.box(0,2.218,0,1.041,.05,.126,ochre)
    for(const q of [-1,1])b.at(0,0,0,q===1?0:Math.PI,()=>{
      b.label('Pier '+number,0,1.994,.072,.971,.286,0xe9ece9,navy,'shop')
      b.box(0,1.477,.063,.935,.572,.02,0x354957)
      b.box(0,.751,.064,.936,.741,.026,0xd3d5cc)
      if(b.level)return
      for(let j=0;j<6;j++){
        const v=1.697-j*.087
        b.box(-.286,v,.076,.296,.023,.012,0xc4cebe)
        b.box(.131,v,.077,.448-j*.037,.02,.012,j%3?0x8ca5a8:0xd3ad64)
      }
      for(const s of [-1,1]){
        b.box(.224*s,.754,.085,.427,.646,.012,0x94bbc5)
        b.line(.221*s,.501,.095,.335*s,.947,.095,.018,.016,navy)
        b.line(.335*s,.947,.095,.172*s,1.041,.095,.018,.016,0xc18a3f)
      }
    })
  })
}
function validator(b,x,z,a,y){
  b.at(x,y,z,a,()=>{
    b.hit(0,0,.22,.276)
    b.box(0,.02,0,.256,.104,.343,steel)
    b.box(0,.612,0,.218,1.132,.218,0xe9b423)
    b.box(0,1.043,.096,.212,.246,.071,gate)
    b.box(0,1.178,0,.216,.046,.219,gate)
    b.box(0,1.135,.133,.111,.022,.018,0x89ae92)
    b.pipe([0,1.024,.137],[0,1.024,.148],.073,silver,'paint',.073,11)
    b.box(0,1.032,.154,.081,.053,.014,0x3a696b)
  })
}
function lifeRing(b,x,z,y,a){
  b.at(x,y,z,a,()=>{
    b.hit(0,0,.681,.203)
    b.box(0,.681,0,.077,1.406,.07,steel)
    b.box(0,.919,0,.672,.811,.137,0xa95332)
    b.box(0,.89,.082,.571,.55,.037,0x622d20)
    const p=i=>[.257*Math.sin(i*Math.PI/12),.916+.257*Math.cos(i*Math.PI/12),.148]
    for(let i=0;i<24;i++)b.line(...p(i),...p(i+1),.074,.066,i%6<2?0xeae7d7:0xd64e27)
    b.box(0,.574,.08,.642,.104,.049,0xe5dbcd)
  })
}
export function terminalDetails(b,west,floor){
  if(b.level>=2)return
  const h=(x,z)=>floor(x,z)??b.ground(x,z)+.132
  if(west){
    crossing(b,h)
    for(const z of [-1544.6,-1551.764,-1557.204])bench(b,1518.467,z,-1.532,h(1518.467,z),5)
    display(b,1519.141,-1536.433,-.032,h(1519.141,-1536.433),2)
    validator(b,1519.674,-1520.083,.118,h(1519.674,-1520.083))
    validator(b,1515.78,-1520.314,.02,h(1515.78,-1520.314))
    if(!b.level)lifeRing(b,1511.716,-1538.415,h(1511.716,-1538.415),2.912)
  }else{
    loadingBay(b,h)
    for(const z of [-1554.968,-1546.052,-1536.128])bench(b,1585.927,z,-1.609,h(1585.927,z),5)
    display(b,1579.532,-1511.442,.123,h(1579.532,-1511.442),1)
    validator(b,1574.751,-1522.816,0,h(1574.751,-1522.816))
    validator(b,1570.037,-1522.836,0,h(1570.037,-1522.836))
    if(!b.level)lifeRing(b,1577.723,-1571.692,h(1577.723,-1571.692),.013)
  }
}
