// The measured play frame at Riverhead School. Heights in NZVD2016.
// Keep this separate from the building and its packed canopy. The
// two suspended runs on the east side have room to walk underneath.
import {riverAxes,riverPoint,riverShade} from './architecture-riverhead-plan.js'
import {V} from '../mesh.js'

const [cx,cz]=riverPoint(.16,-30.61)
const wood=0xaf895f,board=0xc09a6a,trim=0x956c41,ivory=0xdbd1bb,
  rail=0x23563c,rope=0x4680a2,tread=0x433e36,slide=0x286848
const [x,z,angle]=riverAxes

// A curved channel with a rolled lip. The two sides of the moulding
// have matching vertices so the end caps follow the dip in the surface.
// Local V runs downhill to the north.
function chute(b){
  const profile=[[-31.61,20.06],[-31.91,20.015],[-32.21,19.929],
    [-32.54,19.681],[-32.79,19.523],[-33.13,19.254],[-33.41,19.089],[-33.68,19.04]]
  const section=[[-.38,.116,.056],[-.34,.165,-.009],[-.302,.182,-.034],
    [-.261,.122,-.047],[-.217,.053,-.058],[-.142,.022,-.065],[0,0,-.069]]
  const fine=!b.level
  const half=fine?section:[0,2,4,6].map(j=>section[j])
  const full=half.concat(half.slice(0,-1).reverse().map(([u,h,y])=>[-u,h,y]))
  const edge=full.map(([u,h])=>[u,h]).concat(full.reverse().map(([u,,y])=>[u,y]))
  const run=b.level<2?profile:[0,2,5,7].map(j=>profile[j])
  const n=edge.length,at=(i,j)=>{
    const [u,h]=edge[(j+n)%n],[v,y]=run[Math.max(0,Math.min(run.length-1,i))]
    return V(.21+u+.039*(v+31.61),h+y,v)
  }
  const normal=(i,j)=>at(i+1,j).sub(at(i-1,j)).cross(at(i,j+1).sub(at(i,j-1))).normalize().negate()
  for(let i=1;i<run.length;i++)for(let j=0;j<n;j++){
    const k=j+1
    b.face('paint',slide,at(i-1,j),at(i-1,k),at(i,k),at(i,j),null,null,
      [normal(i-1,j),normal(i-1,k),normal(i,k),normal(i,j)])
  }
  // Bridge the open moulding at both ends.
  const end=run.length-1
  for(let j=0;j<n/2-1;j++){
    const k=n-1-j
    b.face('paint',slide,at(0,k),at(0,k-1),at(0,j+1),at(0,j))
    b.face('paint',slide,at(end,j),at(end,j+1),at(end,k-1),at(end,k))
  }
  const g=b.ground(...riverPoint(.14,-33.48))-.027
  b.box(.14,(g+19.02)/2,-33.48,.39,19.02-g,.126,rail)
  b.hit(.166,-32.65,.744,2.1,.039)
}

