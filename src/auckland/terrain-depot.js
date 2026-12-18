// City Works Depot, former Auckland City Council service yards.
// The steel tower, two landings and shed frontage use the same local
// parking axes as the grade splits below them. LINZ NZ24_Auckland
// records the tower's tilted rim at 27.7 m, but classifies the thin
// members above the top stair as high noise (class 18). Its open
// construction and signs are visible in Tournament's depot photos.
import {cook} from './terrain-parking.js'
import {south,tower,lobby,deckBoxes,southHeight,spiralHeight} from './terrain-depot-plan.js'
import {flatEntryGlass} from './architecture-portal.js'

const steel=0x28292a,dark=0x343637,trim=0x444546,edge=0x969997,white=0xedeadf
const tau=2*Math.PI
const mix=(a,b,t)=>a+(b-a)*t
function handrail(b,x,y,v,u,h,w,open=false){
  const count=Math.ceil(Math.hypot(u-x,w-v)/1.38)
  b.pipe([x,y+1.016,-v],[u,h+1.016,-w],.024,dark,'metal',.024,b.level?5:9)
  b.line(x,y+.166,-v,u,h+.166,-w,.038,.039,steel,'metal')
  const per=open||b.level?1:11
  for(let i=0;i<=count*per;i++){
    const f=i/(count*per),post=!(i%per),r=post?.041:.016
    b.box(mix(x,u,f),mix(y,h,f)+(post?.47:.592),-mix(v,w,f),r,post?1.116:.843,r,dark,'metal')
  }
}
function southStair(b){
  const {u,half,first,landing,resume,last,back,count,high}=south
  for(const [a,c] of [[first,landing],[landing,resume],[resume,last]]){
    const n=a===landing?1:count,d=(c-a)/n
    const low=southHeight(a),top=southHeight(c)
    for(let i=0;i<n;i++){
      const y=southHeight(a+(i+1)*d),v=a+i*d
      b.box(u,y-.047,-v-d*.5,half*2,.094,d+.007,0x757776,'metal',.52)
      b.box(u,y-.032,-v-.026,half*2,.069,.047,0xb6b6ad,'metal')
      if(b.level||n<2)continue
      b.box(u,y+.004,-v-.047,half*2-.022,.008,.037,steel,'metal')
      b.box(u,y-.102,-v-.047,half*2-.047,.064,.034,trim,'metal')
    }
    for(const side of [-1,1]){
      const x=u+side*(half-.037)
      b.line(x,low-.088,-a,x,top-.088,-c,.254,.083,dark,'metal')
      handrail(b,x,low,a,x,top,c,side>0)
    }
  }
  const x=u-half,w=7.925-x
  b.box(x+w*.5,high-.117,-(last+back)*.5,w,.234,back-last,0x96928a,'path')
  handrail(b,x+.043,high,last,x+.043,high,back)
  handrail(b,x+.043,high,back,lobby.front+.035,high,back)
  handrail(b,u+half-.037,high,last,7.914,high,last)
  for(const v of [landing+.067,resume-.067,last+.126,back-.099]){
    const y=southHeight(v)-.112
    b.line(x+.04,y-.12,-v,7.837,y-.12,-v,.174,.123,dark,'metal')
    b.box(x+.04,(12.73+y)*.5,-v,.123,y-12.73,.127,dark,'metal')
  }
}

function towerRing(b,r,h,size,col){
  const count=b.level?28:48
  for(let k=0;k<count;k++){
    const a=tau*k/count,c=tau*(k+1)/count
    b.line(r*Math.cos(a),h(a),-r*Math.sin(a),r*Math.cos(c),h(c),-r*Math.sin(c),size,.058,col,'metal')
  }
}
function star(b){
  // The crest above the parking entry faces the northern approach.
  b.at(-.324,0,-tower.r-.104,Math.PI+.151,()=>{
    const tip=i=>{
      const t=Math.PI*.5-i*Math.PI*.2,r=i%2?.376:.907
      return [r*Math.cos(t),25.62+r*Math.sin(t),0]
    }
    for(let i=0;i<10;i++){
      const p=tip(i),q=tip(i+1)
      b.face('paint',i%2?0xb73826:0xdb5433,[0,25.62,.18],q,p)
      b.face('paint',0x353536,[0,25.62,-.148],p,q)
      if(!b.level)b.pipe(p,q,.025,0x592b24,'metal')
    }
    b.box(0,24.087,-.042,2.107,.804,.091,steel,'metal')
    if(b.level<2)b.label('CWD',0,24.087,.019,2.089,.786,white,steel,'shop')
  })
}

