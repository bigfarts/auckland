import {shade} from '../mesh.js'
import {roof,fascia} from './roofs.js'
import {elevation} from './architecture-elevation.js'
import {recess} from './architecture-recess.js'

const stone=0xddd3b8,ash=0xa4977f,grey=0x717371,slate=0x454847
const mortar=0x958d76,brick=0x965c46,oak=0x995235
const tau=Math.PI*2

function panel(b,x,y,z,w,h,colour){
  const l=x-w*.5,r=x+w*.5
  b.face('paint',colour,[l,y,z],[r,y,z],[r,y+h,z],[l,y+h,z],null,[.676,.676,.959,.959])
}

// Two arcs tangent to the jambs. Each course is a solid trapezoid so the
// lancets don't produce alpha-test edges at pedestrian viewing distance.
function pointed(b,x,base,z,w,h,tint,steps=7,head=null,clear=false){
  const d=w*.5,rise=head??Math.min(h*.564,d*1.519)
  const spring=base+h-rise
  const radius=(rise*rise+d*d)/(2*d)
  let u=d,y=spring
  // Faint reflected light continues through the spring line into the
  // pointed head. The 768 m UV band selects neutral leaded lights.
  const light=(l,r,a,c)=>{
    const pane=768+Math.round(x*5.379),v=a-base,t=c-base
    b.face('cathedralGlass',tint,[x-l,a,z],[x+l,a,z],[x+r,c,z],[x-r,c,z],
      [pane-l,v,pane+l,v,pane+r,t,pane-r,t])
  }
  if(clear)light(d,d,base,spring)
  else panel(b,x,base,z,w,spring-base,tint)
  for(let k=1;k<=steps;k++){
    const a=rise*k/steps
    const next=spring+a
    const v=k===steps?.0001:d+Math.sqrt(Math.max(0,radius*radius-a*a))-radius
    if(clear)light(u,v,y,next)
    else b.face('paint',tint,[x-u,y,z],[x+u,y,z],[x+v,next,z],[x-v,next,z])
    y=next;u=v
  }
}
function quatrefoil(b,x,y,z,width,tint){
  if(b.level===2)return
  const r=.181*width
  for(let j=0;j<4;j++){
    const angle=tau*j*.25
    const a=x+Math.cos(angle)*width*.165,d=y+Math.sin(angle)*width*.165
    for(let i=0;i<9;i++){
      const point=k=>[a+r*Math.cos(tau*k/9),d+r*Math.sin(tau*k/9),z]
      b.face('paint',tint,[a,d,z],point(i),point(i+1))
    }
  }
}
export function lancet(b,x,y,z,w,h,n=1,trim=stone,rich=false,clear=false){
  const a=shade(trim,.348),glass=0x374447
  const steps=b.level===2?4:8
  pointed(b,x,y-.072,z,w+.179,h+.189,a,steps)
  pointed(b,x,y,z+.012,w,h,trim,steps)
  const half=w*.5
  const span=w*.853/n,head=n===1?h-.298:h-w*.594
  for(let j=0;j<n;j++){
    const centre=x+span*(j+.5-n*.5)
    const raised=clear&&n===3&&j===1
    const height=head-(Math.abs(j-(n-1)*.5)*span*.207)+(raised?.254*w:0)
    const inner=span*(n===1?.935:.824)
    pointed(b,centre,y+.143,z+.034,inner,height,glass,steps,null,clear&&b.level<2)
    if(b.level!==0)continue
    const body=height-Math.min(inner*.823,height*.612)
    const l=centre-inner*.494,r=centre+inner*.494,low=y+.155
    if(!clear)b.face('cathedralGlass',0x38454a,[l,low,z+.041],[r,low,z+.041],
      [r,low+body,z+.041],[l,low+body,z+.041],[0,0,inner,0,inner,body,0,body])
    for(let k=1;k<=4;k++){
      const bar=y+.143+body*k/4.031
      panel(b,centre,bar,z+.052,inner,.028,0x242a2b)
      if(rich){
        const col=k%2?0x805d48:0x67767d
        panel(b,centre,bar-.295,z+.047,inner*.721,.249,col)
        b.beam(l,bar-.333,r,bar-.016,z+.06,.017,.017,0x242a2b)
        b.beam(r,bar-.333,l,bar-.016,z+.06,.017,.017,0x242a2b)
      }
    }
    panel(b,centre,y+.143,z+.054,.022,body,0x23272a)
  }
  if(n>=2){
    if(!clear||n!==3)quatrefoil(b,x,y+h-.319*w,z+.038,w*(clear?.332:.487),glass)
    if(n>2&&b.level===0)for(const s of [-1,1])quatrefoil(b,x+s*.215*w,y+h-.461*w,z+.038,w*.279,glass)
  }
  b.box(x,y+.018,z+.047,w+.212,.124,.236,trim,'paint',.612)
  if(b.level!==0)return
  for(const s of [-1,1]){
    const top=y+h-Math.min(h*.564,half*1.519)
    b.box(x+s*half,y+(top-y)*.5,z+.046,.065,top-y,.102,trim)
    b.box(x+s*half,top,z+.046,.149,.153,.177,trim)
  }
}
export function pointedEntry(b,x,base,z,w,h,trim=stone,col=oak,planks=true){
  pointed(b,x,base,z,w+.422,h+.317,shade(trim,.448),10)
  pointed(b,x,base,z+.012,w+.34,h+.261,trim,10)
  pointed(b,x,base,z+.026,w+.122,h+.057,0x322f2c,9)
  pointed(b,x,base,z+.043,w,h,col,9)
  panel(b,x,base,z+.061,.037,h*.641,0x3d3431)
  panel(b,x,base+h*.64,z+.061,w*.967,.046,shade(col,.462))
  if(b.level!==0)return
  const n=planks?Math.floor(w/.128):0
  for(let j=1;j<n;j++)panel(b,x+w*(j/n-.5),base,z+.06,.012,h*.633,shade(col,.541))
  for(const s of [-1,1]){
    for(const k of [.147,.478])panel(b,x+s*w*.366,base+k*h,z+.067,w*.271,.037,slate)
    const a=x+s*.128
    b.pipe([a,base+.91,z+.119],[a,base+1.227,z+.119],.023,0xad8d54,'metal',.023,5)
  }
}
export function buttress(b,x,y,z,w,h,d,body=brick,mat='archBrick'){
  for(let j=0;j<3;j++){
    const height=h*(j===0?.233:j===1?.559:.208)
    const bottom=y+h*[0,.233,.792][j]
    const depth=d*(1-.224*j)
    const width=w*(1-.081*j)
    b.box(x,bottom+height*.5,z+depth*.5,width,height,depth,body,mat,.664)
    b.at(x,bottom+height,z+depth*.5,0,()=>{
      b.box(0,0,0,width+.073,.113,depth+.119,ash)
    },.274)
  }
}
export function belfry(b,x,y,z,w,h,pale=true,sides=8){
  const colour=pale?0xe8e4d4:0x685e4a,crown=0x404749
  const r=w*.5
  const neck=h*.273,lip=h*.344,deck=h*.523
  const turn=(a,c,low,high,col,material='paint')=>b.pipe([x,y+a,z],[x,y+c,z],low,col,material,high,sides)
  turn(0,neck,r*1.273,r,crown)
  turn(neck,lip,r,r,colour)
  turn(lip-.083,lip+.019,r*1.083,r*1.106,grey)
  turn(deck-.114,deck+.118,r*1.047,r*1.171,colour)
  turn(deck+.119,h,r*1.192,.05,crown)
  for(let j=0;j<sides;j++){
    const a=j*tau/sides
    const u=x+r*Math.cos(a),v=z+r*Math.sin(a)
    b.pipe([u,y+lip,v],[u,y+deck,v],w*.044,colour,'paint',w*.044,6,false)
    if(b.level===0){
      b.pipe([u,y+deck+.16,v],[x,y+h,z],.027,pale?stone:grey,'paint',.016,5)
      b.pipe([u,y+lip,v],[u,y+lip+.109,v],w*.067,colour,'paint',w*.057,6)
    }
  }
  turn(lip,deck-.043,.146,.073,slate)
  turn(lip+.123,deck-.136,r*.477,r*.238,0x515244)
  if(pale)b.pipe([x,y+h,z],[x,y+h+.356,z],.041,grey,'paint',.017,6)
}
function nave(b,x,front,back,w,y,top,colour,roofColour=slate){
  const h=top-y,a=w*.5,mid=(front+back)*.5,d=front-back
  b.box(x,y*.5-.441,mid,w,y+.882,d,colour,'archBrick',.641)
  b.box(x,-.211,mid,w+.106,1.102,d+.119,0x878176,'rock',.414)
  for(const s of [-1,1])b.box(x+s*a,y-.311,mid,.178,.092,d+.011,0x685440)
  for(const s of [-1,1]){
    const z=s>0?front:back
    b.face('archBrick',colour,[x-s*a,y-.013,z],[x+s*a,y-.013,z],[x,top,z],null,[0,0,w,0,w*.5,h])
    for(const side of [-1,1]){
      const end=x+side*(a+.124)
      b.beam(end,y-.099,x,top+.139,z+s*.057,.176,.199,grey)
    }
    const u=x+s*(a+.247)
    const t=Math.hypot(h+.167,a+.247)
    const start=front+.094,end=back-.146
    const plane=(u1,y1,u2,y2)=>b.face('panTiles',roofColour,[u1,y1,start],[u2,y2,start],
      [u2,y2,end],[u1,y1,end],[0,0,0,t,d,t,d,0])
    if(s<0)plane(u,y-.173,x,top)
    else plane(x,top,u,y-.173)
    b.box(u,y-.199,mid,.162,.171,d+.296,slate)
    b.pipe([u,y-.136,start],[u,y-.136,end],.083,grey,'paint',.083,7)
  }
  b.pipe([x,top,front],[x,top,back],.101,roofColour,'paint',.101,8)
}

