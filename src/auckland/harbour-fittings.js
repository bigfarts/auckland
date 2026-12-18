// Clip-on railings, signage and gantry fittings. Dimensions checked
// against the processed southbound KartaView sequence 1353529 and the
// WSP pole renewal. The inner steel frame and lane control are independent.
import * as T from '../../vendor/three/three.module.js'
import {pattern} from '../materials.js'
import {level,flare} from './crossing.js'

const slate=0x262b2e,alloy=0xabb2ae,plate=0x788386,shadow=0x586267
export const northAbutment=s=>s>1135&&s<=1356
export const archSection=s=>s>=587.5&&s<996.875
export const verge=(s,o)=>o*(16.917+flare(s,o))
export const lampSites=[
  [3.84,31.30,58.76,86.17,113.58,141.04,168.48,195.91,223.27,250.62,278.06,305.49,332.93,360.28,387.64,415.03,442.51,469.95,497.30,524.61,552.09,579.53,606.97,634.27,661.67,689.11,716.55,743.99,771.34,798.78,826.13,853.57,881.01,908.36,935.80,963.15,990.59,1018.03,1045.47,1072.82,1100.17,1127.61,1155.05,1182.44,1209.93,1237.32,1264.80,1292.19,1319.59,1346.98,1374.42,1401.84,1429.86,1456.53,1484.43,1511.64,1537.65,1563.37,1588.47],
  [3.54,30.94,58.23,85.47,113.31,141.22,168.52,195.92,223.31,250.80,278.19,305.59,332.89,360.38,387.77,415.26,442.56,469.96,497.35,524.84,552.23,579.63,607.02,634.42,661.81,689.30,716.60,744,771.39,798.88,826.27,853.67,881.06,908.46,935.85,963.34,990.73,1018.13,1045.43,1072.92,1100.31,1127.79,1155.15,1182.50,1209.98,1237.38,1264.86,1292.21,1319.57,1347.05,1374.44,1401.86,1449.83,1476.84,1505.97,1536.02,1562.10,1589.11]
]
const crop={
  speed:[0,0,396,396],shelly:[4,1052,2028,560],
  exit:[1120,28,900,236],ponsonby:[480,333,1318,672],
  1:[50,490,148,160],2:[220,490,148,160]
}
function artwork(g){
  g.textBaseline='middle'
  g.textAlign='center'
  const label=(title,x,y,h,w)=>{
    g.font='600 '+h+'px Arial, sans-serif'
    g.fillText(title,x,y,w)
  }
  function board(key){
    const [x,y,w,h]=crop[key]
    g.save()
    g.translate(x,y)
    g.fillStyle='#f5f3da'
    g.beginPath();g.roundRect(4,4,w-8,h-8,42);g.fill()
    g.fillStyle='#004c35'
    g.beginPath();g.roundRect(18,18,w-36,h-36,29);g.fill()
    g.fillStyle='#fffdeb'
  }
  board('shelly')
  label('Shelly Beach Rd',1014,165,257,1896)
  label('EXIT',547,410,143,581)
  label('900 m',1444,410,163,790)
  g.beginPath()
  for(const [x,y] of [[976,302],[1048,302],[1048,405],[1136,360],[1136,408],[1012,501],[888,408],[888,360],[976,405]])g.lineTo(x,y)
  g.closePath();g.fill()
  g.restore()
  board('exit')
  label('EXIT',227,134,115,376)
  label('423',654,134,198,417)
  g.restore()
  board('ponsonby')
  label('Ponsonby',659,161,240,1201)
  label('Herne Bay',659,380,242,1217)
  label('THIS EXIT',659,564,129,900)
  g.restore()
  for(const [r,c] of [[197,'#b11115'],[151,'#fffffd']]){
    g.fillStyle=c;g.beginPath();g.arc(198,198,r,0,2*Math.PI);g.fill()
  }
  g.fillStyle='#111616'
  label('80',198,210,211,243)
  for(const i of [1,2]){
    const [x,y,w,h]=crop[i]
    g.fillStyle='#171b1e';g.fillRect(x,y,w,h)
    g.fillStyle='#efefeb';label(''+i,x+w/2,y+h/2+6,142,137)
  }
}
export function bridgeMaps(mat){
  const map=pattern(2048,2048,artwork)
  map.wrapS=map.wrapT=T.ClampToEdgeWrapping
  mat.bridgeGuide=new T.MeshStandardMaterial({map,color:0xc6c9c5,vertexColors:true,alphaTest:.366,roughness:.634})
  mat.bridgeGuide.userData.casts=false
  // Screen the upper part of the land approach without closing the
  // sight lines through a solid wall. Fence wire follows the actual slope.
  const chain=pattern(128,128,(g,w,h)=>{
    g.strokeStyle='#828780';g.lineWidth=5
    g.beginPath();g.moveTo(0,0);g.lineTo(w,h);g.moveTo(w,0);g.lineTo(0,h);g.stroke()
  })
  mat.bridgeWire=new T.MeshStandardMaterial({map:chain,side:T.DoubleSide,alphaTest:.271,
    transparent:false,roughness:.722,alphaToCoverage:true})
  mat.bridgeWire.userData.casts=false
}