function cage(b){
  const {r,near,far,low,high}=tower
  const top=t=>24.98+2.663*Math.sin(t)-.387*Math.cos(t)
  const sides=b.level===2?48:b.level?79:149
  for(let i=0;i<sides;i++){
    const t=tau*i/sides,x=r*Math.cos(t),z=-r*Math.sin(t),v=tower.v-z
    const wide=b.level===2?.059:b.level?.045:.032
    const bar=(a,c)=>b.box(x,(a+c)*.5,z,wide,c-a,wide,steel,'metal')
    if(x>0&&v>near-.035&&v<far+.035){
      bar(12.5,high-.209)
      bar(high+2.651,top(t))
    }else bar(x<0&&v>155.532&&v<157.488?low+2.605:12.5,top(t))
  }
  towerRing(b,r,top,.061,dark)
  towerRing(b,r,t=>top(t)-.177,.121,steel)
  towerRing(b,r,()=>20.774,.103,dark)
  if(!b.level){
    towerRing(b,r,()=>21.311,.049,steel)
    towerRing(b,r,t=>22.052+1.714*Math.sin(t),.071,dark)
    for(let j=0;j<6;j++){
      const t=tau*j/6
      b.pipe([0,22.535,0],[r*Math.cos(t),20.77,-r*Math.sin(t)],.036,steel,'metal')
    }
  }
  star(b)
}
function spiral(b){
  const {u,v,pole,r,low,high,first,last,count,near,far}=tower
  const inside=pole-.01,outside=r-.053
  const point=(t,y,d)=>[d*Math.cos(t),y,-d*Math.sin(t)]
  b.at(u,0,-v,0,()=>{
    b.pipe([0,12.551,0],[0,22.789,0],pole,dark,'metal',pole,b.level?12:22)
    for(let j=0;j<count;j++){
      const a=mix(first,last,j/count),c=mix(first,last,(j+1)/count)
      const p=spiralHeight(a),q=spiralHeight(c)
      function plate(t,w,y,col){
        b.face('metal',col,point(t,y,inside),point(t,y,outside),point(w,y,outside),point(w,y,inside))
      }
      plate(a,c,q,0x646567)
      plate(c,a,q-.077,steel)
      b.face('metal',dark,point(a,q-.12,inside),point(a,q-.12,outside),
        point(a,q,outside),point(a,q,inside))
      b.face('metal',trim,point(a,p-.173,outside),point(c,q-.173,outside),
        point(c,q,outside),point(a,q,outside))
      b.pipe(point(a,p+1.012,r-.136),point(c,q+1.012,r-.136),.028,dark,'metal',.028,b.level?5:9)
      if(b.level===2)continue
      plate(a,a+.033,q+.004,edge)
      b.pipe(point(a,p+.989,pole+.126),point(c,q+.989,pole+.126),.023,edge,'metal')
      if(j%3===0)b.pipe(point(a,p+.93,pole),point(a,p+.96,pole+.134),.018,trim,'metal')
      b.pipe(point(a,q-.077,r-.136),point(a,p+1.01,r-.136),.019,dark,'metal')
      if(!b.level)b.line(...point(a,p-.107,pole),...point(a,q-.08,r-.148),.079,.067,dark,'metal')
    }
    cage(b)
  })
  const end=tower.sill-.19
  b.box((u+end)*.5,high-.106,-(near+far)*.5,end-u,.212,far-near,0x81807b,'path')
  for(const z of [near+.01,far-.01]){
    b.line(u,high-.167,-z,end,high-.167,-z,.295,.093,dark,'metal')
    handrail(b,u,high,z,end,high,z)
  }
  b.line(u-1.869,low+.006,-(v-.841),u-.349,low+.006,-(v-.148),.02,.032,edge,'metal')
}


