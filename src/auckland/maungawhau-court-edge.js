import {groundAt} from './streetscape-height.js'
import {hash,jitterSeed} from './world.js'
import {shade} from '../mesh.js'

// The three mapped barrier lines around the entrance are low kōhatu
// in the survey. Each position below is a separate visible stone.
// Keep the gap for the approach track across the mobility space.
const stones=[
  [1194.26,2073.27,0.27],
  [1196.15,2073.04,0.219],
  [1198.09,2072.92,0.274],
  [1200.03,2072.58,0.251],
  [1201.86,2072.29,0.269],
  [1203.92,2072.07,0.342],
  [1205.7,2071.95,0.295],
  [1207.52,2071.67,0.345],
  [1209.47,2071.15,0.249],
  [1211.53,2071.09,0.265],
  [1212.44,2069.61,0.23],
  [1213.36,2067.66,0.241],
  [1214.1,2065.95,0.259],
  [1214.9,2064.18,0.274],
  [1215.64,2062.52,0.281],
  [1217.36,2061.83,0.327],
  [1218.85,2062.63,0.258],
  [1220.1,2064,0.265],
  [1222.22,2067.89,0.236],
  [1222.45,2070.98,0.218],
  [1229.48,2069.31,.41],[1230.41,2069.25,.46],[1231.31,2069.2,.393],
  [1232.32,2069.14,.426],[1233.19,2069.12,.352],[1234.18,2069.11,.318]
]

function stone(b,x,z,h){
  if(!b.covers(x,z))return
  const random=jitterSeed(hash(x,z,101))
  const y=groundAt(b,x,z)+.132
  const r=.232+random(.019,.128),n=b.level?6:9
  const tint=shade(0x898981,random(.739,1.112))
  const points=[]
  for(let i=0;i<n;i++){
    const a=(i+random(-.13,.13))*Math.PI*2/n
    const t=r*random(.833,1.15)
    points.push([Math.cos(a)*t,Math.sin(a)*t*.793,random(.653,.876),random(.641,.837)])
  }
  const lower=p=>[x+p[0],y-.15,z+p[1]]
  const upper=p=>[x+p[0]*p[2],y+h*p[3],z+p[1]*p[2]]
  const crown=[x+random(-.05,.065),y+h,z+random(-.05,.05)]
  for(let i=0;i<n;i++){
    const a=points[i],c=points[(i+1)%n]
    b.face('rock',tint,lower(c),lower(a),upper(a),upper(c),null,[.41,.42,.84,.91])
    b.face('rock',shade(tint,random(.91,1.12)),upper(c),upper(a),crown)
  }
  if(b.level<2)b.hit(x,z,r*1.424,r*1.23)
}

// Reconstructed sloping head and weathered metal faces. The map
// and visitor information are drawn from the district geometry.
function visitorPanel(b){
  const x=1223.556,z=2067.91
  if(!b.covers(x,z))return
  const y=groundAt(b,x,z)+.132
  const dark=0x282827
  b.at(x,y,z,Math.PI-.176,()=>{
    b.hit(0,0,1.64,.148)
    b.box(0,.841,0,1.634,2.029,.135,dark,'lookoutRail')
    const a=[-.817,1.85,.0675],c=[.817,1.85,.0675]
    const e=[.817,2.224,.0675],d=[-.817,1.962,.0675]
    const back=p=>[p[0],p[1],-p[2]]
    b.face('lookoutRail',dark,a,c,e,d)
    b.face('lookoutRail',dark,back(c),back(a),back(d),back(e))
    b.face('lookoutRail',0x373839,d,e,back(e),back(d))
    b.face('lookoutRail',dark,a,d,back(d),back(a))
    b.face('lookoutRail',dark,c,back(c),back(e),e)
    if(b.level>1)return
    b.label('map',0,1.05,.071,1.506,1.746,0,0,'maunga')
    b.at(0,0,0,Math.PI,()=>b.label('care',0,1.05,.071,1.506,1.746,0,0,'maunga'))
    for(const s of [-1,1]){
      b.box(.786*s,.943,0,.027,1.821,.142,s>0?0x8aab60:0x5f7850,'lookoutRail')
    }
  })
}

export function courtEdges(b){
  if(Math.abs(b.cx-1216)>b.size*.5+30||Math.abs(b.cz-2068)>b.size*.5+11)return
  for(const row of stones)stone(b,...row)
  visitorPanel(b)
}
