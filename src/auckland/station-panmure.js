import {stationStrip} from './night-lamps-strips.js'
import {stations,section,groundPoint,localPoint} from './station-index.js'
import {ribbon,undercroft,column,owns} from './station-eastern-kit.js'
import {panTop as h} from './station-eastern.js'
import {glazedLift} from './station-bridge-kit.js'
import {beacon,ticketGates,exitSign,stationLetters} from './station-entrance-details.js'
import {sign} from './station-furniture.js'

const [s,opposite]=stations.get('Panmure')
const ownsPoint=(b,u,v)=>owns(b,s,u,v)
const iron=0x20232a,charcoal=0x313239,glass=0x4895a2,aluminium=0xb8bcbe
const grey=0x8b8782,basalt=0x48454a,timber=0x9a5c38
const at=(u,v,y=0)=>[u,y,v]

// The timber gullwing sweeps over an oblique station plan. A real
// circular opening cuts through the eave, aligned with the low fold.
// Rays split at all four corners so the aperture and roof fascia
// remain continuous, even when the station is in different blocks.
const x0=51.338,z0=-4.836
const radius=3.373
const edge=v=>[24.862+.439*(v+17.321),64.418+.419*(v+17.321)]
const level=(u,v)=>31.454+.096*Math.abs(v-z0)+.016*(54-u)
const arc=(angle,r)=>[x0+Math.cos(angle)*r,z0+Math.sin(angle)*r]
const bottom=(p,d=0)=>[p[0],level(...p)+d,p[1]]
const lip=p=>bottom(p,.721)
function outer(angle){
  const du=Math.cos(angle),dv=Math.sin(angle)
  const z=dv>0?(8.553-z0)/dv:(-17.321-z0)/dv
  const e=edge(z0)
  const l=(e[0]-x0)/(du-.439*dv),r=(e[1]-x0)/(du-.419*dv)
  return arc(angle,Math.min(z>0?z:1e6,l>0?l:1e6,r>0?r:1e6))
}
function facets(n){
  const a=Array.from({length:n},(_,i)=>(2*i/n-1)*Math.PI)
  for(const v of [-17.321,8.553]){
    for(const u of edge(v))a.push(Math.atan2(v-z0,u-x0))
  }
  a.push(Math.PI)
  return a.sort((l,r)=>l-r)
}
const cuts=facets(72)
function canopy(b){
  const light=0xffebc6
  for(let i=1;i<cuts.length;i++){
    const l=cuts[i-1],r=cuts[i],a=arc(l,radius),c=arc(r,radius)
    const b0=outer(l),b1=outer(r)
    if(!ownsPoint(b,(x0*2+b0[0]+b1[0])*.25,(z0*2+b0[1]+b1[1])*.25))continue
    b.face('stationTimber',timber,bottom(a),bottom(b0),bottom(b1),bottom(c),[...a,...b0,...b1,...c])
    b.face('metal',0x62605d,lip(a),lip(c),lip(b1),lip(b0))
    const t=l*radius,k=r*radius
    b.face('stationTimber',0xb57447,bottom(a),bottom(c),lip(c),lip(a),[t,0,k,0,k,.723,t,.723])
    b.face('stationTimber',0x8d512f,bottom(b0),lip(b0),lip(b1),bottom(b1),
      [b0[0]+b0[1],0,b0[0]+b0[1],.714,b1[0]+b1[1],.714,b1[0]+b1[1],0])
    b.line(...lip(b0),...lip(b1),.143,.134,iron,'metal')
    b.line(...bottom(b0,-.029),...bottom(b1,-.029),.076,.086,charcoal,'metal')
    const x=bottom(a,1.388),y=bottom(c,1.388)
    b.face('stationTimber',0x98522f,lip(a),lip(c),y,x,[t,.723,k,.723,k,1.387,t,1.387])
    b.line(...x,...y,.093,.087,iron,'metal')
    b.face('screenGlass',0x88b4c7,x,[x0,33.179,z0],y)
    b.line(...bottom(a,-.022),...bottom(c,-.022),.048,.094,0x5a4335,'metal')
    if(b.level===2)continue
    b.line(...bottom(a,-.039),...bottom(c,-.039),.021,.052,light,'stationLight')
    if(i%6===0)b.line(...x,x0,33.168,z0,.047,.077,iron,'metal')
  }
  if(!ownsPoint(b,x0,z0))return
  b.pipe([x0,33.036,z0],[x0,33.266,z0],.206,aluminium,'metal',.24,12)
  // Compass pointing across the isthmus. The spokes are intentionally
  // different lengths and colours, with a slight inset below the soffit.
  const rays=[[-3.024,15,0x9f334f],[-2.571,16,0x49aaaa],[-1.867,11.24,0xd26135],
    [-.492,10.23,0xd5593d],[.759,8.139,0x339ebb],[2.336,12.26,0x3b4fbe],[3.042,11,0xc88054]]
  for(const [dir,length,col] of rays){
    const a=arc(dir,radius),c=arc(dir,length)
    b.line(...bottom(a,-.047),...bottom(c,-.047),.087,.111,charcoal,'metal')
    b.line(...bottom(a,-.105),...bottom(c,-.105),.028,.053,col,'stationLight')
  }
}

