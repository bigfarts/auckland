// The Business School around the Grafton Gully side of the City Campus.
// Heights and plan in university-glenn-plan.js. For the laminated blades,
// canopy trusses and podium see FJMT/Archimedia, Commercial Design Trends
// 2404, https://trendsideas.com/stories/business-class .
import {ShapeUtils,Vector2,Vector3} from '../../vendor/three/three.module.js'
import {frame} from './architecture-frame.js'
import {glennFrame,court,columns,stairs,stairHeight,forecourt,plaza,canopy,tents,cafe,slips,terraceColumns,terraceEdges,grafton as graftonSteps,
  west,courtWall,streetWall,valleyWall,eastWall,officeRing,spine} from './university-glenn-plan.js'
import {glennLights} from './night-lamps-campus.js'
export {glennArcade,glennBlocked,glennFloor} from './university-glenn-plan.js'
export {glennMaterials} from './university-glenn-glass.js'

const silver=0xced2cc,steel=0x878f91,charcoal=0x343f49,shadow=0x1c2731
const cladding=0xd8d9d3,glaze=0x334a5a,plinth=0x777674,lobby=0xc7cbc6
const point=([x,z],y)=>[x,y,z]
const mid=(a,b)=>(a+b)*.5
const dist=([x,z],[u,v])=>Math.hypot(u-x,v-z)
const lerp=(a,b,t)=>a+(b-a)*t
const between=([x,z],[u,v],t)=>[lerp(x,u,t),lerp(z,v,t)]
const normal=(p,q)=>{
  const h=dist(p,q)
  return [(p[1]-q[1])/h,(q[0]-p[0])/h]
}
const offset=([u,v],[a,b],t)=>[u+t*a,v+t*b]
function horizontal(points,y){
  const rows=ShapeUtils.triangulateShape(points.map(([x,z])=>new Vector2(x,z)),[])
  const P=points.map(p=>point(p,typeof y==='function'?y(...p):y))
  return rows.map(([i,j,k])=>[P[k],P[j],P[i]])
}
function builder(b){
  const far=b.level===3,detail=b.level<2,near=!b.level
  const f=far&&frame(b,glennFrame,0)
  function face(col,a,d,e,h,id='paint',uv,ao,ns){
    if(far)f.face(col,a,d,e,h,id==='metal'?25:18)
    else b.face(id,col,a,d,e,h,uv,ao,ns)
  }
  function fill(p,y,c,id='paint',repeat=1,under=false){
    for(const row of horizontal(p,y)){
      const pts=under?row.reverse():row
      face(c,...pts,null,id,pts.flatMap(([x,,z])=>[x/repeat,z/repeat]))
    }
  }
  function box(l,r,a,d,y,t,c,id='paint',ao=.751){
    if(far)f.box(mid(l,r),y,mid(a,d),r-l,t-y,d-a,c,c,true)
    else b.box(mid(l,r),mid(y,t),mid(a,d),r-l,t-y,d-a,c,id,ao)
  }
  function beam(a,d,w,c,depth=w,id='metal'){
    if(far)f.line(a,d,w,c,depth)
    else b.line(...a,...d,w,depth,c,id)
  }
  // Wall paths follow the visible face from left to right, so their
  // left normal is the exterior. The far mesh uses the same path.
  function wall(p,q,y,t,col,id='paint',uv,ns){
    const A=point(p,y),B=point(q,y),C=point(q,t),D=point(p,t)
    if(far&&id==='glennPane')f.glass(col,0,Math.max(1,Math.round(dist(p,q)/1.507)),
      Math.max(1,Math.round((t-y)/3.88)),A,B,C,D)
    else face(col,A,B,C,D,id,uv,[.81,.81,1,1],ns)
  }
  function sides(p,y,t,c,id='paint'){
    for(let j=0;j<p.length;j++)wall(p[(j+1)%p.length],p[j],y,t,c,id)
  }
  function bar(x,y,z,y1,r,c=steel){
    if(far)return
    b.pipe([x,y,z],[x,y1,z],r,c,'metal',r,near?10:6,false)
  }
  return {b,box,wall,sides,face,fill,bar,beam,far,detail,near}
}

