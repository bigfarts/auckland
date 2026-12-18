import {walks,edges,campusCut} from './university-paths.js'
import {remainingRims} from './university-banks.js'
import {groundAt} from './streetscape-height.js'
import {underpassShelter} from './university-shelter.js'
import {edgerGuard} from './university-edger-rail.js'
import {stationStrip} from './night-lamps-strips.js'

const riser=0x837e73,steel=0x969b9b,concrete=0xafa99a
const lip=0xe6cb72
const height=(p,y)=>[p[0],y,p[2]]
const up=(p,d)=>height(p,p[1]+d)
const bar=(b,p,q,w,d,t,m='paint')=>b.line(...p,...q,w,d,t,m)
function flight(b,m){
  const {point:p,w,l,n}=m
  const d=l/n,dy=(m.height(l)-m.height(0))/n
  const face=(u,h,end)=>{
    const a=p(u,-w,h),c=p(u,w,h)
    b.face('kerb',m.tint??riser,a,c,up(c,end-h),up(a,end-h),null,[.57,.57,.92,.92])
  }
  for(let i=0;i<n;i++){
    const a=d*i,c=a+d,k=dy*.5
    const q=p(a,w,k),r=p(c,w,-k),s=p(c,-w,-k),t=p(a,-w,k)
    b.face('path',m.tint??0xcac6ba,q,r,s,t,null,dy>0?[1,.68,.68,1]:[.68,1,1,.68])
    face(a,i? -k:0,k)
    if(i===n-1)face(c,-k,0)
    const u=dy>0?a+.045:c-.045
    const y=m.height((a+c)*.5)+.003
    bar(b,height(p(u,-w+.051),y),height(p(u,w-.051),y),.01,.057,i===0||i===n-1?lip:0x5d5b55,'stripe')
  }
  if(m.railLights&&b.level<2)railLights(b,m)
}
// Keep the fittings on the inner faces of the intermediate posts.
// The light field must follow the stair, not the terrain under it.
function railLights(b,m){
  const posts=Math.ceil(m.l/1.442)
  b.canopyLights??=[]
  for(const side of [-1,1])for(const i of [1,posts-1]){
    const [x,y,z]=m.point(m.l*i/posts,side*m.w,.844)
    const yaw=Math.atan2(side*m.s,-side*m.c)
    b.at(x,y,z,yaw,()=>{
      b.box(0,0,.034,.125,.098,.056,0x5e6666,'metal')
      b.box(0,-.005,.064,.093,.049,.009,0xffdeb1,'archLantern')
      b.box(0,.041,.071,.122,.013,.026,0x888d8b,'metal')
      const p=b.worldPoint(0,-.006,.09)
      b.canopyLights.push([p.x,p.z,p.y,.838,yaw,1.485,8])
    })
  }
}
function slab(b,m){
  const {point:p,w,l,depth=.212}=m
  const a=p(0,w),c=p(l,w),d=p(l,-w),e=p(0,-w)
  if(m.n)flight(b,m)
  else{
    const tile=m.tile||.92
    const u=(m.under?0:m.x%8)/tile,v=(m.under?0:m.z%8)/tile
    const L=l/tile,W=w/tile
    const mat=m.mat??(m.under?'stationStone':'path')
    b.face(mat,m.tint??(m.under?0x6e736f:0xcac6bb),a,c,d,e,[u,v+W,u+L,v+W,u+L,v-W,u,v-W],
      [.93,.93,.91,.91])
    if(m.warning){
      const z=Math.floor((w-.135)/.15)*.15
      const t=m.warning==='start'?.296:l-.9
      b.face('tactile',0xe3b452,p(t,z,.008),p(t+.6,z,.008),p(t+.6,-z,.008),p(t,-z,.008),
        [0,.3,0,.9,z*2,.9,z*2,.3])
    }
  }
  b.face('pierFace',0x88837a,up(e,-depth),up(d,-depth),up(c,-depth),up(a,-depth))
  for(const [x,z] of [[a,c],[c,d],[d,e],[e,a]]){
    b.face('kerb',0x9e998c,x,z,up(z,-depth),up(x,-depth),null,[1,1,.7,.7])
  }
}
function passageLight(b,m){
  const {point:p,w,l,soffit:h}=m
  b.face('stationInside',0xe0dbd0,p(0,-w,h),p(l,-w,h),p(l,w,h),p(0,w,h))
  const n=Math.max(1,Math.round(l/3.787))
  for(let i=0;i<n;i++){
    const t=l*(i+.5)/n,[x,y,z]=p(t)
    b.at(x,y,z,Math.atan2(-m.s,m.c),()=>{
      b.box(0,h-.046,0,1.344,.089,.22,0x86898a,'stationInside')
      stationStrip(b,0,h-.095,0,1.284,.023,.173,0xf8faf1,y,true)
    })
    if(!b.level)bar(b,p(t,-w,h-.005),p(t,w,h-.005),.019,.018,0x878785,'stationInside')
  }
  for(const side of [-1,1]){
    const z=side*(w-.173)
    bar(b,p(0,z,h-.055),p(l,z,h-.055),.109,.162,0x656c6c,'stationInside')
  }
}
function railing(b,p,q,indoor=false,silver){
  const length=Math.hypot(q[0]-p[0],q[2]-p[2])
  const n=Math.ceil(length/1.442),mat=indoor?'stationInside':'metal'
  b.pipe(up(p,.978),up(q,.978),.029,silver??steel,mat,.029,b.level?6:10)
  bar(b,up(p,.139),up(q,.139),.043,.036,silver??0x596267,mat)
  if(!b.level)bar(b,up(p,.745),up(q,.745),.032,.027,silver??0x5c6769,mat)
  for(let i=0;i<=n;i++){
    const u=i/n
    const x=p[0]+u*(q[0]-p[0]),z=p[2]+u*(q[2]-p[2]),y=p[1]+u*(q[1]-p[1])
    b.box(x,y+.44,z,.046,1.05,.046,silver??0x525b5d,mat)
    if(!b.level)b.box(x,y+.023,z,.123,.054,.123,steel,mat)
  }
}
function interior(b,e){
  const {p,q,m,c,s,l}=e,h=m.soffit??2.716
  b.face('stationInside',0xe3e1d8,p,q,up(q,h),up(p,h),null,[.46,.46,.93,.93])
  const bands=[[.052,.104,0x565d61],[.932,.082,0x28516b],[1.021,.037,0x538a91],[h-.104,.124,0x75766e]]
  for(const [y,w,tint] of bands)bar(b,up(p,y),up(q,y),w,.036,tint,'stationInside')
  if(b.level)return
  const n=Math.ceil(l/1.144)
  for(let i=1;i<n;i++){
    const t=i/n
    b.box(p[0]+i*l*c/n,p[1]+(q[1]-p[1])*t+h*.5,p[2]+i*l*s/n,.014,h,.014,0xabaea8,'stationInside')
  }
}
// A cut may cross the 120 m mesh boundary. Sample the rim on both
// sides of the corner and leave a narrow cap over the masked pixels.
function cheek(b,e){
  const {p,q,l,m}=e,n=Math.max(1,Math.ceil(l/.64))
  let prev
  for(let i=0;i<=n;i++){
    const t=i/n,a=p.map((v,j)=>v+(q[j]-v)*t)
    const y=groundAt(b,a[0],a[2])+.142
    const c=up(a,e.lift||.024),d=height(a,e.lift?Math.max(y,c[1]+.057):y)
    const top=d[1]>c[1]?d:c,base=up(d[1]>c[1]?c:d,e.lift?-.031:-.166)
    if(prev){
      b.face('pierFace',concrete,prev.base,base,top,prev.top,null,[.44,.44,.94,.94])
      if(e.style||e.lift||Math.abs(y-a[1])>.173)
        bar(b,top,prev.top,.102,.217,0xc6c2b6,'kerb')
    }
    prev={base,top}
  }
  if(e.style==='bank'&&!m.under)railing(b,p,q,false,m.rail)
  if(e.style==='parapet'){
    const rim=a=>height(a,groundAt(b,a[0],a[2])+.157)
    const N=Math.ceil(l/5.452)
    const point=i=>rim(p.map((v,j)=>v+(q[j]-v)*i/N))
    for(let i=0;i<N;i++)railing(b,point(i),point(i+1))
  }
}
export function campusPaths(b){
  if(!campusCut(b.cx,b.cz,b.size*.5))return
  underpassShelter(b)
  edgerGuard(b)
  for(const m of walks){
    if(!b.covers(m.centre[0],m.centre[2]))continue
    slab(b,m)
    if(m.soffit)passageLight(b,m)
  }
  for(const e of edges){
    const {p,q,m,style}=e
    if(!b.covers((p[0]+q[0])*.5,(p[2]+q[2])*.5))continue
    if(style==='wall')interior(b,e)
    else if(style==='rail')railing(b,p,q,!!m.soffit)
    else cheek(b,e)
  }
  for(const e of remainingRims()){
    const {p,q}=e
    if(b.covers((p[0]+q[0])*.5,(p[2]+q[2])*.5))cheek(b,e)
  }
}
