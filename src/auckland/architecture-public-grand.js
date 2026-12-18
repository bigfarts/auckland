// The Federal St frontage of The Grand. The two surveyed walkways join
// at different levels, above a glinting glass hood. The lobby and dining
// rooms are shallow stage sets behind closed glazing. Only the outer
// portico is walkable. Compare photos in architecture-public-federal.js.
import {shade} from '../mesh.js'
import {field,room} from './architecture-public-foyer.js'
import {grand as g,grandGrade,doorFront} from './architecture-public-federal-plan.js'
import {stationStrip} from './night-lamps-strips.js'

const iron=0x22282b,joint=0x424240,posts=0x353b3c,glass=0x60726f
const brass=0xc29862,brassEdge=0x936b42,copper=0x98644f,patina=0x698f89
const glow=0xffe3ba,bronze=0x946446,wood=0x643928

// The lower face of the foyer follows the slope south along Federal St
// and falls out to the street. Set the floor on one continuous plane,
// including the grooves between the broad stone flags at the entry.
function apron(b){
  const {left:l,right:r,back:d,lip:f}=g
  const point=(u,v,delta=0)=>[u,grandGrade(u,v)+delta,v]
  const face=(x,z,u,v,h,tint,id)=>b.face(id,tint,point(x,v,h),point(u,v,h),point(u,z,h),point(x,z,h))
  face(l,d,r,f,-.004,b.level>1?0xa89c88:joint,'aggregate')
  b.face('plaster',joint,point(l,f,-.284),point(r,f,-.284),point(r,f,-.004),point(l,f,-.004))
  if(b.level<2){
    const n=28,m=6,dx=(r-l)/n,dz=(f-d)/m
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const x=l+dx*i,z=d+dz*j
      const t=.985+.031*Math.sin(i*65.77+j*53.82)
      const c=shade(j===m-1?0x948775:0xb3a796,t)
      face(x+.004,z+.004,x+dx-.004,z+dz-.004,0,c,'plaster')
    }
    for(const v of [f-.068,f-.095])face(l+.009,v,r-.009,v+.013,.003,iron,'metal')
    const x=g.door,w=1.474
    face(x-w-.021,d+.608,x+w+.021,d+2.041,.004,brass,'metal')
    face(x-w,d+.616,x+w,d+2.029,.007,0x535050,'aggregate')
    if(!b.level)for(let i=0;i<31;i++){
      const v=d+.64+.045*i
      face(x-w+.006,v,x+w-.006,v+.006,.011,iron,'metal')
    }
  }
}

function vestibule(b){
  const {door,half,radius,back}=g,base=grandGrade(door,doorFront(door))
  const h=base+2.446,cap=base+4.146
  const alpha=Math.asin(half/radius),n=b.level>1?8:24
  const origin=back-Math.sqrt(radius*radius-half*half)
  const point=(i,y)=>[door+radius*Math.sin(i),y,origin+radius*Math.cos(i)]
  const wash=i=>.493+.376*Math.cos(i*3.17)+.089*Math.sin(i*14.81)
  for(let j=0;j<n;j++){
    const a=alpha*(2*j/n-1),f=alpha*(2*(j+1)/n-1)
    const x=point(a,h),z=point(f,h)
    b.face('archLantern',shade(brass,.637),x,z,point(f,cap),point(a,cap),null,
      [wash(a),wash(f),wash(f)*.688,wash(a)*.688])
    if(b.level<2){
      const aw=(a+f)*.5
      b.face('balustrade',0x938772,point(a,base+.167),point(f,base+.167),z,x)
      b.face('archLantern',shade(brass,.347),point(a,base-.301),point(f,base-.301),
        point(f,base+.167),point(a,base+.167))
      if(j%6===0)b.pipe(point(a,base+.141),point(a,h),.04,brass,'metal')
      for(const y of [h,h+.467,h+1.087,cap]){
        b.line(...point(a,y),...point(f,y),.019,.027,brassEdge,'metal')
      }
      b.face('archLantern',shade(0xfbcc91,.23),
        [door,h,origin],z,x)
      if(!b.level&&j%2===0)b.pipe(point(aw,h-.006),point(aw,h-.019),.037,glow,'archLantern')
    }
  }
  if(b.level>1)return
  field(b,door-half,door+half,cap,g.head,back,glass,'balustrade')
  const title='GRAND HOTEL'
  for(let i=0;i<title.length;i++){
    if(title[i]===' ')continue
    const theta=(i-5)*.1037
    const [x,y,z]=point(theta,h+.773)
    b.at(x,y,z,theta,()=>b.label(title[i],0,0,.018,.288,.402,0xfff9e7,brass,'vinyl'))
  }
  for(const sign of [-1,1]){
    b.pipe([door+sign*half,base-.061,back],[door+sign*half,cap,back],.046,brass,'metal')
    const v=doorFront(door+sign*.764)
    b.pipe([door+sign*.764,base+.061,v],[door+sign*.764,h,v],.025,brassEdge,'metal')
    if(!b.level){
      const x=door+sign*.152,z=doorFront(x)
      b.pipe([x,base+.736,z+.081],[x,base+1.451,z+.081],.018,brass,'metal')
      for(const y of [base+.836,base+1.351])b.pipe([x,y,z],[x,y,z+.08],.016,brass,'metal')
    }
  }
  b.box(door,base+1.283,doorFront(door),.056,2.273,.051,shade(brass,.418),'archLantern')
}

