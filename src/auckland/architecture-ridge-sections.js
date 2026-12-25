// One measured cross section drives the roof, eave heights, end walls
// and the same silhouette in the regional mesh. Only the closest level
// models the lip of each weatherboard and the thickness of fretwork.
import {ridgeGrounds} from './architecture-ridge-gardens.js'
import {frame} from './architecture-frame.js'
import {roomCoordinates} from './architecture-rooms.js'
import {ridgeSite,ridgePoint} from './architecture-ridge-plan.js'

const white=0xe9e6dc,shadow=0x51493b,metal=0x858785
function make(b,s){
  const f=frame(b,s.axis,0),fine=b.level===0,mid=b.level<2
  const pt=([u,y,v])=>{
    const [x,z]=ridgePoint(s,u,v)
    return [x,y,z]
  }
  const box=(x,y,v,w,h,d,c,cap=c,base=false)=>f.box(x,y,-v,w,h,d,c,cap,base)
  const line=(a,c,w,color,depth=w)=>f.line([a[0],a[1],-a[2]],[c[0],c[1],-c[2]],w,color,depth)
  function face(color,a,c,d,e,mat='paint',uv,ao){
    const old=b.mode
    if(f.far)b.mode=mat==='roof'||mat==='archSlate'?19:mat==='brick'?24:18
    b.face(mat,color,pt(a),pt(c),pt(d),e&&pt(e),uv,ao)
    if(f.far)b.mode=old
  }
  return {b,s,pt,face,box,line,fine,mid,far:f.far}
}

// Courses have a common origin at each floor, even on strips split at a
// reveal. Clip to the gable rake in elevation space before projecting.
function clad(g,pos,l,r,h0,h1,h2,tone){
  if(r-l<.0001||Math.max(h1,h2)<h0+.0001)return
  const {s,face,fine,mid}=g
  const panel=(p,q,a,b,c,d,m,n,col=tone,ao)=>{
    if(b<=a&&d<=c)return
    const A=pos(p,a,m),B=pos(q,c,m),C=pos(q,d,n),D=pos(p,b,n)
    if(b-a<.0001)return face(col,A,B,C)
    if(d-c<.0001)return face(col,A,B,D)
    face(col,A,B,C,D,'paint',null,ao)
  }
  const at=x=>h1+(h2-h1)*(x-l)/(r-l)
  if(!mid)return panel(l,r,h0,h1,h0,h2,0,0,tone,[.79,.79,.93,.93])
  if(s.timber){
    panel(l,r,h0,h1,h0,h2,0,0)
    const w=.228
    for(let k=Math.ceil(l/w);k*w<r-.013;k++){
      const x=k*w,y=at(x)
      if(y<=h0+.014)continue
      panel(x,x+.012,h0,y,h0,at(x+.012),.004,.004,0xa39980)
      if(fine)panel(x+.012,Math.min(x+.026,r),h0,at(x+.012),h0,at(Math.min(x+.026,r)),.006,.006,0xf4eee0)
    }
    return
  }
  const pitch=.1715,t=Math.min(h1,h2),high=Math.max(h1,h2)
  const limit=y=>l+(r-l)*(y-h1)/(h2-h1)
  for(let j=Math.floor((h0-s.deck)/pitch);j*pitch+s.deck<high-.00001;j++){
    const a=s.deck+j*pitch,y=Math.max(h0,a),z=Math.min(high,a+pitch)
    if(z-y<.00001)continue
    const depth=v=>fine?.026-.016*(v-a)/pitch:.015
    const row=(m,n)=>{
      if(n-m<.00001)return
      const p=m>t&&h1<h2?limit(m):l,q=m>t&&h2<h1?limit(m):r
      const u=n>t&&h1<h2?limit(n):l,v=n>t&&h2<h1?limit(n):r
      const A=pos(p,m,depth(m)),B=pos(q,m,depth(m)),C=pos(v,n,depth(n)),D=pos(u,n,depth(n))
      face(tone,A,B,C,Math.abs(u-v)<.0001?null:D,'paint',null,[1,.996,.87,.87])
      if(fine&&m===a)face(0xa4977c,pos(p,m,.009),pos(q,m,.009),B,A)
    }
    if(y<t&&t<z){row(y,t);row(t,z)}
    else row(y,z)
  }
}

