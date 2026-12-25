import {groundPoint,localPoint,section,sideV} from './station-index.js'
import {chambers,stationInterior} from './station-chambers.js'
import {sign} from './station-furniture.js'
import {undergroundRooms} from './station-city-access.js'
import {crossLinks} from './station-routes.js'

const silver=0x989b9b,night=0x23282d,stone=0xb1afa6,ivory=0xe9e8df
const warm=0xfff2d8,bronze=0x866348,steel=0x585d60
const mix=(a,b,t)=>a+t*(b-a)
const point=(p,d,h)=>[p.u,p.y+h,d]

function span(b,p,q,a,c,h,k,w,d,col,mat='paint'){
  b.line(...point(p,a,h),...point(q,c,k),w,d,col,mat)
}
function cladding(b,p,q,a,c,h,k,col,base=.74,top=.96){
  b.face('pierFace',col,point(p,a,h),point(q,c,h),point(q,c,k),point(p,a,k),
    [p.u*.42,h*.42,q.u*.42,h*.42,q.u*.42,k*.42,p.u*.42,k*.42],[base,base,top,top])
}
function soffit(b,p,q,l,r,a,c,h,col){
  b.face('paint',col,point(p,l,h),point(q,a,h),point(q,c,h),point(p,r,h))
}

export function gallery(c,u){
  const {s}=c
  if(s.name==='Waitemata'){
    const t=Math.max(0,Math.min(1,(u-106)/99.3))
    return {u,a:mix(-8.31,6.67,t),b:mix(29.224,18.39,t),y:-6.752,h:6.548,
      rails:u<0?[-4.65,24.27]:[10.13,14.68]}
  }
  const {a,b,ay,by}=section(s,u)
  if(s.name==='Te Waihorotiu'){
    return {u,a:a-4.942,b:b+4.942,y:(ay+by)*.5,h:10.327,rails:[a-1.523,b+1.523]}
  }
  const left=!!s.low
  return {u,a:a-(left?4.86:.368),b:b+(left?.368:4.86),y:ay,h:6.219,
    rails:[left?a-1.52:b+1.52]}
}

function balconyAt(s,u){
  return undergroundRooms.find(o=>o.s===s&&o.balcony&&o.l<u&&u<o.r)
}

function headwall(b,p,c){
  const landing=balconyAt(c.s,p.u)
  const top=landing?landing.y-.148:p.y+p.h+.43
  if(landing){
    // Close the end of the cavern above both rail bores. Leave only
    // the clear opening between the landing floor and its lower soffit.
    const {a,b:v,y,h}=landing,roof=p.y+p.h+.09
    const panel=(l,r,low)=>b.box(p.u,(low+roof)*.5,(l+r)*.5,.26,roof-low,r-l,0x969189,'pierFace',.65)
    panel(p.a-.027,a,top)
    panel(v,p.b+.027,top)
    panel(a,v,y+h-.095)
    for(const z of [a,v])b.box(p.u,y+h*.5,z,.357,h,.123,bronze,'metal')
    b.box(p.u,y+h-.154,(a+v)*.5,.39,.147,v-a+.122,night)
  }
  const panels=[]
  let edge=p.a
  for(const rail of p.rails){
    const l=rail-2.498,r=rail+2.498
    if(l>edge)panels.push([edge,l,-1.428])
    panels.push([l,r,4.982])
    edge=r
  }
  if(edge<p.b)panels.push([edge,p.b,-1.428])
  for(const [l,r,h] of panels){
    const y=p.y+h
    const H=top-y
    const panel=(a,c)=>{if(c>a)b.box(p.u,y+H*.5,(a+c)*.5,.26,H,c-a,steel,'pierFace',.386)}
    if(c.s.name==='Waitemata'&&p.u<0&&l<0&&r>20){
      panel(l,1.35);panel(19.406,r)
    }else panel(l,r)
    if(h>0)b.box(p.u,p.y+h+.113,(l+r)*.5,.425,.225,r-l+.19,night)
  }
}
function wallName(b,s,u,y,v,dir){
  b.at(u,y,v,dir<0?Math.PI:0,()=>{
    b.box(0,0,0,4.378,.54,.072,0x123046,'metal')
    sign(b,'name',s.title,0,0,0,.041,3.988,.52)
    b.box(0,.306,.081,4.411,.042,.215,steel)
    b.box(0,.281,.111,4.312,.016,.094,warm,'stationLight')
  })
}

