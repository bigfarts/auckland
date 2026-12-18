import {westernCut} from './station-approach.js'
import {stations} from './station-index.js'
import {ruruHall,westernHall} from './station-maungawhau-access.js'
import {curtain,lift} from './station-frames.js'
import {metroCover,skyLink,owns} from './station-metro-kit.js'
import {beacon,entranceSign,exitSign,ticketGates} from './station-entrance-details.js'
import {sign} from './station-furniture.js'

const [s,t]=stations.get('Maungawhau')
const h=ruruHall,g=westernHall
const dark=0x242c35,alloy=0x505866,cast=0x908e8a,slate=0x393b42,black=0x22282c
const bronze=0xb98264
const at=(b,u,v=0)=>owns(b,s,u,v)
const half=(a,b)=>(a+b)*.5
const random=k=>((Math.sin(k*39.923)*2177.321)%1+1)%1

// Vertical aluminium fins on the upper entrance building. The screen
// changes character between a steep view along Ruru Street and a
// frontal view. Break the fold in both height and angle.
const colours=[0x2e4064,0x314676,0x4366a3,0xa2adb3,0x7a8ba0]
function fins(b,l,r,v,base,top,seed){
  const width=r-l,n=Math.ceil(width/(b.level===2?.487:.239)),step=width/n
  b.box(half(l,r),half(base,top),v-.076,width,top-base,.192,0x192336,'metal',.527)
  const d=(top-base)*.334
  for(let i=0;i<n;i++){
    const x=l+(i+.5)*step
    for(let j=0;j<3;j++){
      const key=seed+i+j*n
      const y=base+j*d+.055,fall=j===2?.116:.068
      const a=.195+random(key+4)*.587
      const w=step*.434*(.91+random(15+key)*.232)
      const u=w*Math.cos(a),z=w*Math.sin(a),f=v+.149
      const col=colours[Math.floor(random(key+405)*colours.length)]
      const k=y+d-fall
      const shift=j===2?.06:.104
      const bottom=i%7?y:y+shift+d*random(key)*.14
      b.face('metal',col,[x-u,bottom,f+z],[x+u,bottom,f-z],[x+u,k,f-z],[x-u,k,f+z])
      if(!b.level){
        b.face('metal',0x171f27,[x-u,bottom,f],[x-u,bottom,f+z],[x-u,k,f+z],[x-u,k,f])
        if(i%4===0)b.box(x,half(y,k),v+.006,.037,k-y,.126,alloy,'metal')
      }
    }
  }
  b.box(half(l,r),top+.056,v,width+.128,.277,.607,black,'metal')
  b.box(half(l,r),base+.039,v,width+.13,.141,.433,black,'metal')
}

function waterWall(b){
  const y=h,x=-10.575,v=16.193,d=19.534,w=7.223
  b.box(x-.391,y+w*.5,v+d*.5,.724,w,d,0x252833,'pierFace')
  // Staggered blocks and a shallow receiving channel suggest the wet
  // local basalt wall. The fine moving film uses the weather clock.
  const m=b.level===2?7:17,n=b.level===2?9:33
  for(let j=0;j<m;j++){
    const z0=v,y0=y+j*w/m
    for(let i=0;i<n;i++){
      const a=z0+d*i/n,c=z0+d*(i+1)/n
      const key=i*29+j*179
      const q=x+random(key+73)*.089,z=x+random(key+43)*.089
      const t=y0+w/m
      b.face('stationCascade',random(key)<.55?0x635d57:0x44454a,
        [z,y0,c],[q,y0,a],[q,t,a],[z,t,c],
        [c,y0,c-d/n,y0,a,t,c,t],[.367,.36,.975,.984])
      if(!b.level)b.line(q,t,a,z,t,c,.015,.067,0x242627,'metal')
    }
  }
  b.box(x+.201,y+.061,v+d*.5,.667,.14,d+.066,black,'metal')
  b.box(x+.237,y+.139,v+d*.5,.462,.027,d,0x5c6676,'metal')
  b.box(x+.208,y+w+.02,v+d*.5,.516,.131,d+.146,alloy,'metal')
  b.box(x+.203,y+w-.074,v+d*.5,.137,.041,d,0xfff1df,'stationLight')
}

