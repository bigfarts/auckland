import {estuaryRows,estuaryPoint,estuaryAxes,estuaryLevel,forelands} from './terrain-estuary.js'
import {laneAt} from './terrain-lanes.js'
import {cycleSymbol} from './streetscape-surface.js'

// LINZ BA32_1000_3609 7.5 cm ortho and LiDAR. The cycle track occupies
// the old footpath, separated from the footbridge by two parapets and a
// narrow opening. Both are continuous with the causeway at each bank.
const ink=0xedece5,concrete=0xc9c8bb,aggregate=0x989688
const rail=0x979b97,post=0xb8bcb8,shadow=0x706e65
const min=-4.29,max=53.69,end=48.65,median=-.556
const roadEdge=-6.598,cycleEdge=5.447
const line=(b,a,c,h,w,col,id='metal')=>b.line(...a,...c,h,w,col,id)
function pt(u,v,k,h=0){
  const [x,z]=estuaryPoint(u,v)
  return [x,estuaryLevel(u,v,k)+h,z]
}
function slab(b,u,w,v,r,k,id,col,raise=0){
  const p=[pt(u,v,k,raise),pt(w,v,k,raise),pt(w,r,k,raise),pt(u,r,k,raise)]
  const size=id==='bridgeRoad'||id==='road'?4.65:2.8
  b.face(id,col,...p,p.flatMap(([x,,z])=>[x/size,z/size]))
  if(id==='bridgeRoad'){
    for(const t of [v,v,r,r])laneAt(b,(t-median)/3.011+2,3.011,4)
  }
}

function surfaces(b,u,w){
  // The crossfall fades into the causeway. Subdivide the short,
  // twisted end panels for close agreement with the walking plane.
  if((w<=0||u>=end)&&w-u>.947){
    const m=(u+w)*.5
    surfaces(b,u,m)
    surfaces(b,m,w)
    return
  }
  slab(b,u,w,roadEdge,median,1,'bridgeRoad',0xe6e7e3)
  slab(b,u,w,median,cycleEdge,1,'bridgeRoad',0xe6e7e3)
  slab(b,u,w,-10.037,roadEdge,2,'path',0xc0b5a7)
  slab(b,u,w,cycleEdge,8.977,3,'road',0xb5b7ae)
  slab(b,u,w,9.214,10.99,4,'path',0xe5e0d6)
  slab(b,u,w,10.99,12.769,4,'path',0xe5e0d6)
  // Close the expansion gap only at the abutments.
  if(w<=0||u>=end){
    b.face('kerb',concrete,pt(u,8.977,3),pt(w,8.977,3),pt(w,9.214,4),pt(u,9.214,4))
  }
  for(const [v,k,side] of [[roadEdge,2,-1],[cycleEdge,3,1]]){
    const e=v+.166*side
    slab(b,u,w,Math.min(e,v),Math.max(e,v),k,'kerb',0xcdc9b9,.003)
    b.face('kerb',aggregate,pt(u,v,1,-.084),pt(w,v,1,-.084),pt(w,v,k),pt(u,v,k))
    slab(b,u,w,side<0?v:v-.216,side<0?v+.216:v,1,'stripe',0x888881,.002)
  }
  // Separate beam depth on the new span, with the recessed joint open
  // right down to water. The abutment returns cover the sloping banks.
  for(const [v,r,k,j,depth] of [[-10.037,8.977,2,3,1.154],[9.214,12.769,4,4,1.104]]){
    for(const [edge,role] of [[v,k],[r,j]]){
      const base=pt(u,edge,role,-depth),tip=pt(w,edge,role,-depth)
      b.face('kerb',aggregate,base,tip,pt(w,edge,role),pt(u,edge,role))
      line(b,pt(u,edge,role,-.164),pt(w,edge,role,-.164),.312,.087,concrete,'plaster')
      line(b,pt(u,edge,role,-depth+.056),pt(w,edge,role,-depth+.056),.157,.103,shadow,'plaster')
    }
    b.face('pierFace',shadow,pt(u,v,k,-depth),pt(u,r,j,-depth),pt(w,r,j,-depth),pt(w,v,k,-depth))
    if(u===min||w===max){
      const q=u===min?u:w
      // The footpaths are raised. Do not draw a vertical face at
      // their height right across the travel lanes.
      const bands=k===4?[[v,r,k]]:[[v,roadEdge,k],[roadEdge,cycleEdge,1],[cycleEdge,r,j]]
      for(const [a,c,t] of bands)
        b.face('kerb',aggregate,pt(q,a,t),pt(q,c,t),pt(q,c,t,-depth),pt(q,a,t,-depth))
    }
  }
  for(const v of [-6.53,-3.54,-.54,2.46,5.46,10.977]){
    const k=v>9?4:1
    line(b,pt(u,v,k,-1.132),pt(w,v,k,-1.132),.287,.253,0x817d72,'plaster')
  }
}

