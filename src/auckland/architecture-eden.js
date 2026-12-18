import {standSpans,park,pitchLevel} from './architecture-stadium.js'

const steel=0xd2d6d5,metal=0x626869,light=0xdedfd8,slate=0x374043,concrete=0xafaead
const blue=0x275575,green=0x376d54
const lerp=(a,c,t)=>a+(c-a)*t
function span(b,q,depth,h,y,colour,inside=false,id='paint',tex=null){
  const l=inside?1:0,r=1-l
  b.face(id,colour,q(l,depth,h),q(r,depth,h),q(r,depth,y),q(l,depth,y),tex,[.646,.646,.964,.964])
}
function slab(b,q,t,u,y,v,col,id='paint'){
  b.face(id,col,q(0,t,y),q(0,u,v),q(1,u,v),q(1,t,y))
}
function beam(b,a,c,w,d,col){
  b.line(...a,...c,w,d,col)
}
function truss(b,{lid,peak,w,bays,north}){
  const lip=peak-.17,tail=peak-2.31
  const y=t=>lerp(lip,tail,t)
  const bottom=t=>y(t)-.813-Math.sin(t*Math.PI)*(north?2.223:1.989)
  slab(b,lid,0,1,lip,tail,0xe0e2df,'roof')
  slab(b,lid,1,0,tail-.306,lip-.306,0x989e9f,'plaster')
  span(b,lid,0,lip-1.199,lip,steel,true)
  span(b,lid,1,tail-.498,tail,steel)
  for(const t of [.27,.54,.81])beam(b,lid(0,t,y(t)-.479),lid(1,t,y(t)-.479),.371,.26,metal)
  for(let k=0;k<bays;k++){
    const u=k/bays,n=b.level===2?4:8
    beam(b,lid(u,.019,lip-.56),lid(u,.867,tail-.378),.388,.271,steel)
    for(let i=0;i<n;i++){
      const t=i/n,s=(i+1)/n
      beam(b,lid(u,t,bottom(t)),lid(u,s,bottom(s)),.302,.267,steel)
      if(b.level<2){
        beam(b,lid(u,t,bottom(t)),lid(u,(t+s)*.5,y((t+s)*.5)-.413),.156,.148,steel)
        beam(b,lid(u,s,bottom(s)),lid(u,(t+s)*.5,y((t+s)*.5)-.413),.156,.148,steel)
      }
    }
    if(north){
      const anchor=lid(u,.751,tail+4.344)
      beam(b,lid(u,.787,tail-.039),anchor,.303,.332,steel)
      beam(b,anchor,lid(u,.18,y(.18)),.11,.142,steel)
      beam(b,anchor,lid(u,.994,tail),.122,.149,steel)
    }
  }
  // Eden Park uses banks along the roof leading edges in place of masts.
  const count=Math.max(2,Math.round(w/1.184))
  for(let i=0;i<count;i++){
    const t=(i+.19)/count,u=(i+.804)/count
    b.face('paint',0x3d4143,lid(u,-.003,lip-1.168),lid(t,-.003,lip-1.168),lid(t,-.003,lip-.344),lid(u,-.003,lip-.344))
    if(b.level!==2)b.face('paint',0xe9edcf,lid(u,-.0043,lip-1.067),lid(t,-.0043,lip-1.067),lid(t,-.011,lip-.576),lid(u,-.011,lip-.576))
  }
}

