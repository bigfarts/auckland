import {library} from './architecture-albany-plan.js'
import {memorialLibrary} from './architecture-albany.js'
import {tram} from './architecture-tram-plan.js'
import {tramShelter} from './architecture-tram.js'
// Public performance shelters. The sets of risers and the footprints of
// the central slab and exposed posts are identical at every streamed LOD.
import {pergola} from './architecture-pergola-plan.js'
import {gardenShelter} from './architecture-park-shelter.js'
import {coveredWalk} from './architecture-pergola.js'
import {shade} from '../mesh.js'
import {turn,oval} from './vegetation-turned.js'
import {domain,zoo,cornwall,stage,bandSite,courtHeight,flight,rampHeight,stageHeight,portals,fanPoint} from './architecture-bandstands-plan.js'

const ivory=0xd2cdbd,cream=0xd6cfc2,iron=0x242c2c,green=0x1c493e
const lead=0x827f75,rust=0x684738,slate=0x545862,stone=0x8f8477
const oct=Math.PI/4

function terrace(b,s,ring){
  const [x,z,t]=s.axis
  const n=b.level===2&&s!==domain?32:64
  const node=(r,j)=>{
    const a=j*Math.PI*2/n,u=r*Math.cos(a)
    const v=Math.min(s===domain?10.52:Infinity,-r*Math.sin(a))
    const y=courtHeight(s,u,v,b.ground(x+u*Math.cos(t)-v*Math.sin(t),z+u*Math.sin(t)+v*Math.cos(t)))
    return [u,y,v]
  }
  const colour=s===domain?0x995f4c:0x886456
  for(let j=0;j<n;j++){
    let p=node(ring,j),q=node(ring,j+1)
    for(let r=ring+1.5;r<s.court+1.5;r+=1.5){
      const a=node(Math.min(s.court,r),j),c=node(Math.min(s.court,r),j+1)
      b.face('aggregate',colour,p,a,c,q)
      p=a;q=c
    }
    const low=([u,y,v])=>[u,y-.84,v]
    b.face('aggregate',0x76503e,low(p),low(q),q,p)
  }
}

function lowerFlight(b){
  // Below the circular apron the mapped public stair has two short
  // treads and pairs of capped cheek blocks, aligned with the upper bay.
  for(const [a,v,y] of [[10.52,10.892,63.639],[10.892,11.39,63.482]]){
    b.box(0,y-.224,(a+v)/2,2.752,.448,v-a,0xb6ad9f,'aggregate')
    b.box(0,y-.026,v-.008,2.747,.048,.042,0xb9b3a4)
  }
  for(const sign of [-1,1]){
    const u=sign*1.608
    b.hit(u,10.832,.464,1.634)
    b.box(u,63.514,10.831,.464,.607,1.635,ivory,'plaster')
    for(const [v,y] of [[10.302,64.208],[11.336,63.925]]){
      b.box(u,y-.302,v,.452,.41,.482,ivory,'plaster')
      b.box(u,y-.137,v,.536,.082,.533,cream)
      b.box(u,y-.086,v,.572,.038,.608,stone)
      b.box(u,y-.033,v,.606,.068,.634,cream)
    }
  }
}

function steps(b,s,j){
  const {half:w,wall,tread,rise,count,begin,end}=flight(s,j)
  const y=s.deck,c=s===cornwall?s.base:stone
  const top=(a,d,t)=>b.face('aggregate',c,[-w,t,d],[w,t,d],[w,t,a],[-w,t,a])
  const front=(z,a,t)=>b.face('aggregate',shade(c,.85),[-w,a,z],[w,a,z],[w,t,z],[-w,t,z])
  for(let n=0;n<count;n++){
    const a=begin+n*tread,d=a+tread,t=y-rise*(n+1)
    if(n||s===cornwall)front(a,t,t+rise)
    top(a,d,t)
    if(b.level<2)b.box(0,t-.014,d+.004,2*w,.028,.026,shade(c,1.136),'aggregate')
  }
  front(end,y-2.2,y-rise*count)
  if(!wall)return
  for(const sign of [-1,1]){
    const u=sign*(w+wall*.5),run=end-begin
    const h=s===domain?.06:.03
    const lower=y-rise*(count-1)+h
    const x=u-wall/2,X=u+wall/2
    for(const side of [x,X]){
      const q=[[side,y-2.13,end],[side,y-2.13,begin],[side,y+h,begin],[side,lower,end]]
      if(side===x)q.reverse()
      b.face(s===zoo?'basaltWall':'plaster',s.base,...q)
    }
    b.face(s===zoo?'basaltWall':'plaster',s.base,[x,y-2.13,end],[X,y-2.13,end],[X,lower,end],[x,lower,end])
    b.line(u,y+h,begin,u,lower,end,.079,wall+.042,s===domain?lead:stone)
    if(s===domain){
      b.box(u,lower-.322,end+.139,wall+.012,.64,.29,ivory)
      b.box(u,lower-.013,end+.139,wall+.068,.071,.339,iron)
      b.box(u,lower+.051,end+.139,wall+.079,.064,.344,lead)
    }
    b.hit(u,(begin+end)*.5,wall,run+(s===domain?.53:0))
  }
}

