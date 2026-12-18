import {deck} from './airport-finish.js'

// Broad painted forms read from the colour orthophoto. These are visual
// scenery only, with a slight skew relative to the Transport Hub grid.
const {concrete,old,tar,amber,white,roadWhite,roadAmber,rubber}=deck
export const strip=(u,d=0)=>[u,918.94-.00196*u+d]
export const west=-1944,east=1736

// Point order here follows the outer edge of the concrete in plan.
const branches=[
  [[-1548,898],[-1481,755],[-1452,728]],
  [[-845,914],[-846,734],[-855,621]],
  [[-342,899],[-561,764],[-611,742],[-671,726]],
  [[-320,908],[-76,744],[-34,728]],
  [[-345,712],[-344,616],[-337,517]],
  [[-251,710],[-253,614],[-251,503]],
  [[-93,710],[-92,614],[-91,549]],
  [[-29,724],[35,746],[221,896]],
  [[209,901],[393,758],[461,719]],
  [[218,707],[218,609],[210,518]],
  [[468,708],[466,612],[459,588]],
  [[501,720],[551,749],[770,894]],
  [[759,896],[962,760],[1027,718]],
  [[1113,717],[1230,714],[1340,894]],
  [[980,715],[979,612],[979,593]],
  [[1244,706],[1239,604],[1237,506]],
  [[1616,710],[1680,787],[1726,891]],
  [[1624,710],[1758,710],[1781,722],[1802,758],[1807,787],
    [1794,810],[1720,873],[1692,904]]
]
const longitudinal=[
  [[-1521,722],[-1417,720],[-443,717],[223,714],[1194,712],[1742,709]],
  [[-945,562],[-945,589],[-935,605],[-913,613],[-738,614],[-253,615],
    [368,614],[1239,612],[1624,610]]
]
const strokes={
  '0':[[[0,0],[.83,0],[1,.124],[1,.876],[.83,1],[.17,1],[0,.876],[0,0]]],
  '2':[[[0,.155],[0,.069],[.11,0],[.89,0],[1,.072],[1,.308],[0,.867],[0,1],[1,1]]],
  '3':[[[0,.072],[.104,0],[.896,0],[1,.071],[1,.422],[.852,.5],[1,.58],[1,.933],[.879,1],[.119,1],[0,.944]],
    [[.337,.5],[.852,.5]]],
  '5':[[[1,0],[0,0],[0,.418],[.846,.418],[1,.482],[1,.923],[.871,1],[.137,1],[0,.945],[0,.814]]],
  R:[[[0,1],[0,0],[.81,0],[1,.097],[1,.428],[.81,.53],[0,.53]],[[.496,.53],[1,1]]],
  L:[[[0,0],[0,1],[1,1]]]
}

export function runway({fill,stroke}){
  const route=(ink,width,path)=>stroke(ink,width,path,null,'round')
  const stripe=(ink,v,w,a,b,dash)=>stroke(ink,w,[strip(a,v),strip(b,v)],dash)
  // A pale taxiway over a patched black shoulder. Preserve the intervening
  // areas of mown turf, particularly the larger western grass plots.
  for(const path of [...branches,...longitudinal])route(tar,51.821,path)
  fill(tar,[[-1944,891],[-1911,891],[-1874,866],[-1858,858],[-1829,858],
    [-1802,871],[-1778,889],[-1724,891],[-1724,932],[-1944,932]])
  stripe(tar,0,66.2,west,east)
  stripe(tar,0,45.3,east-1,east+36)
  for(const path of [...branches,...longitudinal])route(concrete,24.784,path)
  for(const path of [...branches,...longitudinal])route(amber,.263,path)
  for(const [index,path]of branches.entries()){
    const [a,b]=path[0]
    if(b>850){
      const w=index===0?95:49
      fill(concrete,[[a-w,909],[a-18,888],[a-6,872],[a+13,880],[a+w,908]])
    }
  }
  // The centre has been resurfaced in long strips. Keep enough of each
  // side lighter for an oblique view to show the worn touchdown bands.
  stripe(concrete,0,43.71,-1618,east)
  stripe(old,-15.17,11.97,-1580,1675)
  stripe(old,15.17,11.97,-1580,1675)
  for(const [a,b]of [[-1446,-995],[-763,526],[584,1222]])stripe(tar,0,27.924,a,b)
  stripe(rubber,-5.7,4.673,-1574,1673)
  stripe(rubber,5.7,5.794,-1574,1673)
  for(const [u,d]of [[-1551,1],[1733,-1]]){
    for(let i=0;i<34;i++){
      const w=.237+.997*(.5+.5*Math.sin(63.543*i))
      const x0=u+d*(38+314*Math.abs(Math.sin(i*18.315)))
      const x1=x0+d*(96+303*Math.abs(Math.sin(i*35.468)))
      const z=(i%2===0?-1:1)*(1.717+7.73*(.5+.5*Math.cos(i*53.702)))
      stripe(i%4===0?old:rubber,z,w,x0,x1)
    }
    for(const side of [-1,1]){
      for(let k=0;k<6;k++)stripe(white,side*(2.2+k*3.239),1.717,u+4*d,u+35*d)
      stripe(white,side*15.281,6.64,u+397*d,u+444*d)
      for(const [s,n]of [[129,3],[267,2],[566,1],[718,1]])
        for(let j=0;j<n;j++)stripe(white,side*(11.43+3.21*j),2.072,u+s*d,u+(s+23.4)*d)
    }
    const code=d>0?'05R':'23L'
    for(let i=0;i<3;i++){
      const a=i===2?75:46,t=i===2?0:(i-.5)*9.176
      for(const line of strokes[code[i]]){
        const raw=line.map(([x,y])=>strip(u+d*(a+17.03*(1-y)),d*(t+(x-.5)*6.365)))
        stroke(white,1.712,raw)
      }
    }
  }
  for(const side of [-1,1]){
    stripe(white,side*21.473,1.08,-1556,1736)
    stripe(roadWhite,side*21.473,.763,west+31,-1555)
  }
  stripe(white,0,.834,-1437,1623,[31.08,25.681])
  stripe(roadWhite,0,.746,west+28,-1569,[27.8,23.47])
  for(let i=0;i<5;i++){
    const u=west+82+74.112*i
    stroke(roadWhite,1.044,[strip(u-16,-4),strip(u),strip(u-16,4)])
  }
  for(let i=0;i<2;i++){
    const u=east+i*17.36
    stroke(roadAmber,1.064,[strip(u+14,-17),strip(u),strip(u+14,17)])
  }
}

