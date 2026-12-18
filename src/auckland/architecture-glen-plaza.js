// The western mall entrance is at street level. The NZVD photogrammetry
// removes the elevated wearing slab from the DTM along with the roof, so
// the edge of the actual deck and the visible paving must agree.
export const mall=[-2316.6,-8324.1,.424]
const c=Math.cos(mall[2]),s=Math.sin(mall[2])
export const upperLevel=70.331
export const westernDeck=[[-94.27,3.09],[-94.27,35.3],[-91.55,42.47],
  [-91.55,50.02],[-85.16,51.28],[-80.77,53.12],[-77.47,56.58],[-75.57,64.42],
  [-67.52,64.42],[-67.52,49.81],[-57.78,49.81]]
const landing=[...westernDeck,[-57.78+1.02,33.62],[-56.764,8.06],[-62.598,3.09]]
const local=(x,z)=>[(x-mall[0])*c+(z-mall[1])*s,(z-mall[1])*c-(x-mall[0])*s]
export function mallFloor(x,z){
  const [u,v]=local(x,z)
  if(u< -94.27||u> -56.73||v<3.09||v>64.42)return null
  let inside=false
  for(let i=0,j=landing.length-1;i<landing.length;j=i++){
    const [x,z]=landing[i],[a,b]=landing[j]
    if((z>v)!==(b>v)&&u<(a-x)*(v-z)/(b-z)+x)inside=!inside
  }
  return inside?upperLevel:null
}
export function mallBarrier(x,z,r){
  const [u,v]=local(x,z)
  if(u< -94.57||u> -55.28||v<2.73||v>64.79)return false
  if(v<3.375+r||v<34&&u> -57.18-r||u>=-63.1&&u<=-56.9&&v<3.539+r+(u+62.625)*.899)return true
  // Protective upstand, wrapping around the ramp to the lower level.
  const d=r+.201
  if(u>=-67.52-d&&u<=-57.77+d&&Math.abs(v-49.81)<d)return true
  if(v>=49.81-d&&Math.abs(u+67.52)<d)return true
  if(v>=64.42-d&&u>=-75.57-d&&u<=-67.52+d)return true
  if(v>=56.58-d&&v<=64.42+d&&Math.abs(u+77.47-(v-56.58)*.242)<d)return true
  return false
}

// The vertical sign sits above the curve of the vehicle exit. Fall back
// to a solid two-tone silhouette in the skyline.
const graphite=0x444d54,grey=0x909596,teal=0x008593,cream=0xdeddd4
const white=0xe8ebe5,amber=0xe5b42b,ink=0x333d45
function pylon(f){
  const u=-84.74,v=53.84
  const footing=f.ground(u,v,68.88)
  const a=f.elevation(u-2.08,v+.307,u+2.08,v+.307)
  const b=f.elevation(u+2.08,v-.307,u-2.08,v-.307)
  f.box(u,footing-.817,v,4.148,71.11-footing+.817,.639,graphite)
  f.box(u,71.08,v,4.302,5.089,.591,graphite)
  f.box(u,76.139,v,4.594,2.414,.647,teal)
  if(f.far)return
  const entries=[
    ['Farmers',0xc6ced0,0x233263],
    ['thewarehouse',0xa7192c,white],
    ['Woolworths',0x275932,white],
    ['BRISCOES',0x163766,white],
    ['CHEMIST WAREHOUSE',0xdec323,0x982428]
  ]
  for(const e of [a,b]){
    e.sign(e.w*.5,77.697,.069,e.w-.13,1.092,teal,white,'Glenfield',false)
    e.sign(e.w*.5,76.657,.066,e.w-.19,.893,teal,white,'Mall',false)
    entries.forEach(([text,bg,fg],i)=>e.sign(e.w*.5,75.505-i*.895,.031,3.699,.767,bg,fg,text,false))
  }
  f.b.hit(...f.point(u,v),4.311,.673,-mall[2])
}