function lobby(b){
  if(!at(b,-5,24))return
  const top=81.134
  // The plan broadens toward the Western Line into a triangular end
  // against the oblique lane. Leave the public opening at u≈11.
  b.box(-10.382,h-.248,22.417,42.496,.542,23.379,cast,'pierFace')
  b.box(-11.251,half(h,top),21.642,.417,top-h,20.903,slate,'pierFace')
  b.box(-24.954,half(h,top),11.991,27.536,top-h,1.641,slate,'pierFace')
  b.box(-6.182,half(h+4.263,top),11.991,10.046,top-h-4.263,1.641,slate,'pierFace')
  b.box(-.178,half(h,top),11.961,3.615,top-h,1.627,slate,'pierFace')
  b.box(4.335,half(h,top),11.419,9.791,top-h,.39,slate,'pierFace')
  b.box(4.337,h+5.174,15.906,10.191,1.294,9.257,bronze,'metal')
  b.box(4.461,h+4.536,15.906,10.136,.124,9.257,0xe3c3a5,'paint')
  b.box(5.912,h+2.816,30.238,10.862,5.632,9.559,slate,'pierFace',.592)
  b.box(5.932,h+2.456,25.398,10.571,4.912,.166,0x775343,'metal')
  b.box(.642,h+4.567,21.287,1.745,.863,11.01,bronze,'metal')
  for(let j=0;j<4;j++){
    const x=1.486+j*2.55
    b.box(x,h+1.267,25.267,2.377,2.46,.142,0x142833,'metal')
    b.box(x,h+.696,25.036,2.502,1.413,.342,slate,'pierFace',.596)
    b.box(x,h+1.411,24.799,2.524,.129,.614,0xd0c7b7,'pierFace')
    if(!b.level)b.box(x,h+2.653,25.222,2.306,.046,.118,0xffeddb,'stationLight')
  }
  b.at(4.366,h+3.08,25.238,Math.PI,()=>sign(b,'name','Customer service',0,0,0,.019,3.391,.427))
  // Angular ash-grey return with shaded glazing at the café.
  curtain(b,[-.671,15.176],[8.703,15.176],h+.039,h+3.7,1.304)
  b.box(4.107,h+.393,15.217,9.502,.782,.25,cast,'pierFace')
  b.box(8.912,h+2.341,13.102,.533,4.892,3.677,slate)
  b.box(10.894,h+2.412,28.278,1.264,4.833,7.362,slate,'pierFace')
  ticketGates(b,3.94,h,20.673,Math.PI/2,7)
  b.box(3.99,h+3.352,20.492,.443,.551,8.338,dark,'metal')
  for(const d of [-1,1]){
    b.at(4.236,h+3.355,20.483+d*1.996,Math.PI/2,()=>{
      sign(b,'name',d<0?'Platforms 1 and 2':'Platforms 3 and 4',0,0,0,.028,3.8,.493)
    })
  }
  for(const k of [17.577,23.429])b.box(4.011,h+4.04,k,.047,1.289,.059,dark,'metal')
  waterWall(b)
  // Deep clerestory over the dark stone.
  b.box(-5.334,top-.246,22.523,11.462,.476,23.291,0xdddcd1)
  for(const side of [-1,1]){
    const x=-5.367+side*4.536
    b.box(x,top-.413,22.516,2.782,1.073,23.087,0xd5ccc4)
    b.box(x,top-.944,22.517,2.584,.066,22.241,0xb68b63,'paint')
    b.box(x,top-1.012,22.519,.042,.033,21.633,0xffe3c3,'stationLight')
  }
  b.box(-5.37,top-.526,22.507,6.784,.091,21.901,0xd7f2ff,'stationLight')
  for(let i=0;i<12;i++)b.box(-5.368,top-.631,11.859+i*1.934,6.971,.193,.118,0x576067,'metal')
  // Gate landing, upper transfer and directional wayfinding.
  b.box(-.241,h+7.678,24.983,.433,6.733,26.633,0xcfcbbf,'pierFace')
  b.box(-.251,h+5.214,22.166,.479,.859,17.688,bronze,'metal')
  b.box(-6.44,g+2.373,34.498,5.665,.615,.237,dark,'metal')
  b.at(-6.441,g+2.371,34.366,Math.PI,()=>sign(b,'name','Western Line    3   4',0,0,0,.031,5.176,.52))
  for(const u of [-8.673,-4.127])b.box(u,g+3.594,34.512,.063,1.999,.069,alloy,'metal')
  lift(b,-1.742,31.781,h,g,Math.PI,{w:2.211,d:2.627})
}

