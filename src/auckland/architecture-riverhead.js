// Riverhead School. The two courtyards were surveyed at different phases
// of construction. Use the later flight for the two-storey addition.
import {frame} from './architecture-frame.js'
import {playgroundShade} from './architecture-riverhead-shades.js'
import {facade} from './architecture-survey-wall.js'
import {riverheadBlock,riverPoint,riverAxes,west,hall,wing} from './architecture-riverhead-plan.js'

// The sunlit white sheets saturate in the aerial. Keep diffuse colour
// below the trim and give the shaded undersides a separate response.
const chalk=0xc4c4bb,zinc=0xb7bbb9,edge=0xd9dad2,liner=0xb6b6ad
const stone=0x919590,iron=0x515355,mullion=0x4d5755
const pt=([u,v],y)=>[u,y,v]

// Lay a folded roof sheet with a soffit. Its edges follow the fitted
// plane, including on hipped returns and on the open pedestrian link.
function plate(f,top,colour=zinc,h=.151){
  const low=top.map(([u,y,v])=>[u,y-h,v])
  const band=colour===iron?iron:edge,mode=colour===stone?22:27
  if(top.length===4){
    f.face(colour,...top,mode)
    f.face(liner,low[3],low[2],low[1],low[0])
  }else for(let j=2;j<top.length;j++){
    f.face(colour,top[0],top[j-1],top[j],null,mode)
    f.face(liner,low[j],low[j-1],low[0])
  }
  for(let j=0;j<low.length;j++){
    const k=(j+1)%low.length
    f.face(band,low[j],low[k],top[k],top[j])
  }
}
function roof(f,axes,l,r,a,b,h,colour){
  const p=(u,v)=>pt(axes(u,v),h(v,u))
  plate(f,[p(l,b),p(r,b),p(r,a),p(l,a)],colour)
}

function posts(b,f,points,top,w=.109){
  const end=points.at(-1)
  f.line(pt(points[0],top-.174),pt(end,top-.174),.143,edge,.162)
  for(const p of points){
    const [x,z]=riverPoint(...p),y=f.far?17.44:b.ground(x,z)-.12
    f.line(pt(p,y),pt(p,top-.121),w,edge)
    if(!f.far)b.hit(x,z,w,w)
  }
}

function walls(b,q,base,first,body,material){
  // Classroom bays are inferred. Keep external doors at circulation
  // surfaces, including the gallery, never on the steep downslope.
  return (index,left,right,n=0,doors=[],colour=body,mat=material)=>{
    const points=q.outline
    const [x,z]=riverPoint(...points[index]),[a,c]=riverPoint(...points[(index+1)%points.length])
    const length=Math.hypot(a-x,c-z),top=.012+Math.min(left,right)
    const salt=117*index+(q.id&255)
    const w=facade(b,{x,z,w:length,nx:(z-c)/length,nz:(a-x)/length},{
      base,salt,body:colour,material:mat,kind:7,teaching:true,frame:mullion,trim:edge
    })
    const tall=base>19?16.4:11.41
    w.fill(0,length,tall,base,0,stone,'archBlock',[.61,.61,.985,.985])
    if(!w.far&&base<19&&index>=8&&index<=11){
      for(let m=.17;m<length;m+=3.39)w.fill(m-.018,m+.018,tall,base-.123,.008,iron,'paint')
      w.band(0,length,base-.18,base,.051,-.042,stone,false,b.level===0)
    }
    for(const j of [0,1]){
      const lo=j?first:base,hi=j?top:first
      const head=Math.min(hi-.123,lo+(base>19&&!j&&index>=2&&index<=4?2.078:2.384))
      if(!n)w.fill(0,length,lo,hi)
      for(let i=0;i<n;i++){
        const pitch=length/n,mid=(i+.5)*pitch,l=mid-pitch*.5,r=l+pitch
        const door=doors.includes(i)&&(!j||doors.includes(-1))
        const width=door?Math.min(2.372,pitch*.78):Math.min(pitch*(i%3===1?.697:.798),5.24)
        const sill=door?lo:lo+(j?.72:base>19?.652:.574)
        const L=mid-width*.5,R=mid+width*.5
        w.fill(l,L,lo,hi)
        w.fill(R,r,lo,hi)
        if(w.far){
          w.fill(L,R,lo,sill)
          w.fill(L,R,sill,head,0,0x3c494c)
          w.fill(L,R,head,hi)
        }else w.window(L,R,lo,head,{sill,top:hi,door,room:true,depth:.108,meeting:door?.858:.79,
          seed:salt+i+j*79,lights:door?2:Math.max(2,Math.round(width/1.031))})
      }
    }
    if(left!==right)w.poly(left<right?[[0,top],[length,top],[length,right]]:[[0,top],[length,top],[0,left]])
    if(b.level<2){
      w.band(0,length,first-.197,first-.068,.049,-.014,edge,false,b.level===0)
      for(const l of [0,length-.107])w.fill(l,l+.107,base,top-.094,.014,edge,'paint')
    }
    return w
  }
}

