// 38 Symonds Street. The rail boxes, twin angled stems and short runs
// of leaves between the brickwork and coping can be seen in the 2025
// Wikimedia frontage by Bjankuloski06. The silhouettes are from that
// winter view. Species, twig paths and the low border planting are inferred.
import {clamp,jitterSeed} from './world.js'
import {pemPoint,pemPlanters,yaw} from './architecture-pembridge-plan.js'
import {pot} from './vegetation-entry-boxes.js'

// Radii in millimetres. Keep the woody framework in the same blocks as
// the beds. The narrow forks are visible through the wrought ironwork.
function stem(b,right,y){
  const rnd=jitterSeed(right?39071:139)
  const axis=(points,col=0x927558)=>{
    for(let i=1;i<points.length;i++){
      const a=points[i-1],p=points[i]
      b.pipe(a,p,a[3]*.001,col,a[3]>14?'bark':'paint',p[3]*.001,a[3]>11?6:3,false)
    }
  }
  const u=right?6.248:11.067,d=right?1:-1
  const h=right?1:.443
  const at=([x,t,v,r])=>[u+d*x,y+h*t,-2.578+v,r*h]
  const main=[[0,-.062,0,42],[.112,.393,.084,34],[.213,.731,.116,31],[.462,1.103,.101,24],
    [.565,1.599,.055,18],[.571,2.054,.092,15],[.624,2.592,.069,11],[.676,3.242,.035,8],[.96,4.174,.11,3]].map(at)
  axis(main)
  // Shoots fork from the main leader and droop at their outer tips.
  // The angle of the shorter tree on the opposite side is reversed.
  const bounds=right?[5.213,7.536]:[9.908,11.853]
  const crown=(x,t,v,w)=>[clamp(x,...bounds),t,clamp(v,-2.966,-1.751),w]
  for(const [start,x,t,v,w] of [[0,.002,.826,-.143,26],[1,.052,1.009,.253,14],
    [2,.755,1.318,-.18,15],[3,.176,1.977,.081,14],
    [3,.918,1.54,-.152,11],[4,.259,2.153,.26,12],[4,.66,2.247,.35,8],[5,1.227,2.45,.27,8],
    [6,.163,3.744,-.25,10],[6,1.117,3.635,.525,9],[7,1.156,4.122,-.166,6]]){
    const p=main[start],tip=crown(...at([x,t,v,3.11]))
    const elbow=crown(p[0]*.48+tip[0]*.52+rnd(-.114,.114),p[1]*.61+tip[1]*.39,
      (p[2]+tip[2])*.5+rnd(-.129,.171),w*h*.709)
    axis([[p[0],p[1],p[2],w*h],elbow,tip])
    if(b.level)continue
    const fan=start>5?12:5
    for(let j=0;j<fan;j++){
      const k=rnd(.073,.993),a=j*2.399+rnd(-.423,.318),r=rnd(.129,start>5?.713:.415)*(right?1:.627)
      const z=Math.sin(a)*r,x=Math.cos(a)*r
      const point=crown(elbow[0]+k*(tip[0]-elbow[0]),elbow[1]+k*(tip[1]-elbow[1]),
        elbow[2]+k*(tip[2]-elbow[2]),rnd(3.5,6.2))
      const reach=r*rnd(.229,.991)
      const node=crown(point[0]+x*.536,point[1]+reach,point[2]+z*.531,3.31)
      const end=crown(point[0]+x,point[1]+reach*.761,point[2]+z,1.92)
      axis([point,node,end],0x594237)
      for(const base of [node,end]){
        const bend=crown(base[0]+rnd(-.096,.096),base[1]+rnd(-.106,.167),base[2]+rnd(-.162,.162),2.16)
        const last=crown(bend[0]+rnd(-.113,.113),bend[1]+rnd(-.32,-.106),bend[2]+rnd(-.08,.08),1.13)
        axis([base,bend,last],0x654636)
      }
    }
  }
}

