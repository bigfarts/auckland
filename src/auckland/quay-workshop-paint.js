// BA32_1000_3506. Rectified survey grid, twelve units per metre.
// (0,0) is (90,-85) on the Shed 1 axes. Keep all linework inside
// this service yard. The marked paths are inside the port.
import {deck} from './airport-finish.js'
import {walkingFigure} from './quay-terminal-entry.js'
import {laneStamp} from './architecture-plan-stamp.js'
import {padStamp} from './architecture-paving.js'
import {cargoOffice} from './architecture-port-office-plan.js'
import {forklifts,forkHost} from './architecture-forklifts-plan.js'
import {straddleStation} from './architecture-straddle-plan.js'

const lanes=[[809867661,3677714887],[1153134760,3565048176],[1153134861,1737522622],
  [1153134859,3556328388],[1153134862,1906381034],[806396613,2193000771]]
const pads=[3783127808,2406109613,1939339450,3552342389,1518786083,2684742144,2879345344,
  883472784,121253244,3895743579,3480759578,236123608,739577282,1841401097,1411597278,
  1890638272,4279320935,2633456013,38590886]
export function workshopYard(s){
  return s?.i===2&&s.j===-2&&s.b.some(cargoOffice)&&s.b.some(forkHost)&&s.b.some(straddleStation)&&
    s.p.some(([k,x,z,h,n])=>k===2&&x===236&&z===11108&&!h&&n==='zebra')&&
    lanes.every(([id,v])=>s.r.some(q=>q[0]===id&&laneStamp(q)===v))&&
    pads.every((v,j)=>s.a[j+29]&&padStamp(s.a[j+29])===v)
}

const [x,z]=forklifts.point(90,-85),c=Math.cos(forklifts.axis[2])/12,s=Math.sin(forklifts.axis[2])/12
const path=(g,p)=>{
  g.beginPath()
  g.moveTo(p[0],p[1])
  for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
}
function hardstand(g,tar,slab){
  // The dark northern carriageway and the two service lanes share
  // their surface. The lighter concrete fan meets the southern court.
  g.fillStyle=tar
  path(g,[-21,48,1318,56,1318,531,1364,703,1306,709,1272,674,1214,649,1086,638,
    1085,566,763,572,752,596,454,586,440,619,168,628,179,825,137,819,36,719,-26,684])
  g.fill()
  g.fillStyle=slab
  path(g,[24,262,100,262,131,205,161,191,184,189,184,194,151,202,132,224,105,267,
    105,397,24,397])
  g.fill()
  path(g,[131,579,162,579,168,610,447,611,458,584,746,584,757,570,817,566,1085,566,
    1086,648,1207,659,1239,673,1274,707,1296,757,1297,823,1048,821,1047,968,
    965,968,965,840,178,836,178,723,159,723,160,690,136,690,136,632,131,632])
  g.fill()
}

const white=deck.roadWhite,gold=deck.roadAmber
function crossings(g,mark){
  // The marked crossing north of the office is over three metres
  // wide. The southern crossing by the station is much narrower.
  g.fillStyle=white
  for(let i=0;i<8;i++){
    g.fillRect(553.8+.13*i,66.5+14.43*i,38.5,8.2)
    g.fillRect(1085.9,553.95+10.81*i,18.4,4.38)
  }
  for(const [x,z] of [[281,87],[877,151]])mark([x-32,z,x,z-5,x+32,z,x,z+5,x-32,z],1.59,white)
  mark([242,119.1,542,120.4],1.59,white)
  mark([603,120.5,1097,121.5],1.59,white)
  mark([493,59.4,492,119.8],4.34,white)
  mark([656,121,655.7,179.4],4.34,white)
  mark([494,59.7,1065,60.8,1082,59.7,1105,53,1124,40,1134,26],2.47,white)
  mark([150,190,175,182,208,178.8,1218,181.8,1244,183,1270,191,1291,205,
    1302,225,1307,251,1314,540],2.42,white)
  mark([1314,540,1296,568,1283,604,1279,634,1283,655,1292,676,1308,697,1332,713,1363,722],1.65,gold)
}