function gable(w,left,high,right,t){
  const n=w.e.w
  w.poly([[0,left],[n,right],[n*t,high]])
}

const westHigh=v=>27.49-(v<.967?.325*(.967-v):.13935*(v-.967))
const office=v=>26.894-.13944*v
function mainSchool(b,f,q){
  for(const [l,r] of [[-65.9,-34],[-34,-12.1]]){
    roof(f,west,l,r,-4.55,.967,westHigh)
    roof(f,west,l,r,.967,10.12,westHigh)
    const line=(v,y,w,col)=>f.line(pt(west(l,v),y),pt(west(r,v),y),w,col)
    line(.967,27.47,.162,0xaaaead)
    if(!f.far){
      line(-4.591,westHigh(-4.55)-.11,.158,0x989d9c)
      line(10.151,westHigh(10.12)-.11,.158,0x989d9c)
    }
  }
  // Small upstands common to both flights. The returns locate them,
  // but do not identify equipment types.
  for(const [u,v,rise,w] of [
    [-59,1.7,.29,.346],[-57,-.44,.214,.575],[-46.27,.67,.387,.352],
    [-41.31,5.02,.631,.662],[-36.36,3.19,.399,.263],[-32.86,1.3,.35,.312],
    [-23.54,1.37,.404,.371],[-21.24,1.44,.3,.328],[-16.42,.39,.339,.392]
  ]){
    const [,z]=west(u,v),h=westHigh(v)
    f.box(u,h-.101,z,w,rise+.101,w,0x818784,0xa1a69f)
    if(!f.coarse)f.box(u,h+rise-.05,z,w+.103,.061,w+.096,0x848984,0xbfc2bb)
  }
  roof(f,west,-79.25,-65.9,-7.14,7.12,office,iron)
  const verge=v=>westHigh(v)-.123,tip=v=>office(v)-.123
  const wall=walls(b,q,19.38,22.587,0xbec1b8,'batten')
  wall(0,verge(-3.47),verge(-3.47),5,[1,4])
  wall(1,verge(-3.47),verge(-2.65))
  wall(2,verge(-2.65),verge(-2.65),7,[1,4])
  wall(3,tip(-2.65),tip(-7.05),1,[],iron)
  wall(4,tip(-7.05),tip(-7.05),4,[1],iron)
  wall(5,tip(-7.05),tip(6.42),3,[],iron)
  wall(6,tip(6.42),tip(6.42),2,[],iron)
  wall(7,verge(6.42),verge(9.55))
  wall(8,verge(9.55),verge(9.55),6)
  wall(9,verge(9.55),verge(9.36),4)
  const end=wall(10,verge(9.36),verge(-3.47),3,[1])
  gable(end,verge(9.36),verge(.967),verge(-3.47),(9.36-.967)/12.83)
  // Seal the exposed party-wall steps where the graphite wing meets the gable.
  for(const [l,r] of [[-4.55,.967],[.967,7.12]]){
    const p=(h,v)=>pt(west(-65.9,v),h(v))
    f.face(chalk,p(office,l),p(office,r),p(westHigh,r),p(westHigh,l))
  }
  const lower=v=>21.27-.053*v,upper=v=>21.606-.043*v
  roof(f,west,-80,-65.9,-10.88,-7.05,lower)
  roof(f,west,-65.9,-35,-9.06,-2.65,upper)
  posts(b,f,[-79.38,-74.98,-70.58,-66.18].map(u=>west(u,-10.68)),lower(-10.68))
  posts(b,f,[-65.51,-59.48,-53.45,-47.42,-41.39,-35.36].map(u=>west(u,-8.83)),upper(-8.83))
  if(f.coarse)return
  for(const u of [-65.61,-34.27,-13.1]){
    const p=(v,h)=>pt(west(u,v),h)
    f.line(p(9.674,17.98),p(9.674,25.48),.109,edge)
    f.line(p(9.674,25.48),p(10.13,26.14),.109,edge)
  }
}

