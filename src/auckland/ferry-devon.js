import {hallFrame,gable,lantern,curtain,overhead,white,zinc,steel,ivory,coal,inside,light,navy} from './ferry-hall.js'
import {devonTerminalWalls,devonY as y,devonSquare as square,devonGates,devonFittings} from './ferry-devon-site.js'
import {furnish} from './ferry-landing-furniture.js'

// Devonport's two square lanterns and the double bend between them
// are especially clear in the one-metre LINZ surface model. The
// current concourse runs through both, opening onto Marine Square.
const arms=[[4109.733,-2510.484],[4167.749,-2510.484],[4181.104,-2537.226]]
const hall=[[4175.583,-2560.62],[4175.583,-2606.991]]
export function devonWharf(b){
  const f=hallFrame(b)
  gable(f,arms,16.414,6.677,9.694,0xc2c5c4)
  gable(f,hall,13.01,6.25,8.556,0xcbd0cd)
  lantern(f,4126.469,-2510.335,18.627,18.218,10.889,4.84)
  lantern(f,4178.027,-2546.371,17.768,19.211,10.931,4.817)
  // Low roofs carry the gangway and the eastern edge of the boardwalk.
  f.box(4110.988,6.703,-2520.159,24.861,.221,4.119,zinc,white,true)
  f.box(4178.16,6.329,-2558.355,16.96,.372,7.965,zinc,white,true)
  f.box(4190.33,6.73,-2549.771,15.113,.285,9.777,zinc,white,true)
  for(const [i,m]of devonTerminalWalls.entries()){
    const side=[1,-1,-1,1,-1,-1,-1,1,-1,1][i]
    const atSquare=i===6||i===7
    curtain(f,m,atSquare?square-.108:y,atSquare?6.248:6.711,side)
  }
  if(f.far)return
  hallTiles(b)
  devonDetails(f)
  furnish(f,devonFittings)
}

function hallTiles(b){
  // The grey, indoor paving stops at the two ramps. Continue the
  // public-terminal tile grid across the bend in true metre units.
  const tile=(...q)=>{
    const v=q.map(([x,z,height=y])=>[x,height+.021,z])
    const uv=v.flatMap(([x,,z])=>[x-4096,z+2635])
    b.face('airportFloor',0xaaa9a5,...v,uv,[.946,.961,.901,.907])
  }
  const rect=(l,r,a,c,h=y,e=h)=>tile([l,c,e],[r,c,e],[r,a,h],[l,a,h])
  rect(4118.786,4137.495,-2517.793,-2506.413)
  rect(4137.495,4163.014,-2517.793,-2503.148)
  tile([4163.014,-2503.148],[4173.834,-2503.36],[4187.848,-2531.976],[4163.014,-2517.793])
  tile([4163.014,-2517.793],[4187.848,-2531.976],[4171.659,-2535.374],[4170.31,-2532.848])
  tile([4171.659,-2535.374],[4187.848,-2531.976],[4198.493,-2553.783],[4171.659,-2553.783])
  rect(4171.659,4185.792,-2563.348,-2553.783)
  rect(4169.752,4181.4,-2574.33,-2563.348,square,y+.008)
  rect(4169.752,4181.4,-2606.116,-2574.33,square)
  if(b.level>1)return
  // Dark threshold returns and the brushed-metal seals in the entry.
  for(const x of [4127.998,4130.487])
    b.box(x,y+.036,-2517.23,2.49,.024,1.116,steel,inside)
  b.box(4175.602,square+.029,-2605.216,5.91,.016,1.731,coal,inside)
  for(const s of [-1,1])b.box(4175.602,square+.046,-2605.216+s*.887,5.94,.019,.051,zinc,inside)
}

function devonDetails(f){
  const {b}=f
  // Narrow crossed braces, the suspended luminaire row and the
  // black canopy over the east-facing glass doors.
  f.box(4183.767,5.855,-2584.997,5.266,.262,42.241,coal,steel,true)
  f.box(4176.181,5.936,-2608.172,13.011,.327,4.022,coal,silverMetal,true)
  f.box(4125.106,6.516,-2504.246,26.22,.156,4.764,zinc,white,true)
  for(let i=0;i<=10;i++){
    const z=-2605.76+i*4.173
    f.line([4181.451,6.024,z],[4186.377,5.87,z],.152,coal)
    if(f.coarse)continue
    b.box(4183.873,5.815,z,4.386,.043,.075,0xfff0ca,light)
  }
  if(f.coarse)return
  for(const [i,m]of devonGates.entries()){
    const north=i<2
    const n=Math.ceil(m.l/4.34)
    for(let j=0;j<=n;j++){
      if(j===0&&i%2)continue
      const at=m.l*j/n
      const [x,low,z]=m.point(at)
      const high=north?6.684:6.512
      for(const side of [-1,1]){
        if(north||i===2&&j===1&&side>0)continue
        b.box(x,(high+low)*.5,z+side*2.088,.169,high-low,.173,white,inside)
        b.box(x,low+.315,z+side*2.088,.187,.647,.188,steel,inside)
      }
      if(north)continue
      b.box(x,high-.132,z,.174,.277,4.328,white,inside)
      b.box(x,high-.286,z,.143,.064,2.957,0xfff8e3,light)
    }
  }
  for(let i=0;i<9;i++){
    const z=-2602.6+i*4.664
    b.box(4175.581,5.974,z,2.815,.11,.214,white,inside)
    b.box(4175.581,5.894,z,2.736,.063,.176,0xffefd2,light)
  }
  for(let i=0;i<9;i++){
    const x=4123.81+i*5.317
    if(i<2)continue
    b.box(x,6.201,-2510.753,.153,.113,3.692,zinc,inside)
    b.box(x,6.117,-2510.753,.112,.062,3.647,0xfff4d9,light)
  }
  for(const x of [4100.25,4105.68,4110.713,4115.137,4119.511,4123.252]){
    for(const z of [-2518.003,-2522.011]){
      b.box(x,4.327,z,.122,4.796,.126,white,inside)
    }
    b.box(x,6.551,-2520,.148,.343,4.211,zinc,inside)
    b.box(x,6.329,-2520,.139,.079,2.735,white,light)
  }
  overhead(b,4126.01,5.736,-2519.944,-Math.PI*.5,'Devonport',3.262,'Town centre')
  overhead(b,4133.81,5.746,-2504.517,-Math.PI*.5,'Exit',2.83,'Town centre')
  overhead(b,4148.49,5.789,-2510.148,-Math.PI*.5,'Victoria Road',3.581,'Exit to Marine Square')
  overhead(b,4148.49,5.789,-2510.148,Math.PI*.5,'Ferries',3.581,'Piers 1 and 2')
  overhead(b,4176.177,5.472,-2565.532,0,'Devonport',3.622,'Exit to Victoria Road',6.364)
  overhead(b,4176.177,5.472,-2565.532,Math.PI,'Ferry terminal',3.622,'Piers 1 and 2',6.364)
  overhead(b,4176.001,5.438,-2609.399,Math.PI,'Devonport Wharf',4.561,'Ferries')
}
const silverMetal=0x8b9498