function tunnelBed(b,p,q){
  const bottom=-1.213
  b.face('aggregate',0x615f59,point(p,p.a,bottom),point(p,p.b,bottom),
    point(q,q.b,bottom),point(q,q.a,bottom),null,[.42,.42,.42,.42])
}
function ends(b,s,c){
  for(const u of [c.l,c.r])if(b.covers(...groundPoint(s,u,0)))headwall(b,gallery(c,u),c)
}
function bays(b,c,length,build,extras=[]){
  const {s,l,r}=c,n=Math.max(1,Math.ceil((r-l)/length))
  const steps=Array.from({length:n+1},(_,j)=>mix(l,r,j/n))
  for(const u of extras)if(u>l&&u<r)steps.push(u)
  steps.sort((a,b)=>a-b)
  for(let j=1;j<steps.length;j++){
    const start=steps[j-1],end=steps[j],u=(start+end)*.5
    if(end-start<.001||!b.covers(...groundPoint(s,u,0)))continue
    const p=gallery(c,start),q=gallery(c,end)
    tunnelBed(b,p,q)
    build(p,q,j-1,u)
  }
  ends(b,s,c)
}

// Britomart's inverted skylights are deep, shallow-sided brass dishes
// nested in a ribbed soffit. The central spines and service conduits are
// independent of the support line of the outer rail platforms.
function lightwell(b,u,y,v){
  const n=[40,24,12][b.level]
  const panel=(r,h,t,k,col,id)=>{
    const at=(j,w,dy)=>[u+w*Math.cos(j*Math.PI*2/n),y+dy,v+w*Math.sin(j*Math.PI*2/n)]
    for(let j=0;j<n;j++){
      const a=at(j,r,h),c=at(j+1,r,h),d=at(j+1,t,k)
      if(t===0)b.face(id,col,a,c,d)
      else b.face(id,col,a,c,d,at(j,t,k),null,[.67,.67,1,1])
    }
  }
  panel(4.113,.15,4.113,-.142,0x4c3f31,'metal')
  panel(4.113,-.142,3.91,-.119,bronze,'metal')
  panel(3.91,-.119,1.35,-.376,0xfee1b6,'paint')
  panel(1.35,-.376,.62,-.487,0xffefd3,'paint')
  panel(.62,-.487,.415,-.428,silver,'metal')
  panel(.415,-.448,0,-.448,0xc4c6bf,'stationLight')
  if(!b.level){
    b.pipe([u,y-.444,v],[u,y-1.052,v],.046,silver,'metal',.046,9)
    b.pipe([u,y-1.052,v],[u,y-1.117,v],.205,ivory,'stationLight',.179,12)
  }
}