function normals(path){
  return path.map((p,i)=>{
    const a=i?normal(path[i-1],p):normal(p,path[1])
    const c=i===path.length-1?a:normal(p,path[i+1])
    const w=1/(1+a[0]*c[0]+a[1]*c[1])
    return [(a[0]+c[0])*w,(a[1]+c[1])*w]
  })
}
function skin(k,path,seed,screen=true,y=33.63,t=52.93){
  const n=normals(path),levels=Math.max(1,Math.round((t-y)/3.86)),pitch=(t-y)/levels
  const pairs=path.slice(1).map((q,i)=>dist(path[i],q))
  const length=pairs.reduce((s,t)=>s+t,0)
  const scale=Math.max(1,Math.round(length/1.513))/length
  let shift=0
  for(let i=0;i<pairs.length;i++){
    const a=path[i],b=path[i+1],A=n[i],B=n[i+1],l=pairs[i]
    const courtBay=seed===1
    const cross=delta=>[offset(a,A,delta),offset(b,B,delta)]
    const first=shift*scale,last=(shift+l)*scale
    const uv=(u,v,base=first,end=last)=>[base,u,end,u,end,v,base,v]
    const ns=[A,B,B,A].map(([x,z])=>new Vector3(x,0,z).normalize())
    k.wall(a,b,y,t,glaze,'glennPane',uv(courtBay?110:seed,courtBay?110+levels:seed+levels),ns)
    if(y>33.63){
      // The setback along Grafton rises above the lower office soffit.
      k.wall(a,b,33.63,y,steel,'metal')
      if(k.detail)for(let j=0;j<3;j++)
        k.wall(...cross(.024),33.72+j*.465,33.746+j*.465,charcoal,'metal')
    }
    if(k.far){
      for(let j=1;j<=levels;j++)k.wall(...cross(.126),y+j*pitch-.94,y+j*pitch,0x657d90)
      shift+=l
      continue
    }
    k.wall(...cross(.089),t,53.78,charcoal,'metal')
    const [r,s]=cross(.146)
    k.beam(point(r,53.778),point(s,53.778),.11,silver,.299)
    if(!k.detail){
      for(let j=1;j<=levels;j++)k.wall(...cross(.628),y+j*pitch-1.2,y+j*pitch,0x93b0c8,'glennScreen',uv(0,1))
      shift+=l
      continue
    }
    for(let j=0;j<=levels;j++){
      const h=y+j*pitch
      k.beam(point(r,h),point(s,h),.135,steel,.22)
    }
    if(screen){
      const ext=2.61,extra=i===0?ext:0,beyond=i===pairs.length-1?ext:0
      const [left,right]=cross(.936)
      const p=between(left,right,-extra/dist(left,right)),q=between(left,right,1+beyond/dist(left,right))
      for(let j=0;j<2*levels+1;j++){
        const lower=courtBay&&j<4
        const h=y-.612+j*pitch*.5,top=h+(lower?.78:1.149)
        const style=lower?2:courtBay||j>=4?4:0
        k.wall(p,q,h,top,0xb8d3df,'glennScreen',uv(style,style+1,first-extra*scale,last+beyond*scale),ns)
        if(k.near)k.beam(point(p,h),point(q,h),.032,steel,.057)
        if(extra)k.beam(point(p,h),point(p,top),.044,steel,.036)
        if(beyond)k.beam(point(q,h),point(q,top),.044,steel,.036)
      }
      const stop=Math.ceil(last-.0001)
      for(let m=Math.ceil(first-.0001);m<stop;m++){
        const u=(m-first)/(last-first),p=between(a,b,u),q=between(left,right,u)
        if(k.near)k.beam(point(p,y),point(p,t),.023,steel,.064)
        if(m%2===0){
          k.beam(point(q,y),point(q,t+.53),.027,steel,.049)
          for(let j=0;j<=levels;j++)k.beam(point(p,y+j*pitch),point(q,y+j*pitch),.085,steel,.061)
        }
      }
    }
    shift+=l
  }
}

