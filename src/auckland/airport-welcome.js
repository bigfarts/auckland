import {white,silver,steel,ink,zinc} from './airport-frame.js'
import {display,hanging} from './airport-checkin.js'
import {seating} from './airport-seats.js'

const panel='airportInside',lit='archLantern',lime=0xc5cebd
const light=0xe5ded0,bamboo=0xad7b53,charcoal=0x232528
const board=0x12161b,blue=0x2671a1

// Sculpted plaster in the public meeting area. Narrow recesses light
// the wall from above and rows of low moulded seats face the greeting.
function relief(f,b,d,h){
  const {w,y}=b,step=w/(b.full?28:12)
  const face=(col,...pts)=>f.b.face(panel,col,...pts.map(q=>f.top(...q)))
  const x0=w*.5-3.458,x1=w*.5+3.458
  for(let j=0;j<18;j++){
    const high=y+.346+j*.179+j*j*.003
    const lift=t=>high+.076*Math.sin(t*1.814+j*.146)
      +.069*Math.cos(t*1.112-j*.16)+.064*Math.sin(t*.898+j*.524)
    for(let a=.04;a<w-.049;a+=step){
      const z=Math.min(w-.043,a+step)
      if(a>x0&&z<x1)continue
      const A=b.pt(a,lift(a),d),Z=b.pt(z,lift(z),d)
      const L=b.pt(a,lift(a)-.058,d-.068),R=b.pt(z,lift(z)-.058,d-.068)
      face(light,A,Z,R,L)
      if(b.full)face(0xaca799,b.pt(z,lift(z)-.123,d),b.pt(a,lift(a)-.123,d),L,R)
    }
  }
  b.box(w*.5,h-.294,d-.005,w-.214,.418,.051,0x9bbfdd,panel)
  b.box(w*.5,h-.207,d-.14,w-.132,.083,.21,0xc4e9fc,lit)
}

export function welcome(f,b,h){
  const {w,y}=b,t=w*.5,d=b.depth-1.712
  const box=(...args)=>b.box(...args,panel)
  relief(f,b,b.depth-.776,h)
  // The public arrivals portal terminates the walk. Obscured panels
  // close the doors behind it, leaving the whole waiting area open.
  box(t,y+1.361,d+.273,5.754,2.721,.237,0x536367)
  for(const side of [-1,1]){
    box(t+side*3.033,y+1.262,d,.793,2.532,.539,charcoal)
    box(t+side*1.283,y+1.217,d+.107,2.499,2.337,.089,0x97adb2)
    box(t+side*.053,y+1.189,d+.058,.067,2.362,.062,steel)
    box(t+side*1.281,y+1.153,d+.052,2.51,.139,.041,light)
    box(t+side*3.046,y+.407,d-.287,.766,.813,.063,zinc)
    if(!b.full)continue
    for(let i=0;i<6;i++){
      const x=t+side*(2.211+.101*i)
      box(x,y+1.195,d-.032,.081,2.379,.29,bamboo)
    }
  }
  box(t,y+2.737,d,6.885,.651,.568,board)
  b.label(t,y+2.758,d-.295,4.912,.539,'International arrivals',white,board)
  b.obstacle(t,d,6.888,.615)
  // Overhead bilingual welcome and public information display.
  for(const s of [-1,1])b.post(t+s*2.516,d,y+4.314,h,.052,silver,'metal')
  box(t,y+3.944,d,7.055,1.322,.215,board)
  b.label(t+1.065,y+4.154,d-.12,4.477,.489,'Kia ora',white,board)
  b.label(t+1.065,y+3.694,d-.12,4.462,.341,'Welcome to Auckland Airport',white,board)
  display(b,t-2.287,y+3.941,d-.088,2.357,1.298,'International arrivals')
  for(const s of [-1,1]){
    const x=t+s*3.078
    for(const depth of [d-.461,d-3.108]){
      b.pipe(x,depth,y,y+1.113,.072,steel,'metal')
      b.pipe(x,depth,y,y+.071,.17,zinc,'metal',.121)
    }
    box(x,y+.672,d-1.783,.053,.333,2.656,white)
    b.obstacle(x,d-1.783,.176,2.821)
    for(const z of [13.75,15.882,18.021]){
      seating(f,b,t+s*w*.213,z,5)
    }
  }
}

function cabinet(b,t,d,stock){
  const {y}=b
  const box=(...args)=>b.box(...args,panel)
  b.obstacle(t,d,2.263,.436)
  box(t,y+1.283,d,2.241,2.566,.384,charcoal)
  for(let j=0;j<4;j++){
    const h=y+.612+j*.397
    box(t,h,d-.196,2.211,.065,.148,bamboo)
    if(!b.full)continue
    for(let k=0;k<7;k++){
      const n=j*17+k*13
      const height=.139+.114*(.5+.5*Math.sin(n))
      const x=t+.249*(k-3)
      box(x,h+.036+.5*height,d-.231,.162,height,.089,stock[n%stock.length])
    }
  }
  b.box(t,y+2.408,d-.112,2.116,.093,.311,0xffe9c2,lit)
}