// Cornwall's four narrow diagonal flights lead between the seating bays.
// The four wider runs below the benches have separate slope and start.
function cornerLandings(b){
  const y=cornwall.deck
  const f=flight(cornwall,0),g=flight(cornwall,1)
  const pt=(u,v)=>[u,y,v],lo=([u,,v])=>[u,y-1.26,v]
  const k=cornwall.k*cornwall.rim
  const diagonal=r=>pt((r-g.half)*Math.SQRT1_2,(r+g.half)*Math.SQRT1_2)
  const ring=[pt(f.half,f.end),pt(g.end*Math.SQRT2-f.end,f.end),diagonal(g.end),
    diagonal(g.begin),pt(k,f.begin),pt(f.half,f.begin)]
  for(const sign of [1,-1]){
    const nodes=sign>0?ring:ring.map(([u,t,v])=>[-u,t,v]).reverse()
    const anchor=pt(sign*(f.half+1),7)
    for(let i=0;i<nodes.length;i++){
      const a=nodes[i],c=nodes[(i+1)%nodes.length]
      b.face('aggregate',cornwall.base,a,c,anchor)
      if(i===(sign>0?3:1)||i===(sign>0?4:0))continue
      b.face('aggregate',0x845239,lo(a),lo(c),c,a)
      const dx=c[0]-a[0],dz=c[2]-a[2]
      if(i===(sign>0?0:4)||i===(sign>0?1:3))
        b.hit((a[0]+c[0])/2,(a[2]+c[2])/2,Math.hypot(dx,dz),.05,Math.atan2(-dz,dx))
    }
  }
}

function skirt(b,s,j,w,r){
  if(s!==domain||!j||b.level===2)return
  const z=r+.029,y=s.deck
  const d=w*.73
  const curve=u=>y-.92+.234*(1-(u/d)**2)
  let prev=-d
  for(let i=1;i<=12;i++){
    const u=-d+i*d/6
    b.face('plaster',ivory,[prev,curve(prev),z],[u,curve(u),z],[u,y-.144,z],[prev,y-.144,z])
    b.face('plaster',0x766a5c,[u,curve(u),z],[prev,curve(prev),z],[prev,curve(prev),z-.03],[u,curve(u),z-.03])
    prev=u
  }
  for(const sign of [-1,1]){
    b.box(sign*d,y-.532,z-.013,.061,.794,.084,iron)
    b.box(sign*(w-.116),y-.785,r+.027,.154,1.36,.097,cream,'plaster')
  }
  if(j===1||j===7)b.box(0,y-.393,z+.018,.491,.288,.036,0x4a4842,'metal')
}