function offices(k){
  // Five occupied floors with an accessible undercroft. Shape the roof
  // and the soffit with exactly the path traced by the curtain wall.
  k.fill(officeRing,52.85,0x575a5c,'paint')
  k.fill(officeRing,33.63,0x999c99,'metal',1,true)
  skin(k,courtWall,1)
  skin(k,[west[0],streetWall[0]],11,false)
  skin(k,streetWall.slice(0,2),4)
  skin(k,streetWall.slice(1,4),17,false)
  skin(k,streetWall.slice(3,5),7,false)
  skin(k,streetWall.slice(4),25,true,35.12,52.93)
  skin(k,[streetWall.at(-1),valleyWall[0]],7,false)
  skin(k,valleyWall.slice(0,2),32)
  skin(k,valleyWall.slice(1,3),37,false)
  skin(k,valleyWall.slice(2),11)
  skin(k,[valleyWall.at(-1),eastWall[0]],14,false)
  skin(k,eastWall,1)
  skin(k,[eastWall[1],courtWall[0]],15,false)
  k.sides(spine,52.73,56.78,0xa9adb0,'metal')
  k.fill(spine,56.79,0x9ea1a2)
  // Projecting infill between the office arms above the gully.
  k.wall([30.28,37.27],[30.28,61.45],18.9,33.65,0x3d5162,'glennPane',[0,0,16,0,16,4,0,4])
  k.wall([54.55,23.33],[30.27,37.27],18.96,33.64,0x38475a,'glennPane',[0,1,19,1,19,5,0,5])
  k.wall([30.25,61.56],[55.41,65.6],19,33.64,0x394958,'glennPane',[0,7,17,7,17,11,0,11])
  const loading=[[30.43,37.19],[54.68,23.53],[54.64,60.93],[47.98,64.74],[30.41,61.78]]
  k.sides(loading,7.8,18.96,0x4e5558)
  k.fill(loading,18.96,0x727475,'aggregate',3.24)
  for(const [x,z] of columns)k.bar(x,court,z,33.74,.25)
  if(!k.detail)return
  // Cooling plant in the recessed box at the crown.
  k.box(6.28,21.21,43.3,57.61,56.77,56.85,0x575957)
  for(let a=0;a<2;a++)for(let j=0;j<2;j++){
    const x=8.17+a*6.41,z=44.49+j*7.29
    k.box(x,x+5.84,z,z+3.02,56.82,57.61,silver,'metal')
    for(const q of [x+1.48,x+4.36]){
      k.b.pipe([q,57.58,z+1.49],[q,57.75,z+1.49],1.21,shadow,'metal',1.21,12)
      if(k.near)for(let h=-.86;h<.9;h+=.214){
        const w=Math.sqrt(1.41-h*h)
        k.beam([q-w,57.77,z+1.49+h],[q+w,57.77,z+1.49+h],.032,steel)
      }
    }
  }
  for(let i=0;i<spine.length;i++)k.beam(point(spine[i],56.85),point(spine[(i+1)%spine.length],56.85),.158,cladding,.248)
  for(const [x,z,w] of [[32.8,20.36,7.37],[6.72,47.76,6.82],[28.29,68.04,9.58]]){
    k.box(x,x+w,z,z+1.88,52.85,53.52,0x7a8082,'metal')
    for(let j=.18;j<w-.2;j+=1.12)k.box(x+j,x+j+.058,z-.07,z+1.95,52.86,53.62,steel)
  }
}
function auditoriums(k){
  // The Fisher & Paykel wing and the smaller hall are split by a
  // raised glazed link. The two parapet lines are offset at the rear.
  const halls=[[-19.62,8.54,-48.59],[12.96,27.32,-50.08]]
  for(const [l,r,back] of halls){
    const edge=-22.19
    k.box(l,r,back,edge,20.13,36.22,cladding)
    k.box(l+.81,r-.81,back+.83,edge-.86,36.2,36.24,0x545856)
    if(k.detail){
      for(let y=30.94;y<36.1;y+=1.377){
        k.wall([l,edge+.014],[r,edge+.014],y,y+.029,steel)
        k.wall([l-.02,back],[l-.02,edge],y,y+.028,steel)
      }
      for(let x=l+2.294;x<r-.2;x+=2.294){
        k.wall([x,edge+.012],[x+.022,edge+.012],court,36.19,0x989d9c)
        k.beam([x,36.272,edge-.8],[x,36.272,back+.8],.054,0x737776,.049)
      }
      for(let z=back+1.962;z<edge;z+=1.962)
        k.wall([l-.022,z],[l-.022,z+.021],25.11,36.2,steel)
    }
  }
  k.box(8.54,12.96,-47.81,-24.64,18.72,34.42,0x565e61)
  for(let v=-46.98;v< -25.2;v+=2.234){
    k.box(8.46,13.09,v,v+1.81,34.14,34.66,0x63818c,'metal')
  }
  k.box(8.58,12.91,-26.94,-25.43,court-.04,34.68,0x44484b)
  k.wall([8.53,-25.42],[12.99,-25.42],court,34.68,glaze,'glennPane',[0,12,3,12,3,13,0,13])
  k.box(8.5,13.07,-25.54,-22.14,court-.34,court,plinth,'aggregate')
  k.box(8.5,13.07,-25.54,-22.17,33.77,34.73,0x7f8180)
  k.box(-19.65,-16.4,-27.71,-22.17,29.61,36.19,0x933a22,'metal')
  k.wall([-19.66,-22.14],[-16.36,-22.14],29.69,36.19,0xc24c2c,'glennScreen',[0,0,2,0,2,3,0,3])
  k.wall([-19.68,-27.72],[-19.68,-22.15],29.69,36.19,0xb04827,'glennScreen',[0,0,4,0,4,3,0,3])
  // The upper ramp platform and the squat eastern return sit over the
  // steeply falling hillside. Below, grey slatted parking screens step
  // up the edge of the podium.
  k.box(-19.46,27.32,-48.64,-19.86,12.41,29.52,0x6b6b63)
  k.box(27.27,44.11,-48.64,-17.34,12.41,29.51,plinth)
  k.box(36.82,51.55,-22.62,-7.27,11.6,36.42,0x555c61)
  k.box(37.67,50.72,-21.83,-8.12,36.41,36.44,0x444a4d)
  k.box(44.16,51.6,-48.54,-22.62,10.4,29.35,0x696c6c)
  k.box(51.06,53.32,-48.54,-.483,10.4,29.31,0x585c5a)
  k.box(-19.62,12.94,-54.11,-48.69,20.13,29.58,0x62676b)
  for(let y=14.72;y<29;y+=3.03){
    k.wall([53.35,-.52],[53.35,-48.59],y,y+1.92,0x272d32)
    if(k.detail)for(let j=0;j<6;j++)
      k.wall([53.41,-.52],[53.41,-48.58],y+j*.32,y+j*.32+.102,0x797e7f,'metal')
  }
}