// Four observed planes intersect at the hip above the original return.
// Clip each face at the other three to keep the unequal eaves coincident.
function hip(f){
  const planes=[(u,v)=>24.85+.189*u,(u,v)=>29.83-.185*u,
    (u,v)=>29.87+.193*v,(u,v)=>24.94-.1889*v]
  for(const plane of planes){
    let points=[[6.37,-6.76],[20.12,-6.76],[20.12,-19.46],[6.37,-19.46]]
    for(const other of planes)if(other!==plane){
      const d=p=>plane(...p)-other(...p)
      points=points.flatMap((p,j)=>{
        const q=points[(j+1)%points.length],a=d(p),b=d(q)
        const poly=a<=0?[p]:[]
        if(a*b<0)poly.push(p.map((x,k)=>x+(q[k]-x)*a/(a-b)))
        return poly
      })
    }
    plate(f,points.map(p=>pt(hall(...p),plane(...p))))
  }
}
function oldSchool(b,f,q){
  const left=(v,u)=>22.77+.2176*u,right=(v,u)=>28.744-.2164*u
  const north=v=>28.505+.2205*v,south=v=>23.209-.2068*v
  const porch=v=>29.5+.222*v
  roof(f,hall,8.02,13.765,-39.9,-19.46,left)
  roof(f,hall,13.765,20.02,-39.9,-19.46,right)
  roof(f,hall,-2.4,6.37,-17.93,-12.394,north)
  roof(f,hall,-2.4,6.37,-12.394,-6.76,south)
  roof(f,hall,-5.94,-2.4,-17.93,-15.74,north)
  roof(f,hall,-5.94,-2.4,-15.74,-12.394,porch)
  hip(f)
  const wall=walls(b,q,18.847,21.855,0xc3beac,'siding')
  const g=wall(0,24.44,25.019,2)
  gable(g,24.44,25.66,25.019,.6613)
  wall(1,25.019,25.019,7,[1,4,-1])
  wall(2,24.90,24.90,6,[1,4,-1])
  wall(3,25.887,26.628,1)
  wall(4,26.628,26.628)
  wall(5,25.635,24.52,1)
  wall(13,26.098,26.093,1)
  wall(14,24.44,24.44,6)
  // Close risers of the two dissimilar roof forms.
  const step=(a,c,h,p,k=24.912)=>{
    const span=(x,y)=>pt(hall(x,y),k)
    f.face(chalk,span(...a),span(...c),pt(hall(...c),p),pt(hall(...a),h))
  }
  step([-5.79,-15.74],[-2.4,-15.74],25.887,25.887)
  step([-2.4,-15.74],[-2.4,-12.394],25.887,26.628)
  step([8.02,-19.46],[19.34,-19.46],26.11,26.11,24.397)
  step([10.91,-19.46],[10.91,-15.74],26.11,26.706,25.031)
  step([6.37,-19.46],[8.02,-19.46],26.05,26.11)
  step([6.37,-19.46],[6.37,-6.76],26.05,26.05,24.40)
  step([19.34,-6.76],[19.34,-19.46],26.09,26.09,24.452)
  step([6.37,-15.74],[10.91,-15.74],26.05,26.706)
}