function panel(b,id,x,y,z,w,h){
  const [i,j,a,d]=crop[id]
  const u=(i+1)/2048,v=1-(j+d-1)/2048,U=(i+a-1)/2048,V=1-(j+1)/2048
  const z0=z+.054,dx=w*.5,dy=h*.5
  b.face('bridgeGuide',0xffffff,[x-dx,y-dy,z0],[x+dx,y-dy,z0],[x+dx,y+dy,z0],[x-dx,y+dy,z0],
    [u,v,U,v,U,V,u,V])
  if(id!=='speed'&&id!==1&&id!==2){
    b.box(x,y,z,w-.026,h-.03,.09,0x778388,'metal')
    for(const h0 of [-.32,0,.32])b.box(x,y+h*h0,z-.083,w-.07,.074,.076,0xadb9b9,'metal')
  }
}

export function speedRing(b,point,s,side,dir){
  const r=point(s,side,0)
  b.at(r.x,r.y,r.z,dir>0?Math.PI:0,()=>{
    if(Math.abs(side)<10){
      b.pipe([0,.188,-.106],[0,2.598,-.106],.058,plate,'metal',.051,8)
      b.box(0,.183,-.106,.238,.367,.218,shadow)
      for(const x of [-.697,.697]){
        b.box(x*.5,.65,-.106,.756,.075,.069,plate)
      }
    }
    b.pipe([0,2.411,-.01],[0,2.411,.132],.417,0x899192,'metal',.421,28)
    panel(b,'speed',0,2.411,.083,.841,.841)
    for(const h of [2.237,2.583])b.box(0,h,-.086,.416,.044,.127,0x868b86,'metal')
  })
}

// VMS lane numbers read from the driver's left. Southbound motorists
// encounter the 900 m board first, and the suburb board over the exit lane.
export function overhead(b,point,beam,s,index){
  const dir=index<2?-1:1
  const along=dir<0?Math.PI:0
  const start=point(s,-dir*16.98),next=point(s,-dir*7.384)
  const top=level(s)+6.391
  const bottom=top-.922
  const rise=top-start.y
  b.at(start.x,start.y,start.z,along,()=>{
    b.box(0,rise*.5,0,.41,rise+1.23,.773,0x858e8d)
    for(const v of [-.36,.36])b.box(0,rise*.5,v,.567,rise+1.365,.085,alloy)
    b.box(0,.68,0,.772,1.46,1.271,0x666c6c,'pierFace')
    b.box(0,rise+1.04,0,.591,.128,.898,shadow)
    for(let k=0;k<20;k++){
      b.box(-.266,1.61+k*.274,.02,.084,.036,.417,alloy)
    }
    for(const h of [rise-.734,rise+.752]){
      for(const z of [-.31,.31])b.box(4.818,h,z,9.73,.128,.112,0x899394)
    }
    for(let j=0;j<10;j++){
      const x=.482+j*.957
      b.box(x,rise,.282,.106,1.514,.107,plate)
      b.beam(x-.479,rise-.693,x+.478,rise+.714,-.305,.084,.097,0x9aa1a0)
    }
    b.box(4.778,rise-.851,0,9.827,.124,1.046,shadow)
    for(const x of [1.46,3.92]){
      b.box(x,rise+1.67,.196,.144,2.291,.126,plate)
    }
    for(const z of [-.45,.45])b.box(4.654,rise,z,9.784,1.664,.167,slate)
    for(const [i,x] of [[1,2.694],[2,6.573]]){
      panel(b,i,x,rise+.692,.491,.211,.202)
      b.box(x,rise-.057,.621,1.747,1.012,.267,0x13171b)
      b.box(x,rise-.017,.768,1.681,.857,.043,0x0c0e12)
      b.box(x,rise+.517,.81,1.912,.076,.56,0x303234)
      b.box(x,rise-.61,.676,1.891,.069,.36,0x363735)
      for(const u of [x-.927,x+.927])b.box(u,rise-.432,.603,.061,.528,.221,plate)
    }
    if(index===0){
      panel(b,'shelly',2.996,rise+1.778,.406,5.889,1.614)
      panel(b,'exit',1.27,rise+2.954,.411,2.5,.647)
      b.box(.791,rise+2.27,.264,.117,1.925,.137,plate)
    }else if(index===1)panel(b,'ponsonby',2.68,rise+1.867,.419,3.939,1.98)
  })
  const low=next.clone(),high=low.clone()
  low.y=bottom
  high.y=top+.879
  beam(b,low,high,.361,.794,0x707573)
}