// The old works building stands behind the ramp, with light industrial
// doors and glazed tenancies under the parking slab. Infer the bay
// spacing between the surveyed stair portals. Leave a low cable guard
// over the continuous slab instead of solid wall above the shop glass.
const lineAt=v=>7.873+(v-31.22)*.02323
const gradeAt=v=>13.081-.00231*(v-31.22)+Math.max(0,v-124)*.00578
const lip=17.957
function cable(b,a,c){
  const size=c-a,total=Math.ceil(size/1.742)
  for(let i=0;i<=total;i++){
    const x=mix(a,c,i/total)
    b.box(x,lip+.556,.015,.052,1.113,.052,trim,'metal')
    if(!b.level)b.box(x,lip+.017,.015,.158,.048,.179,edge,'metal')
  }
  b.box((a+c)*.5,lip+1.102,.015,size,.057,.054,trim,'metal')
  if(b.level===2)return
  for(let i=1;i<=4;i++){
    b.box((a+c)*.5,lip+i*.219,.015,size,.015,.017,dark,'metal')
  }
}

function beamFace(b,w){
  b.box(0,17.718,.151,w,.462,.433,0x716762,'aggregate',.586)
  b.box(0,17.496,.178,w,.063,.359,trim,'metal')
  if(!b.level){
    b.box(0,17.93,.326,w,.043,.091,0x9e968c,'kerb')
    for(const k of [-.353,.37])b.box(k*w,17.706,.373,.053,.377,.017,0x5e5451,'aggregate')
  }
  cable(b,-w*.5,w*.5)
}
function shop(b,w,base,k,shutter=false){
  const L=-w*.5+.102,R=-L,h=17.413
  const count=Math.max(3,Math.round(w/1.354))
  const entry=k%3===1?1:count-2
  b.box(0,(h+base)*.5-.212,0,w,h-base+.489,.187,0x313231,'siding',.58)
  b.box(0,base+.023,.133,w,.173,.089,0x656663,'aggregate')
  if(shutter){
    const tone=k===8?0x5e6261:0x3a403f
    b.box(0,(base+h)*.5,.124,w-.158,h-base,.041,tone,'siding')
    const n=b.level?5:20
    if(b.level!==2)for(let j=1;j<n;j++){
      b.box(0,mix(base,h,j/n),.164,R-L,j%(n/5)===0?.051:.024,.035,dark,'metal')
    }
  }else{
    flatEntryGlass(b,L,R,entry,count,base+.044,h,.126,k%3===1?2:k%3===2?4:1,5*k,0x28302f)
    if(b.level!==2){
      for(let i=0;i<=count;i++){
        const x=mix(L,R,i/count)
        b.box(x,(base+h)*.5,.147,.059,h-base,.061,steel,'metal')
      }
      b.box(0,base+2.639,.151,R-L,.104,.072,steel,'metal')
      b.box(0,base+3.622,.139,R-L,.067,.065,dark,'metal')
      const x=mix(L,R,(entry+.12)/count)
      if(!b.level){
        b.pipe([x,base+.846,.209],[x,base+1.683,.209],.019,edge,'metal')
        for(const y of [base+.891,base+1.642])b.pipe([x,y,.139],[x,y,.212],.015,dark,'metal')
      }
    }
  }
  for(const x of [L-.066,R+.066]){
    b.box(x,(base+h)*.5-.046,.156,.135,h-base+.244,.154,dark,'metal',.581)
    if(!b.level)b.box(x,h-.084,.262,.133,.177,.101,0x53504a,'metal')
  }
  if(!b.level){
    const x=k%2?L+.47:R-.56
    b.box(x,h-.72,.234,.728,.059,.233,dark,'metal')
    b.box(x,h-.749,.252,.605,.027,.112,0xffdfac,'archLantern')
  }
}
function front(b,a,c,k){
  const v=(a+c)*.5
  b.at(lineAt(v),0,-v,-Math.PI*.5-.02323,()=>{
    const w=(c-a)*1.00027
    beamFace(b,w)
    shop(b,w,gradeAt(v),k,k===4||k===7||k===8||k===12||k===16||k===17)
    if(b.level===2)return
    if(k%4===3){
      const x=-w*.5+.16
      b.pipe([x,gradeAt(v)-.131,.272],[x,17.479,.272],.055,0x504e4b,'metal')
      if(!b.level)for(const h of [13.44,14.919,16.47])
        b.pipe([x,h,.272],[x,h+.035,.272],.065,edge,'metal')
    }
  })
}