export function plazaDetail(f){
  pylon(f)
  const y=upperLevel
  // Continuous edge over the lower vehicles, with suspended exit beam.
  const p=f.elevation(-67.464,49.891,-57.72,49.891)
  p.panel(0,p.w,y-3.589,y-.63,.019,0x161c1e)
  p.panel(.026,6.264,y-.741,y-.122,.094,teal)
  p.panel(6.264,p.w-.035,y-.741,y-.122,.094,0xd9a128)
  if(f.far)return
  p.sign(2.98,y-.433,.127,5.811,.483,teal,white,'EXIT    ↑    EXIT    ↑',false)
  p.sign(7.977,y-.433,.127,3.001,.483,ink,white,'NO ENTRY',false)
  const strip=(u,z,x,v,w,col=cream,r=.087)=>f.strip([u,y+r,z],[x,y+r,v],w,col,[0,1,0])
  // Slightly raised footpath under the glazed awning and around the
  // corner door. The uncovered approach stays at the common slab height.
  const apron=[[[-94.23,2.874],[-94.23,5.433],[-63.294,5.433],[-62.492,2.874]],
    [[-62.492,2.874],[-63.294,5.433],[-59.553,9.243],[-56.77,7.843]],
    [[-56.77,7.843],[-59.553,9.243],[-59.553,33.81],[-56.77,33.81]]]
  for(const corners of apron){
    const [a,b,c,d]=corners.map(([x,z])=>[x,y+.106,z])
    f.face(0xb7b7b0,a,b,c,d)
    f.face(0x8b8d8b,b,[b[0],y,b[2]],[c[0],y,c[2]],c)
    f.line(b,c,.09,grey)
  }
  for(let i=0;i<=16;i++){
    const u=-93.49+i*1.832
    strip(u,3.19,u,5.41,.017,0x797b79,.116)
  }
  for(let i=0;i<=12;i++){
    const v=10.133+i*1.817
    strip(-59.494,v,-57.116,v,.017,0x797b79,.116)
  }
  // Mall pedestrian crossing and warning bars. Repeated painted rows are
  // shared by the parking generator with the other elevated decks.
  for(let i=0;i<8;i++)strip(-74.981,5.922+i*.856,-72.164,5.922+i*.856,.391)
  for(let i=0;i<6;i++)strip(-68.305+i*.863,9.624,-68.305+i*.863,11.762,.375)
  for(let i=0;i<=12;i++){
    const u=-88.75+i*2.382
    strip(u,44.091,u+3.812,47.811,.106,amber)
    strip(u,47.811,u+3.812,44.091,.106,amber,.088)
  }
  for(const z of [44.041,47.837])strip(-88.815,z,-56.172,z,.116,amber)
  strip(-86.843,43.017,-84.015,43.017,.168)
  strip(-83.84,42.86,-83.84,40.773,.141)
  const post=(u,v)=>{
    f.box(u,y+.037,v,.146,.991,.146,grey,ink)
    f.box(u,y+.871,v,.152,.069,.152,cream)
    f.b.hit(...f.point(u,v),.16,.16,-mall[2])
  }
  for(let k=0;k<7;k++)post(-92.12+k*4.251,5.14)
  for(let k=0;k<6;k++)post(-59.22,10.027+k*4.467)
  // Luminaires cast over the central island in the evening.
  for(const u of [-89.28,-75.97]){
    const z=u< -80?38.247:17.451
    const t=75.91
    f.line([u,y,z],[u,t,z],.16,graphite)
    f.box(u,y,z,.31,.78,.31,grey)
    f.b.hit(...f.point(u,z),.33,.33,-mall[2])
    for(const side of [-1,1]){
      const x=u+.59*side
      f.box(x,t,z,1.13,.134,.348,ink,grey)
      f.face(white,[x-.364,t-.014,z-.11],[x+.364,t-.014,z-.11],[x+.364,t-.014,z+.11],[x-.364,t-.014,z+.11],21)
      const [a,b]=f.point(x,z)
      f.b.canopyLights??=[]
      f.b.canopyLights.push([a,b,t-.046,t-y,side*Math.PI*.5-mall[2],.751])
    }
  }
}