function spaces(g,mark){
  // Six bays beside the warehouse and three shorter end marks.
  for(const x of [881,914,948,981.5,1015,1030,1060,1090])mark([x,231,x,278],1.29,gold)
  mark([1142,289,1234,288,1232.5,229],1.42,gold)
  for(const x of [1167,1200])mark([x,230,x+1.9,288],1.39,gold)
  mark([1268,541,1255,239,1304,239],1.33,gold)
  // West parking and a hatched end bay. The white crossing on the
  // corner is faded on this side. Do not extend it beyond the apron.
  for(const y of [530,568,607,646,671])mark([-19,y,24.5,y],1.28,gold)
  mark([-20,682,24,682,-17,777],1.28,gold)
  g.fillStyle='#0eedff'
  for(let k=0;k<13;k++)g.fillRect(-7.9+10.82*k,193.8,4.1,18.54)
  const amber=deck.amber
  for(const x of [176,204.5,233,261.5,296,344,359,381,411,473,530,578,591,639,658,720,736,789])
    mark([x,766,x+.6,x<383?826:833],1.31,amber)
  for(const [x,u] of [[163,344],[359,473],[577,591],[658,720],[736,789]]){
    mark([x,777,x,766,u,766],1.25,amber)
  }
  // The smaller island has tighter striping than the truck bays.
  // Clip each group to its painted side lines before stroking.
  for(const [l,r,slope,pitch,offset] of [[296,344,1.02,16.5,5.7],[411,473,-1.36,19,-1.2],
    [658,720,-1.26,16.6,-5.6],[736,789,1.28,20.6,-6.4]]){
    g.beginPath()
    for(let k=offset-6*pitch;k<r-l+100;k+=pitch){
      const a=-k/slope,d=(r-l-k)/slope
      const i=Math.max(0,Math.min(a,d)),j=Math.min(l<300?59:67,Math.max(a,d))
      if(i>=j)continue
      g.moveTo(l+k+slope*i,766+i)
      g.lineTo(l+k+slope*j,766+j)
    }
    g.lineWidth=1.21
    g.strokeStyle=amber
    g.stroke()
  }
  mark([437,692,614,673,803,653.5,824,655,859,669,905,700,951,744,963,773,964,811],1.37,amber)
  mark([669,766,671,668,706,665,705,766],1.31,amber)
}

function walks(g,mark){
  // Follow the centre of each photographed stencil. These differ
  // in orientation and length. The thin sidelines are added last.
  const symbol=(x,z,a,length,width,slab=false)=>{
    g.save()
    const c=Math.cos(a),s=Math.sin(a)
    g.transform(c,s,-s,c,x,z)
    g.fillStyle=slab?deck.green:'#25e9ff'
    g.fillRect(-length*.5,-width*.5,length,width)
    g.transform(12,0,0,12,0,0)
    walkingFigure(g,slab?deck.white:white,mark)
    g.restore()
  }
  for(const y of [276,412])symbol(17.4,y,1.569,29.5,12)
  symbol(32.6,562,1.569,35,12.5)
  symbol(34,680,1.217,24,12.5)
  symbol(98,748,.794,35,12.8)
  symbol(165.7,821.8,.844,16.9,12.4)
  symbol(397,718,-.766,36,14.9,true)
  symbol(481,638,-.766,31,14.9,true)
  symbol(794,549,-.101,24,14.9)
  symbol(801.7,313.4,0,14,11.3)
  symbol(1087,283,-.47,28,14.1)
  symbol(1104,643,.087,36,12)
  symbol(1218,657,.295,28,12)
  symbol(1299,745,1.174,21,12)
  mark([-21,226,-9,237,1,250,8,265,11,280,11,482,25,529,26,683,161,819],1.4,white)
  mark([-21,209,-8,220,5,234,14,248,22,266,24,279,24,433],1.54,white)
  mark([24,445,24,480,38,527,38,678,116,758],1.49,white)
  mark([122,765,161,804],1.39,white)
  mark([176,826,212,826],1.44,deck.white)
  mark([290,827,344,827,344,761,567,545],1.55,deck.white)
  mark([358,768,579,557,790,558],1.55,deck.white)
  mark([789,542,806,541,862,530,863,281,884,279],1.38,white)
  mark([789,558,806,557,881,544,1044,544,1044,552.5,1069,552.5],1.39,white)
  // The last white lengths are in the shadow of the low sheds.
  // They turn the landing west, with the last part of the paint worn.
  mark([996,529.2,1055,529.5],1.35,white)
  mark([1065,533,1065,538,1089,538],1.41,white)
  mark([795,308,863,308],1.51,white)
  mark([810,324,852,324],1.51,white)
  mark([901,279,1014,279,1014,266,1029,266,1029,279,1091,279,1091,265,1134,265],1.54,white)
  mark([1086,636,1208,648,1232,655,1254,668,1277,692,1291,714,1305,743,1310,778,1310,835],1.44,white)
  mark([1086,648,1207,659,1227,666,1247,679,1268,701,1281,722,1291,751,1297,776,1298,835],1.41,white)
}