function headhouse(b){
  if(!at(b,1,28))return
  const y=74.551,top=81.582
  const x=11.44
  // The two long folded planes appear blue head-on, silver at grazing
  // angles. A dark reveal between them is visible from the precinct.
  b.at(x,0,23.963,Math.PI*.558,()=>{
    fins(b,-14.129,12.992,0,y,top,127)
    b.box(-.444,y-.358,-.183,27.631,.696,.532,slate,'metal')
  })
  b.at(-14.565,0,11.119,Math.PI,()=>fins(b,-23.913,24.19,0,y,top,451))
  b.at(-39.002,0,15.068,-Math.PI/2,()=>fins(b,-4.147,4.231,0,y,top,712))
  b.at(-25.125,0,27.675,-.569,()=>fins(b,-16.595,16.581,0,y,top,1531))
  b.at(2.246,0,44.231,-.583,()=>{
    // The high link passes through this face above the street lobby.
    fins(b,-3.81,16.821,0,y,top,2951)
    b.box(-10.359,top-.219,0,13.126,.438,.301,slate,'metal')
  })
  b.at(14.526,0,45.315,Math.PI*.558,()=>fins(b,-8.166,8.093,0,y,top,571))
  const west=[-38.97,11.076],south=[-38.963,19.186],back=[15.916,54.422],front=[8.886,11.176]
  b.face('pierFace',0x88898a,[west[0],top+.132,west[1]],[south[0],top+.132,south[1]],
    [back[0],top+.132,back[1]],[front[0],top+.132,front[1]])
  b.box(-6.769,top+.277,22.262,8.313,.559,13.47,0x646d77,'metal')
  for(let i=0;i<8;i++)b.box(-6.757,top+.563,16.771+i*1.537,7.968,.042,1.377,0x6f8791,'metal')
  // Ruru Street entrance.
  b.at(10.156,0,20.159,Math.PI*.558,()=>{
    b.box(0,h+4.511,-.067,12.367,1.173,1.477,0x2e333b,'metal')
    b.box(0,h+3.936,.109,11.395,.094,1.317,0xdaa282)
    b.box(0,h+3.862,.286,11.103,.023,.138,0xffe1c1,'stationLight')
    entranceSign(b,'Maungawhau',.032,h+4.618,.737,0,7.894)
  })
  b.box(12.59,h+2.292,30.761,2.261,4.816,10.358,slate,'pierFace',.583)
  b.box(12.671,h+2.112,29.991,2.664,3.982,7.036,0x273137,'metal')
  b.at(14.021,h+3.278,30.216,Math.PI/2,()=>sign(b,'name','COFFEE',0,0,0,.012,2.851,.471))
  b.box(-38.251,71.868,15.086,1.032,5.884,8.273,slate,'pierFace')
  b.box(-28.622,71.958,17.198,19.461,5.929,8.713,slate,'pierFace')
  b.box(-14.163,71.932,24.688,6.228,5.929,14.44,slate,'pierFace')
  beacon(b,15.047,h,26.42,Math.PI/2)
}

function vent(b){
  if(!at(b,79,-.793))return
  // Te Hā rises directly over both running tunnels. The deep upper air
  // slots are separated from the relief panels on the solid core.
  const x=79.09,z=-.839,lo=69.93,top=88.667
  const w=22.109,d=18.91
  b.box(x,half(lo,top),z,w,top-lo,d,0x5d6266,'pierFace',.52)
  for(const side of [-1,1]){
    const skin=(span)=>{
      b.box(0,lo+1.614,.048,span,3.346,.136,0x616463,'pierFace',.583)
      b.box(0,top-2.009,.062,span,4.052,.157,black,'metal')
      const n=Math.ceil(span/(b.level===2?.703:.253))
      const step=span/n
      for(let i=0;i<n;i++){
        const u=(i+.5)*step-span*.5
        const col=random(i)<.317?0x566377:0x84909f
        b.box(u,lo+9.028,.141,step-.048,11.717,.202,col,'metal',.473)
        if(!b.level){
          b.box(u+.077,lo+9.068,.247,.036,11.589,.046,0x465061,'metal')
          if(i%4===1)b.box(u-.018,lo+9.092,.248,.034,3.883,.078,0x2f3438,'metal')
        }
      }
      if(b.level<2)for(let j=0;j<24;j++){
        b.box(0,top-.085-j*.162,.218,span,.077,.236,ironGrey(j),'metal')
      }
      b.box(0,lo+8.868,.247,span,.034,.055,black)
      b.box(0,top,.116,span+.285,.223,.394,black,'metal')
    }
    b.at(x,0,z+side*d*.5,side>0?0:Math.PI,()=>skin(w))
    b.at(x+side*w*.5,0,z,side*Math.PI/2,()=>skin(d))
  }
  b.box(x,top+.115,z,w-.674,.241,d-.676,dark,'metal')
}
const ironGrey=i=>i%2?0x303337:0x484b50