// Low public sales counters below a timber-framed soffit. Merchandise
// and names indicate the type of concession without reproducing logos.
function store(b,t,d,width,title,key){
  const {y}=b
  const box=(...args)=>b.box(...args,panel)
  const palette=[0x572b28,0x274751,0x273038,0x734325,0x455748,0x2a3546]
  const colour=palette[key%palette.length]
  const stock=[0xb8814e,0xb9b3a2,0x734721,0x8d4146,0xacb1a7,0x3b6262]
  const h=y+3.428
  box(t,y+1.76,d+.217,width,3.52,.158,0x645a52)
  box(t,h,d-1.764,width,.639,3.98,colour)
  b.box(t,h-.323,d-3.529,width-.345,.076,.1,0xffe1ae,lit)
  b.label(t,h,d-3.766,Math.min(width*.775,title.length*.391),.493,title,white,colour)
  for(const s of [-1,1]){
    const x=t+s*width*.464
    box(x,y+1.629,d-3.476,.322,3.25,.314,bamboo)
    b.obstacle(x,d-3.476,.313,.313)
    cabinet(b,t+s*width*.262,d-.175,stock)
    const h=y+2.451
    b.post(x-s*.864,d-2.747,h,y+3.109,.031,ink)
    b.pipe(x-s*.864,d-2.747,h-.153,h+.014,.206,light,panel,.075)
    b.pipe(x-s*.864,d-2.747,h-.181,h-.143,.182,0xffdda3,lit)
  }
  box(t,y+.557,d-2.991,width*.743,1.107,.817,bamboo)
  box(t,y+.144,d-2.997,width*.75,.29,.839,colour)
  box(t,y+1.138,d-3.008,width*.779,.096,.944,light)
  box(t+.342,y+1.321,d-3.029,.282,.316,.341,charcoal)
  box(t+.342,y+1.557,d-3.047,.482,.341,.074,ink)
  b.obstacle(t,d-3.,width*.78,.948)
  if(b.full)for(let k=-11;k<=11;k++){
    box(t+k*width*.031,y+.676,d-3.408,.052,.813,.041,0x835336)
  }
}
export function concessions(f,b,international,ceiling){
  const {y,w,i}=b,centre=w*.5
  const brands=international?['Espresso','Travel exchange','Information','Café','Baggage services','Travel essentials']:
    ['Information','Café','Travel essentials','Espresso','Baggage services','Deli']
  const key=(i*7)%brands.length
  const d=b.depth-1.064
  store(b,centre+w*.238,d,w*.441,brands[key],i)
  store(b,centre-w*.238,d,w*.442,brands[(key+3)%brands.length],i+3)
  if(international){
    for(const direction of [-1,1]){
      const t=centre+direction*w*.267
      seating(f,b,t,14.044,5)
      seating(f,b,t,13.088,5,Math.PI)
    }
    if(i===9)hanging(b,centre,11.811,y+2.921,ceiling,'Meeting point',4.063)
  }else{
    seating(f,b,centre+w*.292,2.199,4,Math.PI)
    if(i%2)seating(f,b,centre-w*.266,2.199,4,Math.PI)
  }
}

export function luggage(f,b){
  const {y,w,i}=b,mid=w*.5,d=b.depth-2.46
  const box=(...args)=>b.box(...args,panel)
  // The short public end of the baggage hall has stainless collection
  // benches with a dark ribbed rubber bed and suspended signs.
  for(const side of [-1,1]){
    const t=mid+side*w*.236
    box(t,y+.429,d,6.87,.723,1.872,steel)
    box(t,y+.807,d,6.838,.122,1.711,charcoal)
    box(t,y+.927,d+.456,6.428,.221,.579,zinc)
    b.obstacle(t,d,6.833,1.859)
    if(b.full)for(let j=-13;j<=13;j++){
      box(t+j*.249,y+.873,d-.31,.026,.019,.981,0x414245)
    }
    b.board(t,y+2.741,d,2.963,.613,'Baggage claim',white,board)
    b.post(t,d,y+2.976,y+4.312,.049,silver)
    seating(f,b,t,2.58,4)
  }
  box(mid,y+2.034,b.depth-.836,w-.274,1.176,.078,0x283644)
  b.box(mid,y+2.601,b.depth-.941,w-.53,.046,.114,lime,lit)
  if(i%2===0){
    b.board(mid,y+2.918,b.depth-.912,3.128,.468,'Domestic arrivals',white,blue)
  }
}