function lobbyFace(b){
  const {front:u,back,start:a,end:c}=lobby
  const end=south.high,dx=back-u,w=c-a
  b.box(u+dx*.5,(end+12.64)*.5,-(a+c)*.5,dx,end-12.64,w,0xb6b0a5,'aggregate',.65)
  // Exposed concrete return at the southern landing and a flat
  // street-facing plate. The room behind is a shader interior.
  b.at(u,0,-(a+c)*.5,-Math.PI*.5,()=>{
    beamFace(b,w)
    shop(b,w,13.097,0)
    if(b.level<2)b.label('CITY WORKS DEPOT',0,17.708,.404,3.348,.344,white,steel,'shop')
  })
  b.at((u+back)*.5,0,-c,Math.PI,()=>cable(b,-dx*.5,dx*.5))
}

function canopy(b){
  // Two overlapping roofs, not a solid building. The low western
  // projection is just above the door head. The longer glass panels
  // slope down toward a narrow gutter over the pedestrian strip.
  function awning(a,c,x,z,y,h,n,lower){
    const point=(v,t)=>[mix(x,z,t),mix(y,h,t),-v]
    const count=b.level===2?1:n
    for(let i=0;i<count;i++){
      const lo=mix(a,c,i/count),hi=mix(a,c,(i+1)/count)
      b.face('paua',lower?0x8da9af:0x91afb9,point(lo,0),point(lo,1),point(hi,1),point(hi,0))
      if(b.level!==2&&i===0)b.line(...point(lo,0),...point(lo,1),.159,.083,dark,'metal')
      b.line(...point(hi,0),...point(hi,1),.132,.074,dark,'metal')
      if(!b.level)b.line(...point((lo+hi)*.5,0),...point((lo+hi)*.5,1),.068,.049,trim,'metal')
    }
    for(const f of [0,.5,1])b.line(...point(a,f),...point(c,f),f?.098:.141,f?.067:.126,trim,'metal')
    for(let i=0;i<=n;i+=2){
      const v=mix(a,c,i/n)
      if(lower){
        b.pipe([x+.145,12.65,-v],[x+.145,y,-v],.049,dark,'metal')
        b.hit(x+.145,-v,.11,.119)
      }else{
        b.line(...point(v,0),z,17.955,-v,.036,.036,edge,'metal')
      }
    }
    if(b.level)return
    const countL=lower?2:5
    for(let i=0;i<countL;i++){
      const v=mix(a,c,(i+.5)/countL),X=(x+z)*.5,Y=(y+h)*.5-.136
      b.box(X,Y,-v,.164,.064,.831,dark,'metal')
      b.box(X,Y-.033,-v,.095,.024,.702,0xffdfb1,'archLantern')
      const p=b.worldPoint(X,Y-.044,-v)
      b.canopyLights??=[]
      b.canopyLights.push([p.x,p.z,p.y,Y-13,cook.yaw,.531,7])
    }
  }
  awning(37.628,58.572,5.177,8.379,17.493,17.811,10,false)
  awning(37.628,46.316,2.617,5.361,15.792,16.116,4,true)
}

const bays=[37.647,43.521,49.394,55.263,61.174,67.042,72.952,78.825,84.717,
  90.591,96.511,102.419,108.297,114.158,120.034,125.92,131.786,137.679,143.537,
  149.411,154.736,156.49,162.781,169.153,175.049]

export function depotMesh(b){
  const own=(u,v,draw)=>{
    const [x,z]=cook.point(u,v)
    if(b.covers(x,z))b.at(cook.x,0,cook.z,cook.yaw,()=>draw(b))
  }
  own(south.u,south.landing,southStair)
  own(tower.u,tower.v,spiral)
  own(lobby.front,lobby.start,lobbyFace)
  own(5.468,45.81,canopy)
  if(b.level<2)for(const [u,v,w,d] of deckBoxes)own(u,v,b=>{
    const y=b.ground(...cook.point(u,v))+.132
    b.box(u,y+.083,-v,w,.418,d,0x8c877e,'aggregate',.63)
    b.box(u,y+.291,-v,w+.021,.041,d+.018,0x98948b,'kerb')
    b.box(u,y+.316,-v,w-.112,.031,d-.103,0x534532,'rock')
    b.hit(u,-v,w,d)
  })
  for(let i=1;i<bays.length;i++){
    const a=bays[i-1],c=bays[i],v=(a+c)*.5
    if(a===tower.near)continue
    own(lineAt(v),v,b=>front(b,a,c,i))
  }
}