function addition(b,f,q){
  const north=v=>25.633+.2115*v,south=v=>28.457-.159*v
  const saddle=(v,u)=>26.289+.00436*u-.1562*v
  const front=(v,u)=>26.524-.004*u+.2227*v
  const wall=walls(b,q,18.905,22.336,0xb1b9b6,'batten')
  const l=-7.84,r=19.76,high=7.622,t=12.77,start=2.58
  const metal=0xadb3b3
  roof(f,wing,l,r,start,high,north,metal)
  roof(f,wing,l,-3.48,high,t,south,metal)
  roof(f,wing,-3.48,8.78,high,t,north,metal)
  roof(f,wing,8.78,r,high,t,south,metal)
  roof(f,wing,l,r,t,18.53,south,metal)
  for(const [a,c,v] of [[l,-3.48,high],[-3.48,8.78,t],[8.78,r,high]]){
    f.line(pt(wing(a,v),north(v)-.036),pt(wing(c,v),north(v)-.036),.16,0x969c9c)
  }
  for(const u of [-3.48,8.78]){
    const p=(v,y)=>pt(wing(u,v),y)
    f.face(chalk,p(high,north(high)-.129),p(t,south(t)-.122),p(t,north(t)-.126))
  }
  const step=(a,c,x,y,h=25.42)=>f.face(chalk,pt(a,h),pt(c,h),pt(c,y),pt(a,x))
  step(wing(-3.48,t),wing(8.78,t),north(t)-.118,north(t)-.118,south(t)-.126)
  // Later flight. Separate the opposed pitched link from the longer
  // clerestory behind it. The earlier survey still has scaffolding here.
  const join=(u,v)=>pt(wing(u,v),saddle(v,u)),raised=(u,v)=>pt(wing(u,v),front(v,u))
  const lip=u=>pt(hall(u,-6.76),saddle(-6.76-.027*u,u))
  plate(f,[join(-2.4,-.67),join(14.82,-.29),lip(14.82),lip(-2.4)])
  plate(f,[raised(-2.4,3.74),raised(8.68,3.74),raised(8.68,-.428),raised(-2.4,-.67)])
  roof(f,wing,8.68,14.82,-.43,2.86,()=>25.662)
  roof(f,wing,-7.71,-2.4,1.82,2.86,()=>25.51)
  step(wing(-2.4,3.74),wing(8.68,3.74),front(3.74,-2.4),front(3.74,8.68))
  step(wing(8.68,3.74),wing(8.68,-.428),front(3.74,8.68),front(-.428,8.68))
  step(wing(8.68,-.428),wing(14.82,-.29),saddle(-.428,8.68),saddle(-.29,14.82))
  step(hall(-2.4,-6.76),hall(14.82,-6.76),lip(-2.4)[1],lip(14.82)[1],24.36)
  step(wing(14.82,2.86),wing(8.68,2.86),north(2.86),north(2.86))
  const left=wall(6,26.232,26.232,3,[1])
  const right=wall(12,25.536,25.536,2)
  // Follow both changes of pitch above the straight transom.
  const a=left.e.w*.634,d=right.e.w*.311
  const y=front(-.67,-2.4)-.12
  left.poly([[0,26.244],[a,26.244],[a,y],[0,lip(-2.4)[1]-.12]])
  left.poly([[a,26.244],[left.e.w,26.244],[left.e.w,front(2.86,-2.4)-.12],[a,y]])
  right.poly([[d,25.548],[right.e.w,25.548],[right.e.w,lip(14.82)[1]-.12],[d,saddle(-.29,14.82)-.12]])
  wall(7,north(2.86)-.12,north(2.86)-.12,1)
  const end=wall(8,north(2.86)-.12,south(18.12)-.12,4,[0])
  gable(end,north(2.86)-.12,north(high)-.12,south(18.12)-.12,(high-2.86)/15.26)
  wall(9,south(18.12)-.12,south(18.12)-.12,6)
  const back=wall(10,south(18.12)-.12,north(2.86)-.12,3)
  gable(back,south(18.12)-.12,north(high)-.12,north(2.86)-.12,(18.12-high)/15.26)
  wall(11,north(2.86)-.12,north(2.86)-.12,1)
  // Independent low link, open from the hardstand through to the bank.
  const link=(u,v)=>[u,22.392-.01693*u+.00439*v,v]
  plate(f,[link(-13,8.91),link(-7.66,8.91),link(-7.66,3.32),link(-13,3.32)])
  posts(b,f,[[-12.7,8.68],[-8.31,8.68]],22.558)
}