function reception(b,x,w,a,z){
  const walnut=shade(0xba723c,.319),sand=shade(0xecc68e,.41)
  b.box(x,a+.482,z,w,.842,.594,walnut,'archLantern')
  b.box(x,a+.921,z,w+.042,.067,.713,sand,'archLantern')
  field(b,x-w*.5,x+w*.5,a+.086,a+.156,z+.308,shade(0xf4b26f,.61),'archLantern')
  field(b,x-w*.5,x+w*.5,a+.796,a+.908,z+.307,shade(0x774423,.167),'archLantern')
  if(b.level)return
  for(let i=-8;i<=8;i++){
    const u=x+i*w/17
    field(b,u-.008,u+.009,a+.156,a+.796,z+.308,bronze)
  }
  b.box(x-.19,a+1.283,z,.538,.326,.024,0x332c24)
  b.box(x-.19,a+1.091,z,.079,.296,.064,joint)
  const v=x+w*.262
  b.pipe([v,a+.976,z],[v,a+1.47,z],.017,brass,'metal')
  b.pipe([v,a+.951,z],[v,a+1.016,z],.133,brass,'metal',.071,13)
  b.pipe([v,a+1.318,z],[v,a+1.532,z],.177,0xffdfad,'archLantern',.128,16)
}

function seating(b,x,a,z){
  const leather=shade(0x94715f,.206),linen=shade(0xac846e,.31)
  b.box(x,a+.323,z,1.614,.261,.691,leather,'archLantern')
  b.box(x,a+.543,z-.278,1.647,.569,.196,linen,'archLantern')
  for(const side of [-1,1]){
    b.box(x+side*.736,a+.41,z,.174,.482,.701,leather,'archLantern')
    b.box(x+side*.331,a+.454,z,.654,.13,.487,linen,'archLantern')
  }
  if(b.level)return
  b.pipe([x,a+.39,z+.786],[x,a+.427,z+.786],.366,shade(brass,.264),'archLantern',.366,12)
  b.pipe([x,a,z+.786],[x,a+.39,z+.786],.067,iron,'metal')
  b.pipe([x,a+.427,z+.786],[x,a+.549,z+.786],.074,shade(0xe9d6c6,.263),'archLantern',.049,9)
}