// 426 Dominion Road, brick nave and meeting hall. KartaView 359426869,
// 359426875 and 359426879 show the five paired side lancets, west tracery,
// entry and the two very different belfries above the slate roof.
function methodist(b,lines,base){
  const e=lines[6]
  b.at(e.cx,base,e.cz,e.yaw,()=>{
    nave(b,3.211,.013,-17.135,9.018,6.814,11.431,brick)
    nave(b,2.65,-16.838,-20.384,7.964,5.9,9.3,brick)
    // North aisle with a lean-to roof.
    b.box(-2.768,1.526,-8.783,2.993,5.239,17.58,brick,'archBrick',.648)
    b.box(-2.771,.042,-8.749,3.074,.668,17.632,mortar,'rock')
    b.face('panTiles',slate,[-4.448,4.201,.101],[-1.212,5.336,.101],[-1.212,5.336,-17.726],[-4.448,4.201,-17.726])
    b.face('archBrick',brick,[-4.25,4.121,.04],[-1.273,4.121,.04],[-1.273,5.366,.04],[-4.25,4.294,.04],[0,0,2.977,0,2.977,1.245,0,.173])
    b.box(-2.785,4.08,.091,3.014,.131,.154,mortar)
    for(const x of [-3.576,-2.067])lancet(b,x,1.481,.081,.817,1.799)
    b.box(-1.314,4.182,-.232,.837,8.267,.879,brick,'archBrick')
    belfry(b,-1.3,7.633,-.251,.818,3.846,false,4)
    belfry(b,3.211,10.531,-8.622,1.442,6.178)
    b.at(7.728,0,-8.517,Math.PI*.5,()=>{
      for(let j=0;j<5;j++){
        const x=(j-2)*3.369
        lancet(b,x,1.436,.025,1.806,4.221,2,stone,true)
        buttress(b,x-1.674,.038,0,.423,5.707,.68)
      }
      buttress(b,8.292,.038,0,.403,5.707,.69)
      b.box(0,1.264,.097,17.055,.129,.251,ash)
      const bounds={base:.193,head:6.784,left:-8.485,right:8.485,z:.026}
      recess(b,bounds,0,6.677,17,.168,.691,.514)
    })
    b.at(-4.265,0,-8.814,-Math.PI*.5,()=>{
      for(let j=0;j<6;j++)lancet(b,(j-2.5)*2.866,.987,.015,1.034,2.403)
    })
    lancet(b,3.164,3.514,.087,3.284,5.61,3,0xe7e2d1,true)
    for(const x of [.489,2.196,3.897])lancet(b,x,1.176,.032,.912,1.704)
    nave(b,5.993,2.491,-.041,3.439,3.441,5.169,brick)
    b.at(7.714,0,1.306,Math.PI*.5,()=>{
      lancet(b,0,1.137,.031,1.223,1.853,2)
      buttress(b,-.997,.044,0,.273,2.756,.335)
    })
    pointedEntry(b,5.987,.499,2.506,1.907,3.153,stone,0x9a5038)
    b.box(5.987,.047,2.937,3.025,.918,.872,mortar,'rock')
    for(let j=0;j<7;j++){
      const y=.481-(j+1)*.154
      b.box(5.987,y-.247,3.539+j*.286,2.718,.482,.299,0x968e7e,'plaster',.653)
    }
    for(const x of [4.65,7.339]){
      b.line(x,1.329,3.269,x,.298,5.37,.053,.049,slate)
      for(let j=0;j<=7;j++)b.box(x,.83-.153*j,3.306+j*.291,.039,1.111,.045,slate)
    }
    b.hit(5.987,3.958,2.76,2.911)
    b.box(1.689,.523,3.383,2.028,1.42,.136,0xe2e8e6)
    b.label('Dominion Road',1.689,.847,3.459,1.805,.274,0xffffff,0x23778b,'shop')
    b.label('Methodist Church',1.689,.417,3.459,1.831,.267,0x1f5966,0xe2e8e6,'shop')
    for(const s of [-1,1])b.box(1.689+s*.741,-.155,3.39,.104,1.224,.094,grey)
    b.hit(1.689,3.386,2.013,.182)
    const grade=(x,z)=>b.ground(e.cx+x*e.nz+z*e.nx,e.cz-x*e.nx+z*e.nz)-base
    const walk=(x,z)=>[x,grade(x,z)+.168,z]
    for(let i=0;i<4;i++){
      const z=5.074+i*.619
      b.face('plaster',0x948f82,walk(4.613,z),walk(4.613,z+.621),walk(7.355,z+.621),walk(7.355,z))
    }
    const wall=(l,r)=>{
      const n=Math.ceil((r-l)/2.391)
      for(let j=0;j<n;j++){
        const lo=l+(r-l)*j/n,hi=l+(r-l)*(j+1)/n
        const u=(hi+lo)*.5,v=7.038-.025*u
        const y=grade(u,v)
        const dark=0x505350
        b.box(u,y+.272,v,hi-lo+.023,.786,.407,dark,'rock',.547)
        b.box(u,y+.691,v,hi-lo+.037,.099,.437,grey)
        b.box(u,y+.999,v,hi-lo+.055,.041,.041,slate)
        if(b.level===0)for(let x=lo;x<hi;x+=.126)b.box(x,y+.879,v,.021,.326,.019,slate)
        b.hit(u,v,hi-lo,.42)
      }
    }
    wall(-5.743,4.596)
    wall(7.416,10.864)
    for(const u of [4.497,7.467]){
      const y=grade(u,6.907)
      b.box(u,y+.572,6.907,.318,1.361,.449,mortar,'plaster',.642)
      b.box(u,y+1.278,6.907,.376,.149,.509,ash)
    }
  })
}
function hall(b,m,outline,lines,base){
  const h=base+m.r[3]*.1,top=base+m.r[4]*.1
  const height=roof(b,outline,[],lines,h,top,2,grey,b.level<2)
  for(const [i,e] of lines.entries()){
    fascia(b,e,h,height,0xa89d83,grey,b.level<2)
    b.at(e.cx,0,e.cz,e.yaw,()=>{
      const low=Math.min(base-.324,b.ground(e.x,e.z)-.386,b.ground(e.u,e.v)-.387)
      const a=e.w*.5
      b.box(0,(h+low)*.5,-.121,e.w,h-low,.257,0xb5a992,'plaster',.568)
      if(i===6){
        for(const x of [-8.316,-4.142,0,4.142,8.316]){
          if(x===0)pointedEntry(b,0,base+1.291,.027,2.191,3.479,ash)
          else lancet(b,x,h-3.161,.029,1.626,2.697,2,stone)
        }
        b.box(0,base+4.611,.233,4.476,.118,.671,grey)
      }else if(e.w>4.31)elevation(b,-a+.228,base+1.474,a-.228,h-.514,.031,7,482,0xad9e80,1)
    })
  }
}
export function methodistChurch(b,m,outline,lines,base){
  if(m.id===4024589)methodist(b,lines,base)
  else if(m.id===4024590)hall(b,m,outline,lines,base)
  else return false
  return true
}
