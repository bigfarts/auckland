// Headquarters, Viaduct Harbour. See scripts/auckland/market-venue.md.
// The 2017 footprint remains the collision hull. Depth behind its open
// terrace windows is visible through the doors but outside the walk area.
import {facade} from './architecture-survey-wall.js'
import {exactHost,coveredTerrace,terraceBearing,terracePoint} from './market-planters.js'
import {marketTerrace} from './architecture-market-terrace.js'
import {roof} from './roofs.js'

const steel=0x343435,timber=0x936442,brass=0xb49862,shadow=0x282423
const sill=3.44,head=6.52,deck=8.21

// The curved roof light runs back from the terrace, between much
// lower, nearly flat wings. All stations start on the front edge.
function barrel(w){
  const {b,pos,far}=w,steps=w.close?16:8
  const point=i=>{
    const k=2*i/steps-1
    return [9.25+k*3.16,deck+1.01*(1-k*k)]
  }
  if(far)b.mode=19
  const end=-11.47
  for(let i=0;i<steps;i++){
    const [l,a]=point(i),[r,c]=point(i+1)
    b.face('archIron',0x908c84,pos(l,a),pos(r,c),pos(r,c,end),pos(l,a,end),[0,l,0,r,18.65,r,18.65,l])
  }
  if(far)b.mode=18
  for(const d of [0,end]){
    for(let i=0;i<steps;i++){
      const [l,a]=point(i),[r,c]=point(i+1)
      const pts=[[l,deck],[r,deck]]
      if(i+1<steps)pts.push([r,c])
      if(i>0)pts.push([l,a])
      w.poly(d?pts.reverse():pts,0x7a7775,d,'paint')
    }
  }
  if(b.level<2){
    for(let i=0;i<steps;i++){
      const [l,a]=point(i),[r,c]=point(i+1)
      w.bar(l,a,r,c,.012,.045,steel)
    }
    // The compact service cluster on the eastern wing leaves the
    // uninterrupted central arch and the front parapet clear.
    for(const [x,d,y] of [[.85,2.82,9.33],[1.45,4.44,9.16]]){
      w.band(x-.58,x+.58,deck,y,-d+.58,-d-.58,0x737473)
      b.face('paint',0x5d5f5e,pos(x+.58,deck,-d-.58),pos(x-.58,deck,-d-.58),
        pos(x-.58,y,-d-.58),pos(x+.58,y,-d-.58))
      if(w.close)b.face('ventilation',0x5f6061,pos(x-.5,y+.01,-d+.5),pos(x+.5,y+.01,-d+.5),
        pos(x+.5,y+.01,-d-.5),pos(x-.5,y+.01,-d-.5),[0,0,1,0,1,1,0,1])
    }
  }
}

function cornice(w){
  const width=w.e.w
  w.fill(0,width,head,7.09)
  w.fill(0,width,7.09,7.72,0,0x465558,'paint')
  w.fill(0,width,7.72,deck,0,0x605453,'paint')
  if(w.b.level>=2)return
  if(w.close){
    w.band(0,width,7.68,deck+.013,.068,-.018,0x64595a)
    w.band(0,width,7.064,7.111,.047,-.016,steel)
  }
  const n=Math.ceil(width/2.06)
  if(w.close)w.fill(0,width,7.111,7.68,.008,0x86a2a5,'balustrade')
  for(let i=1;i<n;i++){
    const x=i*width/n
    w.fill(x-.018,x+.018,7.105,7.68,.022,steel,'paint')
  }
}

// Overhanging leaves fall from a trough behind the header. Use the
// evergreen quadrant of the existing foliage sheet and keep the middle
// span open above the doors.
function trails(w,l,r){
  w.band(l,r,6.28,6.445,-.25,-.424,steel)
  for(let i=0;i<21;i++){
    const x=l+(r-l)*(i+.5)/21,angle=i*2.4
    const width=.138+.071*Math.cos(angle),tip=5.997+.226*Math.sin(angle*3.8)
    const at=(q,t)=>w.pos(x+q*width+t*.051*Math.cos(angle*1.73),6.346+(tip-6.346)*t,
      -.2+q*.084*Math.sin(angle)+.053*t)
    w.b.face('garden',0xfbf1e4,at(-1,0),at(-1,1),at(1,1),at(1,0),
      [.003,.636,.003,.996,.495,.996,.495,.636],[.73,1,.89,.73])
  }
}