function balusters(b,s,j,w,r){
  const y=s.deck
  const zooRail=s===zoo,seat=s===cornwall
  const col=zooRail?cream:seat?green:iron
  if(seat?j%2:!j)return
  const h=zooRail?.763:seat?.893:.913
  if(seat){
    for(let n=0;n<3;n++)b.box(0,y+.453,r-.102-n*.13,2*w-.236,.069,.119,rust)
    for(const u of [-w+.245,0,w-.245])b.box(u,y+.221,r-.23,.112,.442,.397,green)
  }
  b.hit(0,seat?r-.19:r,w*2,seat?.514:.105)
  b.box(0,y+h,r,w*2,.087,.116,col)
  b.box(0,y+.135,r,w*2,.081,.09,col)
  const count=zooRail?3:seat?29:13
  for(let k=0;k<count;k++){
    const p=-w+2*w*k/count,q=p+2*w/count
    const u=(p+q)/2
    if(zooRail){
      if(k)b.box(p,y+h*.5,r,.076,h,.079,col)
      b.line(p,y+.158,r-.013,q,y+h-.028,r-.013,.059,.049,col)
      b.line(p,y+h-.028,r+.013,q,y+.158,r+.013,.059,.049,col)
    }else if(seat)b.box(u,y+(h+.126)/2,r,.027,h-.158,.029,col)
    else{
      b.box(u,y+.513,r,.041,.75,.048,col)
      if(b.level<2){
        b.box(u,y+.227,r,.078,.122,.063,col)
        b.box(u,y+.827,r,.083,.107,.072,col)
        if(!b.level)oval(b,'metal',col,u,y+.666,r,.052,.065,.052,6)
      }
    }
  }
}

function brackets(b,s,w,r){
  const y=s.soffit
  if(s===domain){
    b.box(0,y-.034,r,w*2,.087,.115,iron)
    if(b.level===2)return
    for(const sign of [-1,1]){
      let a=sign*w,h=y-.484
      for(let n=1;n<=8;n++){
        const t=n/8,u=sign*w*(1-t),v=y-.079-.405*(1-Math.sqrt(t))
        b.line(a,h,r,u,v,r,.039,.052,iron)
        if(n<8)b.line(a,h,r,u,y-.071,r,.021,.028,iron)
        a=u;h=v
      }
    }
  }else if(s===cornwall){
    b.box(0,y-.047,r,w*2,.108,.117,green)
    for(const sign of [-1,1]){
      const span=Math.min(w,1.72)
      b.line(sign*w,y-.622,r,sign*(w-span),y-.11,r,.061,.077,green)
      if(b.level<2)for(let n=1;n<8;n++){
        const u=sign*(w-span*n/8),h=.512*(1-n/8)
        b.box(u,y-.092-h/2,r,.026,h,.027,green)
      }
    }
  }
}

function column(b,s,w,r){
  const y=s.deck,top=s.soffit
  b.at(-w,0,r,0,()=>{
    if(s===domain){
      b.pipe([0,y,0],[0,top,0],.061,ivory,'paint',.048,10,false)
      b.box(0,y+.148,0,.165,.296,.165,iron)
      if(b.level<2)for(const h of [.307,.965,1.983,2.794,3.241]){
        b.pipe([0,y+h-.04,0],[0,y+h+.046,0],.077,iron,'metal',.086)
        b.pipe([0,y+h+.013,0],[0,y+h+.035,0],.089,cream)
      }
    }else{
      const wood=s===zoo,d=wood?.28:.161
      b.box(0,(y+top)*.5,0,d,top-y,d,wood?cream:green)
      b.box(0,top-.13,0,d+.084,.26,d+.084,wood?rust:green)
      b.box(0,y+.077,0,d+.061,.154,d+.061,wood?ivory:green)
    }
    const width=s===zoo?.29:.167
    b.hit(0,0,width,width)
  })
}

