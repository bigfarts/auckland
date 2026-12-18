// Queens Wharf, three independent gangways. The timber-lined roofs
// sit on shore columns and offshore piles. The aluminium ramps move
// beneath these roofs and meet the dark floating landings at the foot.
import {frame} from './architecture-frame.js'
import {queens} from './quay-queen-levels.js'

const chalk=0xeae9e3,nickel=0xb9bebd,frameGrey=0x78858a
const sill=0x384046,iron=0x292f32,bronze=0x625145,asphalt=0x47494c
const grey=0x8a8b86,top=0xc3c7c7,slat=0x97806a
const point=(u,d,y)=>[u,y,-d]
const mix=(a,c,t)=>a+(c-a)*t
const raised=([x,y,z],h)=>[x,y+h,z]
const step=(a,p,t)=>a.map((v,i)=>mix(v,p[i],t))

function roof(b,f,q){
  const p=q.hood.map(t=>q.local(...t))
  const at=(u,v,h)=>point(...step(step(p[0],p[1],v),step(p[3],p[2],v),u),h)
  const ring=(u,v,y)=>[at(u,v,y),at(u,1-v,y),at(1-u,1-v,y),at(1-u,v,y)]
  const edge=ring(0,0,8.44),fascia=ring(.009,.002,8.199)
  const soffit=ring(.018,.004,8.021),gutter=ring(.094,.03,8.338),inner=ring(.109,.035,8.193)
  for(let j=0;j<4;j++){
    const k=(j+1)%4
    f.face(chalk,fascia[j],fascia[k],edge[k],edge[j])
    f.face(bronze,soffit[j],soffit[k],fascia[k],fascia[j])
    f.face(chalk,edge[j],edge[k],gutter[k],gutter[j])
    f.face(frameGrey,gutter[j],gutter[k],inner[k],inner[j])
    if(!f.far){
      f.line(edge[j],edge[k],.067,nickel,.105)
      f.line(fascia[j],fascia[k],.043,sill)
      f.line(soffit[j],soffit[k],.065,bronze)
    }
  }
  for(const u of [.109,.5]){
    const r=u===.5?.891:.5
    const y=u===.5?8.451:8.193,t=u===.5?8.193:8.451
    f.face(top,at(u,.035,y),at(u,.965,y),at(r,.965,t),at(r,.035,t),25)
  }
  if(f.coarse){f.face(slat,...soffit.reverse());return}
  // Keep the thin copper-brown acoustic panels flush with the fascia.
  const tonal=[0x8a735e,0x927962,0x8c7461,0x8f7964,0x927961]
  const count=23
  for(let j=0;j<count;j++){
    const a=.004+.992*j/count,r=.004+.992*(j+1)/count
    f.face(tonal[(j*j+3*j+q.bay)%5],at(.018,a,8.021),at(.982,a,8.021),
      at(.982,r,8.021),at(.018,r,8.021))
    if(j)f.strip(at(.018,a,8.018),at(.982,a,8.018),.036,0x423b32,[0,-1,0])
  }
  for(let j=1;j<8;j++){
    const v=.018+j*.964/8
    f.strip(at(v,.004,8.016),at(v,.996,8.016),.033,0x433b35,[0,-1,0])
  }
  for(let i=0;i<8;i++){
    const d=1.888+i*4.072
    f.box(0,7.892,-d,.153,.138,1.118,sill)
    f.box(0,7.864,-d,.118,.036,1.06,0xf2eddf,0xf2eddf,true)
  }
}
function plate(f,deck,h,col){
  const lower=deck.map(v=>raised(v,-h))
  f.face(col,...deck,22)
  for(let j=0;j<4;j++){
    const k=(j+1)%4
    f.face(frameGrey,lower[j],lower[k],deck[k],deck[j])
  }
  if(!f.far)f.face(sill,...lower.reverse())
}
function panels(b,f,q){
  const {high,low,level,width:w,heel}=q
  const front=[point(-3.67,-7.43,high),point(w,-13.88,high),point(w,0,high),point(-3.67,0,high)]
  const foot=[point(-7.41,33,low),point(3,33,low),point(3,heel,low),point(-7.41,heel,low)]
  plate(f,front,.67,0xa5a398)
  plate(f,[point(-3,0,high),point(3,0,high),point(3,33,low),point(-3,33,low)],.308,0x777a78)
  plate(f,foot,1.66,asphalt)
  // The land-side columns sit on a longitudinal concrete deck beam,
  // independent of the aluminium ramp and its changing inclination.
  const r=high-.012,t=w+1.641
  plate(f,[point(q.ledge,0,r),point(t,0,r),point(t,32.844,r),point(q.ledge,32.844,r)],.661,0xa7a293)
  f.line(point(q.column,0,r-.68),point(q.column,32.844,r-.68),.536,grey,.608)
  if(f.far)return
  for(let j=1;j<8;j++){
    const d=4.035*j
    f.strip(point(q.ledge,d,r+.005),point(t,d,r+.005),.029,0x777369,[0,1,0])
  }
  for(const [d,y] of [[0,high],[33,low]]){
    f.box(0,y-.04,-d,5.934,.124,.51,nickel)
    for(const s of [-1,1]){
      f.box(s*2.858,y-.29,-d,.322,.583,.561,sill)
      if(!b.level){
        f.line([s*2.695,y-.209,-d],[s*3.112,y-.209,-d],.171,grey)
        f.box(0,y+.027,-d+s*.221,5.814,.009,.065,0xd1a753)
      }
    }
  }
  const side=(u,d,h)=>point(u,d,level(d)+h)
  for(const s of [-1,1]){
    const a=s*2.966
    f.line(side(a,0,-.401),side(a,33,-.401),.291,sill,.212)
    f.line(side(a,0,-.051),side(a,33,-.051),.235,nickel,.143)
    f.line(side(s*2.764,0,.008),side(s*2.764,33,.008),.014,0xc4a153,.116)
    if(b.level<2){
      for(let j=0;j<11;j++){
        const d=3*j
        f.line(side(a,d,-.098),side(a,d+1.5,-.91),.145,frameGrey)
        f.line(side(a,d+1.5,-.91),side(a,d+3,-.098),.145,frameGrey)
      }
      f.line(side(a,0,-.963),side(a,33,-.963),.144,frameGrey)
    }
  }
  if(b.level===0){
    for(let j=0;j<42;j++){
      const d=.456+j*.777
      f.strip(side(-2.944,d,.006),side(2.944,d,.006),.018,0x4d5352,[0,1,0])
    }
    for(const u of [-.473,.473])f.line(side(u,.345,.006),side(u,32.3,.006),.009,0x656865,.022)
  }
}
function columns(b,f,q){
  function post(x,d,y,h,r,c){
    if(f.far)f.line(point(x,d,y),point(x,d,h),r*1.77,c)
    else{
      b.pipe(q.point(x,d,y),q.point(x,d,h),r,c,'paint',r,b.level?10:16)
      if(b.level===0){
        b.pipe(q.point(x,d,h-.155),q.point(x,d,h-.1),r+.019,iron,'paint',r+.019,16)
        b.pipe(q.point(x,d,h-.084),q.point(x,d,h),r+.042,sill,'paint',r+.042,16)
      }
    }
  }
  const edge=(u,h)=>mix(q.local(...q.hood[0])[1],q.local(...q.hood[3])[1],h)+u
  // At the northern canopy the final support falls just inside the
  // raking eave. The western line is founded on concrete cylinders.
  for(let i=0;i<6;i++){
    const d=-2.221+i*7.1224
    post(-4.775,d,-1.59,8.04,.574,grey)
    if(!f.far){
      b.pipe(q.point(-4.775,d,.215),q.point(-4.775,d,1.685),.59,0x535753,'plaster',.594,10)
      b.pipe(q.point(-4.775,d,1.69),q.point(-4.775,d,1.788),.591,0x676560,'paint',.59,10)
    }
  }
  for(let i=0;i<=8;i++){
    const d=.043+4.035*i
    if(d>edge(-1,.92))break
    post(q.column,d,3.006,8.04,.223,chalk)
    if(!f.far){
      b.pipe(q.point(q.column,d,3.335),q.point(q.column,d,3.438),.24,nickel,'paint',.233,14)
      b.pipe(q.point(q.column,d,3.354),q.point(q.column,d,3.364),.311,0x716f64,'paint',.307,14)
    }
  }
  post(q.width-.772,-12.793,2.814,8.04,.236,chalk)
  for(const u of [-3.519,3.267]){
    post(u,-2.48,-1.603,q.high-.53,.38,grey)
    post(u,-6.172,-1.603,q.high-.53,.38,grey)
  }
}