function glazing(b){
  const panels=[
    [[33.875,-16.447],[57.554,-16.447]],
    [[57.554,-16.447],[61.831,-7.308]],
    [[64.209,-1.78],[67.734,6.833]],
    [[67.734,6.833],[53.868,6.833]],
    [[45.255,6.833],[36.291,6.833]],
    [[36.291,6.833],[34.778,3.472]],
    [[33.939,-3.125],[30.488,-11.022]]
  ]
  const point=([u,v])=>[u,v,h,level(u,v)]
  for(const [p,q] of panels){
    const n=Math.ceil(Math.hypot(p[0]-q[0],p[1]-q[1])/2.113)
    ribbon(b,s,point(p),point(q),n,{glass,tint:0x4aafbf,sill:.133})
  }
  if(ownsPoint(b,49.571,6.831)){
    for(const d of [-1,1]){
      b.box(49.571+4.178*d,h+1.764,6.835,.773,3.492,1.072,basalt,'pierFace')
      b.box(49.571+3.764*d,h+1.677,7.248,.088,3.372,.058,aluminium,'metal')
    }
    b.box(49.571,h+3.502,6.834,9.137,.617,1.081,basalt,'pierFace')
    stationLetters(b,'PANMURE STATION',49.571,h+4.024,7.129,0,8.691,.871)
    stationStrip(b,49.571,h+3.168,6.901,7.467,.073,.088,0xffecd5,h)
    ribbon(b,s,[45.899,6.716,h,h+3.145],[47.71,6.716,h,h+3.145],1,{glass})
    ribbon(b,s,[51.438,6.716,h,h+3.145],[53.223,6.716,h,h+3.145],1,{glass})
    if(b.level<2)beacon(b,54.601,26.637,8.939,.117)
  }
  if(ownsPoint(b,62.988,-4.538)){
    b.at(62.988,h,-4.61,1.155,()=>{
      stationLetters(b,'PANMURE STATION',0,3.538,.073,0,5.962,.567)
      for(const k of [-1,1])b.box(k*2.722,1.651,0,.431,3.271,.711,basalt,'pierFace')
      b.box(0,3.139,.006,5.892,.214,.591,basalt,'pierFace')
    })
  }
  for(const [u,v] of [[38.279,-15.613],[54.41,-15.63],[45.084,6.792],[59.648,6.782]]){
    column(b,s,u,v,h,level(u,v)+.18,{color:basalt,w:.771})
  }
  if(!b.level)for(const u of [36.471,39.727,42.984,46.239,49.498,52.758,56.013,59.267]){
    for(const v of [-14.622,-10.168,-.192,4.445]){
      if(!ownsPoint(b,u,v)||Math.hypot(x0-u,z0-v)<radius+.266)continue
      const y=level(u,v)
      b.pipe([u,y-.114,v],[u,y+.082,v],.167,charcoal,'metal',.166,10)
      stationStrip(b,u,y-.128,v,.169,.023,.169,0xfffbeb,h,true)
    }
  }
}