function bay(b,s,j){
  const park=s===cornwall
  const diagonal=park&&j%2
  const radius=r=>diagonal?r*(1+s.k)*Math.SQRT1_2:r
  const width=r=>diagonal?r*(1-s.k)*Math.SQRT1_2:r*s.k
  const r=radius(s.rim),w=width(s.rim),y=s.deck
  const post=radius(s.post),span=width(s.post)
  const [edge,top]=s.roof[0],e=radius(edge),d=width(edge)
  const soffit=s.soffit
  const frieze=(u,h,v,t,col,id='paint',reverse=false)=>{
    const a=radius(u),c=radius(v),i=width(u),k=width(v)
    const nodes=[[-i,h,a],[i,h,a],[k,t,c],[-k,t,c]]
    if(reverse)nodes.reverse()
    b.face(id,col,...nodes)
  }
  const slab=s===zoo?'basaltWall':s===domain?'plaster':'aggregate'
  if(!park)frieze(s.rim,y-2.43,s.rim,y-.089,s.base,slab)
  if(park&&j%2===0)cornerLandings(b)
  if(!park){
    frieze(s.rim,y-.089,s.rim+.044,y-.074,stone)
    frieze(s.rim+.044,y-.074,s.rim+.044,y-.023,s===zoo?cream:iron)
    frieze(s.rim+.044,y-.023,s.rim,y,stone)
  }
  b.face('aggregate',park?cornwall.base:stone,[-w,y,r],[w,y,r],[0,y,0])
  skirt(b,s,j,w,r)
  if(park||!j)steps(b,s,j)
  column(b,s,span,post)
  balusters(b,s,j,span,post)
  brackets(b,s,span,post)
  const trim=s===domain?ivory:s===zoo?rust:0x4a3831
  const down=s===domain?.118:.171
  if(park){
    // The pitched timber lining is visible through Cornwall's trusses.
    const board=0x83624c
    const pitch=.53854
    const step=b.level===2?1:b.level?7:25
    const height=r=>top-down+pitch*(edge-r)
    for(let n=0;n<step;n++){
      const a=edge-(edge-.578)*n/step,c=edge-(edge-.578)*(n+1)/step
      frieze(a,height(a),c,height(c),shade(board,1-.12*(n%3)),'paint',true)
    }
    const t=height(.578),k=width(.578),v=radius(.578)
    b.face('paint',rust,[k,t,v],[-k,t,v],[0,t,0])
    b.line(-d,top-down,e,-k,t,v,.096,.106,green)
    if(b.level<2){
      for(const u of [-.56,0,.56])b.line(d*u,top-down,e,k*u,t,v,.069,.071,rust)
      const h=height(s.post)
      b.line(-span,h,post,span,h,post,.092,.089,green)
      const count=diagonal?13:21
      for(let n=1;n<count;n++){
        const u=span*(2*n/count-1)
        b.box(u,(soffit+h)*.5,post,.024,h-soffit,.025,green)
      }
      for(const sign of [-1,1])b.line(sign*span,soffit,post,0,h,post,.046,.061,green)
    }
  }else{
    // The Domain ceiling rises within a stepped octagonal cove. The
    // plainer Zoo lining runs flat into the shallow edge moulding.
    const inset=s===domain?.324:.059
    const rise=soffit+inset,inner=s.post-.55
    frieze(s.post,soffit,s.post-.166,soffit+.046,0xa49b89,'paint',true)
    frieze(s.post-.166,soffit+.046,inner,rise,0xbeb3a1,'paint',true)
    b.face('paint',0xc6bba7,[width(inner),rise,inner],[-width(inner),rise,inner],[0,rise,0])
    if(b.level<2){
      b.box(0,rise-.018,inner,width(inner)*2,.073,.093,cream)
      b.line(-width(inner),rise-.016,inner,0,rise-.016,0,.024,.036,0xa69983)
      if(s===domain)for(const u of [.54,2.314])
        b.box(0,rise-.024,u,width(u)*2,.035,.049,cream)
    }
    frieze(s.post,soffit,s.post,top-down,trim)
    frieze(s.post,top-down,edge,top-down,trim)
  }
  frieze(edge,top-down,edge,top,s===domain?iron:trim)
  if(s===domain){
    for(const [a,h,c] of [[0,.085,iron],[.338,.052,iron],[.42,.055,ivory],[.578,.068,ivory]])
      frieze(s.post+.019,soffit+a,s.post+.019,soffit+a+h,c)
    if(!b.level)for(let i=0;i<19;i++)
      b.box(span*(-1+(i+.5)*2/19),soffit+.58,post+.042,.074,.151,.111,cream)
    b.pipe([-span-.035,y,-.018+post],[-span-.035,top-.15,-.018+post],.034,lead)
  }
  let length=0
  for(let i=1;i<s.roof.length;i++){
    const [a,h]=s.roof[i-1],[c,t]=s.roof[i]
    const da=radius(a),dc=radius(c),wa=width(a),wc=width(c)
    const end=length+Math.hypot(dc-da,t-h)
    const uv=[-wa,length,wa,length,wc,end,-wc,end].map(n=>n/.615)
    // The pressed steel has a staggered curved lap. Keep its course
    // coordinate continuous across the changing roof pitch.
    if(s===domain)for(let k=0;k<uv.length;k+=2)uv[k]-=256/.615
    b.face(s===zoo?'metal':'archSlate',s.colour,[-wa,h,da],[wa,h,da],[wc,t,dc],[-wc,t,dc],uv)
    if(b.level<2)b.line(-wa,h+.015,da,-wc,t+.015,dc,.048,.051,shade(s.colour,1.08),'metal')
    length=end
  }
  if(s===zoo&&b.level<2)for(let n=1;n<=9;n++){
    const u=(n-5)/5
    b.line(u*d,top+.008,e,u*width(.74),15.462,radius(.74),.019,.025,0x506f69,'metal')
  }
  const [r0,h0]=s.roof.at(-1)
  const l=width(r0),q=radius(r0)
  b.face('metal',s.colour,[-l,h0,q],[l,h0,q],[0,h0,0])
  if(s===zoo){
    frieze(.704,15.45,.704,15.894,0x4d453d)
    frieze(.786,15.89,.786,15.987,lead)
    frieze(.786,15.987,.172,16.38,s.colour,'metal')
    if(b.level<2)for(let n=0;n<4;n++)
      frieze(.738,15.49+n*.097,.696,15.554+n*.097,0x79877e,'metal')
  }
  if(park){
    b.line(-l,h0,q,0,98.434,0,.061,.072,slate,'metal')
    b.line(-span,soffit-.53,post,-d,top-.165,e,.047,.051,green)
  }
}