// The opening is a hole in the siding, including four inner returns.
// Panes stay on the shared residential parallax/night-light path.
function light(g,pos,l,r,bottom,top,cols,rows,door=false){
  const {b,face,pt,mid,fine,s,far}=g
  const trim=s.timber?0xc58a41:0x442429
  const sash=s.timber?0xcf9750:0x977c67
  const flat=(a,c,h,t,d,col,mat='paint',uv)=>face(col,pos(a,h,d),pos(c,h,d),pos(c,t,d),pos(a,t,d),mat,uv)
  if(!mid){
    flat(l,r,bottom,top,.007,trim)
    if(!door)flat(l+.075,r-.075,bottom+.07,top-.07,.012,0x445053)
    return
  }
  function trimBox(a,c,h,t,z,d,col){
    flat(a,c,h,t,d,col)
    face(col,pos(a,h,z),pos(a,h,d),pos(a,t,d),pos(a,t,z))
    face(col,pos(c,h,d),pos(c,h,z),pos(c,t,z),pos(c,t,d))
    face(col,pos(a,t,d),pos(c,t,d),pos(c,t,z),pos(a,t,z))
    face(col,pos(a,h,z),pos(c,h,z),pos(c,h,d),pos(a,h,d))
  }
  const jamb=door?.067:.061,head=door?.086:.073
  const sill=bottom+(door?.018:.069),lintel=top-head
  const a=l+jamb,c=r-jamb,w=c-a,t=door&&!s.timber?-.235:-.096
  const colour=door&&!s.timber?0x362024:trim
  trimBox(l-.043,a,bottom,top,t,.052,colour)
  trimBox(c,r+.043,bottom,top,t,.052,colour)
  trimBox(l-.066,r+.066,lintel,top+.043,t,.064,colour)
  trimBox(l-.073,r+.073,bottom-.023,sill,t,door?.077:.106,colour)
  if(fine){
    flat(l-.074,r+.074,top+.043,top+.063,.068,s.timber?0xf3efdf:0xab9172)
    flat(a,c,sill,sill+.018,.091,s.timber?0xb89562:0x26191a)
  }
  if(door&&!s.timber){
    // Open at the time of the photograph. End the recess inside the
    // existing solid building, behind its panelled wooden door.
    const inside=t-.486
    flat(a,c,sill,lintel,inside,0x201d1a)
    face(0x60503d,pos(a,sill,t),pos(c,sill,t),pos(c,sill,inside),pos(a,sill,inside))
    face(0x3a342c,pos(a,lintel,t),pos(c,lintel,t),pos(c,lintel,inside),pos(a,lintel,inside))
    for(const x of [a,c])
      face(0x54483a,pos(x,sill,t),pos(x,sill,inside),pos(x,lintel,inside),pos(x,lintel,t))
    const hinge=a+.015,angle=.369
    const leaf=(x,y,d=0)=>pos(hinge+angle*x+d,y,-.029-.894*x)
    const panel=(l,r,h,p,d,col)=>face(col,leaf(l,h,d),leaf(r,h,d),leaf(r,p,d),leaf(l,p,d))
    const end=w*.87
    panel(0,end,sill,lintel,0,0x604434)
    if(fine){
      for(const x of [0,end])
        face(0x9a7753,leaf(x,sill),leaf(x,sill,.038),leaf(x,lintel,.038),leaf(x,lintel))
      for(const [lo,hi] of [[sill+.139,sill+.778],[sill+.901,lintel-.128]])
        for(const p of [0,1]){
          const l=.055+p*end*.5,r=(p+1)*end*.5-.055
          panel(l,r,lo,hi,.008,0x392921)
          panel(l+.018,r-.018,lo+.024,hi-.024,.011,0x865e3f)
        }
      const q=leaf(end-.059,sill+.86,.069)
      g.box(q[0],q[1],q[2],.054,.07,.052,0xd2ac63)
    }
    return
  }
  const u=a+.052,v=c-.052,lo=door?bottom+1.101:sill+.042,hi=lintel-.041
  if(door){
    flat(a,c,sill,lo,t+.006,trim)
    for(const j of [.25,.75]){
      const x=a+j*w
      trimBox(x-.186*w,x+.186*w,sill+.164,lo-.174,t+.005,t+.024,0xb47c3c)
      flat(x-.162*w,x+.162*w,sill+.184,lo-.194,t+.029,0xcc9049)
    }
    trimBox(a+.018,a+.058,bottom+.94,bottom+1.017,t+.01,t+.097,0x5e4e38)
  }
  trimBox(a,u,sill,lintel,t-.012,t+.047,sash)
  trimBox(v,c,sill,lintel,t-.012,t+.047,sash)
  flat(u,v,hi,lintel,t+.024,sash)
  flat(u,v,lo-.046,lo,t+.024,sash)
  const from=b.batches?.get('housePane')?.u.length||0
  flat(u,v,lo,hi,t,0x576169,'housePane',[0,0,1,0,1,1,0,1])
  const centre=pt(pos((u+v)*.5,lo,t))
  if(!far&&b.batches)roomCoordinates(b,from,{id:s.id,period:'villa'},{x:centre[0],y:centre[2],glassBars:cols===2?1:0})
  for(let k=1;k<cols;k++){
    const x=u+(v-u)*k/cols,lip=s.timber?.028:.012
    trimBox(x-lip,x+lip,lo,hi,t+.003,t+.045,sash)
  }
  for(let k=1;k<rows;k++){
    const h=lo+(hi-lo)*k/rows,lip=s.timber?.012:.021
    trimBox(u,v,h-lip,h+lip,t+.011,t+.034,sash)
  }
}