function britomart(b,c){
  const {s}=c
  bays(b,c,5.281,(p,q,j,u)=>{
    const y=p.y
    const inStation=u<104
    const dark=inStation?0x504840:0x333639
    soffit(b,p,q,p.a-.08,p.b+.08,q.a-.08,q.b+.08,p.h,dark)
    for(let side of [-1,1]){
      const a=side<0?p.a:p.b,v=side<0?q.a:q.b
      cladding(b,p,q,a,v,-1.31,p.h,inStation?0x6f6a61:0x6e706c,.52,.79)
      if(!inStation){
        span(b,p,q,a-side*.126,v-side*.126,1.677,1.677,.211,.216,steel)
        if(j%2===0)b.box(u,y+2.651,(a+v)*.5-side*.111,1.022,.079,.088,0xbba689,'stationLight')
        continue
      }
      const w=(a+v)*.5-side*.21
      span(b,p,q,a-side*.24,v-side*.24,3.52,3.52,.443,.483,0x4c4742)
      b.pipe([p.u,y-.87,w],[p.u,y+4.784,w],.382,0x8b8986,'metal',.418,b.level?7:13)
      if(j%3===0&&b.level<2)wallName(b,s,u,y+1.882,w-side*.416,-side)
      if(b.level<2){
        for(let i=0;i<3;i++){
          b.box(p.u+1.256+i*1.21,y+3.617,w-side*.29,.168,.211,.115,warm,'stationLight')
        }
        for(let k=0;k<2;k++)span(b,p,q,w-side*.3,w-side*.3,3.197+k*.814,3.197+k*.814,.053,.097,silver,'metal')
        const n=b.level?5:10
        for(let i=0;i<n;i++){
          const x=mix(p.u,q.u,(i+.1)/n)
          const P=t=>[x,y+3.937+2.541*Math.sin(t),w-side*(.136+2.554*(1-Math.cos(t)))]
          for(let g=0;g<4;g++)b.line(...P(g*Math.PI/8),...P((g+1)*Math.PI/8),.056,.123,0x8a7256,'metal')
          b.line(x,y+6.443,w-side*2.686,x,y+6.443,w-side*12.937,.147,.062,0x7c6248,'metal')
        }
      }
    }
    if(!inStation)return
    if(j%2===0)lightwell(b,u,y+6.31,12.875)
    for(const v of [6.938,18.069]){
      span(b,p,q,v,v,4.378,4.378,.153,.239,0x807467,'metal')
      b.pipe([u,y+4.38,v],[u,y+6.506,v],.049,silver,'metal',.049,6)
      b.box(u,y+4.248,v,1.731,.048,.159,warm,'stationLight')
    }
    if(b.level<2&&j%3===0){
      b.pipe([u,y+3.936,12.875],[u,y+5.938,12.875],.029,silver,'metal',.029,6)
      b.box(u,y+3.925,12.875,.349,.225,.31,0x343331,'metal')
      b.box(u,y+3.916,12.875,.372,.119,.184,0x275fe4,'stationLight')
    }
  })
}
function teWaihorotiu(b,c){
  const {s}=c
  bays(b,c,5.8,(p,q,j,u)=>{
    const h=p.h
    soffit(b,p,q,p.a,p.b,q.a,q.b,h,0x888783)
    for(let side of [-1,1]){
      const a=side<0?p.a:p.b,v=side<0?q.a:q.b
      cladding(b,p,q,a,v,-1.271,h,0x969189,.553,.78)
      span(b,p,q,a-side*.306,v-side*.306,4.658,4.658,.81,.681,0x494848)
      span(b,p,q,a-side*.697,v-side*.697,5.079,5.079,.162,.133,0x959188)
      b.box(p.u,p.y+2.376,a-side*.063,.211,6.647,.121,steel)
      if(!b.level)for(let k=1;k<6;k++){
        const x=mix(p.u,q.u,k/6)
        b.box(x,p.y+1.835,mix(a,v,k/6)-side*.024,.023,5.047,.041,steel)
      }
      const l=side*2.276,z=side*4.536
      soffit(b,p,q,l,z,l,z,5.562,0xc5bfb2)
      span(b,p,q,l,l,5.57,5.57,.733,.119,0xddd9d0)
      span(b,p,q,l-side*.053,l-side*.053,5.173,5.173,.067,.117,warm,'stationLight')
      span(b,p,q,z,z,5.487,5.487,.425,.433,0xd6d2c7)
      if(j%3===1)wallName(b,s,u,(p.y+q.y)*.5+1.871,(a+v)*.5-side*.094,-side)
      if(!b.level)for(let k=1;k<15;k++){
        const x=mix(p.u,q.u,k/15)
        // Set the timber blades on the ledge and outside the glass.
        // The landing is wider on one side of the island than the other.
        const o=balconyAt(s,x)
        const edge=o?(side<0?o.a:o.b)+side*.142:side*3.142
        const base=mix(p.y,q.y,k/15)+5.551
        const top=o?o.y+1.089:base+2.333
        b.box(x,(top+base)*.5,edge,.062,top-base,.131,0xae855a)
      }
    }
    if(u< -57.06||u>50.638)return
    // Transverse concrete struts carry the mezzanine over the island.
    b.box(u,(p.y+q.y)*.5+6.942,0,.615,.804,p.b-p.a+.102,ivory)
    b.box(u,(p.y+q.y)*.5+6.368,0,.151,.094,4.731,warm,'stationLight')
    if(j%3===0&&b.level<2&&u> -44.3&&u<40.462){
      for(let i of [-1,1])b.pipe([u,p.y+3.36,i*1.101],[u,p.y+6.658,i*1.101],.029,steel,'metal',.029,6)
      b.box(u,p.y+3.318,0,.151,.478,2.578,night)
      for(const d of [-1,1])b.at(u,p.y+3.318,0,d*Math.PI/2,()=>{
        sign(b,'name',s.title,0,0,0,.079,2.46,.432)
      })
    }
  })
}