// Door casings, a lit rear wall, bronze spandrels and suspended shades.
// Retain a warm interior behind the glazing even in the middle range.
function lounge(b,l,r,z,a,h,restaurant){
  const n=Math.max(1,Math.round((r-l)/1.822)),dx=(r-l)/n,depth=restaurant?3.582:5.39
  field(b,l,r,26.441,a+.06,z-.068,joint)
  if(b.level>1){
    field(b,l,r,a+.06,h,z,glass)
    return
  }
  b.at(0,0,z,0,()=>room(b,l,r,a,h,depth,{old:true,branch:true},false))
  const inside=z-depth
  const warm=restaurant?0xffbb75:0xffd9a4
  b.face('archLantern',shade(warm,.258),
    [l,a+.041,z],[r,a+.041,z],[r,a+.041,inside],[l,a+.041,inside],null,[.433,.429,.894,.898])
  for(let i=0;i<n;i++){
    const x=l+dx*i,m=x+dx*.5
    const left=restaurant||m<g.door?x:Math.max(x,g.door+g.half)
    const right=restaurant||m>g.door?x+dx:Math.min(x+dx,g.door-g.half)
    if(right-left>.006){
      field(b,left,right,a+.054,h,z+.011,glass,'balustrade')
      field(b,left,right,a-.26,a+.133,z+.043,iron,'metal')
      b.box((left+right)*.5,a+2.954,z+.039,right-left,.053,.087,iron,'metal')
    }
    for(const u of (i===n-1?[x,x+dx]:[x])){
      if(!restaurant&&Math.abs(u-g.door)<g.half-.001)continue
      b.box(u,(h+a)*.5,z+.034,.063,h-a+.08,.099,posts,'metal')
    }
    field(b,x+.049,x+dx-.047,a+.229,h-.494,inside+.054,
      shade(i%4===1?wood:warm,i%4===1?.324:.398),'archLantern',[.547,.985,.968,.763])
    if(restaurant){
      b.box(m,a+.534,inside+1.371,dx,.827,.738,shade(0xab6337,.173),'archLantern')
      b.box(m,a+1.001,inside+1.329,dx,.089,.867,shade(brass,.266),'archLantern')
    }else if(i===4||i===5||i===2)reception(b,m,dx-.018,a,inside+1.298)
    else if(i%2===1)seating(b,m,a,inside+2.936)
    if(b.level)continue
    const v=inside+2.189,y=h-(restaurant?1.55:.803)
    b.pipe([m,y,v],[m,h,v],.009,posts,'metal',.009,5,false)
    b.pipe([m,y-.218,v],[m,y+.012,v],.212,brass,'metal',.123,12,false)
    b.pipe([m,y-.219,v],[m,y-.216,v],.207,warm,'archLantern',.207,12)
    for(let j=0;j<(restaurant||i%3===1?6:1);j++){
      const u=x+dx*(j+.5)/6
      b.box(u,(a+h)*.5,inside+.173,.039,h-a-.329,.084,shade(bronze,.157),'archLantern')
    }
    if(!restaurant)continue
    for(let j=0;j<3;j++){
      const y=a+1.149+j*.461
      b.box(m,y,inside+.323,dx,.031,.286,wood)
      for(let k=0;k<9;k++){
        const u=x+dx*(k+.59)/10
        const h=.183+.029*((k*7+i*13+j*5)%5)
        const tint=[0x4d553a,0x693c26,0x865229,0xc49766,0x313b3a][(i*3+k+j)%5]
        field(b,u-.05,u+.05,y+.015,y+h,inside+.444,tint)
        field(b,u-.019,u+.019,y+h,y+h+.074,inside+.444,tint)
        field(b,u-.047,u+.047,y+.055,y+.137,inside+.454,shade(0xf8dbb5,.131),'archLantern')
      }
    }
  }
}

function canopy(b){
  const {left:l,right:r,back:d,head:h}=g,c=(l+r)*.5
  const f=1.827
  b.box(c,h+.086,d*.5,r-l,.171,-d,iron,'metal')
  b.box(c,h+.061,f-.049,r-l,.151,.104,posts,'metal')
  if(b.level>1)return
  for(const z of [d+.423,-.216,.817])
    b.box(c,h-.064,z,r-l,.145,.074,iron,'metal')
  b.face('balustrade',0x7e9c9a,[l,h+.092,f],[r,h+.092,f],[r,h+.092,0],[l,h+.092,0])
  for(let j=0;j<=22;j++){
    const x=l+(r-l)*j/22
    b.box(x,h+.028,f*.5,.063,.16,f+.014,posts,'metal')
    if(j===22)continue
    const mid=x+(r-l)/44
    b.pipe([mid,h-.137,-.216],[mid,h-.151,-.216],.067,glow,'archLantern',.067,9,true)
    if(!b.level){
      b.pipe([mid,h-.137,.814],[mid,h-.151,.814],.049,glow,'archLantern',.049,8,true)
      b.pipe([x,h+.067,f-.059],[x,h+1.434,.146],.018,iron,'metal',.018,5)
    }
  }
  for(let i=1;i<=5;i++){
    const x=l+(r-l)*(i-.5)/5
    stationStrip(b,x,h-.029,-1.44,1.603,.036,.099,glow,grandGrade(x,-1.44))
  }
  if(!b.level)for(let i=1;i<21;i++){
    const v=d+.44+i*.132
    b.box(c,h-.027,v,r-l,.041,.062,wood)
  }
  const y=h-.501
  b.box(g.door,y,.339,4.97,.618,.26,iron,'metal')
  b.label('GRAND   HOTEL',g.door,y,.475,3.965,.401,0xf9eddf,0x191d1e,'backlit')
  for(const x of [g.door-1.984,g.door+1.984])
    b.box(x,h-.203,.338,.093,.43,.084,iron,'metal')
  for(const x of g.posts){
    const base=grandGrade(x,-.341)
    b.pipe([x,base-.107,-.341],[x,h,-.341],.207,posts,'metal',.207,b.level?10:21)
    for(const y of [base+.061,base+.916,h-.186])
      b.pipe([x,y-.028,-.341],[x,y+.023,-.341],.218,brassEdge,'metal',.218,b.level?10:21)
  }
}

