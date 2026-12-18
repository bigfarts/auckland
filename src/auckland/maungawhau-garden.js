import {ascentGarden,ascentPlants} from './maungawhau-ponga.js'
import {tihiFloor,tihiMargin} from './maungawhau-level.js'
import {hash,jitterSeed} from './world.js'
import {shade} from '../mesh.js'

// Positions checked against the seat rows in the aerial and point
// returns above the approach court, the ātea, and the two turnouts.
const seats=[
  [1182.035,2383.47,2.916,-0.731,0],
  [1227.437,2408.141,5.64,-0.373,0],
  [1235.943,2394.632,3.268,-0.256,0],
  [1240.072,2395.27,2.122,-0.266,0],
  [1255.66,2395.84,2.917,0.031,1],
  [1260.237,2395.782,3.018,0.031,1],
  [1256.43,2404.045,5.147,0.542,1],
  [1287.234,2391.106,4.02,0.401,1],
  [1316.72,2369.324,3.74,-0.541,1],
  [1320.381,2368.925,2.87,0.869,1]
]
const bed=(b,x,z)=>tihiFloor(x,z)??b.ground(x,z)+.132

function bank(b,x,z,len,r,stone){
  if(!b.covers(x,z))return
  const c=Math.cos(r),s=Math.sin(r)
  const h=Math.max(...[-.471,0,.471].map(t=>bed(b,x+t*len*c,z-t*len*s)))
  b.at(x,h,z,r,()=>{
    b.hit(0,0,len,.481)
    const n=Math.ceil(len/1.682),d=len/n
    for(let i=0;i<n;i++){
      const u=d*(i+.5)-len*.5
      b.box(u,.067,0,.292,.623,.361,0x554e45,'rock')
      b.box(u,.342,0,.602,.085,.401,0x392c23,'lookoutRail')
      if(stone)b.box(u,.425,0,d-.019,.131,.477,0xd0c2ac,'rock')
    }
    if(stone)return
    for(const v of [-.154,0,.154]){
      b.box(0,.422,v,len,.089,.143,0xa48e7b,'lookoutRail')
      if(!b.level)for(const t of [-.442,.442])b.disc(len*t,.468,v,.009,0x44352c,'lookoutRail',5)
    }
  })
}

// The old trig tower was removed in 2024. Leave its setting clear.
// The low dark kōhatu around the perimeter have irregular sections
// and worn bevels, unlike the seats lining the lower court.
function basalt(b,x,z,h,r,split){
  if(!b.covers(x,z))return
  const y=bed(b,x,z),rng=jitterSeed(hash(x,z,241))
  b.hit(x,z,r*1.7,r*1.64)
  const n=b.level?8:13,outline=[]
  for(let i=0;i<n;i++){
    const t=i*Math.PI*2/n
    const d=r*rng(.938,1.083)
    outline.push([Math.cos(t)*d,Math.sin(t)*d*.849])
  }
  const p=(i,u,k)=>[x+outline[i][0]*u,y+k,z+outline[i][1]*u]
  const dark=0x595955,grey=0x85827b
  for(let i=0;i<n;i++){
    const j=(i+1)%n
    const u=p(i,.919,h),v=p(j,.919,h)
    b.face('rock',shade(dark,rng(.84,1.109)),p(j,1,-.109),p(i,1,-.109),
      p(i,1,h-.039),p(j,1,h-.039),null,[.51,.54,.947,.966])
    b.face('rock',0x6a6860,p(j,1,h-.039),p(i,1,h-.039),u,v)
    b.face('rock',grey,[x,y+h,z],v,u,null,[.53,.47,.5+outline[j][0],.5+outline[j][1],.5+outline[i][0],.5+outline[i][1]])
  }
  if(split&&!b.level){
    b.line(...p(3,.937,h+.001),x+.051,y+h+.002,z,.004,.013,0x292626)
    b.line(x+.051,y+h+.002,z,...p(10,.923,h+.001),.004,.015,0x292626)
  }
}