function height(section,t){
  for(let k=1;k<section.length;k++){
    const [u,a]=section[k-1],[v,c]=section[k]
    if(t<=v||k===section.length-1)return a+(c-a)*(t-u)/(v-u)
  }
}

// Opening coordinates increase left to right on each photographed face.
// End walls run along the depth axis, retaining every break in the rake.
function wall(g,u,v,du,dv,length,upper,openings=[],deck=g.s.deck){
  const {s,face,fine,mid}=g
  const pos=(x,h,depth=0)=>[u+du*x+dv*depth,h,v+dv*x-du*depth]
  const tone=s.timber?0xe4dcbe:0xd8ccab
  const cuts=[0,length,...upper.map(q=>q[0])]
  const holes=openings.map(([x,w,a,c,n=2,m=2,door=false])=>{
    const l=x-w*.5,r=x+w*.5
    cuts.push(l,r)
    return [l,r,a+deck,c+deck,n,m,door]
  })
  const sorted=Array.from(new Set(cuts)).filter(x=>x>=0&&x<=length).sort((a,b)=>a-b)
  for(let k=1;k<sorted.length;k++){
    const l=sorted[k-1],r=sorted[k],t=(l+r)*.5
    const edge=x=>height(upper,x)-.045
    const opening=holes.find(([a,b])=>a<t&&t<b)
    if(!opening)clad(g,pos,l,r,deck,edge(l),edge(r),tone)
    else{
      const [,,y,h]=opening
      if(y>deck+.002)clad(g,pos,l,r,deck,y,y,tone)
      clad(g,pos,l,r,h,edge(l),edge(r),tone)
    }
  }
  for(const hole of holes)light(g,pos,...hole)
  const bottom=s.levels[0]*.1-1.05
  face(s.timber?0x87725a:0xaaa189,pos(0,bottom),pos(length,bottom),pos(length,deck),pos(0,deck),'paint',null,[.43,.43,.93,.93])
  if(mid){
    for(let j=0;j<length-.015;j+=.109){
      const t=Math.min(j+.094,length)
      face(0xb6ab91,pos(j,bottom,.008),pos(t,bottom,.008),pos(t,deck,.008),pos(j,deck,.008))
    }
  }
  if(mid){
    for(const a of [0,length-.075])
      face(white,pos(a,deck-.056,.033),pos(a+.075,deck-.056,.033),pos(a+.075,height(upper,a+.075)-.033,.033),pos(a,height(upper,a)-.033,.033))
    if(fine)g.line(pos(0,deck-.013,.027),pos(length,deck-.013,.027),.062,0xe5e1d8,.05)
  }
}

