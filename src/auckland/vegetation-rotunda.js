// Albert Park bandstand. The open stair bay, groups of supports,
// decorated zinc cove, fish-scale roof and octagonal onion dome refer to
// Heritage NZ list 538 and photographs by Ingolfson and russellstreet.
import {clamp,mix,jitterSeed} from './world.js'
import {shade} from '../mesh.js'
import {turn,oval} from './vegetation-turned.js'
import {rotunda,rotundaID,slab,rim,eaves,oct,taper,dome,roofHeight} from './vegetation-rotunda-plan.js'

const red=0x6d4144,blood=0x59363c,gilt=0x845052,base=0x675e55
const zinc=0xe0d9cb,tile=0xac5549,iron=0x744348,tin=0xb4b9be
const entry=.37926
const radius=r=>r*taper

function band(b,id,col,r,a,s,y,inside=false){
  const x=radius(r),q=radius(s)
  const p=[[-x,a,r],[x,a,r],[q,y,s],[-q,y,s]]
  if(inside)p.reverse()
  b.face(id,col,...p)
}

// The floor and stair edges share the same measured vertical datum.
// Four overlapping rectangular spans cover the eight-sided platform.
function walking(b){
  const g=b.gardenSteps??=[]
  const [x,z]=rotunda
  const direction=i=>[Math.sin(entry+i*oct),-Math.cos(entry+i*oct)]
  for(let j=0;j<4;j++){
    const [tx,tz]=direction(j)
    g.push({x:x-rim*tx,z:z-rim*tz,tx,tz,half:radius(rim),steps:[rim*2,slab]})
  }
  const [tx,tz]=direction(0)
  const top=rim+.163,end=top+.731
  g.push({x:x+end*tx,z:z+end*tz,tx:-tx,tz:-tz,half:1.211,
    steps:[.369,slab-.344,.731,slab-.172,.926,slab]})
}

function boulder(b,x,y,z,r,h,rnd){
  const count=b.level===2?5:7,dx=rnd(-.25,.21)*r,dz=rnd(-.21,.31)*r
  const roll=rnd(-.28,.31),tilt=rnd(-.31,.355)
  const rows=[[],[],[]]
  for(let i=0;i<count;i++){
    const t=i*Math.PI*2/count+rnd(-.241,.164)
    const p=r*Math.cos(t),q=r*Math.sin(t),top=tilt*p+roll*q
    const w=rnd(.66,1.09),u=rnd(.447,.779)
    rows[0].push([x+p*w,y-h,z+q*w])
    rows[1].push([x+p*rnd(.813,1.139),y+top-rnd(.149,.455)*r,z+q*rnd(.686,1.06)])
    rows[2].push([x+dx+p*u,y+top+rnd(-.21,.111)*r,z+dz+q*u])
  }
  const colour=shade(0x655e59,rnd(.631,1.309))
  for(let i=0;i<count;i++){
    const j=(i+1)%count
    for(let k=0;k<2;k++){
      const a=rows[k][i],c=rows[k][j],p=rows[k+1][i],q=rows[k+1][j]
      const dark=k?.716:.327,bright=k?1:.684
      b.face('rock',colour,c,a,p,null,null,[dark,dark,bright])
      b.face('rock',colour,c,p,q,null,null,[dark,bright,bright])
    }
    b.face('rock',colour,rows[2][i],[x+dx,y+r*.206,z+dz],rows[2][j])
  }
}
function stones(b,rnd){
  const n=b.level===2?6:9
  band(b,'rock',0x584e48,rim+.237,-1.432,rim+.087,-.173)
  for(let j=0;j<n;j++){
    const x=(j+.5-n*.5)*3.621/n
    const width=3.621/n
    boulder(b,x,rnd(-.267,-.136),3.916+rnd(-.07,.116),width*rnd(.71,.887),1.261,rnd)
    if(b.level===2)continue
    boulder(b,x+rnd(.07,.21),rnd(-.386,-.259),4.274+rnd(-.077,.118),width*rnd(.562,.831),1.131,rnd)
    if(!b.level)boulder(b,x+rnd(-.149,.176),rnd(-.777,-.476),4.489+rnd(-.1,.131),width*rnd(.47,.817),1.014,rnd)
  }
}