// Low native planting in the surveyed spaces between tihi platforms.
// The plants use the city's wind, seasonal colour and crown LODs.
const beds=[
  [1248.32,2392.204,1266.432,2391.86,3.3],
  [1248.8,2393.242,1247.03,2398.42,2.464],
  [1266.147,2392.146,1268.143,2394.362,1.97],
  [1246.184,2405.76,1245.48,2411.838,2.767],
  [1248.433,2410.669,1269.842,2398.907,1.91],
  [1228.173,2392.568,1241.92,2393.911,1.47],
  [1241.228,2396.118,1241.593,2392.29,.87],
  [1240.436,2404.478,1240.008,2410.142,.913],
  [1222.747,2406.306,1232.467,2410.258,1.118],
  [1220.635,2397.068,1220.689,2405.623,2.808],
  [1277.097,2390.607,1284.061,2389.758,1.715],
  [1218.687,2390.223,1225.62,2391.835,2.105],
  [1183.159,2379.904,1185.606,2381.607,2.113],
  [1150.276,2279.514,1154.766,2279.013,1.318],
  [1155.587,2284.996,1157.437,2287.091,1.269],
  [1160.766,2279.488,1162.502,2280.561,1.367],
  [1163.237,2281.103,1164.446,2283.965,1.209],
  [1162.31,2291.694,1164.93,2292.469,1.54],
  [1149.627,2280.481,1156.247,2286.194,1.792],
  [1152.71,2279.333,1157.04,2278.56,.686],
  [1158.96,2278.749,1163.609,2280.61,1.12],
  [1164.109,2281.438,1164.19,2284.953,1.619],
  [1161.32,2285.084,1162.648,2285.259,1.103],
  [1162.286,2291.349,1163.438,2294.456,2.341],
  [1212.635,2252.03,1215.211,2249.677,1.854]
]
function plant(b,x,z,x1,z1,w,i){
  const len=Math.hypot(x1-x,z1-z),nx=(z1-z)/len,nz=(x-x1)/len
  const count=Math.round(len*w*1.677),key=hash(x,z,2024),rng=jitterSeed(key)
  for(let j=0;j<count;j++){
    const t=(j+rng(.19,.82))/count,v=w*((j*.618034+.349)%1-.5)
    const u=x+(x1-x)*t+nx*v,m=z+(z1-z)*t+nz*v
    const h=rng(.623,1.147)*(i<5?1.215:.852),r=h*rng(.537,.867)
    const light=rng(6.33,9.347),id=hash(key,j,517)
    if(!b.covers(u,m)||tihiMargin(u,m,r*.443)||b.level&&id%5>2)continue
    const form=(i<=4?['flax','flax','astelia','flax','korari','sedge','kawakawa']:['hebe','sedge','flax','karamu','pukio','sedge','astelia'])[id%7]
    b.crowns.push({x:u-b.ox,z:m-b.oz,y:b.ground(u,m)+.046,h,rx:r,rz:r*.803,light,
      form,key:id,dx:0,dz:0,hue:[.852,1.064,.867],deck:true})
  }
}

// Interpretive marker at the path entrance. The two lines are visitor
// guidance, with the weathering-steel surround of the site panels.
function marker(b){
  const x=1207.437,z=2258.23
  if(!b.covers(x,z))return
  const h=bed(b,x,z)
  b.at(x,h,z,-2.016,()=>{
    b.box(0,.561,0,.933,1.426,.069,0x77402a,'lookoutRail')
    b.hit(0,0,.933,.081)
    if(b.level)return
    b.box(0,.962,.04,.856,.524,.022,0x293337,'paint')
    b.box(0,.751,.053,.854,.058,.003,0x79933d,'paint')
    for(const y of [.823,1.197])for(const x of [-.399,.399])b.box(x,y,.054,.017,.017,.007,0x968469,'lookoutRail')
    b.label('Sacred Site',-.197,1.108,.055,.339,.073,0xdce568,null,'shopfront')
    b.label('Please keep to the formed paths.',0,.963,.055,.721,.056,0xeaece2,null,'shopfront')
    b.label('Do not enter the crater.',-.071,.869,.055,.58,.053,0xeaece2,null,'shopfront')
  })
}

// Foliage belongs to the district-object pass: the ground worker
// emits geometry directly and has no vegetation instancing stage.
export function tihiPlants(b){
  ascentPlants(b)
  if(b.level>=2||b.ox>1278||b.oz>2415||b.ox+b.size<1146||b.oz+b.size<2246)return
  for(let i=0;i<beds.length;i++)plant(b,...beds[i],i)
}
export function tihiGarden(b,rail){
  if(b.level>=2)return
  ascentGarden(b)
  for(const s of seats)bank(b,...s)
  for(const [x,z,h,r,s]of [[1251.313,2395.72,.439,.353,1],[1251.902,2395.19,.466,.314,1],
    [1163.422,2286.854,.437,.296,1],[1162.395,2287.662,.444,.328,0],
    [1163.592,2288.576,.448,.305,1],[1252.987,2395.36,.504,.417,0],[1263.976,2395.54,.431,.341,1],[1250.596,2407.126,.477,.322,0],
    [1251.038,2407.69,.431,.336,1]])basalt(b,x,z,h,r,s)

  marker(b)
  // Low separate rails on the exposed side of the steel bays. Spaced
  // returns leave the views between platforms and on the rim open.
  for(const [x,z,x1,z1,y,n]of [
    [1243.153,2388.466,1247.252,2388.046,193.688,2],
    [1269.043,2387.967,1276.57,2387.615,193.692,3],
    [1277.636,2394.901,1284.989,2393.85,193.695,3],
    [1220.616,2409.018,1227.99,2412.4,193.24,3]
  ]){
    const at=t=>[x+(x1-x)*t,y,z+(z1-z)*t]
    for(let i=0;i<n;i++){
      const p=at((i+.062)/n),q=at((i+.938)/n)
      if(x<1230)for(const r of [p,q])r[1]=tihiFloor(r[0],r[2]-.36)??y
      if(b.covers(p[0],p[2]))rail(b,p,q,.915,0)
    }
  }
}