function shell(g){
  const {s}=g,{left:l,right:r,front:a,back:c,section:p,timber}=s
  const w=r-l,d=c-a,flat=(n,h)=>[[0,h],[n,h]]
  const front=timber?[[1.739,1.084,.63,2.049,2,4],[3.464,.838,0,2.071,2,2,true],[5.226,1.084,.63,2.049,2,4]]:
    [[2.32,1.134,.742,2.275,2,2],[4.766,1.032,0,2.331,1,1,true],[6.866,1.018,.761,2.275,2,2]]
  const east=timber?[]:[[3.679,.924,.779,2.224],[6.36,.964,.779,2.224],[9.619,.967,.779,2.263],[11.936,.694,1.175,2.049,1,2]]
  // The concealed elevations have no dependable joinery observation.
  // Keep them closed where a real aperture cannot be located.
  wall(g,l,a,1,0,w,flat(w,height(p,a)),front)
  wall(g,r,a,0,1,d,p.map(([v,y])=>[v-a,y]),east)
  // The front photograph also resolves two complete sash outlines
  // on the return. Width is weakly constrained at this grazing angle.
  const west=timber?[]:[[c-3.86,.99,.716,2.314],[c-6.78,.979,.716,2.314]]
  wall(g,l,c,0,-1,d,p.map(([v,y])=>[c-v,y]).reverse(),west)
  wall(g,r,c,-1,0,w,flat(w,height(p,c)),s.rear?[[1.187,1.04,.577,1.949,2,2]]:[],s.landing?.[3])
  // Close the depth of the lapped cladding at both returns. Face
  // strips alone leave a see-through vertical seam at grazing angles.
  function corner(x,v,y,h){
    g.box(x,y-.087,v,.094,h-y-.014,.094,white)
  }
  for(const x of [l,r]){
    corner(x,a,s.deck,height(p,a))
    corner(x,c,s.landing?.[3]??s.deck,height(p,c))
  }
  if(s.rear){
    const [x,z,v]=s.rear
    const y=h=>19.6035-.171*h
    const end=[[0,y(c)],[v-c,y(v)]]
    const floor=s.landing[3]
    for(const t of [x,z])corner(t,v,floor,y(v))
    wall(g,z,c,0,1,v-c,end,[[.751,.845,0,1.753,1,1,true]],floor)
    wall(g,x,v,0,-1,v-c,[[0,y(v)],[v-c,y(c)]],[],floor)
    wall(g,z,v,-1,0,z-x,flat(z-x,y(v)),[],floor)
  }
}

// Each pair of measured breakpoints describes one uninterrupted surface.
// Preserve an independent downslope coordinate and the break at the back
// lean-to. Timber shingles have narrower exposed rows than stone slate.
function cover(g,left,right,profile,wood=false,porch=false){
  const {s,face,box,line,mid,far,fine}=g,w=right-left
  for(let j=1;j<profile.length;j++){
    const [v,a]=profile[j-1],[q,c]=profile[j]
    const len=Math.hypot(q-v,c-a),height=wood?.143:.615,level=wood?.21:.615
    const V=len/height*(wood?.289/.615:1),U=w/level*(wood?.216/.615:1)
    const low=c>a?0:V,high=c>a?V:0
    const A=[left,a,v],B=[right,a,v],C=[right,c,q],D=[left,c,q]
    face(wood?0x867766:porch?0xbec4c4:0xd6dbd9,A,B,C,D,wood&&!far?'archSlate':'roof',[0,low,U,low,U,high,0,high])
    const at=(p,h)=>[p[0],p[1]-h,p[2]]
    if(!far)face(0xc1b7a0,at(D,.077),at(C,.077),at(B,.077),at(A,.077))
    const fascia=porch?.116:.168
    for(const x of [left,right]){
      const H=[x,a,v],I=[x,c,q]
      if(x===left)face(white,H,I,at(I,fascia),at(H,fascia))
      else face(white,I,H,at(H,fascia),at(I,fascia))
      if(mid){
        const out=x===left?x-.01:x+.01
        line([out,a-.016,v],[out,c-.016,q],.031,wood?0x635648:metal,.043)
        if(fine)line([out,a-fascia+.02,v],[out,c-fascia+.02,q],.023,0xded9cd,.029)
      }
    }
    const eave=(z,y,facing)=>{
      box((left+right)*.5,y-.12,z,w,.121,.057,white,white,true)
      if(!mid)return
      const lip=z+.06*facing
      line([left,y-.04,lip],[right,y-.04,lip],.082,wood?0xa6967d:metal,.094)
      line([left-.02,y+.002,lip+.046*facing],[right+.02,y+.002,lip+.046*facing],.025,white)
    }
    if(j===1)eave(v,a,-1)
    if(j===profile.length-1&&!porch)eave(q,c,1)
    if(j<profile.length-1&&c>a&&profile[j+1][1]<c){
      if(mid)line([left-.033,c-.013,q],[right+.033,c-.013,q],.096,wood?0x635749:0xbdc6c7,.153)
      if(fine&&!wood)for(const x of [left,right]){
        box(x,c-.22,q,.064,.596,.06,white)
        line([x,c+.035,q],[x,c+.666,q],.028,white)
        box(x,c+.232,q,.075,.065,.074,white)
      }
    }
  }
}