function podium(b,side,rnd){
  const w=radius(rim)
  band(b,'aggregate',base,rim,-1.474,rim,-.037)
  band(b,'aggregate',0xb5aaa0,rim+.018,-.131,rim+.018,-.018)
  b.face('aggregate',0xaba096,[-w,0,rim],[w,0,rim],[0,0,0],null,null,[.939,.939,.817])
  if(side){
    stones(b,rnd)
    b.hit(0,rim+.166,w*2,.96)
    band(b,'paint',red,rim,-.045,rim,.681)
    band(b,'paint',blood,rim-.081,.033,rim-.081,.681,true)
    b.box(0,.673,rim-.014,w*2+.065,.084,.143,gilt)
    if(b.level===2)return
    b.box(0,.054,rim-.016,w*2,.132,.154,blood)
    b.box(0,.598,rim-.041,w*2,.056,.127,gilt)
    b.box(0,.618,rim-.037,w*2,.018,.149,red)
    b.box(0,.112,rim-.023,w*2,.021,.163,gilt)
    // Backed timber seats, interrupted by the internal supports.
    b.box(0,.389,rim-.414,w*2-.349,.068,.482,blood,'paint',.67)
    for(let j=0;j<4;j++){
      b.box(0,.446,rim-.218-j*.121,w*2-.351,.046,.111,j%2?gilt:red)
    }
    b.box(0,.793,rim-.142,w*2-.28,.131,.062,red)
    for(const x of [-.888,.888]){
      b.box(x,.227,rim-.587,.081,.454,.077,red)
      b.box(x,.527,rim-.196,.074,.717,.071,blood)
      b.line(x,.026,rim-.237,x,.383,rim-.561,.057,.064,red)
    }
    if(!b.level){
      for(let j=-14;j<=14;j++){
        const x=j*.099
        b.box(x,.351,rim+.003,.006,.497,.012,blood)
        b.box(x-.0048,.351,rim+.012,.003,.497,.004,gilt)
      }
    }
  }else{
    for(let k=0;k<3;k++){
      const z=rim-.013+k*.366
      const h=-.172*k
      b.box(0,h-.47,z,2.398,.94,.384,0x9d9084,'aggregate',.53)
      b.box(0,h-.025,z+.144,2.431,.054,.101,0xc7bbae,'aggregate')
      b.box(0,h-.067,z+.197,2.39,.019,.009,0x645752)
    }
    for(const sign of [-1,1]){
      b.box(sign*1.353,.344,rim-.046,.338,.717,.217,blood)
      b.box(sign*1.351,.721,rim-.046,.358,.062,.239,gilt)
      b.hit(sign*1.462,rim+.251,.462,.974)
      b.pipe([sign*1.45,-1.3,rim+.395],[sign*1.446,-.174,rim+.28],.371,0x69615a,'rock',.238,6)
    }
  }
}

function support(b,u,d,secondary=false){
  const h=secondary?3.254:2.811
  const w=secondary?.108:.144
  if(b.level===2){
    b.box(u,h/2,d,w,h,w,red)
    return
  }
  b.box(u,.401,d,w+.051,.802,w+.051,blood,'paint',.65)
  b.box(u,.131,d,w+.071,.261,w+.071,red)
  b.box(u,1.743,d,w,2.13,w,red)
  b.box(u,.759,d,w+.069,.075,w+.069,gilt)
  b.box(u,.836,d,w+.051,.073,w+.051,blood)
  b.box(u,2.693,d,w+.103,.184,w+.103,blood)
  b.box(u,2.544,d,w+.035,.158,w+.035,gilt)
  if(secondary)b.box(u,2.936,d,w,.642,w,red)
  if(!b.level){
    for(const y of [.301,.655,.69,1.13,1.172,2.351,2.397,2.579,2.624]){
      b.box(u,y,d,w+.043,.023,w+.043,y>2.4?gilt:0x935054)
    }
    for(const s of [-1,1]){
      b.box(u+s*w*.397,1.739,d+w*.507,.012,1.12,.013,gilt)
      b.box(u+s*w*.397,1.739,d-w*.507,.012,1.12,.013,gilt)
    }
    b.at(u,2.396,d,0,()=>turn(b,'paint',red,[[0,w*.63],[.082,w*.759],[.173,w*.654],[.259,w*1.027]],10))
  }
}