function hall(b){
  // The small ticket office is lined in float glass and set behind
  // the ticket barriers, away from the two main paths to the stairs.
  if(ownsPoint(b,56.424,-10.533)){
    b.box(56.424,h+1.457,-10.533,4.705,2.891,3.61,0x31545b,'metal')
    b.box(56.424,h+2.986,-10.533,4.837,.147,3.844,0xb1ceca,'metal')
    b.box(56.424,h+.439,-10.533,4.817,.896,3.757,0x69bbc3,'metal')
    for(let i=0;i<4;i++)b.at(56.424,h,-10.533,i*Math.PI*.5,()=>{
      const width=i%2?3.661:4.725,z=i%2?2.377:1.825
      b.box(0,1.592,z+.052,width,1.426,.033,0x57909d,'screenGlass')
      b.box(0,2.539,z+.066,width,.769,.065,0x4e9da9,'paint')
      b.box(0,.961,z+.127,width,.089,.151,aluminium,'metal')
      if(b.level<2){
        b.box(0,1.655,z+.071,.071,1.372,.047,aluminium,'metal')
        b.box(0,2.121,z+.069,width,.056,.062,0x85d0ce,'stationLight')
        if(i%2===0)sign(b,'name','Tickets',0,0,2.598,z+.107,1.804,.316)
      }
    })
  }
  if(ownsPoint(b,51.014,.745))ticketGates(b,51.014,h,.803,0,5)
  if(ownsPoint(b,47.631,-1.911)){
    exitSign(b,'Buses',48.658,h+2.672,-2.396,Math.PI,-1,2.421)
    for(const d of [-1,1])b.box(48.658+d,h+3.919,-2.397,.039,2.236,.037,iron,'metal')
  }
  for(const [u,v,base,yaw,w,d] of [[48.536,-.422,20.258,-1,2.26,2.737],[36.842,-14.916,20.296,-1,2.336,2.856]]){
    if(!ownsPoint(b,u,v))continue
    glazedLift(b,u,v,base,h,yaw*Math.PI*.5,{w,d,color:basalt,reverse:false})
  }
  // Blue-grey cantilevered enclosure projecting through the glass over
  // the rail crossover. Narrow fins stand clear of the reflective face.
  if(ownsPoint(b,34.586,-8.636)){
    b.box(33.457,h+1.414,-8.639,1.122,3.81,5.514,0x303744,'metal')
    for(let i=0;i<4;i++){
      b.box(32.864,h+1.867,-10.677+i*1.126,.083,1.216,.222,0xe9f1f7,'stationLight')
    }
    if(!b.level)for(let j=0;j<23;j++)b.box(32.864,h+1.436,-11.281+j*.231,.041,3.824,.033,charcoal,'metal')
  }
}
function coreBridge(b){
  // The passing lane is shared with the link to the bus stops. Keep
  // the slab above the rail clearance and in line with the kerb return.
  undercroft(b,s,-83.766,-77.349,-14.917,3.817,27.396,3)
  undercroft(b,s,-8.999,10.211,-16.288,4.897,26.911,7)
  undercroft(b,s,36.862,45.557,-16.689,-2.432,h,3)
  undercroft(b,s,45.524,64.49,-16.719,4.147,h,7)
  undercroft(b,s,64.47,72.299,-12.397,4.527,26.548,3)
  for(const [u,v] of [[-81.553,.249],[-81.997,-13.074],[-7.569,.229],[-7.321,-13.192],
    [8.317,.119],[8.294,-13.427],[59.445,-1.944],[59.128,-13.711]]){
    const base=20.613-u*.008
    column(b,s,u,v,base-.069,u< -70?27.339:u<15?26.891:h,{w:.449,d:.568})
  }
  for(const [a,v,z,t,Y,n] of [[33.749,-2.412,45.48,-2.372,20.337,6],[18.071,-12.936,31.563,-12.848,20.503,6]]){
    const H=h+3.052
    ribbon(b,s,[a,v,Y,H-6.294],[z,t,h,H],n,{glass:0x4e939e,tint:0x299698})

  }
  // Busway kerb, fluted drain and uninterrupted walking route beside it.
  const dx=.503
  const u=v=>75.767+dx*(v+1.89)
  for(let i=0;i<11;i++){
    const a=-16.782+2.213*i,c=a+2.213
    if(!ownsPoint(b,u(a),a))continue
    b.line(u(a),26.344,a,u(c),26.344,c,.363,.186,0xaaa699,'pierFace')
    b.line(u(a)-.217,26.532,a,u(c)-.217,26.532,c,.042,.12,0x969490,'pierFace')
    if(!b.level){
      b.line(u(a)-.584,26.552,a,u(c)-.584,26.552,c,.026,.227,0xe1a53d,'paint')
      if(i%3===0)for(let j=0;j<8;j++){
        const v=a+.076*j
        b.box(u(v)+.154,26.25,v,.284,.039,.038,iron,'metal',.465)
      }
    }
  }
}

