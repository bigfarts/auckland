// Long-span bridges and freestanding station buildings. All coordinates
// are in the platform survey frame and use the same assignment points
// as the walkable models. Intentionally omit the interior fittings.
import {otaTop} from './station-eastern.js'
import {papaTop,westTop} from './station-hubs.js'
import {mainLevels} from './station-main-line.js'

function otahuhu(g){
  const left=70.934,right=80.124,mid=(left+right)*.5,cap=22.493
  const bays=[-71.344,-65.184,-59.252,-53.183,-46.296,-39.495,-32.692,
    -25.778,-21.723,-17.003,-10.411,-3.827,1.863,3.41]
  for(let j=1;j<bays.length;j++){
    const a=bays[j-1],c=bays[j],v=(a+c)*.5
    if(!g.owns(mid,v))continue
    g.box(mid,cap-.139,v,9.794,.312,c-a,0x464b54)
    g.box(mid,otaTop-.344,v,9.384,.529,c-a,0x333c42)
    for(const k of [-1,1]){
      const x=k<0?left:right
      if(k<0?j!==8&&j!==12:j!==9){
        g.panel(0x2a4047,[x,otaTop,a],[x,otaTop,c],[x,cap-.186,c],[x,cap-.186,a])
        const q=x+k*.203
        if(j<13)g.line(q,j%2?otaTop:cap,a,q,j%2?cap:otaTop,c,.303,.269,0x242e3f)
      }
      g.line(x,otaTop,c,x,cap,c,.252,.255,0x212a37)
    }
  }
  for(const [u,v,y] of [[78.141,-.409,11.158],[78.374,-16.291,11.41],[77.922,-25.731,11.387]])
    if(g.owns(u,v))g.block(u,y-.14,v,2.764,otaTop-y,2.339,0x2f414d)
  for(const [u,v,y] of [[72.211,2.542,11.167],[72.444,-16.041,11.327],[79.333,-22.968,11.385],
    [71.648,-50.529,11.647],[79.471,-50.507,11.643]]){
    if(g.owns(u,v))g.line(u,y-.151,v,u,otaTop,v,.71,.943,0x64645f)
  }
  if(g.owns(75.676,-77.917)){
    g.block(mid,13.424,-76.052,9.527,8.959,9.541,0x273744)
    g.box(mid,cap-.095,-77.223,9.611,.221,11.788,0x242932)
    g.box(mid,17.309,-81.356,10.207,.173,3.856,0x323940)
  }
  // Walmsley Road entrance has two solid side wings flanking the
  // waiting area. Both stand below the long glazed crossing.
  for(const [l,r,a,c] of [[67.412,71.047,-77.847,-53.215],[80.114,88.317,-75.391,-56.784]]){
    const u=(l+r)*.5,z=(a+c)*.5,w=r-l,d=c-a
    if(!g.owns(u,z))continue
    const h=u<mid?cap:21.729
    g.block(u,12.089,z,w-.25,5.19,d-.417,0x203342)
    g.block(u,17.142,z,w,h-17.142,d,0x1f2a37)
    g.box(u,h+.019,z,w+.386,.207,d+.279,0x161b24)
    g.box(u,16.912,z,w+.728,.203,d+.889,0x1e2635)
    if(u<mid)g.panel(0x76726a,[l-.081,otaTop,a],[l-.081,otaTop,c],[l-.081,h,c],[l-.081,h,a])
  }
  // The inclined roofs are split at their street-model joints. A
  // narrow band of glass represents the darker side over the escalator.
  for(const [l,v,y,w,a,t] of [[57.064,-1.016,11.148,5.861,43.581,-1.011],
    [58.361,-23.614,11.462,3.622,47.998,-23.533]]){
    const at=(j,k,d=0)=>[l+(71.11-l)*j/6,y+(otaTop-y)*j/6+3.539-d,v+w*.5*k]
    for(let j=0;j<6;j++){
      if(!g.owns(at(j+.5,0)[0],v))continue
      g.panel(0x787f81,at(j,-1),at(j,1),at(j+1,1),at(j+1,-1))
      for(const k of [-1,1]){
        g.panel(0x3c4c56,at(j,k),at(j+1,k),at(j+1,k,3.4),at(j,k,3.4))
        g.line(...at(j,k),...at(j+1,k),.363,.176,0x1e2635)
      }
    }
    const u=(a+l)*.5
    if(g.owns(u,t)){
      g.box(u,y+3.539,t,l-a,.226,w+.322,0x888a88)
      for(const k of [-1,1]){
        const z=t+w*.5*k
        g.line(a,y,z,a,y+3.54,z,.174,.172,0x292e38)
      }
    }
  }
  for(const [l,r,v,z,y,q,w] of [[-.79,71.036,-27.232,-27.92,11.193,11.338,4.815],
    [8.787,71.029,-49.988,-49.893,11.744,11.633,4.237]]){
    const n=Math.ceil((r-l)/6.416),step=(r-l)/n
    for(let j=0;j<n;j++){
      const t=(j+.5)/n,u=l+step*(j+.5),a=v+(z-v)*t,h=y+(q-y)*t
      if(!g.owns(u,a))continue
      g.box(u,h+3.563,a,step,.173,w+.237,0x85877e)
      for(const d of [-1,1]){
        const x=u-step*.5,b=a+d*(w*.5-.238)
        g.line(x,h-.263,b,x,h+3.552,b,.181,.183,0x21242c)
      }
    }
  }
}