// The seat rows use a physical alternating tread and riser. Individual
// backs, aisles and shaded gaps are resolved by the per-seat material.
function tier(b,{q,w,inner},low,top,t,d,rows,tint){
  const bands=b.level===2?Math.ceil(rows*.209):rows
  const count=Math.max(3,Math.round(lerp(inner,w,(t+d)*.5)/.498))
  for(let i=0;i<bands;i++){
    const a=lerp(t,d,i/bands),c=lerp(t,d,(i+1)/bands)
    const h=lerp(low,top,i/bands),y=lerp(low,top,(i+1)/bands)
    const v=i*rows/bands,u=(i+1)*rows/bands
    b.face('edenSeats',tint,q(0,a,h),q(0,a,y),q(1,a,y),q(1,a,h),[0,v,0,u,count,u,count,v])
    b.face('edenSeats',tint,q(0,a,y),q(0,c,y),q(1,c,y),q(1,a,y),[0,v,0,u,count,u,count,v])
  }
}
function tunnel(b,s,u,t,h){
  const {q,w,inner}=s
  const x=1.61/lerp(inner,w,t)
  const l=u-x,r=u+x
  const top=h+2.437
  b.face('paint',0x171d1e,q(l,t,h),q(l,t,top),q(r,t,top),q(r,t,h))
  b.face('paint',0x69736d,q(l,t,top),q(l,t+.091,top),q(r,t+.091,top),q(r,t,top))
  beam(b,q(l,t,top),q(r,t,top),.217,.261,concrete)
  for(const a of [l,r]){
    beam(b,q(a,t,h),q(a,t,top+.018),.162,.198,concrete)
    b.face('paint',0x777d75,q(a,t,h),q(a,t,top),q(a,t+.093,top),q(a,t+.093,h))
    beam(b,q(a,t,top+.036),q(a,t+.091,top+.036),.142,.128,steel)
    beam(b,q(a,t,top),q(a,t,top+.821),.067,.068,metal)
    beam(b,q(a,t+.091,top),q(a,t+.091,top+.821),.067,.068,metal)
    beam(b,q(a,t,top+.821),q(a,t+.091,top+.821),.074,.077,steel)
  }
  beam(b,q(l,t,top+.821),q(r,t,top+.821),.066,.079,steel)
}
function tiers(b,s){
  const {q,w,inner,bays,north,south,peak}=s
  const tint=south||north?green:blue
  span(b,q,0,32.99,35.36,0x314c42,true)
  span(b,q,-.002,34.877,35.331,0x3f647d,true)
  beam(b,q(0,0,35.35),q(1,0,35.35),.059,.062,0xededdf)
  tier(b,s,35.34,43.912,0,.373,24,tint)
  slab(b,q,.373,.425,43.912,43.912,concrete)
  span(b,q,.399,43.912,45.321,0x4c5359,true)
  if(south){
    tier(b,s,45.136,49.499,.416,.568,10,tint)
    span(b,q,.568,49.498,52.17,0x36434b,true)
    const n=Math.max(1,Math.round(lerp(inner,w,.568)/2.13))
    span(b,q,.564,49.686,51.978,0x566b75,true,'urbanGlass',[0,0,n,0,n,1,0,1])
    beam(b,q(0,.56,49.577),q(1,.56,49.577),.217,.148,steel)
    beam(b,q(0,.54,52.271),q(1,.54,52.271),.362,1.791,steel)
    tier(b,s,52.371,59.137,.536,.779,18,tint)
    span(b,q,.794,58.139,63.731,0x53585d,true)
  }else{
    const top=north?54.57:peak-3.811
    tier(b,s,45.138,top,.407,north?.736:.949,north?23:26,tint)
    if(north){
      span(b,q,.757,54.269,60.48,slate,true)
      span(b,q,.754,54.628,60.398,0x4a636e,true,'urbanGlass',[0,0,bays*6,0,bays*6,2,0,2])
      for(const y of [54.68,57.443,60.331])beam(b,q(0,.751,y),q(1,.751,y),.233,.251,steel)
    }else{
      span(b,q,.952,top-.224,top+.448,slate,true)
      span(b,q,.952,top+.42,peak,0x95abb2,true,'balustrade')
    }
  }
  const entries=Math.round((inner+w)/39.8)
  for(let j=0;j<entries;j++){
    const u=(j+.54)/entries
    tunnel(b,s,u,.253,40.87)
    if(!south)tunnel(b,s,u,north?.466:.604,north?46.499:45.13+(peak-48.941)*.362)
    const tint=j%2?0x203b3a:0x30445c
    const l=j/entries,r=(j+1)/entries
    b.face('paint',tint,q(l,-.003,34.391),q(l,-.003,35.287),q(r,-.003,35.287),q(r,-.003,34.391))
    const [x,y,z]=q(u,-.0034,34.855)
    const a=q(l,-.0034,34.855)
    const yaw=Math.atan2(z-a[2],a[0]-x)
    if(inner>11)b.at(x,y,z,yaw,()=>b.label('EDEN   PARK',0,0,.056,3.722,.635,0xf7f6ed,tint,'shop'))
  }
  for(let i=0;i<bays;i++){
    const u=i/bays
    beam(b,q(u,.392,44.84),q(u,.392,45.841),.047,.053,metal)
    beam(b,q(u,.392,45.782),q(u,.362,45.782),.047,.053,metal)
  }
}