function foyer(k){
  const front=17.18
  const arch=v=>33.66+.481*(Math.min(34.13,v)-front)
  // The roof has a constant crossfall towards the plaza. Intersect
  // each louvre with both curved sides, including the short rear arc.
  const limits=v=>{
    const hits=[]
    for(let i=1;i<canopy.length;i++){
      const [a,b]=canopy[i-1],[p,q]=canopy[i]
      if((v<b)===(v<q))continue
      hits.push(a+(p-a)*(v-b)/(q-b))
    }
    return [Math.min(...hits),Math.max(...hits)]
  }
  k.fill(canopy,court,0x666e73,k.detail?'glennPavers':'aggregate',2.45)
  k.sides(canopy.slice().reverse(),16.3,court,plinth)
  for(let j=0;j<canopy.length-1;j++){
    const p=canopy[j],q=canopy[j+1]
    const n=normal(q,p)
    const interior=d=>[offset(q,n,d),offset(p,n,d)]
    const [x,z]=interior(.041)
    k.wall(q,p,court,33.63,0xb7a286,'stationStone')
    if(k.detail){
      k.wall(x,z,court+.068,32.87,0x4d5357,'glennPane',[0,140,dist(p,q)*.67,140,dist(p,q)*.67,141,0,141])
      k.bar(p[0],court,p[1],33.67,.147,steel)
      k.beam(...interior(.063).map(s=>point(s,32.84)),.101,steel,.174)
      k.beam(...interior(.128).map(s=>point(s,32.98)),.038,0xffeacf,.071,'archLantern')
    }
    const [a,d]=interior(1.157)
    const hi=s=>Math.max(33.62,arch(s[1])-.243)
    k.face(0xbba480,point(a,33.59),point(d,33.59),point(d,hi(d)),point(a,hi(a)),'stationLining',
      [0,0,dist(a,d),0,dist(a,d),hi(d)-33.59,0,hi(a)-33.59])
    if(hi(a)>37.88&&hi(d)>37.88){
      const [r,s]=interior(1.212)
      k.wall(r,s,34.33,37.04,0x807466,'glennPane',[0,141,dist(p,q)*.74,141,dist(p,q)*.74,142,0,142])
      k.beam(point(r,34.19),point(s,34.19),.19,steel,.237)
      k.beam(point(r,37.12),point(s,37.12),.154,steel,.217)
    }
  }
  if(k.far){
    k.fill(canopy,(u,v)=>arch(v),0xd2d3cf)
    k.wall([24.33,front],[-12.25,front],court,33.61,glaze,'glennPane')
    return
  }
  const left=-12.25,right=24.33
  for(let v=front;v<37.75;v+=.476){
    const h=arch(v),u=Math.min(37.752,v+.476),[a,b]=limits(v),[p,q]=limits(u)
    if(k.detail){
      const i=24+(v-front)/.476,j=24+(u-front)/.476
      k.face(0xc5ccc9,[a,h,v],[p,arch(u),u],[q,arch(u),u],[b,h,v],'glennScreen',
        [a,i,p,j,q,j,b,i])
      if(v===front)k.beam([a,h+.078,v],[b,h+.078,v],.077,0xc5c6c4,.186)
    }else k.face(cladding,[a,h+.125,v],[p,arch(u)+.125,u],[q,arch(u)+.125,u],[b,h+.125,v])
  }
  const doors=[[-.32,3.08],[6.92,10.32]]
  for(const [x,d] of [[left,-.32],[3.08,6.92],[10.32,right]]){
    k.wall([d,front],[x,front],court,33.48,0x7b969c,'balustrade')
    const n=Math.ceil((d-x)/1.534)
    for(let i=0;i<=n;i++){
      const a=lerp(x,d,i/n)
      k.bar(a,court,front,33.56,.031,steel)
      if(i%4===0)k.bar(a,court,front+.49,33.48,.143,silver)
    }
    k.box(x,d,front-.03,front+.04,court,court+.069,steel)
    k.box(x,d,front-.026,front+.023,30.71,30.751,0xdedecb)
  }
  for(const [a,b] of doors){
    k.box(a-.091,b+.091,front-.241,front+.18,32.373,32.61,steel,'metal')
    for(const sign of [-1,1]){
      const x=sign<0?a:b
      k.box(x-.066,x+.066,front-.09,front+.13,court,32.479,silver,'metal')
      k.wall([x+sign*1.44,front-.083],[x,front-.083],court,32.38,0x7a9c9d,'balustrade')
    }
    k.wall([b,front],[a,front],32.63,33.55,0x89a5a3,'balustrade')
  }
  k.box(left,right,front-.18,front+.28,33.39,33.677,silver,'metal')
  if(k.detail)for(let x=-10.77;x<24.01;x+=3.078){
    const end=canopy.slice(1).reduce((v,q,i)=>{
      const p=canopy[i]
      if(x<p[0]||x>q[0])return v
      return lerp(p[1],q[1],(x-p[0])/(q[0]-p[0]))
    },front)
    if(end<front+.15)continue
    const h=Math.min(34.13,end)
    k.beam([x,33.405,front],[x,arch(h)-.255,h],.328,0x656565,.168)
    k.beam([x,33.65,front],[x,arch(h)-.026,h],.215,0x485052,.181)
    k.beam([x,33.28,front],[x,arch(h)-.38,h],.055,silver,.191)
    if(k.near)for(let v=front+.44;v<h;v+=.955)
      k.beam([x,arch(v)-.265,v],[x,arch(v)+.073,v],.042,shadow,.098)
    if(end>h)k.beam([x,arch(h)-.22,h],[x,arch(h)-.22,end],.296,silver,.13)
    for(let v=front+1.02;v<h;v+=2.411)
      k.box(x-.174,x+.174,v-.131,v+.131,arch(v)-.436,arch(v)-.304,0xffefd8,'archLantern')
  }
  // Reception desk, waiting benches and the pounamu near the entry.
  k.box(4.12,5.87,19.87,20.86,court,30.78,0x524437)
  k.box(4.21,5.78,19.97,20.76,30.78,30.87,silver)
  k.b.at(4.93,30.93,20.41,.087,()=>{
    k.b.pipe([-.531,0,0],[.476,.152,.047],.205,0x285342,'metal',.151,7)
  })
  k.box(3.29,11.79,30.43,31.69,court,30.67,0x816346)
  k.box(3.04,11.96,30.25,31.72,30.67,30.76,lobby)
  if(k.detail){
    // Fine timber slats wrap the reception front. Slab joints continue
    // underneath the daylight coming through the metal louvres.
    if(k.near)for(let x=3.39;x<11.78;x+=.087)k.box(x,x+.019,30.415,30.434,29.71,30.67,0x75503c,'metal')
    for(let x=4.71;x<11.56;x+=2.831){
      k.box(x-.31,x+.31,30.81,30.917,30.862,31.212,0x353a37)
      k.box(x-.06,x+.06,30.83,30.967,30.751,30.896,0x5b6265)
    }
    // Small café tables alongside the two pedestrian aisles. Set the
    // chairs back at slightly different angles, leaving the door swings
    // and the pounamu clear. University facilities gallery, Level 1 foyer.
    for(const [x,z] of cafe){
      k.bar(x,court,z,court+.711,.058,steel)
      k.bar(x,court,z,court+.035,.253,charcoal)
      k.b.pipe([x,court+.697,z],[x,court+.746,z],.527,0xc1b49d,'paint',.527,k.near?15:9)
      for(let i=0;i<4;i++){
        const a=i*Math.PI*.5+.25+.094*Math.cos(x+i)
        const d=.817+.041*Math.sin(x-z+i)
        k.b.at(x+d*Math.sin(a),court,z+d*Math.cos(a),a+.063*Math.cos(x*z+i),()=>{
          k.box(-.206,.206,-.213,.201,.405,.46,0x3b3632)
          k.box(-.216,.216,.174,.209,.452,.769,0x453f3b)
          for(const side of [-1,1]){
            const w=side*.176
            if(k.near){
              k.beam([w,0,-.172],[w,.415,-.159],.023,steel)
              k.beam([w,0,.176],[w,.415,.156],.023,steel)
            }else k.beam([w,0,0],[w,.415,0],.026,steel)
          }
        })
      }
    }
    for(const x of [-4.63,16.26]){
      k.box(x-1.44,x+1.44,21.84,22.634,court,30.163,0x766358)
      k.box(x-1.44,x+1.44,22.49,22.75,court,30.51,0x8b7963)
    }
    k.b.at(5.004,32.955,16.971,Math.PI,()=>{
      k.b.label('SIR OWEN G GLENN BUILDING',0,0,0,5.735,.432,0xd8dedb,0x293f4c,'shop')
    })
  }
}
function parapet(k,x,z,u,v,y,rail=1.067){
  const a=[x,z],e=[u,v]
  k.wall(a,e,y+.052,y+rail-.041,0x92aaab,'balustrade')
  k.beam(point(a,y+rail),point(e,y+rail),.049,silver,.067)
  k.beam(point(a,y+.045),point(e,y+.045),.083,steel,.086)
  const n=Math.max(1,Math.round(dist(a,e)/2.05))
  for(let i=0;i<=n;i++){
    const [p,q]=between(a,e,i/n)
    k.bar(p,y,q,y+rail,.023,steel)
  }
}
function stair(k,p,q,a,b,n,left,right){
  const w=right-left
  for(let i=0;i<n;i++){
    const v=lerp(p,q,i/n),t=lerp(p,q,(i+1)/n)
    const y=lerp(a,b,i/n),h=lerp(a,b,(i+1)/n)
    k.face(0x737478,[left,h,v],[left,h,t],[right,h,t],[right,h,v],'aggregate',
      [0,v*.7,0,t*.7,w*.7,t*.7,w*.7,v*.7],[1,.71,.71,1])
    if(n>1){
      k.wall([right,v],[left,v],y-.03,h,0x777674,'kerb')
      if(k.detail){
        const edge=i===0||i===n-1
        k.box(left,right,v,v+.041,h,h+.006,edge?0xdddbb9:0xa7a8a1,'stripe')
      }
    }
  }
}
function handrail(k,x,p,q,a,b){
  const n=Math.ceil(Math.hypot(q-p,b-a)/1.45)
  k.beam([x,a+.971,p],[x,b+.971,q],.062,silver,.056)
  if(k.detail)k.beam([x,a+.65,p],[x,b+.65,q],.039,steel,.04)
  for(let j=0;j<n;j++){
    const t=j/n,y=lerp(a,b,t),z=lerp(p,q,t)
    k.bar(x,y,z,y+.975,.031,silver)
    if(k.near)k.bar(x,y+.012,z,y+.186,.054,steel)
  }
}
function wynyard(k){
  // Paved base grades line up with the two different lower streets.
  for(const [l,r,a,d] of slips){
    const panel=[[l,a],[r,a],[r,d],[l,d]]
    k.fill(panel,forecourt,0x888680,'aggregate',2.314)
  }
  for(const m of stairs){
    const [a,b,c,d]=m.v,[y,h,t]=m.y,l=m.left,r=m.right
    stair(k,a,b,y,h,m.counts[0],l,r)
    stair(k,b,c,h,h,1,l,r)
    stair(k,c,d,h,t,m.counts[1],l,r)
    for(const x of m.rails){
      handrail(k,x,a-.28,a,y+.071,y+.071)
      handrail(k,x,a,b,y+.071,h)
      handrail(k,x,b,c,h,h+.053)
      handrail(k,x,c,d,h+.053,t)
      handrail(k,x,d,d+.28,t,t)
      k.bar(x,t,d+.28,t+.971,.03)
    }
  }
  k.box(-37.52,-37.215,-43.32,-11.48,22.75,29.68,plinth,'aggregate')
  k.box(-25.32,-25.06,-33.05,-11.47,22.71,29.68,plinth,'aggregate')
  k.box(-19.62,-19.39,-45.56,-33.05,21.13,29.73,0x858788,'aggregate')
  const m=stairs[1]
  for(let i=0;i<3;i++){
    const p=m.v[i],q=m.v[i+1],a=stairHeight(m,p)+.14,b=stairHeight(m,q)+.14
    k.face(plinth,[-25.32,22.78,p],[-25.32,22.78,q],[-25.32,b,q],[-25.32,a,p],'aggregate')
    k.face(steel,[-25.32,a,p],[-25.32,b,q],[-25.06,b,q],[-25.06,a,p],'metal')
    k.beam([-25.26,a+1,p],[-25.26,b+1,q],.054,silver,.066)
  }
  if(!k.detail)return
  parapet(k,-25.14,-32.91,-25.14,-11.62,court)
  parapet(k,-37.52,-42.89,-37.52,-11.65,court)
  for(let v=-29.47;v<=-23.8;v+=1.724){
    k.wall([-25.361,v],[-25.361,v+1.679],25.112,28.31,0x608984,'glennPane',[0,3,1,3,1,4,0,4])
    k.bar(-25.42,25.09,v,28.34,.056,silver)
  }
}