function crown(b,s){
  if(s===domain){
    const profile=[]
    for(let i=0;i<=14;i++){
      const a=-1.46+2.96*i/14
      profile.push([72.36+.705*Math.sin(a),.645*Math.cos(a),i<3?.69:1,.014])
    }
    turn(b,'metal',0x8c8a87,profile,72,22)
    b.pipe([0,72.965,0],[0,73.099,0],.181,lead,'metal',.072,12)
  }else if(s===zoo){
    b.pipe([0,16.362,0],[0,16.637,0],.173,lead,'metal',.038)
  }else{
    b.pipe([0,98.13,0],[0,98.868,0],.023,slate,'metal')
    for(let j=0;j<2;j++)b.at(0,98.647,0,j*Math.PI/2,()=>{
      b.box(0,0,0,.728,.023,.021,slate)
      b.box(.255,.069,0,.143,.119,.018,slate)
      b.box(-.327,0,0,.035,.105,.024,slate)
    })
  }
}

// Four tilted steel portals and a fan-shaped transparent canopy at
// Central Park. Only the building fabric is represented.
function pavilion(b){
  const {deck:y,left:l,right:r,front:z,back:a,ramp:f,steps:g}=stage
  const steel=0x506177,beam=0x979b97,grey=0x898782
  const plate=(x,X,p,q,Y,V)=>{
    b.face('aggregate',grey,[x,V,q],[X,V,q],[X,Y,p],[x,Y,p])
    b.face('aggregate',stone,[x,20.4,q],[X,20.4,q],[X,V,q],[x,V,q])
    b.face('aggregate',stone,[X,20.4,p],[x,20.4,p],[x,Y,p],[X,Y,p])
    b.face('aggregate',stone,[x,20.4,p],[x,20.4,q],[x,V,q],[x,Y,p])
    b.face('aggregate',stone,[X,20.4,q],[X,20.4,p],[X,Y,p],[X,V,q])
  }
  b.box((l+r)*.5,y-.146,(a+z)*.5,r-l,.292,z-a,0x989994,'aggregate',.78)
  b.box((l+r)*.5,y-.837,(a+z)*.5,r-l-.792,1.12,z-a-.821,0x565550,'aggregate',.53)
  plate(f.left,l,a,f.top,y,y)
  plate(f.left,l,f.top,f.bottom,y,rampHeight(f.bottom))
  // A second approach at the eastern end has three short treads and
  // a landing at right angles to the stage. Only the outer edge is railed.
  for(let j=0;j<=3;j++){
    const v=g.first+j*g.tread,t=j===3?g.end:v+g.tread,h=y-g.rise*(3-j)
    b.box((r+g.right)*.5,h-.393,(v+t)*.5,g.right-r,.786,t-v,grey,'aggregate')
    if(j<3)b.box((r+g.right)*.5,h-.014,v,g.right-r,.028,.032,0xaea79d,'metal')
  }
  const start=g.first+g.tread*3,edge=g.right-.052
  for(const [v,h] of [[g.first,y-3*g.rise],[start,y],[g.end,y]])
    b.box(edge,h+.412,v,.045,.847,.049,lead,'metal')
  for(const [p,q,H] of [[g.first,start,y-3*g.rise],[start,g.end,y]])
    b.pipe([edge,H+.837,p],[edge,y+.837,q],.033,0xbcbab1,'metal')
  b.hit(edge,(g.end+g.first)*.5,.051,g.end-g.first)
  b.hit((r+g.right)*.5,g.end,g.right-r,.051)
  b.hit(r,(g.end+z)*.5,.039,z-g.end)
  b.hit(r,(a+start)*.5,.039,start-a)
  b.hit((l+r)*.5,z,r-l,.039)
  b.hit((f.left+r)*.5,a,r-f.left,.039)
  for(const x of [f.left+.046,l-.047]){
    const start=x<l-.5?a:f.top
    b.hit(x,(start+f.bottom)/2,.05,f.bottom-start)
    const bars=x<l-.5?[a,f.top,.607,2.362,4.112,f.bottom]:[f.top,.607,2.362,4.112,f.bottom]
    for(let i=0;i<bars.length;i++){
      const v=bars[i],h=rampHeight(v)
      b.box(x,h+.428,v,.054,.882,.053,lead,'metal')
      if(!i)continue
      const u=bars[i-1]
      for(const t of [.451,.868])b.pipe([x,rampHeight(u)+t,u],[x,h+t,v],.026,0xbdbfba,'metal',.026,7,false)
    }
  }
  for(const [u,v,U,V,p,q,P,Q] of portals){
    const left=[U,stageHeight(U,V)+.391,V],right=[P,stageHeight(P,Q)+.391,Q]
    b.line(u,20.81,v,...left,.256,.295,steel,'metal')
    b.line(p,20.81,q,...right,.256,.295,steel,'metal')
    b.line(...left,...right,.294,.263,steel,'metal')
    if(b.level<2)for(const [x,h,z] of [left,right]){
      b.box(x,h,z,.309,.274,.311,steel,'metal')
      b.box(x,h-.019,z,.229,.175,.484,0x3b4653,'metal')
    }
    for(const [x,t] of [[u,v],[p,q]]){
      b.hit(x,t,.379,.394)
      b.box(x,b.ground(stage.axis[0]+x,stage.axis[1]+t)-.203,t,.447,.532,.47,stone,'aggregate')
    }
  }
  for(let i=0;i<=8;i++){
    const point=(j,h=0)=>fanPoint(i,j,h)
    b.line(...point(0,.128),...point(10,.128),.193,.143,beam,'metal')
    if(i===8)break
    for(let j=0;j<10;j++){
      b.face('screenGlass',0xe0e4e2,point(j+1),fanPoint(i+1,j+1),fanPoint(i+1,j),point(j))
    }
  }
  for(let j=0;j<=10;j++){
    for(let i=0;i<8;i++)b.line(...fanPoint(i,j,-.045),...fanPoint(i+1,j,-.045),.099,.091,0x46505b,'metal')
  }
  if(b.level<2)for(const i of [1,2,3,5,6,7]){
    const [x,h,v]=fanPoint(i,.37,-.136)
    b.box(x,h,v,.161,.18,.194,iron,'metal')
    b.pipe([x,h-.061,v],[x,h-.26,v+.062],.087,iron,'metal',.102)
    b.pipe([x,h-.266,v+.065],[x,h-.27,v+.066],.083,0x969996,'metal')
  }
}

export function parkStage(b,r){
  const s=bandSite(r)
  if(!s)return false
  const [x,z,a]=s.axis
  b.at(x,0,z,-a,()=>{
    if(s.kind==='gardenShelter')return gardenShelter(b,s)
    if(s===tram)return tramShelter(b,r)
    if(s===library)return memorialLibrary(b)
    if(s===pergola)return coveredWalk(b)
    if(s===stage)return pavilion(b)
    if(s.court)terrace(b,s,s===domain?3.41:8.78)
    for(let j=0;j<8;j++)b.at(0,0,0,oct*j,()=>bay(b,s,j))
    if(s===domain)lowerFlight(b)
    crown(b,s)
  })
  return true
}