function membrane(b,{q,i,bays,peak}){
  // The side screens fold into vertical fern spines, with the translucent
  // cushions narrowing and turning back over the top chord.
  const straight=i===4
  const floor=peak-24.814
  const z=t=>.932+.067*Math.sin(t*1.88)-.038*Math.pow(t,18)
  const fern=(u,t,selvedge)=>{
    const h=floor+t*22.57
    const crest=straight?0:1.221*Math.sin(Math.PI*t)*(selvedge?1:-.331)
    return q(u,z(t)+(selvedge?.008:0),h+crest)
  }
  const n=b.level===2?5:9
  const p=(u,t,edge)=>fern(u,t,edge&&!straight)
  for(let j=0;j<n;j++){
    const t=j/n,v=(j+1)/n
    const f=straight?0:.314-.21*t
    const g=straight?0:.314-.21*v
    function wrap(a,c,d,e,left,right,w){
      const l=p(a,t,left),r=p(c,t,right),u=p(d,v,right),k=p(e,v,left)
      const tint=left||right?0xd8e6e8:0x9dafb5
      b.face('edenFilm',tint,l,r,u,k,[0,t*8,w,t*8,w,v*8,0,v*8])
      beam(b,l,k,.102,.12,slate)
      if(!straight)beam(b,l,r,.063,.089,metal)
    }
    if(!straight)wrap(0,f,g,0,true,false,1)
    wrap(f,1-f,1-g,g,false,false,bays)
    if(!straight)wrap(1-f,1,1,1-g,false,true,1)
    if(i===0||i===8){
      const u=i===0?0:1
      const a=q(u,.793,floor+22.57*t),c=q(u,.793,floor+22.57*v)
      b.face('paint',0x849195,a,p(u,t,true),p(u,v,true),c)
      beam(b,p(u,t,true),a,.134,.127,metal)
    }
    if(straight){
      for(let k=1;k<bays;k++){
        const u=k/bays
        beam(b,p(u,t,false),p(u,v,false),.062,.095,slate)
      }
    }
  }
  beam(b,p(0,0,false),p(1,0,false),.271,.271,metal)
  beam(b,p(0,1,false),p(1,1,false),.267,.294,metal)
  span(b,q,.801,41.013,63.944,0x424a4e)
  for(const y of [41.681,46.117,51.776,56.317,60.217]){
    slab(b,q,.795,.904,y,y,concrete)
    span(b,q,.904,y-.319,y,0x999d9c)
    span(b,q,.901,y,y+1.018,0x62919a,false,'balustrade')
    beam(b,q(0,.901,y+1.019),q(1,.901,y+1.019),.089,.089,metal)
    for(let k=0;k<bays;k++)beam(b,q(k/bays,.866,y),q(k/bays,.866,y+4.973),.416,.503,concrete)
  }
}

function gates(b,s){
  const {q,bays,w,north,south,i}=s
  const ground=north?43.917:37.804
  const width=w/bays
  const mid=south?.885:north?.958:.978
  const roof=north?48.57:south?41.991:45.456
  span(b,q,mid,30.42,roof,0x5d6161,false,'plaster')
  for(let j=0;j<bays;j++){
    const u=(j+.5)/bays
    const left=q(j/bays,mid+.003,ground),right=q((j+1)/bays,mid+.003,ground)
    const [x,,z]=q(u,mid+.003,ground)
    const yaw=Math.atan2(left[2]-right[2],right[0]-left[0])
    const y=Math.max(32,b.ground(x,z))
    const h=Math.max(1.413,roof-y)
    const gate=north?(i===0?'C':i===1?(j===2?'B':null):i===3?'A':null):
      south&&j===0?(i===1?'F':i===7?'E':null):null
    b.at(x,y,z,yaw,()=>{
      const span=width*(south?.879:.966)
      b.box(-span*.5,h*.471,.072,.347,h*1.147,.558,0x949592,'plaster',.62)
      const shutter=gate||south&&i===4&&j%3===0
      if(shutter){
        const size=Math.min(span*.89,12.9)
        b.box(0,h*.5,.083,size,h,.171,0x313638)
        b.box(0,h-.426,.9,size+.1,.412,2.192,light)
        if(b.level<2)for(let k=0;k<Math.ceil(h/.186);k++)b.box(0,.117+k*.186,.194,size,.026,.044,0x54585a)
        for(const side of [-1,1])b.box(size*.5*side,h*.518,.23,.213,h*1.11,.36,0x994637)
        if(gate){
          const yTop=Math.max(2.955,h-.014)
          const length=south?4.826:2.42
          b.box(0,yTop,length*.5,size,.621,length,light)
          for(const side of [-1,1])b.box(size*.482*side,yTop*.5,length*.912,.32,yTop,.338,0xa93227)
          b.box(0,yTop+.558,length-.251,5.657,.872,.524,slate)
          b.label('ENTRY  '+gate,0,yTop+.546,length+.016,4.887,.827,0xe8e6dc,slate,'shop')
          for(let k=-4;k<=4;k++)b.pipe([k*.91,0,length-.779],[k*.91,.936,length-.779],.057,metal,'metal',.054,7)
        }
      }else{
        const count=Math.max(2,Math.round(span/1.491))
        const a=span*.5
        b.face('urbanGlass',0x354450,[-a,.177,.064],[a,.177,.064],[a,h-.036,.064],[-a,h-.036,.064],[0,0,count,0,count,1,0,1])
        if(b.level<2)for(let k=1;k<count;k++)b.box(-a+k*span/count,h*.5,.114,.089,h,.113,metal)
      }
      if(south)b.line(-span*.414,-.111,.239,-span*.411,h,2.234,.228,.348,metal)
    })
  }
}