function landings(b){
  const point=([u,l,r,h],edge,offset=0)=>{
    const [x,z]=estuaryPoint(u,edge?r:l)
    return [x,h+offset,z]
  }
  for(const approach of forelands)for(let j=1;j<approach.length;j++){
    const a=approach[j-1],d=approach[j]
    const verts=[point(a,0),point(d,0),point(d,1),point(a,1)]
    if(a[0]>d[0])verts.reverse()
    b.face('path',0xe5e0d6,...verts,verts.flatMap(([x,,z])=>[x/2.8,z/2.8]))
    for(const edge of [0,1])b.face('kerb',aggregate,point(a,edge),point(d,edge),point(d,edge,-.414),point(a,edge,-.414))
    line(b,point(d,0,.001),point(d,1,.001),.004,.016,0x8f8f83,'kerb')
  }
}
function paint(b){
  // Clip lengths to the measured stations so a long line cannot sink
  // below the crest or float where the approach flattens into the road.
  function stripe(a,d,v,r,k=1,col=ink,raise=.009){
    for(let j=1;j<estuaryRows.length;j++){
      const p=Math.max(a,estuaryRows[j-1][0]),q=Math.min(d,estuaryRows[j][0])
      if(q>p)slab(b,p,q,v,r,k,'stripe',col,raise)
    }
  }
  stripe(min,max,median-.057,median+.057)
  for(let u=-7;u<max;u+=16.12)for(const v of [median-3.011,median+3.011])
    stripe(u,u+3.05,v-.05,v+.05)
  for(let u=-3.41;u<max;u+=2.91)stripe(u,u+1.044,5.003,5.091,1,0xe4ba56)
  for(const [a,d] of [[min,.136],[end,max]])stripe(a,d,5.616,6.055,3,0xa3584f,.005)
  for(let u=-3.54;u<max;u+=3.106)stripe(u,u+1.007,6.984,7.078,3,ink,.012)
  // Two green panels and opposing arrows at each bridge entrance.
  if(b.level===2)return
  const surface=(x,z)=>estuaryLevel(...estuaryAxes(x,z),3)
  const [x,z]=estuaryPoint(0,7),[X,Z]=estuaryPoint(1,7)
  for(const u of [2.57,46.12]){
    stripe(u-2.342,u+2.342,5.749,8.323,3,0x537d6c,.005)
    for(const sign of [-1,1]){
      const [a,c]=estuaryPoint(u-sign*.64,7.041+sign*.687)
      cycleSymbol(b,a,c,sign*(X-x),sign*(Z-z),surface,.015)
    }
  }
  for(const u of [.076,24.256,end-.122]){
    for(const [v,r,k] of [[-9.83,-6.664,2],[-6.577,median,1],[median,5.414,1],[5.649,8.763,3],[9.421,12.556,4]]){
      stripe(u-.032,u+.032,v,r,k,0x646057,.005)
    }
  }
}