function stack(g,[x,v,w,d,top]){
  const {s,face,box,fine,mid}=g,h=s.timber?s.levels[0]/10-.43:height(s.section,v)-.468
  const l=x-w/2,r=x+w/2,a=v-d/2,c=v+d/2
  const corners=[[l,a],[r,a],[r,c],[l,c]]
  for(let i=0;i<4;i++){
    const [x,z]=corners[i],[u,q]=corners[(i+1)%4],W=Math.hypot(u-x,q-z)
    face(0xb7b7a4,[x,h,z],[u,h,q],[u,top,q],[x,top,z],'brick',[0,0,W/1.052,0,W/1.052,(top-h)/1.067,0,(top-h)/1.067])
  }
  box(x,top-.122,v,w+.078,.102,d+.081,0x7e4934,0x604c40)
  box(x,top-.027,v,w+.043,.028,d+.044,0x693d30,0x443630)
  if(!mid)return
  if(!s.timber){
    const y=height(s.section,v)
    for(const t of [x-w*.5,x+w*.5])g.line([t,height(s.section,a)-.025,a],[t,height(s.section,c)-.025,c],.084,metal,.112)
    box(x,y+.005,v,w+.013,.056,d+.024,metal)
  }
  if(fine)for(const k of [-1,1]){
    box(x+k*w*.5,top-.276,v,.022,.063,d+.018,0x715345)
    box(x,top-.276,v+k*d*.5,w,.063,.023,0x715345)
  }
}

function veranda(g){
  const {s,box,line,face,fine,mid,far}=g
  const {left:l,right:r,front:a,edge:v,deck:h,posts,timber}=s
  const [left,right,n,rise,run]=s.step
  const board=timber?0x9b815e:0x806558
  const plank=timber?0xb49d7b:0x786661
  const top=height(s.porch,v)-.135
  box((r+l)/2,h-.178,(a+v)/2,r-l+.02,.178,a-v+.124,board,plank)
  if(fine){
    for(let u=l+.14;u<r;u+=.125)
      face(0x564735,[u,h+.003,v-.06],[u+.006,h+.003,v-.06],[u+.006,h+.003,a],[u,h+.003,a])
  }
  for(let j=1;j<=n;j++){
    const y=h-rise*j,t=v-run*j,w=right-left
    const colour=timber?0xa25e42:0x735041
    box((left+right)*.5,y-.287,t+run*.5,w,.287,run+.014,colour,timber?0xad7356:board)
    if(!mid)continue
    if(timber){
      for(let i=0;i<2;i++)for(let k=0;k<8;k++){
        const x=Math.max(left,left-.1*i+.214*k),end=Math.min(right,left-.1*i+.214*(k+1))-.008
        if(end-x<.012)continue
        const z=t-.014,b=y-i*rise/2-.007
        face([0x8c5236,0xb97853,0xbf865c,0xa46344][(k+3*j+i)&3],[x,b-rise*.47,z],[end,b-rise*.47,z],[end,b,z],[x,b,z])
      }
    }
    box((left+right)*.5,y-.033,t+.011,w+.018,.037,.09,timber?0x935134:board)
  }
  box((l+r)*.5,top-.032,v,r-l+.034,.078,.096,white)
  const st=timber?.103:.114
  for(let j=0;j<posts.length;j++){
    const u=posts[j]
    box(u,h,v,st,top-h,st,white)
    if(!mid)continue
    box(u,h,v,st+.042,.19,st+.037,0xc9c8bb)
    box(u,top-.42,v,st+.024,.06,st+.024,white)
    for(const direction of [-1,1]){
      if(!j&&direction<0||j===posts.length-1&&direction>0)continue
      const w=timber?.339:.366,m=fine?8:3
      let p=[u+direction*.046,top-.404,v]
      for(let k=1;k<=m;k++){
        const t=k/m*Math.PI*.5
        const q=[u+direction*(.046+w*(1-Math.cos(t))),top-.404+.344*Math.sin(t),v]
        line(p,q,.034,white,.052)
        if(fine&&timber&&k<m)line([q[0],q[1],v],[q[0],top-.049,v],.016,white)
        p=q
      }
      if(fine&&timber)box(p[0],top-.188,v,.042,.13,.042,white)
    }
  }
  if(!far){
    const rail=h+(timber?.784:.819)
    for(const j of [0,2]){
      const x=posts[j],z=posts[j+1]
      for(const low of [h+.087,rail])box((x+z)/2,low,v,z-x,.056,.075,low===rail&&!timber?0x533935:white)
      if(timber){
        for(const [a,c] of [[x,z],[z,x]])line([a,h+.144,v],[c,rail,v],.054,white)
      }else if(mid){
        const n=Math.round((z-x)/.144)
        for(let k=1;k<n;k++){
          const u=x+(z-x)*k/n
          box(u,h+.109,v,.041,rail-h-.109,.046,white)
          if(fine)for(const y of [h+.126,rail-.144])box(u,y,v,.061,.097,.061,white)
        }
      }
      const t=j?z:x
      line([t,rail,v],[t,rail,a],.057,white,.077)
    }
    if(mid)for(const x of [l+.03,r-.03]){
      line([x,top,v],[x,top+.41,a],.065,white,.062)
      line([x,top+.105,v],[x,top+.052,v-.046],.061,metal)
    }
  }
}