// Opposed leaf pairs, gently folded along the midrib. The first pair
// emerges from the joint and each subsequent shoot spans one internode.
function vine(b,u,y,v,span,drop,rnd){
  const n=Math.ceil(Math.hypot(span,drop)*23)
  let p=[u,y,v]
  for(let i=1;i<=n;i++){
    const f=i/n
    const q=[u+span*f+rnd(-.018,.018),y+.021*Math.sin(f*Math.PI)-f*drop,
      v-.037-.094*Math.sin(f*2.544)+rnd(-.019,.019)]
    b.pipe(p,q,.0043,0x526329,'paint',.003,3,false)
    for(const side of [-1,1]){
      const a=rnd(-.964,.823)+Math.atan2(span,drop)
      const r=rnd(.043,.084)*(1-.166*f)
      const point=(x,h,d)=>[q[0]+r*(side*x*Math.cos(a)-h*Math.sin(a)),q[1]+r*(h*Math.cos(a)+side*x*Math.sin(a)),q[2]-d*r]
      const tip=point(1,-.327,.781),mid=point(.492,-.072,.347)
      const c=[0x69802f,0x445823,0x396125,0x586b2a][Math.floor(rnd(0,4))]
      for(const t of [-1,1]){
        const base=point(.245,.32*t,.241),edge=point(.645,.308*t-.128,.656)
        b.face('far',c,q,base,edge,mid,null,[.573,.78,.943,.794])
        b.face('far',c,mid,edge,tip,null,null,[.798,.924,1.097])
      }
    }
    p=q
  }
}

const centre=pemPoint(8.74,-2.42)
export function pembridgeBoxes(b){
  const [x,z]=centre
  if(b.level===2||Math.abs(b.cx-x)>b.size*.5+4.55||Math.abs(b.cz-z)>b.size*.5+4.55)return
  const [x0,z0]=pemPoint(0,0)
  for(const [l,r,start,end,y] of pemPlanters){
    const right=l<8
    const v=(start+end)*.5
    const box=right?[
      [.105,-.048,'sedge',.3,.237],[.249,.084,'hebe',.597,.273],[.483,-.066,'alyssum',.217,.379],
      [.614,.075,'astelia',.403,.281],[.805,-.082,'griselinia',.532,.312],
    ]:[
      [.111,-.073,'salvia',.433,.294],[.245,.098,'hebe',.548,.318],[.496,-.083,'sedge',.263,.254],
      [.754,-.019,'hebe',.827,.379],[.867,.003,'alyssum',.422,.265],
    ]
    for(const [t,d,form,h,radius] of box)
      pot(b,pemPoint(l+(r-l)*t,v+d),y,form,h,radius,t<.34?[1.069,.948,.815]:[.863,.93,.961],yaw,.21)
    if(!b.covers(...pemPoint((l+r)*.5,v)))continue
    b.at(x0,0,z0,yaw,()=>{
      stem(b,right,y)
      if(b.level)return
      const rnd=jitterSeed(right?112:9132)
      const shoots=right?[[4.766,.146,.131],[5.351,-.176,.266],[6.077,.183,.187],
        [6.222,.266,.127],[6.222,-.153,.287],[6.775,.142,.153]]:[
        [10.36,-.2,.207],[10.22,.157,.163],[11.327,-.176,.339],[11.2,.267,.267],
        [11.46,-.176,.188],[11.978,.157,.123],[12.071,.28,.282]]
      for(const [a,w,d] of shoots)vine(b,a,54.43,-1.282,w,d,rnd)
      for(const t of [.182,.629,.895]){
        const a=l+(r-l)*t
        for(const s of [-1,1])vine(b,a,y+.019,start+.102,s*rnd(.114,.278),rnd(-.211,.145),rnd)
      }
      if(!right)vine(b,11.01,52.079,-1.328,.114,.165,rnd)
    })
  }
}