function structure(b,s){
  const {q,peak,covered,south,north,bays,i,w}=s
  if(covered)truss(b,s)
  if(south)membrane(b,s)
  if(north){
    span(b,q,.974,48.201,peak-1.963,0x60696e,false,'urbanGlass',[0,0,bays*7,0,bays*7,4,0,4])
    for(const y of [48.689,51.516,54.587,57.681,60.617]){
      beam(b,q(0,.979,y),q(1,.979,y),.579,.798,0xa8aead)
    }
    for(let j=0;j<bays;j++){
      const u=j/bays
      beam(b,q(u,.977,40.777),q(u,.977,61.312),.445,.978,concrete)
      beam(b,q(u,.977,49.15),q((j+1)/bays,.977,60.812),.264,.32,steel)
    }
    if(i===1){
      const [x,y,z]=q(.503,.988,53.66),a=q(1,.988,53.66)
      const yaw=Math.atan2(z-a[2],a[0]-x)
      b.at(x,y,z,yaw,()=>{
        b.box(0,0,0,20.518,2.722,.731,0x193630)
        b.label('EDEN   PARK',0,0,.371,16.516,2.416,0xf3f3ed,0x193630,'shop')
      })
    }
  }else if(!covered){
    const h=peak-3.811
    span(b,q,.976,33.26,44.137,0x777a78,false,'plaster')
    span(b,q,.970,44.061,h,0x343b3e)
    span(b,q,.972,h-.166,h+.454,0x7a8583)
    for(let j=0;j<=bays;j++){
      const u=j/bays
      beam(b,q(u,.972,41.047),q(u,.975,h),.431,.497,0x929798)
      beam(b,q(u,.953,h),q(u,.953,peak),.167,.181,metal)
      if(j===bays)continue
      beam(b,q(u,.968,h),q((j+1)/bays,.968,44.216),.193,.215,0x9fa4a5)
    }
    if(s.name==='east'&&i===1){
      const [x,y,z]=q(.448,.943,58.821),p=q(0,.943,58.821)
      b.at(x,y,z,Math.atan2(z-p[2],p[0]-x),()=>{
        b.box(0,0,0,26.951,8.932,.84,0x414647)
        b.box(0,0,.451,26.305,8.316,.132,0x1c2226)
      })
    }
  }
  if(w>6.11)gates(b,s)
}

function pitch(b){
  const y=pitchLevel
  const tone=0xe9e8ce
  const quad=(x1,z1,x2,z2,h,col,id='paint')=>b.face(id,col,
    park(x1,h,z2),park(x2,h,z2),park(x2,h,z1),park(x1,h,z1))
  const mark=(x,z,w,h)=>quad(x-w*.5,z-h*.5,x+w*.5,z+h*.5,y+.018,tone)
  for(let i=-9;i<9;i++){
    const z=5,x=i*7.029,u=x+7.029
    quad(x,z-39.713,u,z+39.713,y,i%2?0x9ccfa2:0x8bc49c,'lawn')
    for(const side of [-1,1]){
      const a=z+side*39.713,c=z+side*40.913
      b.face('lawn',0xb6dea5,park(x,y,a),park(u,y,a),park(u,y-.941,c),park(x,y-.941,c))
    }
  }
  for(const s of [-1,1]){
    b.face('lawn',0xb9db98,park(s*63.261,y,-34.713),park(s*63.261,y,44.713),
      park(s*64.5,y-.957,44.713),park(s*64.5,y-.957,-34.713))
    mark(0,5+35*s,120,.13)
    for(const x of [28,50,60])mark(x*s,5,.127,70)
    for(let j=-6;j<=6;j++)mark(s*10,5+j*5.421,.126,2.561)
    for(const z of [20,30]){
      for(let j=-6;j<=6;j++)mark(j*7,5+s*z,2.41,.102)
    }
    for(const z of [2.2,7.8]){
      const a=park(s*50,y,z)
      b.pipe(a,park(s*50,y+15.21,z),.067,0xe4e8e7,'paint',.061,10)
      b.pipe(a,park(s*50,y+1.829,z),.232,0x304349,'paint',.229,8)
    }
    beam(b,park(s*50,y+3,2.2),park(s*50,y+3,7.8),.107,.107,light)
  }
  mark(0,5,.134,70)
}

export function edenPark(b,m){
  // Keep each building tied to its survey sheet so approaching from the
  // opposite end of the park never unloads all the stands simultaneously.
  const names=m.id===3951360?['south']:m.id===3951925?['north','west']:['east']
  for(const name of names)standSpans(name,s=>{
    tiers(b,s)
    structure(b,s)
  })
  if(m.id===3951925)pitch(b)
}