// The stair climbs across the lean-to, at right angles to the
// street-facing veranda. Walking heights share its landing and risers.
function rearStair(g){
  const {s,box,line,mid,fine,b,far}=g
  const [u,v,z,y,n,drop,run]=s.landing
  const wall=s.rear[1],last=u+n*run,board=0x786867,post=0xe1ded2
  box((wall+u)/2,y-.155,(v+z)/2,u-wall,.155,z-v,board)
  for(let i=1;i<=n;i++){
    const p=u+(i-.5)*run,h=y-i*drop
    box(p,h-.201,(v+z)/2,run+.002,.201,z-v,0x8c7b77,board)
    if(mid)box(p+run*.5,h-.04,(v+z)/2,.067,.042,z-v+.026,0x9c8980)
  }
  line([u,y+.811,z],[last,y+.811-n*drop,z],.074,post,.082)
  line([wall,y+.811,z],[u,y+.811,z],.074,post,.082)
  for(const p of [wall+.031,u,last]){
    const h=p<=u?y:y-n*drop
    box(p,h-.162,z,.092,1.02,.093,post)
    if(fine)box(p,h+.855,z,.126,.053,.123,white)
  }
  if(!far&&b.hit)b.hit(...ridgePoint(s,(last+wall)/2,z),last-wall,.073,-s.axis[2])
  if(mid){
    for(let i=0;i<2*n;i++){
      const d=(i+.5)/2
      box(u+d*run,y-Math.ceil(d)*drop,z,.051,.804+drop*(Math.ceil(d)-d),.052,post)
    }
    // Vertical pipes at the eave valley and the rear corner.
    for(const [v,h] of [s.section[2],[s.back-.536,height(s.section,s.back)]]){
      const x=s.right+.085
      line([x,h-.112,v],[x,14.137,v],.073,post)
      line([x,h-.112,v],[s.right+.265,h-.055,v],.08,post)
      if(fine)for(const y of [14.422,h-.332])box(x,y,v,.088,.032,.095,0xb5ac94)
    }
  }
}

export function ridgeHouse(b,r){
  const s=ridgeSite(r)
  if(!s)return false
  const g=make(b,s),{left:l,right:q,section,rear}=s
  shell(g)
  cover(g,l-.278,q+.264,section,s.timber)
  cover(g,l-.12,q+.12,s.porch,s.timber,true)
  if(rear)cover(g,rear[0]-.16,rear[1]+.151,[[16.6,16.765],[18.267,16.48]])
  for(const st of s.stacks)stack(g,st)
  veranda(g)
  if(rear)rearStair(g)
  ridgeGrounds(g)
  return true
}
