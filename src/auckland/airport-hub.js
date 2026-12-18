import {word} from './architecture-frame.js'
import {hubColumns,cores} from './airport-plan.js'
import {white,steel,zinc,silver,blue,ink} from './airport-frame.js'

// Peddlethorp's TH01 has four suspended parking decks and a separate
// office and passenger wing. A shallow rising seam runs through the two
// perforated screens. See peddlethorp.co.nz/projects/transport-hub/.
const veil=0x898780,panel=0xb3aba1,graphite=0x444545,bronze=0x73624f
const lower=12.273
function skin(f,a,b,sign){
  const v=sign>0?70.071:-.064
  const p=(u,y,d)=>[u,y,v+sign*d]
  const line=u=>14.48+5.92*(u/222)+2.16*Math.sin((u-22)*Math.PI/124)
  const count=Math.ceil((b-a)/4.32)
  for(let i=0;i<count;i++){
    const l=a+(b-a)*i/count,r=a+(b-a)*(i+1)/count
    const q=sign>0?l:r,s=sign>0?r:l
    const l0=line(q),l1=line(s)
    const band=(x,y,h,z,col)=>{
      const quad=[p(q,x,.023),p(s,y,.023),p(s,h,.023),p(q,z,.023)]
      if(f.far)f.face(col,...quad)
      else{
        const u0=q*.585,u1=s*.585
        f.b.face('airportScreen',col,...quad.map(v=>f.top(...v)),[u0,x*.585,u1,y*.585,u1,h*.585,u0,z*.585])
      }
    }
    band(lower,lower,l1,l0,0x6c6f6c)
    band(l0,l1,26.348,26.348,panel)
    if(f.far){
      if(i%2===1)f.face(0x7a7470,p(q,l0,.04),p(s,l1,.04),p(s,26.348,.04),p(q,26.348,.04))
    }else{
      f.line(p(l,lower,.08),p(l,26.348,.08),.076,graphite)
      f.face(0x2b6896,p(q,l0-.075,.118),p(s,l1-.075,.118),p(s,l1+.075,.118),p(q,l0+.075,.118),21)
    }
  }
}
function solar(f){
  // The light grey maintenance aisles split the solar roof into low
  // south-facing banks. Each panel group has a raised rail and a lip.
  const n=21,m=8
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    if((i<3||i>17)&&(j===0||j===m-1))continue
    const u=8.201+9.946*i,v=5.362+7.602*j
    const z=26.546+(.5+.5*Math.cos(i*.78))*1.431
    const h=z+(j%2===0?.614:-.614)
    const shade=j%2===0?(i%3===0?0x273b4b:0x223544):(i%4===1?0x475b6b:0x3b515e)
    f.face(shade,[u,z,v+7.35],[u+9.58,z,v+7.35],[u+9.58,h,v],[u,h,v])
    const panel=(s,t)=>[u+s*9.58,h+(z-h)*t+.039,v+7.35*t]
    for(const t of [.333,.667])
      f.strip(panel(.001,t),panel(.999,t),.066,0x7b898e,[0,1,0])
    if(f.far)f.strip(panel(.5,0),panel(.5,1),.109,steel,[0,1,0])
    if(!f.far){
      f.line([u,h,v],[u+9.58,h,v],.071,zinc)
      f.line([u,h,v],[u,z,v+7.35],.083,0x697376)
      if(!f.coarse)for(let p=1;p<7;p++)f.strip([u+p*1.37,h+.018,v],[u+p*1.37,z+.018,v+7.35],.044,0x68757d,[0,1,0])
    }
  }
}
export function transportHub(f){
  const h=26.29
  f.box(111.52,11.457,35.011,222.792,.818,69.827,0x7b7770,0x8d9292,true)
  if(!f.far)for(let k=1;k<=3;k++){
    const y=lower+k*3.332
    f.box(111.43,y,35,222.346,.321,69.5,graphite,0x878981,true)
  }
  for(const [u,v] of hubColumns){
    f.post(u,v,4.,11.457,.772,0xa39e91)
    if(!f.far)f.box(u,10.427,v,1.023,1.026,1.032,0x858379)
  }
  for(const [u,v,w,d] of cores){
    f.box(u,4.273,v,w,24.019,d,0x8c8983,silver)
    f.glass([u-w*.5,v+d*.5+.019],[u+w*.5,v+d*.5+.019],7.634,25.933,0x788a89,1,5)
  }
  skin(f,0,223,-1)
  skin(f,147,223,1)
  f.glass([223.07,70],[223.07,0],lower,h,panel,9,4,4.21)
  f.glass([0,0],[0,70],lower,h,0x827b6b,0,4)
  f.glass([0,70],[147,70],lower,h,0xa6aaa4,0,4,2.29)
  f.box(111.52,h,35,223.73,.201,70.45,bronze,0x858684,true)
  // The public wing projects past the car park, with deep external fins.
  f.ring([[14,68],[156,68],[146.6,85.4],[17.71,85.4]],10.761,18.846,0x7f8886,0xbac0c0,1,2)
  f.box(82.28,10.371,77.53,129.01,.398,15.492,steel,silver,true)
  const count=f.far?38:94
  for(let k=0;k<=count;k++){
    const x=18.49+126.47*k/count
    const tip=19.49-.79*Math.sin(k*4.73/count)
    const size=.34+.756*(.5+.5*Math.cos(12.47*k/count))
    f.face(veil,[x,10.495,85.419],[x+.176,10.495,85.419+size],
      [x+.176,tip,85.419+size],[x,tip,85.419])
    if(!f.far)f.face(panel,[x,tip,85.419],[x+.176,tip,85.419+size],
      [x+.176,10.495,85.419+size],[x,10.495,85.419])
  }
  f.box(16.033,26.411,51.624,15.551,1.842,15.821,zinc,white)
  f.box(114.235,26.427,65.86,16.294,2.184,6.105,zinc,white)
  solar(f)
  // Luminous house lettering over the public approach and the plaza.
  word(f,'AUCKLAND',[211.81,23.402,-.29],1.509,12.65,0xe7f7ff)
  word(f,'AIRPORT',[212.64,21.866,-.29],1.343,11,0xe7f7ff)
  word(f,'AKL',[-.119,21.05,33.329],3.213,8.88,0x99cadd,[0,1])
}