function forecourtDeck(k){
  k.fill(plaza,court,0x898a89,k.detail?'glennPavers':'aggregate',2.45)
  k.sides(plaza,15.7,court,0x666763,'aggregate')
  k.box(-6.88,7.68,-10.94,10.87,court,30.114,0x353e43,'kerb')
  k.box(-6.963,7.763,-11.023,10.953,30.066,30.127,0xc8c6b9,'aggregate')
  k.fill([[-6.7,-10.78],[7.5,-10.78],[7.5,10.68],[-6.7,10.68]],30.14,0x74866f,'lawn',2.16)
  if(k.far)return
  if(k.detail){
    // The survey dips below the west return for a few decimetres.
    // Extend a thin levelling course under the flush paving transition.
    for(let j=14;j<plaza.length-1;j++){
      const [x,z]=plaza[j],[u,v]=plaza[j+1]
      k.face(0x858581,[x,court-.022,z-.06],[u,court-.022,v-.06],
        [u,court-.121,v+1.09],[x,court-.121,z+1.09],'aggregate')
    }
    k.b.at(5.717,29.911,-10.96,Math.PI,()=>{
      k.b.label('JOHN HOOD PLAZA',0,0,0,2.119,.16,0xb6bbba,0x353e43,'vinyl')
    })
  }
  for(const [x,z,c] of tents){
    k.bar(x,court,z,32.64,.043,steel)
    const size=1.728
    const shade=[[-size,-size],[size,-size],[size,size],[-size,size]]
    for(let i=0;i<4;i++){
      const a=shade[i],d=shade[(i+1)%4],A=[x+a[0],32.159,z+a[1]],D=[x+d[0],32.159,z+d[1]],top=[x,32.724,z]
      k.face(c,D,A,top)
      k.face(c,A,D,[x,32.716,z])
      if(k.near)k.beam(A,top,.019,steel)
    }
    if(k.detail){
      k.bar(x,court+.692,z,court+.754,.68,0x856745)
      for(let i=0;i<4;i++){
        const dx=Math.sin(i*Math.PI*.5),dz=Math.cos(i*Math.PI*.5)
        const a=x+dx*.918,d=z+dz*.918
        k.box(a-.201,a+.201,d-.199,d+.199,court+.393,court+.466,0x78675a)
        k.bar(a,court,d,court+.421,.059,shadow)
        k.bar(a,court+.005,d,court+.027,.191,steel)
        k.beam([a+dx*.2-dz*.2,court+.742,d+dz*.2+dx*.2],
          [a+dx*.2+dz*.2,court+.742,d+dz*.2-dx*.2],.29,0x625349,.057)
      }
    }
  }
  if(k.detail){
    parapet(k,44.04,-48.62,44.04,-22.61,court)
    parapet(k,27.33,-48.62,44.04,-48.62,court)
    parapet(k,44.14,5.34,30.32,17.1,court)
  }
}
function grafton(k){
  // The street datum is over five metres below the balcony. The
  // stair axis follows true grid south rather than the podium axes.
  const [start,low]=graftonSteps[0]
  const top=graftonSteps[5][1]
  const walk=(z,y)=>terraceEdges(z).map(x=>[x,y,z])
  for(let i=0;i<graftonSteps.length-1;i++){
    const [a,s,count]=graftonSteps[i],[d,t]=graftonSteps[i+1]
    const [A,B]=walk(a,s),[P,Q]=walk(d,t)
    const n=count||1
    for(let j=0;j<n;j++){
      const p=lerp(a,d,j/n),q=lerp(a,d,(j+1)/n)
      const h=lerp(s,t,j/n),y=lerp(s,t,(j+1)/n)
      const [l,r]=walk(p,y),[m,o]=walk(q,y)
      k.face(0x77797b,l,m,o,r,'aggregate')
      if(count)k.face(0x77797b,[r[0],h,p],[l[0],h,p],l,r,'kerb')
      if(count&&k.detail)k.beam(l,r,.015,silver,.041)
    }
    k.face(0x4a5255,[A[0],s-.57,a],[P[0],t-.57,d],P,A,'metal')
    k.face(0x545859,[B[0],s-.57,a],B,Q,[Q[0],t-.57,d],'metal')
    k.face(0x5f6161,[A[0],s-.57,a],[B[0],s-.57,a],[Q[0],t-.57,d],[P[0],t-.57,d])
    if(k.detail){
      if(i<5)for(const x of [1874.04,1878.16])handrail(k,x,a,d,s,t)
      else parapet(k,P[0],d,A[0],a,t)
      if(i<5){
        k.face(0x626c73,A,P,[P[0],t+1.04,d],[A[0],s+1.04,a],'metal')
        k.beam([A[0],s+1.046,a],[P[0],t+1.046,d],.062,silver)
      }
    }
  }
  for(const [x,z] of terraceColumns){
    const [left]=terraceEdges(z)
    k.bar(left+1.61,18.53,z,35.11,.246,charcoal)
    k.bar(x,top,z,40.4,.219,steel)
  }
  const facade=[[1882.66,-392.2],[1882.66,-375.21],[1882.78,-363.42],[1889.19,-339.32],[1897.71,-303.75]]
  for(let i=0;i<facade.length-1;i++){
    const a=facade[i],b=facade[i+1],m=dist(a,b)/1.514
    k.wall(a,b,i?top:low,40.42,glaze,'glennPane',[0,3,m,3,m,i?4:5,0,i?4:5])
    k.wall(...[a,b].map(p=>offset(p,normal(a,b),-.062)),17.5,i?top:low,0x565d60,'aggregate')
  }
  k.box(1876.58,1882.76,-375.12,-358.12,40.19,40.64,steel,'metal')
  k.wall([1876.54,-375.12],[1876.54,-358.12],40.57,48.07,glaze,'glennPane',[0,4,11,4,11,6,0,6])
  k.wall([1882.78,-375.12],[1876.54,-375.12],40.57,48.07,glaze,'glennPane',[0,1,4,1,4,3,0,3])
  k.box(1876.4,1882.77,-375.31,-358.06,48.03,48.25,steel,'metal')
  k.bar(1876.4,29.55,start-.18,40.19,.228,silver)
  k.bar(1877.06,top,-361.4,40.19,.231,silver)
  if(k.detail){
    for(let z=-390.96;z<= -375;z+=2.448)k.bar(1882.57,low,z,34.92,.075,steel)
    k.box(1882.493,1882.666,-392.24,-375.21,34.86,35.14,steel,'metal')
    for(let z=-373.24;z< -357.9;z+=.86)
      k.beam([1876.81,40.14,z],[1882.68,40.14,z],.035,silver)
  }
}
export function glennBuilding(b,m){
  if(m.id!==3972839)return false
  const k=builder(b)
  const site=()=>{
    offices(k)
    auditoriums(k)
    forecourtDeck(k)
    foyer(k)
    if(!k.far){
      wynyard(k)
      glennLights(b)
    }
  }
  if(k.far)site()
  else{
    const [x,z,theta]=glennFrame
    b.at(x,0,z,-theta,site)
    grafton(k)
  }
  return true
}