function platforms(b){
  // Back of the eastern platform is a retaining wall under the plaza.
  // Keep the opposite platform open to the lowered roadway.
  const n=32
  for(let i=0;i<n;i++){
    const l=-86.617+5.424*i,r=l+5.424
    const y=section(s,l).by,z=section(s,r).by
    const v=section(s,l).b+.153,w=section(s,r).b+.153
    if(!ownsPoint(b,(l+r)*.5,4.337))continue
    const top=u=>26.972-.00571*u
    const L=top(l),R=top(r)
    const cladding=(a,p,c,q,col,mat)=>{
      b.face(mat,col,[l,a,v],[l,c,v],[r,q,w],[r,p,w],[l*.231,0,l*.231,1.27,r*.231,1.27,r*.231,0])
    }
    cladding(y-.546,z-.546,L,R,0x676561,'pierFace')
    b.line(l,y+.086,v,r,z+.086,w,.455,.127,charcoal,'metal')
    b.line(l,L-.226,v,r,R-.226,w,.457,.151,charcoal,'metal')
    b.box(l,(y+L)*.5,v,.145,L-y,.137,iron,'metal')
    if(l< -8.981||l>=10.208&&l<31.482){
      const a=3.641,d=6.81
      b.face('pierFace',0xa9a49a,at(l,a,L-.043),at(l,d,L-.043),at(r,d,R-.043),at(r,a,R-.043))
    }
    if(i%4===1&&(l< -33||l>48||l>5&&l<21)){
      b.at((l+r)*.5,y+2.537,(v+w)*.5-.056,Math.PI,()=>{
        b.box(0,0,0,3.536,.347,.063,0x23546f)
        if(b.level<2)sign(b,'name',s.title,1,0,0,.042,3.491,.312)
      })
    }
  }
  for(const q of [s,opposite]){
    const face=q.order?1:-1
    const loc=(u,v)=>q.order?localPoint(s,...groundPoint(q,u,v)):[u,v]
    const intervals=q.order?[[-47.801,-23.31],[-1.316,22.57],[45.48,66.04]]:
      [[-56.844,-24.794],[-6.792,32.201],[52.37,72.07]]
    for(const [a,c] of intervals){
      const count=Math.ceil((c-a)/5.773)
      for(let i=0;i<count;i++){
        const l=a+(c-a)*i/count,r=a+(c-a)*(i+1)/count
        const p=section(q,l),t=section(q,r)
        const pt=(m,z,d)=>{
          const [x,v]=loc(m.u,z)
          return [x,m.ay+3.559+d,v]
        }
        const outside=m=>face>0?m.a-.036:m.b+.063
        const inside=m=>face>0?m.b-.163:m.a+.265
        const [u,v]=loc((l+r)*.5,0)
        if(!ownsPoint(b,u,v))continue
        const outer=pt(p,outside(p),.084),inner=pt(p,inside(p),.084)
        const e=pt(t,outside(t),.084),f=pt(t,inside(t),.084)
        b.face('screenGlass',0x97aaab,outer,e,f,inner)
        b.line(...outer,...inner,.172,.138,charcoal,'metal')
        b.line(...inner,...f,.19,.196,iron,'metal')
        b.line(...outer,...e,.211,.212,iron,'metal')
        if(b.level<2){
          const rail=m=>inside(m)-face*.884
          b.line(...pt(p,rail(p),-.047),...pt(t,rail(t),-.047),.088,.147,charcoal,'metal')
          b.line(...pt(p,rail(p),-.109),...pt(t,rail(t),-.109),.032,.073,0xffefcf,'stationLight')
        }
        if(q.order){
          const lo=[outer[0],outer[2],p.ay-.22,outer[1]],hi=[e[0],e[2],t.ay-.22,e[1]]
          ribbon(b,s,lo,hi,3,{glass:0x779aa7,postWidth:.175})
        }
      }
    }
  }
}