function apparatus(b){
  const fine=b.level===0,coarse=b.level===2
  const tube=(a,c,r,tone)=>b.pipe(a,c,r,tone,'paint',r,fine&&r>.013?5:3,false)
  function post(u,v,h){
    const low=b.ground(...riverPoint(u,v))-.05,r=.073
    if(coarse)b.box(u,(h+low)/2,v,2*r,h-low,2*r,wood)
    else{
      const timber=[wood,0xb78e62,0x98734a,0xb9996b][Math.floor(u*69+v*23)&3]
      b.pipe([u,low,v],[u,h,v],r,timber,'paint',r,fine?8:5)
    }
    b.hit(u,v,.146,.146)
  }
  function panel(u,v,p,q,y,h,tone){
    const w=Math.hypot(p-u,q-v)
    b.at((u+p)/2,y,(v+q)/2,Math.atan2(v-q,p-u),()=>b.box(0,0,0,w,h,.057,tone))
  }
  // Each landing is a hexagonal platform with upright pine poles.
  // There is a half-metre rise between the two.
  function deck(v,y,top){
    const ring=[[-.974,0],[-.41,-.98],[.72,-.98],[1.284,0],[.72,.98],[-.41,.98]]
    for(const [i,[u,r]] of ring.entries()){
      const [p,q]=ring[(i+1)%6]
      post(u,v+r,top+(i%2?.033:-.018))
      panel(u,v+r,p,v+q,y-.095,.179,wood)
      b.face('paint',board,[.155,y,v],[p,y,v+q],[u,y,v+r])
      b.face('paint',trim,[.155,y-.146,v],[u,y-.146,v+r],[p,y-.146,v+q])
      if(i===5||(i===4||i===3)&&y>20.3){
        tube([u,top-.216,v+r],[p,top-.216,v+q],.029,ivory)
        if(!coarse)tube([u,y+.43,v+r],[p,y+.43,v+q],.022,ivory)
      }
    }
    if(fine)for(let j=-5;j<=5;j++){
      const d=j*.173,w=1.119-Math.abs(d)*.574
      b.face('paint',trim,[.155-w,y+.002,v+d],[.155-w,y+.002,v+d+.006],
        [.155+w,y+.002,v+d+.006],[.155+w,y+.002,v+d])
    }
    b.hit(.155,v,1.405,2.01)
    b.hit(.155,v,2.24,1.122)
  }
  function bridge(a,c,width){
    const [u,v]=a,[p,q]=c
    b.hit((u+p)/2,(v+q)/2,Math.hypot(p-u,q-v),width,Math.atan2(v-q,p-u))
  }
  deck(-30.61,20.046,21.17)
  deck(-26.407,20.557,22.09)
  chute(b)
  // White ladder alongside the slide and the rising connection
  // between the two decks.
  for(const t of [.22,.78]){
    const u=-.974+.564*t,v=-30.61-.98*t
    tube([u,18.91,v],[u,20.59,v],.023,ivory)
  }
  for(let j=0;j<6;j++){
    if(coarse&&j%2)continue
    const h=18.91+j*.334
    tube([-.85,h,-30.826],[-.534,h,-31.374],.021,ivory)
  }
  for(const u of [-.41,.72]){
    tube([u,20.86,-29.63],[u,21.376,-27.387],.026,rail)
    tube([u,20.015,-29.63],[u,20.499,-27.387],.022,rail)
  }
  for(let i=1;i<8;i++){
    if(coarse&&i%2)continue
    const t=i/8,y=20.015+.484*t,v=-29.63+2.243*t
    tube([-.41,y,v],[.72,y,v],.021,ivory)
  }
  b.hit(.155,-28.51,1.119,2.243)
  // Suspended handles between the two lower stepping platforms.
  for(const u of [3.49,4.52]){
    for(const v of [-35.24,-32.81,-31.98,-29.25])post(u,v,v< -32?21.28:21.16)
    tube([u,21.124,-32.81],[u,21.124,-31.98],.031,rail)
    tube([u,20.951,-31.98],[u,20.951,-29.25],.042,ivory)
  }
  for(const [v,h] of [[-35.24,21.073],[-32.81,21.073],[-31.98,20.951],[-29.25,20.951]])
    tube([3.49,h,v],[4.52,h,v],.036,v< -32?rail:ivory)
  tube([4.005,21.097,-35.24],[4.005,21.097,-32.81],.074,rail)
  for(const [u,v,h,d] of [[4.005,-32.395,19.244,.963],[3.716,-28.70,19.642,1.061]]){
    b.box(u,h-.059,v,1.04,.118,d,board)
    b.hit(u,v,1.04,d)
  }
  for(const u of [3.223,4.214]){
    post(u,-28.296,20.87)
    tube([u,20.63,-28.3],[u+.298,20.922,-29.25],.025,rail)
  }
  // The lower deck connects diagonally to the east and west.
  for(const h of [19.11,19.989]){
    tube([.72,h+.905,-31.59],[3.49,h,-31.98],.024,rail)
    tube([-.974,h+.898,-30.61],[-2.98,h,-29.45],.025,rail)
  }
  bridge([.72,-31.59],[3.49,-31.98],.15)
  bridge([-.974,-30.61],[-2.98,-29.45],.15)
  for(const v of [-31.88,-29.45,-27.652])post(-2.98,v,v< -30?21.19:21.54)
  for(const h of [18.99,21.027])tube([-.974,h,-30.61],[-2.98,h,-31.88],.023,ivory)
  bridge([-.974,-30.61],[-2.98,-31.88],.17)
  // The elevated ropes form a web against the western side and
  // join the timber frame to the taller deck.
  for(const [u,v,w] of [[-.974,-26.407,-27.652],[-.41,-27.387,-29.45]]){
    tube([u,21.388,v],[-2.98,21.385,w],.033,ivory)
    tube([u,20.437,v],[-2.98,20.437,w],.019,rope)
  }
  bridge([-.691,-26.897],[-2.98,-28.55],1.154)
  tube([-2.98,21.361,-29.45],[-2.98,21.361,-27.652],.043,rail)
  bridge([-2.98,-29.45],[-2.98,-27.652],.134)
  if(coarse)return
  for(let i=1;i<7;i++){
    const y=18.703+i*.348
    tube([-2.98,y,-29.45],[-2.98,y,-27.652],.014,rope)
  }
  for(const v of [-28.87,-28.24])
    tube([-2.98,19.051,v],[-2.98,21.361,v],.013,rope)
  // Low rope web. Work in the diagonal plane between the posts.
  const web=(angle,r)=>{
    const i=r*Math.cos(angle),t=20.16+r*Math.sin(angle)
    return [-1.977+i*.866,t,-30.03-i*.5]
  }
  for(let j=0;j<10;j++){
    const a=j*Math.PI/5,c=(j+1)*Math.PI/5
    tube(web(a,.39),web(a,1.137),.011,rope)
    for(const r of [.39,.737,1.137])tube(web(a,r),web(c,r),.011,r===.39?ivory:rope)
  }
  for(let j=1;j<6;j++){
    const t=j/6,v=-30.61-t*1.27,u=-.974-t*2.006
    tube([u,19.07,v],[u,21.027,v],.013,rope)
    b.pipe([u,19.048,v],[u,19.106,v],.142,tread,'paint',.142,fine?7:4)
    const z=-31.98+2.73*t
    tube([3.49,20.951,z],[4.52,20.951,z],.024,ivory)
    const U=j%2?3.818:4.168
    tube([U,20.951,z],[U,20.746,z],.015,ivory)
    if(fine){
      const a=[U,20.746,z],c=[U+.081,20.623,z],d=[U-.081,20.623,z]
      tube(a,c,.012,ivory);tube(c,d,.012,ivory);tube(d,a,.012,ivory)
    }
  }
}
export function riverheadPlay(b){
  if(!b.covers(cx,cz))return
  const sheet=b.region.at(cx,cz)
  if(!sheet?.b?.some(r=>r[0]===3657156&&riverShade(r)))return
  b.at(x,0,z,-angle,()=>apparatus(b))
}