// The new parapet is galvanised steel. The old cycleway and promenade
// retain their thicker, pale balustrades. The four axes and cap levels
// come directly from class 17 laser returns on both sides of the inlet.
function barrier(b,k,v,modern){
  const depth=modern?.132:.228
  const height=modern?1.093:1.018
  const start=modern?-.941:.242,finish=modern?end+.95:end-.226
  const count=modern?27:22,span=(finish-start)/count
  const p=(u,h)=>pt(u,v,k,h)
  const frame=modern?post:concrete
  for(let i=0;i<count;i++){
    const a=start+i*span,d=start+(i+1)*span
    line(b,p(a,.071),p(d,.071),.162,depth+.12,frame,'plaster')
    for(const u of i?[d]:[a,d]){
      const last=u===start||u===finish
      const w=last?.32:modern?.092:.206
      line(b,p(u,.064),p(u,height+.038),w,w,frame,modern?'metal':'plaster')
      if(!b.level){
        line(b,p(u,.157),p(u,.217),w+.038,w+.049,modern?rail:aggregate)
        line(b,p(u,height+.026),p(u,height+.086),w+.034,w+.047,frame)
      }
    }
    if(modern){
      b.pipe(p(a,height),p(d,height),.047,0x929a9c,'metal',.047,b.level?5:8)
      if(b.level===2)continue
      for(const h of [.259,.901])line(b,p(a,h),p(d,h),.054,.051,rail)
    }else{
      line(b,p(a,height-.043),p(d,height-.043),.15,.246,concrete,'plaster')
      if(b.level===2)continue
      line(b,p(a,.218),p(d,.218),.136,.188,0xb2ae9f,'plaster')
    }
    const infill=modern?12:b.level?7:10
    for(let j=1;j<infill;j++){
      const u=a+span*j/infill
      if(modern)line(b,p(u,.263),p(u,.901),.023,.039,0x828c8c,'metal')
      else line(b,p(u,.232),p(u,.93),.091,.098,0xb8b7ac,'plaster')
    }
  }
}

function supports(b){
  const p=(u,v,y)=>{
    const [x,z]=estuaryPoint(u,v)
    return [x,y,z]
  }
  for(const u of [1.05,24.26,47.64]){
    line(b,p(u,-9.74,2.149),p(u,8.665,2.149),.825,1.292,aggregate,'plaster')
    line(b,p(u,9.27,2.249),p(u,12.69,2.249),.876,1.41,0xb0aea5,'plaster')
    for(const v of u===24.26?[-8.57,-3.215,2.157,7.616,10.976]:[10.976]){
      const r=v>9?.724:.831
      b.pipe(p(u,v,-1.912),p(u,v,2.118),r,0x8a887e,'plaster',r,b.level?7:13)
      b.pipe(p(u,v,1.473),p(u,v,1.917),r,0x9b9a92,'plaster',r+.245,b.level?7:13)
      b.pipe(p(u,v,-1.875),p(u,v,.501),r+.033,0x66685c,'plaster',r+.019,b.level?7:13)
    }
    if(u===24.26)continue
    const dir=u<10?-1:1
    line(b,p(u,-9.849,.742),p(u,12.583,.742),3.643,1.241,0x959084,'plaster')
    for(const v of [-9.944,12.675]){
      line(b,p(u,v,1.068),p(u+dir*5.417,v,1.068),4.384,.359,aggregate,'plaster')
      line(b,p(u,v,3.204),p(u+dir*5.417,v,3.204),.293,.483,concrete,'plaster')
    }
  }
}

export function estuaryMesh(b){
  if(!b.covers(3944.86,-679.1)||!b.region.bridges.estuary[1])return
  for(let j=1;j<estuaryRows.length;j++)surfaces(b,estuaryRows[j-1][0],estuaryRows[j][0])
  landings(b)
  paint(b)
  barrier(b,2,-9.805,false)
  barrier(b,3,8.77,false)
  barrier(b,4,9.417,true)
  barrier(b,4,12.55,true)
  supports(b)
}