// Flared punched-zinc surface. At walking distance use actual apertures
// between the crossing bands. Beyond the tree line they merge into a
// weathered ivory band with the same rolled profile.
function cove(b){
  const foot=3.661,lo=2.791
  const u=(p,t)=>taper*p*(foot+.786*t*t)
  function pt(p,t){return [u(p,t),lo+t*.839,foot+.786*t*t]}
  if(!b.level){
    for(const dir of [-1,1]){
      for(let i=-23;i<=23;i++){
        const shift=t=>i*.072+dir*(t-.5)*.607
        for(let k=0;k<6;k++){
          const f=k/6,g=(k+1)/6
          const a=shift(f),c=shift(g),w=.0129
          if(Math.max(a,c)<-1+w||Math.min(a,c)>1-w)continue
          // Stop the lattice at the diagonal ribs of each roof hip.
          if(Math.abs(a)>1.03||Math.abs(c)>1.03)continue
          const p=pt(a-w,f),q=pt(a+w,f),r=pt(c+w,g),s=pt(c-w,g)
          b.face('pierFace',zinc,p,q,r,s)
        }
      }
    }
  }else{
    const n=b.level===1?4:1
    for(let j=0;j<n;j++){
      const a=j/n,c=(j+1)/n
      b.face('pierFace',b.level===1?0xb0a491:0xd0bfa8,pt(-1,a),pt(1,a),pt(1,c),pt(-1,c))
    }
  }
  b.box(0,2.769,foot-.087,3.065,.119,.258,blood)
  b.box(0,2.852,foot-.061,3.123,.061,.212,gilt)
  b.box(0,3.609,4.455,3.74,.048,.186,blood)
  if(b.level===2)return
  for(let j=-4;j<=4;j++){
    for(let k=0;k<4;k++){
      const a=pt(j/4,k/4),c=pt(j/4,(k+1)/4)
      b.line(...a,...c,.035,.036,j===4?red:0xc5b6a4)
    }
  }
  b.line(-1.424,2.531,3.574,-1.837,3.629,4.472,.054,.046,gilt)
  b.line(-1.409,2.461,3.514,-1.012,2.779,3.561,.042,.059,red)
  b.line(-1.385,2.358,3.524,-1.26,2.787,3.534,.033,.041,blood)
}

// Each course is staggered. A slight height offset and rounded exposed
// edge give the iron scales a separate highlight in raking light.
function scales(b,noise){
  const pitch=.189
  for(let row=0;row<20;row++){
    const edge=eaves-.032-pitch*row
    const count=Math.max(4,Math.round(edge*taper/.102))
    const width=2/count
    const point=(u,v,depth)=>[u*taper*v,roofHeight(v)+depth,v]
    const draw=(a,c)=>{
      if(c-a<.031)return
      const y=edge-.211
      const x=point(a,y,.007),z=point(c,y,.007)
      const l=point(a,edge-.023,.021),r=point(c,edge-.023,.021)
      const m=point(.5*(a+c),edge+.018,.027)
      const tint=shade(tile,noise(.822,1.122))
      b.face('paint',tint,l,r,z,x,null,[1.04,1.071,.719,.771])
      b.face('paint',tint,l,m,r)
      const p=point(a,edge-.023,.001),q=point(c,edge-.023,.001)
      const h=point(.5*(a+c),edge+.018,.001)
      b.face('paint',blood,p,h,m,l)
      b.face('paint',blood,h,q,r,m)
    }
    for(let j=0;j<=count;j++){
      const a=-1+width*(j-(row%2)*.5)
      draw(Math.max(-1,a),Math.min(1,a+width-.0037))
    }
  }
}