function room(w,l,r){
  // A continuous interior gives oblique views across the mullions.
  // Keep the bar and lighting behind the building line.
  const back=-4.97,depth=-3.33,a=l+2.64,c=r-2.1
  w.fill(l,r,sill,head,back,0x362822,'paint')
  for(const x of [l,r]){
    const side=[[x,sill,0],[x,sill,back],[x,head,back],[x,head,0]]
    w.poly(x===l?side:side.reverse(),0x4a3931,0,'paint')
  }
  w.poly([[l,sill],[r,sill],[r,sill,back],[l,sill,back]],0x776555,0,'paint',[1,1,.47,.47])
  w.poly([[r,head],[l,head],[l,head,back],[r,head,back]],0x443831,0,'paint')
  w.band(a,c,sill,4.47,depth,back,0x583b2b)
  w.band(a-.15,c+.15,4.47,4.54,depth+.166,depth-.85,0xb48b65)
  // Restrained pools of reflected light across the counter and the
  // wall behind it remain readable even under the extended canvas.
  const n=w.close?34:8
  const light=i=>.421+.195*Math.cos(i*.827)+.086*Math.sin(i*1.381)
  for(let i=0;i<n;i++){
    const x=a+i*(c-a)/n,y=a+(i+1)*(c-a)/n
    const u=light(i*34/n),v=light((i+1)*34/n)
    w.fill(x,y-.009,sill+.136,4.405,depth+.003,0x462e1f,'archLantern',[.102,.102,v,u])
    w.fill(x,y-.016,4.61,5.76,back+.015,0x5a3722,'archLantern',[.087,.087,u,v])
  }
  w.fill(a-.15,c+.15,4.47,4.54,depth+.171,0x714724,'archLantern',[.35,.35,.81,.81])
  w.fill(a,c,5.77,5.792,back+.073,0x895331,'archLantern')
  if(!w.close)return
  trails(w,l+3.93,l+6.84)
  trails(w,r-7.09,r-4.49)
  w.bar(a+.1,3.619,c-.1,3.619,depth+.139,.033,brass)
  // A dark screen high to one side. No advertising or programme.
  w.band(11.73,13.85,5.056,6.241,back+.212,back+.076,steel)
  w.fill(11.76,13.82,5.096,6.201,back+.228,0x1f3452,'archLantern',[.1,.14,.68,.44])
  w.fill(11.76,13.82,5.096,6.201,back+.233,0x253347,'balustrade')
  for(let i=0;i<6;i++){
    const x=a+.57+i*(c-a-1.14)/5,z=-2.84
    w.b.line(...w.pos(x,head,z),...w.pos(x,5.88,z),.017,.017,steel)
    w.b.pipe(w.pos(x,5.91,z),w.pos(x,5.75,z),.058,brass,'metal',.166,8,false)
    w.b.pipe(w.pos(x,5.77,z),w.pos(x,5.704,z),.147,0xffd691,'archLantern',.089,8)
    if(i%2===0){
      w.band(x-.22,x+.22,4.781,4.836,-3.61,-3.76,brass)
      for(const d of [-.127,.127])w.bar(x+d,4.54,x+d,4.894,-3.67,.041,brass)
      w.fill(x-.218,x+.218,4.794,4.814,-3.602,0xc4a867,'archLantern')
      for(let j=0;j<5;j++){
        const u=x-.168+j*.084
        w.fill(u-.013,u+.013,4.709,4.915,-3.589,j%2?0x64402a:0x917044,'archLantern')
      }
    }
  }
}

// The terrace opens directly into the room. Narrow leaves fold back
// against the jambs on both sides of a wide central entrance.
function frontage(w){
  const {e,b}=w,l=.214,r=e.w-l,pitch=(r-l)/5
  w.fill(0,l,sill,head)
  w.fill(r,e.w,sill,head)
  if(b.level<2)room(w,l,r)
  else w.fill(l,r,sill,head,0,shadow,'paint')
  if(w.far)return
  w.band(l,r,head-.098,head+.026,.117,-.24,steel)
  w.band(l,r,sill-.083,sill+.008,.127,-.077,0x777473)
  for(let i=0;i<=5;i++){
    const x=l+i*pitch
    w.band(x-.084,x+.084,sill,head-.091,.056,-.25,timber,true,b.level<2)
    if(b.level>=2)continue
    w.band(x-.052,x+.052,sill,head-.106,.073,.053,0x634433)
    if(i===0||i===4){
      const a=x+.085,c=x+pitch-.085
      w.fill(a,c,sill,head-.115,-.073,0x425458,'balustrade')
      for(const y of [sill+.039,head-.16])w.fill(a,c,y-.044,y+.044,-.026,steel,'paint')
      for(const j of [1,2]){
        const t=a+(c-a)*j/3
        w.band(t-.027,t+.027,sill,head-.115,-.022,-.094,steel,true,w.close)
      }
    }
    if(!w.close||i!==2&&i!==3)continue
    const sign=i===2?1:-1
    for(const k of [0,1]){
      const u=x+sign*(.128+k*.082)
      w.poly([[u,sill,0],[u,sill,-.94],[u,head-.115,-.94],[u,head-.115,0]],0x567173,0,'balustrade')
      w.band(u-.025,u+.025,sill,head-.115,.019,-.047,steel)
      w.band(u-.025,u+.025,sill,head-.115,-.909,-.963,steel)
      for(const y of [sill+.047,head-.165])w.band(u-.025,u+.025,y-.04,y+.04,.02,-.948,steel)
    }
    w.bar(x+sign*.25,sill+.863,x+sign*.25,sill+1.286,.068,.028,brass)
  }
}