// Screen off the neighbouring road cutting. Retaining walls behind the
// platform are stepped every three bays and capped in exposed concrete.
function retaining(b){
  const n=40
  const points=Array.from({length:n+1},(_,i)=>{
    const u=opposite.left+(opposite.right-opposite.left)*i/n
    const p=section(opposite,u)
    const [x,v]=localPoint(s,...groundPoint(opposite,u,p.a-1.425))
    return [x,p.ay,v]
  })
  for(let i=0;i<n;i++){
    const [x,y,z]=points[i],[u,h,v]=points[i+1]
    if(!ownsPoint(b,(x+u)*.5,(z+v)*.5))continue
    const height=i<4||i>35?3.13:2.106
    const q=y+height,t=h+height
    const m=(x+u)*.5,w=(z+v)*.5,T=(q+t)*.5
    b.line(x,q-1.862,z,u,t-1.862,v,3.71,.223,0x858483,'pierFace')
    b.line(x,q,z,u,t,v,.157,.329,0x979592,'pierFace')
    if(i%5===1)b.box(x,q-1.612,z+.129,.134,3.291,.207,0x454849,'metal')
    if(b.level===2)continue
    b.box(x,q+.611,z,.052,1.383,.055,iron,'metal')
    b.line(x,q+1.167,z,u,t+1.167,v,.064,.066,iron,'metal')
    if(!b.level){
      b.face('stationMesh',0x63747c,[x,q+.077,z],[u,t+.077,v],[u,t+1.141,v],[x,q+1.141,z],
        [0,0,3.994,0,3.994,1.033,0,1.033])
      b.line(x,q-.416,z+.113,u,t-.416,v+.113,.036,.037,0x6c6763,'metal')
      b.box(m,T-1.243,w+.116,.023,2.253,.014,0x575550)
    }
  }
}

function roofSupports(b){
  // Glazed stair returns, wind baffles and suspended services. The
  // stair envelope remains free of structural steel on both sides.
  ribbon(b,s,[31.484,-12.811,h,level(31.484,-12.811)],[33.946,-10.937,h,level(33.946,-10.937)],2,{glass})
  ribbon(b,s,[34.009,-5.762,h,level(34.009,-5.762)],[36.738,-2.39,h,level(36.738,-2.39)],3,{glass})
  ribbon(b,s,[36.738,-2.392,h,level(36.738,-2.392)],[45.529,-2.393,h,level(45.529,-2.393)],5,{glass})
  ribbon(b,s,[35.622,3.403,h,level(35.622,3.403)],[45.557,3.351,h,level(45.557,3.351)],5,{glass})
  for(const [x,y,z,w,n] of [[18.114,20.518,-14.637,3.326,6],[33.892,20.344,.423,5.612,5]]){
    const r=x<25?31.503:45.564
    for(let i=0;i<n;i++){
      const a=x+(r-x)*i/n,c=x+(r-x)*(i+1)/n
      const low=y+(h-y)*i/n,high=y+(h-y)*(i+1)/n
      if(!ownsPoint(b,(a+c)*.5,z))continue
      const v=z-w*.5,u=z+w*.5
      b.line(a,low-.193,z,c,high-.193,z,.477,w+.038,iron,'metal')
      for(const d of [v,u]){
        b.line(a,low+2.963,d,c,high+2.963,d,.174,.132,charcoal,'metal')
        b.box(a,low+1.465,d,.093,3.137,.092,charcoal,'metal')
      }
      b.face('screenGlass',0x4a8997,at(a,v,low+3.036),at(a,u,low+3.036),at(c,u,high+3.036),at(c,v,high+3.036))
      b.line(a,low+2.977,v,a,low+2.977,u,.084,.066,charcoal,'metal')
      if(b.level<2)b.line(a,low+2.834,z,c,high+2.834,z,.045,.089,0xe4f6ff,'stationLight')
    }
  }
  for(const [u,v,w] of [[-42.128,3.831,8.301],[-29.726,3.857,7.485],[19.742,3.879,6.091],[57.224,3.89,8.966]]){
    if(!ownsPoint(b,u,v))continue
    const y=section(s,u).by
    for(const d of [-1,1]){
      const x=u+d*w*.5
      b.box(x,y+2.057,v+.117,.115,4.203,.169,iron,'metal')
      b.box(x,y+3.882,v-2.715,.108,.198,5.63,charcoal,'metal')
    }
    b.box(u,y+3.837,v-.251,w+.236,.406,.209,iron,'metal')
    if(!b.level)b.box(u,y+3.708,v-.456,w-.182,.056,.126,aluminium,'metal')
  }
}

export function panmure(b){
  if(Math.hypot(b.cx-s.x,b.cz-s.z)>112+b.size*.711)return
  b.at(s.x,0,s.z,s.yaw,()=>{
    canopy(b)
    glazing(b)
    coreBridge(b)
    hall(b)
    platforms(b)
    retaining(b)
    roofSupports(b)
  })
}