// Retain the sides of the dive under the Western Line flyover. Use
// positive wall returns outside the aperture so that no part of the
// ground or sea is visible beyond the edge of the rail bed.
function westernApproach(b){
  if(at(b,-87.537)){
    for(let [a,c] of [[-9.704,-7.784],[8.311,9.836]]){
      b.box(-87.526,64.591,(a+c)*.5,.274,7.124,c-a,0x9c9f99,'pierFace',.524)
      b.box(-87.521,61.216,(a+c)*.5,.572,.522,c-a+.313,0x545555,'pierFace')
    }
    b.box(-87.529,61.249,.031,.436,.131,19.456,0x716c62,'pierFace')
  }
  for(let i=1;i<westernCut.length;i++){
    const p=westernCut[i-1],q=westernCut[i]
    const x=half(p[0],q[0]),L=q[0]-p[0]
    if(!at(b,x))continue
    const edge=(a,index,h=-.09,w=0)=>[a[0],a[3]+h,a[index]+w]
    b.face('pierFace',0x726f6c,edge(p,1,-.117,-.194),edge(p,2,-.117,.194),
      edge(q,2,-.117,.194),edge(q,1,-.117,-.194))
    for(let k of [1,2]){
      const dir=k===1?-1:1,j=k+3
      const rail=(a,h=0,w=0)=>[a[0],a[j]+h,a[k]+w*dir]
      b.face('pierFace',0xabaaa5,edge(p,k,-.771),edge(q,k,-.771),rail(q),rail(p),
        [0,0,L/2,0,L/2,(q[j]-q[3])*.5,0,(p[j]-p[3])*.5],[.376,.376,.806,1])
      b.face('pierFace',0x7c7b75,edge(q,k,-.638,.182*dir),edge(p,k,-.638,.182*dir),
        rail(p,0,.182),rail(q,0,.182))
      b.line(...rail(p,-.067,.116),...rail(q,-.067,.116),.189,.417,0xbcbab3,'pierFace')
      b.line(...edge(p,k,.061,-.107*dir),...edge(q,k,.061,-.107*dir),.138,.236,0x5b5956,'metal')
      if(b.level===2)continue
      const n=Math.max(1,Math.round(L/2.463))
      for(let a=0;a<n;a++){
        const t=a/n,u=p[0]+t*L,v=p[k]+t*(q[k]-p[k])
        const h=p[j]+t*(q[j]-p[j])
        const y=p[3]+t*(q[3]-p[3])
        b.box(u,(h+y)*.5-.118,v,.074,h-y+.24,.089,0x767771,'pierFace')
        if(!b.level&&h-y>1.563){
          for(let d=.327;d<h-y-.184;d+=1.297){
            b.box(u+.201,y+d,v-dir*.016,.068,.067,.079,0x575752,'metal')
          }
        }
      }
      if((dir>0&&x< -103||dir<0&&x< -147)&&Math.min(p[j]-p[3],q[j]-q[3])>1.124){
        b.line(...rail(p,.978),...rail(q,.978),.062,.054,alloy,'metal')
        b.line(...rail(p,.491),...rail(q,.491),.033,.04,alloy,'metal')
        for(let a=0;a<=n;a++){
          const t=a/n
          b.box(p[0]+t*L,p[j]+t*(q[j]-p[j])+.482,p[k]+t*(q[k]-p[k]),
            .053,1.012,.057,alloy,'metal')
        }
      }
    }
  }
}