function gallery(b,f){
  const deck=21.855
  const slab=(l,r,t,d)=>plate(f,[hall(l,d),hall(r,d),hall(r,t),hall(l,t)].map(p=>pt(p,deck)),stone,.244)
  slab(8.33,10.92,-39.32,-15.74)
  slab(-5.79,8.33,-17.86,-15.74)
  plate(f,[[6.32,-17.86],[8.33,-17.86],[8.33,-19.72]].map(p=>pt(hall(...p),deck)),stone,.244)
  posts(b,f,[-39.24,-35.17,-31.1,-27.03,-22.96,-19.44].map(v=>hall(8.49,v)),24.55,.096)
  posts(b,f,[-5.68,-2.68,.32,3.32,6.32].map(u=>hall(u,-17.73)),24.57,.096)
  const rail=(a,c,x,y)=>{
    const n=Math.ceil(Math.hypot(a[0]-c[0],a[1]-c[1])*7.88)
    f.line(pt(a,x+1.052),pt(c,y+1.052),.052,edge)
    if(f.far)return
    f.line(pt(a,x+.113),pt(c,y+.113),.042,edge)
    const step=b.level===0?1:b.level===1?2:8
    for(let j=0;j<=n;j+=step){
      const p=a.map((u,k)=>u+(c[k]-u)*j/n),h=x+(y-x)*j/n
      const wide=j%8===0
      const norm=[c[1]-a[1],0,a[0]-c[0]]
      const a0=pt(p,h+(wide?-.091:.099)),a1=pt(p,h+1.045)
      f.strip(a0,a1,wide?.051:.024,edge,norm)
      f.strip(a0,a1,wide?.051:.024,edge,norm.map(v=>-v))
    }
  }
  rail(hall(8.43,-39.31),hall(8.43,-19.47),deck,deck)
  rail(hall(8.43,-39.31),hall(10.9,-39.31),deck,deck)
  rail(hall(-5.67,-17.73),hall(6.54,-17.73),deck,deck)
  rail(hall(-5.67,-15.74),hall(-5.67,-17.73),deck,deck)
  // Surveyed diagonal switchback. The first flight climbs away
  // from the building, the second returns to the upper gallery.
  const p=(u,v)=>hall(5.5+.675*u+.737*v,-22.46+.737*u-.675*v)
  const landing=(l,r,h)=>plate(f,[p(l,-2.36),p(r,-2.36),p(r,.12),p(l,.12)].map(a=>pt(a,h)),stone)
  landing(-.07,1.22,20.365)
  rail(p(-.07,-2.36),p(-.07,.12),20.365,20.365)
  rail(p(-.07,.12),p(1.22,.12),20.365,20.365)
  rail(p(-.07,-2.36),p(1.22,-2.36),20.365,20.365)
  const rise=(l,r,x,y)=>{
    for(const v of [l,r])rail(p(1.22,v),p(3.96,v),x,y)
    const steps=f.coarse?1:9
    for(let i=1;i<=steps;i++){
      const a=1.22+2.74*(i-1)/steps,c=1.22+2.74*i/steps
      const lo=x+(y-x)*(i-1)/steps,hi=x+(y-x)*i/steps
      const u=pt(p(a,l),lo),v=pt(p(a,r),lo)
      if(f.coarse)f.face(stone,u,pt(p(c,l),hi),pt(p(c,r),hi),v)
      else{
        const t=Math.max(lo,hi),s=y>x?a:c
        f.face(stone,pt(p(a,l),t),pt(p(a,r),t),pt(p(c,r),t),pt(p(c,l),t))
        f.face(chalk,pt(p(s,l),lo),pt(p(s,r),lo),pt(p(s,r),hi),pt(p(s,l),hi))
      }
    }
    f.face(iron,pt(p(1.22,l),x-.164),pt(p(3.96,l),y-.164),pt(p(3.96,r),y-.164),pt(p(1.22,r),x-.164))
    for(const v of [l,r]){
      f.face(chalk,pt(p(1.22,v),x-.185),pt(p(3.96,v),y-.185),pt(p(3.96,v),y+.093),pt(p(1.22,v),x+.093))
    }
  }
  rise(-2.36,-1.12,20.365,18.756)
  rise(-1.12,.12,20.365,deck)
  for(const v of [-2.26,.02])f.line(pt(p(.08,v),18.49),pt(p(.08,v),20.29),.123,edge)
  if(!f.far){
    const [x,z]=riverPoint(...p(1.945,-1.12))
    const [a,c]=riverPoint(...p(3.96,-1.12))
    b.hit(x,z,4.03,2.48,Math.atan2(z-c,a-x))
  }
}

export function riverheadClassrooms(b,r){
  if(r[6]===11)return playgroundShade(b,r)
  const q=riverheadBlock(r)
  if(!q)return false
  const f=frame(b,riverAxes,0)
  if(q.id===3773507)mainSchool(b,f,q)
  else{
    oldSchool(b,f,q)
    addition(b,f,q)
    gallery(b,f)
  }
  return true
}