function enclosure(b,f,q){
  const world=([u,y,v])=>q.point(u,-v,y)
  function glass(a,p,count,fin=true){
    const head=t=>[t[0],7.957,t[2]]
    const x=head(a),z=head(p)
    if(f.far){f.glass(0x75909b,0,count,1,a,p,z,x);return}
    b.face('screenGlass',0xffffff,world(a),world(p),world(z),world(x))
    f.line(x,z,.117,sill,.127)
    f.line(a,p,.112,frameGrey,.087)
    for(let i=0;i<=count;i++){
      const t=i/count,u=step(a,p,t),top=head(u)
      f.line(u,top,i%3?.036:.068,frameGrey)
      if(fin&&b.level===0){
        f.line([u[0]-.17,u[1]+.73,u[2]],raised(u,.73),.049,nickel)
        f.line([u[0]-.17,top[1]-.24,u[2]],raised(top,-.24),.045,frameGrey)
        b.face('screenGlass',nickel,world(u),world(top),
          world([top[0]-.205,top[1],top[2]]),world([u[0]-.205,u[1],u[2]]))
      }
    }
    if(b.level===0){
      for(const h of [.738,1.231]){
        f.line(raised(a,h),raised(p,h),.021,nickel,.019)
      }
      for(let j=1;j<count*4;j++){
        const l=step(a,p,(j-.117)/(4*count)),r=step(a,p,(j+.117)/(4*count))
        f.face(0xb7beba,raised(l,1.25),raised(r,1.25),raised(r,1.281),raised(l,1.281))
      }
    }
  }
  const {width:w,high,low}=q
  glass(point(-3.624,-7.397,high),point(w-.122,-13.78,high),6,false)
  glass(point(-3.624,.174,high),point(-3.624,-7.397,high),5)
  for(const s of [-1,1]){
    const u=3.474*s
    const a=point(u,.034,high-.132),p=point(u,32.933,low-.135)
    glass(a,p,19)
    f.line(raised(a,-.221),raised(p,-.221),.432,frameGrey,.131)
    if(b.level<2)f.line(raised(a,-.364),raised(p,-.364),.14,sill,.178)
  }
  // The last bay is open on the offshore side so passengers can turn
  // west at the foot of the ramp and choose either boarding pontoon.
  if(q.bay!==2)glass(point(2.933,33,low),point(2.933,q.heel-.062,low),3,false)
}
function balustrade(b,f,a,p,queue=false){
  const n=Math.ceil(Math.hypot(p[0]-a[0],p[2]-a[2])/1.948)
  const line=(h,w,c,d=w)=>f.line(raised(a,h),raised(p,h),w,c,d)
  if(f.far){f.strip(raised(a,.57),raised(p,.57),.49,frameGrey,[p[2]-a[2],0,a[0]-p[0]]);return}
  line(1.073,.064,queue?nickel:sill,.067)
  if(!queue)line(.128,.102,iron)
  for(let j=0;j<=n;j++){
    const t=step(a,p,j/n)
    f.line(raised(t,-.026),raised(t,1.083),queue?.049:.069,queue?frameGrey:sill)
  }
  if(b.level>=2)return
  if(queue){
    line(.448,.032,nickel)
    line(.729,.026,frameGrey)
  }else{
    line(.881,.037,nickel)
    line(.664,.029,frameGrey)
    line(.438,.029,frameGrey)
  }
}
function fittings(b,f,q){
  const {level,high,low,heel}=q
  for(const s of [-1,1]){
    const u=s*2.961
    balustrade(b,f,point(u,0,high),point(u,33,low))
    if(f.far)continue
    const v=s*.976
    balustrade(b,f,point(v,-.188,high),point(v,32.21,level(32.21)),true)
    f.box(v,high,.615,.174,1.19,.213,0xeab224)
    f.box(v,high+1.018,.63,.183,.183,.235,0x253136)
    if(b.level===0){
      f.box(v,high+.033,.615,.218,.034,.29,frameGrey)
      f.box(v,high+1.084,.749,.119,.027,.012,0x87c3b8)
      f.box(v,high+1.038,.751,.105,.045,.011,0xb5c1b4)
      f.box(v,high+1.167,.616,.186,.045,.216,sill)
    }
  }
  balustrade(b,f,point(-3.579,-7.302,high),point(-3.579,0,high))
  balustrade(b,f,point(-7.394,33.043,low),point(-3,33.043,low))
  balustrade(b,f,point(2.961,33.012,low),point(2.961,heel-.064,low))
  balustrade(b,f,point(2.961,heel-.064,low),point(-7.394,heel-.064,low))
  if(b.level>1)return
  // Lateral screens showing the terminal name and twin lane readers.
  b.at(q.x,0,q.z,-q.a,()=>{
    b.box(0,6.313,.164,3.075,.536,.127,0x202d3a)
    b.box(0,6.585,.166,3.076,.057,.129,0xe1b846)
    b.label('Downtown',0,6.316,.234,3.012,.452,0xeeeeec,0x202d3a,'shop')
    for(const u of [-1.035,1.035])b.box(u,7.272,.141,.056,1.493,.067,iron)
    for(const s of [-1,1]){
      b.box(1.985*s,5.952,1.914,1.211,.677,.103,0x22272b)
      b.box(1.985*s,5.931,1.977,1.15,.584,.031,0x333d40)
      b.box(1.985*s,5.668,1.998,1.151,.047,.014,0xe1bc52)
      b.box(1.985*s,7.042,1.911,.064,1.93,.061,iron)
    }
  })
}
export function queensTerminal(b){
  for(const q of queens){
    const f=frame(b,[q.x,q.z,q.a],0)
    roof(b,f,q)
    panels(b,f,q)
    columns(b,f,q)
    enclosure(b,f,q)
    fittings(b,f,q)
  }
}