function bell(b,rnd){
  const n=[16,9,4][b.level]
  for(let i=0;i<n;i++){
    const a=mix(eaves,.801,i/n),c=mix(eaves,.801,(i+1)/n)
    const h=roofHeight(a),y=roofHeight(c)
    band(b,'paint',!b.level?0x823f39:shade(tile,1.031-.016*i),a,h,c,y)
    band(b,'paint',0x714038,a,h-.142,c,y-.142,true)
    if(b.level===2)continue
    b.pipe([a*taper,h+.016,a],[c*taper,y+.016,c],.061,gilt,'metal',.065,7,false)
    b.line(a*taper,h-.177,a,c*taper,y-.177,c,.095,.086,red)
    if(!b.level)for(const u of [-.481,0,.481])
      b.line(u*taper*a,h-.181,a,u*taper*c,y-.181,c,.064,.054,blood)
  }
  if(!b.level)scales(b,rnd)
  const w=eaves*taper
  band(b,'paint',red,eaves,roofHeight(eaves)-.177,eaves,roofHeight(eaves)+.007)
  b.box(0,3.679,eaves+.009,w*2+.03,.093,.054,gilt)
  if(!b.level){
    b.box(0,3.764,eaves+.033,w*2+.032,.021,.052,iron)
    b.box(0,3.621,eaves+.021,w*2+.024,.039,.033,blood)
    b.box(0,3.595,eaves-.071,w*2+.012,.024,.143,red)
  }
}

function lantern(b){
  // The zinc dome sits on a closed timber lantern. A recessed octagon
  // covers the opening above the curved ceiling and the king post.
  b.pipe([0,4.783,0],[0,5.063,0],.977,0x562d2d,'paint',.924,16)
  b.pipe([0,4.715,0],[0,4.782,0],.347,red,'paint',.45,12)
  oval(b,'metal',0x4e302f,0,4.697,0,.134,.161,.134,14)
  const profile=dome.map(([h,r])=>[h,r,clamp(.588+(h-5.031)*.43,.614,1.11),.041])
  turn(b,'metal',tin,profile,b.level===2?72:104,8)
  turn(b,'paint',0x6b433b,[[4.892,.786],[5.032,.842],[5.046,.696],[5.052,.012]],48)
  if(b.level<2)for(let j=0;j<8;j++){
    const a=j*oct+Math.PI*.125
    let last
    for(const [h,r] of dome){
      const p=[r*1.045*Math.cos(a),h,r*1.045*Math.sin(a)]
      if(last)b.pipe(last,p,.021,0x71787e,'metal',.021,5,false)
      last=p
    }
  }
  b.pipe([0,6.886,0],[0,9.282,0],.04,iron,'metal',.029,8)
  b.pipe([0,6.948,0],[0,7.019,0],.139,0x889199,'metal',.131,10)
  oval(b,'metal',red,0,9.289,0,.067,.067,.067,9)
  b.pipe([0,9.313,0],[0,9.437,0],.036,iron,'metal',.006,7)
}

export function bandstand(b){
  const [x,z,a]=rotunda
  const rnd=jitterSeed(rotundaID)
  b.at(x,slab,z,-a,()=>{
    for(let j=0;j<8;j++)b.at(0,0,0,-j*oct,()=>{
      podium(b,j,rnd)
      support(b,-1.444,3.487)
      if(b.level<2){
        support(b,-1.214,3.515)
        support(b,1.216,3.515)
        if(j%2===1){
          support(b,0,2.553,true)
          b.hit(0,2.553,.171,.171)
          b.line(0,3.118,2.526,0,2.716,3.552,.112,.114,red)
        }
      }
      cove(b)
      bell(b,rnd)
    })
    lantern(b)
  })
  if(b.level<2)walking(b)
}