// Heavy posts, channel, two lighter rails, aluminium infill and the
// unpainted vertical bars are different parts of the surveyed section.
export function parapets(b,p,beam,s,t,o,fine=false){
  const a=verge(s,o),c=verge(t,o)
  const site=(f,h=0,offset=0)=>p(s+(t-s)*f,a+(c-a)*f+o*offset,h)
  const band=(h,w,d,col,id='paint',off=0)=>beam(b,site(0,h,off),site(1,h,off),w,d,col,id)
  if(!fine){
    band(.114,.231,.411,0xaaa9a1,'pierFace')
    band(.232,.084,.289,0x858782)
    band(.579,.064,.154,0x879289,'paint',-.049)
    band(1.032,.124,.201,0x929a97,'paint',-.03)
    const v=site(0)
    b.box(v.x,v.y+.614,v.z,.164,.886,.131,0x929a98)
    if(northAbutment(s)){
      band(2.523,.066,.074,0x7c837d)
      b.box(v.x,v.y+1.782,v.z,.074,1.541,.069,plate)
      const run=(t-s)/.154
      b.face('bridgeWire',0xffffff,site(0,1.086),site(1,1.086),site(1,2.511),site(0,2.511),
        [0,0,run,0,run,8.19,0,8.19])
    }
    return
  }
  const n=Math.max(1,Math.round((t-s)/.157))
  for(let i=1;i<n;i++){
    // Bars lean slightly towards traffic, clear of the outer rail flange.
    const f=i/n
    const pt=site(f,.611,.026)
    b.box(pt.x,pt.y,pt.z,.034,.751,.033,(i&1)?0x798582:0x757e7d)
  }
  const q=site(0,.297)
  b.box(q.x,q.y,q.z,.238,.117,.231,0x7c817f)
}
export function division(b,p,beam,s,t,sign,fine=false){
  if(!archSection(s)){
    if(!fine)return
    // Flexible yellow hit posts along the red separation strip.
    if(Math.floor(s/3.125)%3===1){
      const q=p(s,sign*7.4,.012)
      b.box(q.x,q.y+.039,q.z,.222,.059,.213,0x88714a)
      b.pipe(q,q.clone().add({x:0,y:.825,z:0}),.042,0xe4ae24,'paint',.035,6)
      for(const h of [.528,.693])b.box(q.x,q.y+h,q.z,.073,.075,.076,0xe1e2ce)
    }
    return
  }
  for(const m of [6.559,8.131]){
    const r=sign*m
    if(!fine){
      const q=p(s,r)
      b.box(q.x,q.y+.513,q.z,.132,1.024,.135,shadow)
      for(const h of [.465,.729,1.019]){
        beam(b,p(s,r,h),p(t,r,h),.104,.107,h===1.019?alloy:0x909b9b)
      }
    }else{
      for(let i=1;i<15;i++){
        const a=p(s+(t-s)*i/15,r,.574)
        b.box(a.x,a.y,a.z,.03,.819,.037,0x727c79)
      }
    }
  }
  if(fine){
    const q=p(s,sign*8.161,.56)
    b.box(q.x,q.y,q.z,.11,.68,.095,0xc29d2e)
  }
}