function cladding(b,l,r,top){
  const h=g.head+.079,band=47.52
  field(b,l,r,h-.081,top,0,b.level>1?copper:joint)
  if(b.level>1){
    field(b,l,r,band,top,.015,patina)
    return
  }
  const exposed=band-.355
  const rows=21,n=10,pitch=(exposed-h)/rows
  for(let i=0;i<rows;i++){
    const y=h+i*pitch,f=.105+.014*Math.sin(i*335.213)
    if(b.level){
      field(b,l,r,y+.038,y+pitch,f,copper,'metal')
      continue
    }
    const w=(r-l)/n
    for(let j=0;j<=n;j++){
      const x=l+j*w-w*.5*(i%2),a=Math.max(x,l),u=Math.min(x+w,r)
      if(u-a<.048)continue
      const tint=shade(copper,.804+.124*Math.sin(612.72*j+523.174*i))
      field(b,a+.008,u-.008,y+.044,y+pitch,f,tint,'metal',[.853,.853,1,1])
      b.face('metal',tint,[a,y+.044,.002],[u,y+.044,.002],[u,y+.044,f],[a,y+.044,f])
      b.face('metal',tint,[a,y+pitch,f],[u,y+pitch,f],[u,y+pitch,.002],[a,y+pitch,.002])
    }
  }
  b.box((l+r)*.5,band-.101,.211,r-l,.202,.49,iron,'metal')
  b.box((l+r)*.5,top-.098,.106,r-l+.034,.195,.277,joint,'roof')
  // Broad green oxide plates with narrow, folded standing seams.
  const dx=(r-l)/17,dy=(top-band)/4
  for(let i=0;i<17;i++){
    const u=l+i*dx
    for(let j=0;j<4;j++){
      const y=band+j*dy
      const c=shade(patina,.978+.055*Math.sin(128.77*i+726.32*j))
      field(b,u+.007,u+dx-.008,y+.009,y+dy-.008,.136,c,'metal')
    }
    if(!b.level){
      b.box(u,band+(top-band)*.5,.138,.032,top-band,.073,patina,'metal')
      const x=u+dx*.5
      b.box(x,band-.216,.294,.387,.04,.205,0xffecd3,'archLantern')
    }
  }
  // Bronze and dark steel reveals around the two airbridge connections.
  for(const [x,w,low,head] of [[.513,4.137,38.203,42.233],[-21.956,5.89,42.878,47.112]]){
    const y=(low+head)/2
    for(const sign of [-1,1]){
      b.box(x+(w*.5+.128)*sign,y,.161,.241,head-low+.29,.47,posts,'metal')
      b.box(x,y+sign*((head-low)*.5+.078),.161,w+.307,.169,.47,iron,'metal')
    }
  }
}

export function grandEntrance(b,e,top){
  const {left:l,right:r,head:h,back:d}=g
  const a=-e.w*.5,c=e.w*.5
  b.at(e.cx,0,e.cz,e.yaw,()=>{
    cladding(b,a,c,top)
    for(const [x,u] of [[a,l],[r,c]]){
      const y=grandGrade((x+u)*.5,0)
      lounge(b,x,u,.004,y,h-.436,true)
      b.box((x+u)*.5,h-.213,.063,u-x,.444,.193,iron,'metal')
      if(x===a&&b.level<2)b.label('MASU',-16.298,h-.209,.165,1.411,.332,0xf9ecdb,iron,'vinyl')
    }
    if(b.level<2){
      b.box(5.63,h-.424,d+.143,2.427,.624,.11,iron,'metal')
      b.label('CASSIA',5.63,h-.424,d+.204,1.718,.339,0xf9ecdb,iron,'vinyl')
    }
    apron(b)
    canopy(b)
    for(const [x,yaw] of [[l,Math.PI*.5],[r,-Math.PI*.5]])b.at(x,0,d*.5,yaw,()=>{
      field(b,d*.5,-d*.5,26.84,h,0,posts,'metal')
      if(b.level<2)for(let i=0;i<11;i++){
        const u=d*.5-d*(i+.5)/11
        b.box(u,h-2.704,.033,.204,5.435,.077,bronze,'metal')
      }
    })
    const y=grandGrade(g.door,d)
    lounge(b,l,r,d,y,h,false)
    if(!b.level){
      for(let i=0;i<=24;i++){
        const x=l+(r-l)*i/24
        b.box(x,h-.067,d-.982,.066,.117,1.936,bronze,'metal')
      }
    }
    vestibule(b)
  })
}