export function workshopPaint(g,b,tile){
  if(b&&(Math.abs(b.cx-2465)>b.size*.5+77||Math.abs(b.cz+1251)>b.size*.5+58))return
  if(!workshopYard(tile||b.region.at(2477,-1255)))return
  g.save()
  g.transform(c,s,-s,c,x-(tile?.x??0),z-(tile?.z??0))
  hardstand(g,tile?'#d70000':deck.tar,tile?'#00ba00':deck.concrete)
  if(!tile&&b.level<2){
    g.lineCap='butt'
    g.lineJoin='round'
    const mark=(p,w,col)=>{
      path(g,p)
      g.strokeStyle=col
      g.lineWidth=w
      g.stroke()
    }
    crossings(g,mark)
    spaces(g,mark)
    walks(g,mark)
  }
  g.restore()
}

// Independent 2024 returns fit the low yellow run beyond the crossing.
// The plan position, span, skew and coping height come from the
// survey. The folds and seams approximate a segmented vehicle barrier.
const [bx,bz]=forklifts.point(187.953,-39.353)
const yaw=Math.atan(.01682)-forklifts.axis[2]
export function workshopBarrier(b){
  if(!b.covers(bx,bz)||!workshopYard(b.region.at(bx,bz)))return
  b.at(bx,0,bz,yaw,()=>{
    const n=b.level?1:3
    const profile=b.level?[[2.08,.286],[3.127,.12]]:
      [[2.08,.286],[2.514,.286],[2.768,.154],[3.084,.117],[3.127,.078]]
    const section=u=>profile.map(([y,w])=>[
      [u,y+.00224*u,w],[u,y+.00224*u,-w]
    ])
    for(let j=0;j<n;j++){
      const a=section(-5.966+11.932*j/n+.006)
      const d=section(-5.966+11.932*(j+1)/n-.006)
      const paint=j===1?0xd2a347:0xd7a94d
      for(let k=1;k<a.length;k++){
        const [A,B]=a[k-1],[C,D]=a[k],[E,F]=d[k-1],[G,H]=d[k]
        const shade=k===1?[.568,.568,.848,.848]:[.832,.832,.972,.972]
        b.face('paint',paint,A,E,G,C,null,shade)
        b.face('paint',paint,F,B,D,H,null,shade)
        b.face('paint',paint,A,C,D,B)
        b.face('paint',paint,F,H,G,E)
      }
      const [A,B]=a.at(-1),[C,D]=d.at(-1)
      b.face('paint',paint,A,C,D,B)
    }
    b.hit(0,0,11.92,.572)
  })
}