function strand(g){
  // The two redbrick wings meet at the glazed connection behind the
  // platform. Match the hip ridges and leave the passenger path open.
  function wing(u,v,w,d,y,rise){
    g.block(u,3.784,v,w,y-3.784,d,0x62352c)
    const x=Math.max(w,d)*.5+.217,z=Math.min(w,d)*.5+.212
    const l=Math.max(.113,x-z*.941)
    const at=(a,b,h=0)=>w>d?[u+a,y+h,v+b]:[u+b,y+h,v-a]
    for(const k of [-1,1]){
      g.panel(0x78483e,at(-x,k*z),at(x,k*z),at(l,0,rise),at(-l,0,rise))
      g.panel(0x6f4035,at(k*x,z),at(k*x,-z),at(k*l,0,rise))
      g.line(...at(-x,k*z,-.126),...at(x,k*z,-.126),.237,.183,0x392324)
      g.line(...at(k*x,-z,-.126),...at(k*x,z,-.126),.249,.163,0x392324)
    }
  }
  if(g.owns(141.93,18.2065)){
    wing(141.93,18.2065,15.054,5.515,10.792,1.519)
    for(const k of [-1,1]){
      const v=18.2065+k*2.856,u=141.93+k*7.618
      for(let t=-4;t<=4;t++){
        const x=141.93+t*1.5
        g.panel(0x333b3f,[x-.63,8.314,v],[x+.63,8.314,v],[x+.63,9.946,v],[x-.63,9.946,v])
      }
      g.panel(0x35434a,[u,8.314,16.268],[u,8.314,20.145],[u,9.946,20.145],[u,9.946,16.268])
    }
  }
  if(g.owns(139.77,30.354)){
    wing(140.411,31.889,9.287,16.998,9.634,2.616)
    g.block(140.601,4.33,22.336,10.014,4.7,3.148,0x48575b,0x492f2b)
    g.panel(0x66635a,[145.115,5.095,28.377],[145.115,5.095,35.135],
      [145.115,8.974,35.135],[145.115,8.974,28.377])
    g.box(145.135,8.535,31.729,.168,.913,6.858,0x969795)
    g.box(145.173,7.961,31.727,.122,.139,6.86,0x322428)
  }
  for(let i=0;i<7;i++){
    const u=110.101+i*2.948,y=5.423-.0183*(u-110)
    if(!g.owns(u,18.741))continue
    g.box(u+1.474,y+2.727,18.457,2.998,.105,2.819,0x878f8e)
    for(const v of [17.109,19.867])g.line(u,y-.222,v,u,y+2.72,v,.12,.12,0x22272b)
  }
  if(g.owns(-64.178,17.215)){
    g.block(-66.153,5.736,20.714,16.987,3.42,4.717,0x737572,0x989899)
    g.box(-63.671,9.751,16.193,17.32,.247,5.396,0x999a91)
    g.panel(0x455762,[-72,6.704,17.834],[-55.841,6.704,17.834],
      [-55.841,9.415,17.834],[-72,9.415,17.834])
  }
}

const shafts={
  Middlemore:[
    [13.301,-1.935,10.586,2.767,2.57],
    [16.574,15.565,10.816,2.958,2.726],
    [7.396,24.507,10.02,2.924,2.789]
  ],
  Papakura:[[-15.923,.078,19.796,2.769,2.761],[-19.169,27.881,20.094,2.431,2.957]],
  Pukekohe:[[33.093,-20.188,61.938,2.731,2.717],[50.809,-.345,61.722,2.899,2.698],
    [37.479,19.929,61.016,2.954,2.871]],
  'Sylvia Park':[[48.562,-.568,10.596,2.774,2.393],[45.951,10.275,9.317,2.767,2.406]],
  Henderson:[[-119.312,-2.431,16.34,2.387,2.308],[-120.773,-23.192,14.516,2.818,2.733],
    [-101.019,31.429,14.966,2.797,2.607]]
}

export function stationTransfers(g,s){
  if(s.order!==0)return
  if(s.name==='Otahuhu')otahuhu(g)
  if(s.name==='The Strand')strand(g)
  const lifts=shafts[s.name]
  if(!lifts)return
  const red=s.name==='Middlemore'||s.name==='Papakura'
  const copper=s.name==='Pukekohe'
  const h=mainLevels[s.name]??(s.name==='Papakura'?papaTop:westTop)
  const top=h+(red?4.549:copper?4.427:4.118)
  for(const [u,v,y,w,d] of lifts){
    if(!g.owns(u,v))continue
    g.block(u,y-.147,v,w,top-y+.147,d,0x293d4a,0x898b86)
    for(const t of [y+.37,h+.21,h+2.976]){
      const height=t>h+1?.557:1.269
      g.block(u,t,v,w+.119,height,d+.136,red?0x983023:copper?0x884c32:0x335a6c)
    }
  }
}