function returns(w,rear){
  const {b,e}=w,width=e.w,n=Math.max(1,Math.round(width/3.71))
  if(b.level>=2){
    w.fill(0,width,sill,sill+.62)
    w.fill(0,width,sill+.62,head,0,0x3a3b39,'paint')
    return
  }
  const pitch=(width-.42)/n
  for(let i=0;i<n;i++){
    const l=.21+i*pitch,r=l+pitch,x=(l+r)*.5
    const door=rear&&i===(n>>1),y=door?sill:sill+.618
    w.fill(i?l:0,l+.087,sill,head)
    w.fill(r-.087,i+1===n?width:r,sill,head)
    w.fill(l+.087,r-.087,sill,y)
    if(!w.close){
      w.fill(l+.087,r-.087,y,head,0,0x374041,'paint')
      continue
    }
    w.window(l+.087,r-.087,y,head,{depth:.118,edge:0,insert(a,c,y,h,d){
      w.fill(a,c,y,h,d,0x333131,'paint')
      w.fill(a,c,y,h,d+.018,0x48606a,'balustrade')
      for(const t of [a+.037,x,c-.037])w.fill(t-.039,t+.039,y,h,.003,steel,'paint')
      for(const v of [y+.043,5.852,head-.044])w.fill(a,c,v-.044,v+.044,.003,steel,'paint')
      if(door&&w.close)for(const t of [x-.14,x+.14])w.bar(t,4.278,t,4.789,.025,.028,brass)
    }})
  }
}

// Two freestanding metal letters in a plain sans-serif construction.
// Their scale and location on the timber rail are estimated.
function marketLetters(b){
  const [x,z]=terracePoint(2.3,6.95)
  const y=b.ground(x,z)+1.16
  const face=0xc2c4c1,edge=0x706f6e
  b.at(x,y,z,Math.PI-terraceBearing,()=>{
    b.box(0,.058,0,2.6,.116,.19,timber)
    for(const u of [-1.21,1.21])b.box(u,-.19,0,.085,.393,.085,steel)
    for(const u of [-.923,-.341])b.box(u,.558,0,.139,.887,.097,face,'metal')
    b.box(-.632,.564,0,.447,.131,.096,face,'metal')
    const steps=b.level?12:24
    const p=(i,r,d)=>{
      const q=i*Math.PI*2/steps
      return [.514+.983*r*Math.cos(q),.575+r*Math.sin(q),d]
    }
    const outer=.458,inner=.321,h=.049
    for(let i=0;i<steps;i++){
      const j=i+1
      b.face('metal',face,p(i,outer,h),p(j,outer,h),p(j,inner,h),p(i,inner,h))
      b.face('metal',edge,p(i,inner,-h),p(j,inner,-h),p(j,outer,-h),p(i,outer,-h))
      b.face('metal',edge,p(i,outer,-h),p(j,outer,-h),p(j,outer,h),p(i,outer,h))
      b.face('metal',edge,p(i,inner,h),p(j,inner,h),p(j,inner,-h),p(i,inner,-h))
    }
    b.beam(.616,.447,1.015,.084,.009,.117,.108,face,'metal')
  })
}

export function marketVenue(b,m,outline,lines,base){
  const {s,r}=m
  if(!exactHost(r))return false
  const p={base,body:0xd2cec2,material:'plaster'}
  if(b.level===3)b.mode=19
  roof(b,outline,[],lines,deck,deck,0,0x716d68,false)
  if(b.level===3)b.mode=18
  for(const [i,e] of lines.entries()){
    const w=facade(b,e,p)
    const foot=w.far?base-.48:Math.min(base,b.ground(e.x,e.z),b.ground(e.u,e.v),b.ground(e.cx,e.cz))-.19
    w.fill(0,e.w,foot,sill,0,0x6b6055)
    cornice(w)
    if(i===2){
      barrel(w)
      frontage(w)
    }else returns(w,i===4)
  }
  if(b.level<2&&coveredTerrace(s)){
    marketTerrace(b)
    marketLetters(b)
  }
  return true
}