export function novotel(f){
  // Sawtooth bays of the east face catch alternating reflections of
  // the plaza, while the west return is a single curtain wall.
  f.box(-65.223,4.5,-4.1,19.293,7.044,69.976,0x9d978a,0xc1c1b8)
  f.glass([-55.517,31.384],[-55.517,-39.873],6.017,11.624,0x778586,1)
  f.glass([-74.935,-39.873],[-74.935,31.384],6.017,11.624,0x7b8483,1)
  f.glass([-76.28,-40.071],[-76.28,31.817],11.324,48.468,0x627b81,0,11,2.664)
  // Ground-floor V columns, deep bronze fins between the curtain bays
  // and braced concrete end panels. Reference photographs by Thermosash.
  for(const x of [-76.614,-53.366]){
    for(let i=0;i<=9;i++){
      const v=-39.53+i*7.828
      f.post(x,v,11.63,48.513,.379,0x554841)
      if(i===9)continue
      for(const s of [0,1])f.line([x,5.814,v+3.914],[x,13.923,v+s*7.828],.692,0xae9b80,.534)
    }
    if(x> -70)word(f,'NOVOTEL',[x+.156,14.314,26.716],1.017,6.216,0xf8f3e4,[0,-1])
  }
  for(let i=0;i<10;i++){
    const v=-39.74+7.096*i
    f.glass([-54.697,v+7.096],[-53.61,v],11.373,48.468,0x626c70,1,11,1.723)
    f.wall([-53.61,v],[-54.697,v],11.373,48.468,0xc1c0af)
  }
  for(const v of [-39.75,31.196]){
    if(v>0)f.wall([-76.3,v],[-54.67,v],11.321,49.361,0xc7bda4)
    else f.wall([-53.6,v],[-76.3,v],11.321,49.361,0xb6afa6)
    f.box(-71.177,10.382,v,1.606,38.957,1.24,0x535e64)
    const s=Math.sign(v),z=v+s*.346
    f.glass([-72.08,z],[-70.311,z],6.213,48.417,0x374f59,1,11)
    for(const [a,b]of [[-76.21,-71.71],[-70.38,-54.11]]){
      for(const side of [0,1])
        f.line([side?a:b,6.019,z],[side?b:a,48.717,z],.541,0xb0a084,.49)
    }
  }
  f.box(-78.174,10.951,-2.114,8.963,.318,21.116,steel,0x688089,true)
  for(let k=0;k<8;k++)f.line([-82.655,11.274,-12.25+k*2.935],[-74.361,11.274,-12.25+k*2.935],.124,zinc)
  f.box(-65.1,48.468,-4.231,22.917,.947,72.08,0x96988f,silver,true)
  f.box(-66.217,49.41,-8.291,13.045,2.221,24.7,steel,0x999e9f)
  word(f,'NOVOTEL',[-64.15,42.78,31.253],1.963,11.48,0xf4f3e8,[1,0])
}

export function pullman(f,m){
  const ring=f.corners(m)
  const base=13.53,finish=45.88
  f.ring(ring,5.612,base,0x796858,zinc,1,2,1.841)
  f.ring(ring,base,finish,0xbeb297,0x88847a,0,10,2.148)
  f.ring(ring,finish,48.354,0x836f5e,0xb6b6ab)
  const core=[[-116,-110],[-105,-125],[-94,-123],[-99,-104],[-112,-86],[-132,-84],[-125,-90]]
  f.ring(core,48.35,50.667,0x858986,0x989d99)
  if(!f.far){
    for(let j=0;j<ring.length;j++){
      const a=ring[j],b=ring[(j+1)%ring.length]
      const d=Math.hypot(a[0]-b[0],a[1]-b[1])
      const n=Math.max(1,Math.round(d/2.193))
      for(let k=0;k<n;k++){
        const u=a[0]+(b[0]-a[0])*k/n,v=a[1]+(b[1]-a[1])*k/n
        f.post(u,v,base,47.74,.18,k%3===1?bronze:0xb5a585)
      }
    }
  }
  const p=ring[19],q=ring[18],w=Math.hypot(q[0]-p[0],q[1]-p[1])
  word(f,'PULLMAN',[p[0]+3.42,43.14,p[1]-1.67],1.879,11.421,0xebe9d9,
    [(q[0]-p[0])/w,(q[1]-p[1])/w])
}