function trench(b){
  const l=-87.727,r=89.857
  const n=38
  for(let i=0;i<n;i++){
    const u=l+(r-l)*i/n,c=l+(r-l)*(i+1)/n,x=half(u,c)
    if(!at(b,x))continue
    for(let d of [-1,1]){
      const v=d<0?-9.459:9.584
      const cap=(u>13&&u<29.03?68.18:69.288)+.0026*u
      b.box(x,half(68.158,cap),v,c-u+.012,cap-68.158,.277,cast,'pierFace')
      b.box(x,cap,v,c-u+.034,.314,.548,0xb7b8b1,'pierFace')
      b.box(u,64.891,v-d*.083,.143,7.316,.174,0x696f6e,'pierFace',.617)
      b.box(x,62.359,v-d*.243,c-u+.012,.167,.562,0x545451,'metal')
      b.box(x,63.402,v-d*.477,c-u+.019,.071,.066,alloy,'metal')
      if(b.level===2)continue
      b.box(x,65.171,v-d*.092,c-u+.014,.137,.128,0x574d39,'metal')
      for(const m of [u+.42,c-1.713]){
        b.box(m,62.889,v-d*.476,.059,1.052,.082,alloy,'metal')
      }
      if(!(x>13.2||x< -78.861||x> -15.617&&x<.73)){
        b.box(x,cap+1.191,v,c-u+.056,.082,.12,dark,'metal')
        b.box(u,cap+.59,v,.088,1.167,.086,dark,'metal')
        b.face('screenGlass',0xa3b8bc,[u,cap,v],[c,cap,v],[c,cap+1.17,v],[u,cap+1.17,v])
      }
    }
  }
  for(const [a,c,v,z,y] of [[-99.142,-78.971,-9.837,9.921,68.402],
    [13.187,28.913,-9.819,9.915,68.118],[28.911,48.514,-9.814,9.877,69.312],
    [48.511,68.611,-9.885,-.818,69.694],[48.517,68.611,1.827,9.948,69.694],
    [67.196,90.531,-9.965,9.942,69.906]]){
    const x=half(a,c)
    if(!at(b,x,half(v,z)))continue
    b.box(x,y-.43,half(v,z),c-a,.86,z-v,0x898a83,'pierFace',.593)
    b.box(x,y-.912,half(v,z),c-a,.142,.106,0xffe7c3,'stationLight')
    b.box(a,y-.502,half(v,z),.251,1.017,z-v+.13,0x464d53,'metal')
  }
}
function links(b){
  if(at(b,-7.371,1.34)){
    skyLink(b,-16.719,.897,-2.749,4.532,h,75.28,{positive:[-11.471,-1.449]})
    skyLink(b,-11.417,-1.473,4.375,11.497,h,75.318,{along:false})
    lift(b,-5.254,-1.331,62.466,h,0,{w:2.852,d:2.918})
    exitSign(b,'Way out',-12.688,h+2.795,4.177,Math.PI,-1,3.345)
  }
  if(at(b,-6.457,46.368)){
    skyLink(b,-11.456,-1.394,34.154,59.661,g,80.624,{along:false})
    for(let v of [37.663,47.639]){
      for(let x of [-10.926,-2.033])b.box(x,72.411,v,.431,6.426,.506,cast,'pierFace')
    }
    b.box(-6.354,g-.82,47.639,10.472,.252,.712,alloy,'metal')
  }
}

export function maungawhau(b){
  if(Math.abs(s.x-b.cx)>248||Math.abs(s.z-b.cz)>248)return
  b.at(s.x,0,s.z,s.yaw,()=>{
    metroCover(b,s,-69.688,-32.617,{width:8.246,height:4.074})
    lobby(b);headhouse(b);vent(b);trench(b);westernApproach(b);links(b)
  })
  b.at(t.x,0,t.z,t.yaw,()=>{
    metroCover(b,t,-89.383,-70.43,{width:9.121})
    metroCover(b,t,-24.669,10.191,{width:9.837})
    if(owns(b,t,-47.651,-2.333)){
      skyLink(b,-57.271,-38.056,-6.716,1.782,g,80.757,{negative:[-54.62,-40.817]})
      lift(b,-43.782,-.795,69.709,g,Math.PI,{w:2.664,d:2.717})
      exitSign(b,'Ruru Street',-48.673,g+2.767,-6.171,0,1,4.312)
    }
  })
}