const linkHalf=2.076
function karanga(b,c){
  const {s}=c
  const dir=s.low?-1:1
  const jumps=crossLinks.flatMap(u=>[u-linkHalf,u+linkHalf])
  bays(b,c,4.315,(p,q,j,u)=>{
    const crossing=crossLinks.some(t=>Math.abs(u-t)<linkHalf)
    const back=dir>0?p.a:p.b,other=dir>0?q.a:q.b
    const front=dir>0?p.b:p.a,far=dir>0?q.b:q.a
    const edge=back+dir*.247,end=other+dir*.247
    cladding(b,p,q,front,far,-1.272,2.047,0x666662,.473,.827)
    cladding(b,p,q,back,other,crossing?3.26:-1.233,4.411,0xbcb7a9,.726,1)
    span(b,p,q,edge,end,3.404,3.404,.234,.523,0x766453,'metal')
    span(b,p,q,edge+dir*.241,end+dir*.241,3.279,3.279,.06,.105,warm,'stationLight')
    if(!crossing){
      span(b,p,q,back+dir*.094,other+dir*.094,1.832,1.832,.67,.17,0x1a3446)
      if(j%3===1&&!b.level&&q.u-p.u>3.76)wallName(b,s,u,(p.y+q.y)*.5+1.832,(back+other)*.5+dir*.223,dir)
    }
    const n=b.level?8:16
    const node=(row,i,d=0)=>{
      const angle=i/n*Math.PI
      return point(row,(row.a+row.b)*.5+Math.cos(angle)*((row.b-row.a)*.5-d),1.911+Math.sin(angle)*(4.23-d))
    }
    for(let k=0;k<n;k++){
      const colour=k%3===0?0xa1754f:k%2?0x996e4b:0xb18a5e
      b.face('paint',colour,node(p,k),node(p,k+1),node(q,k+1),node(q,k),null,[.686,.851,.851,.686])
      if(!b.level){
        b.line(...node(p,k,.045),...node(q,k,.045),.037,.047,0x483725,'metal')
        b.line(...node(p,k+.5,.036),...node(q,k+.5,.036),.028,.028,0x6c5239)
      }
    }
    for(const k of [n*.316,n*.687])b.line(...node(p,k,.105),...node(q,k,.105),.074,.114,warm,'stationLight')
    // Continue across the slight gap between the surveyed lip and lining.
    const a=section(s,p.u),f=section(s,q.u)
    const v=sideV(a,-dir,.05),w=sideV(f,-dir,.05)
    soffit(b,p,q,back,v,other,w,-.005,0xb5b1a4)
  },jumps)
}
function passage(b,u){
  const [a,c]=chambers.filter(c=>c.s.name==='Karanga-a-Hape')
  function end(c,t){
    const p=gallery(c,t),v=c===a?p.a:p.b
    const [x,z]=groundPoint(c.s,t,v)
    return [x,p.y-.006,z]
  }
  const [A,B,C,D]=[end(a,u-linkHalf),end(a,u+linkHalf),end(c,u+linkHalf),end(c,u-linkHalf)]
  const up=([x,y,z],h)=>[x,y+h,z]
  b.face('paint',0xb8b2a5,A,B,C,D)
  b.face('paint',0x76685a,...[A,B,C,D].map(p=>up(p,3.279)))
  function wall(p,q){
    b.face('pierFace',0xc5bfb2,p,q,up(q,3.307),up(p,3.307))
    for(let h of [1.771,3.072])b.line(...up(p,h),...up(q,h),h>2?.071:.237,.135,
      h>2?warm:night,h>2?'stationLight':'paint')
  }
  for(const [p,q,door] of [[A,D,u< -58],[B,C,u>55]]){
    if(!door){wall(p,q);continue}
    const v=localPoint(a.s,p[0],p[2])[1],w=localPoint(a.s,q[0],q[2])[1]
    const stop=u<0?-20.26:-22.082
    const cut=d=>p.map((n,j)=>mix(n,q[j],(d-v)/(w-v)))
    const upper=cut(stop+1.816),lower=cut(stop-1.816)
    wall(p,upper);wall(lower,q)
    b.line(...up(upper,3.161),...up(lower,3.161),.267,.178,night)
  }
}

export function stationHalls(b){
  for(const c of chambers){
    const {s}=c
    if(!s.enclosed||Math.abs(b.cx-s.x)>253||Math.abs(b.cz-s.z)>253)continue
    const chamber=stationInterior(b,s.name)
    chamber.at(s.x,0,s.z,s.yaw,()=>{
      if(s.name==='Waitemata')britomart(chamber,c)
      else if(s.name==='Te Waihorotiu')teWaihorotiu(chamber,c)
      else karanga(chamber,c)
    })
    if(s.name==='Karanga-a-Hape'&&!s.order)for(const u of crossLinks){
      if(b.covers(...groundPoint(s,u,-16)))passage(chamber,u)
    }
  }
}
