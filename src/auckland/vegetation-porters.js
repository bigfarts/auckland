// Wynyard Road, between the clinic forecourt and the southern stairs of
// Porters Avenue overbridge. The 1 m elevation peaks merge with the roof.
// Four distinct fan palms are visible against the windows in the ADHB
// 2020 photograph. Use the low edge of each peak to estimate the span.
import {hash,jitterSeed} from './world.js'

const x0=538.30,z0=1362.60,cos=-.484634,sin=.874702,yaw=Math.atan2(sin,cos)
const at=(u,v)=>[x0+u*cos+v*sin,z0-u*sin+v*cos]
const edge=.334,soil=.302
const centres=[
  [2.137,1.53,8.74,1.788],[4.803,1.68,8.26,1.857],
  [12.738,1.884,7.86,1.937],[19.432,1.871,9.16,2.027]
]

export function* portersPalms(site,r){
  const b=site.block
  if(Math.abs(b.cx-534)>r+7||Math.abs(b.cz-1351)>r+10)return
  for(const [u,v,h,s] of centres){
    const [x,z]=at(u,v)
    if(x<b.cx-r||x>=b.cx+r||z<b.cz-r||z>=b.cz+r)continue
    const key=hash(x,z,428761)
    const tree={x,z,key,h,y:b.ground(x,z)+soil-.055,rx:s,rz:s*.955,
      dx:.129,dz:-.063,form:'fan',kind:4,reference:true,light:7.521,hue:[1.016,.931,1.326],deck:true}
    site.reserve(tree)
    yield tree
  }
}

// Beds descend with the footpath. Project both long edges independently
// so that the lip stays visible at the top and bottom of the slope.
function bed(b,lo,hi,back,front){
  const n=Math.ceil((hi-lo)/.651)
  const y=(u,v)=>b.ground(...at(u,v))
  const p=(u,v,h)=>[u,y(u,v)+h,v]
  b.at(x0,0,z0,yaw,()=>{
    function beam(a,c){
      const du=c[0]-a[0],dv=c[1]-a[1],width=.093/Math.hypot(du,dv)
      const left=[a[0]+dv*width,a[1]-du*width]
      const right=[c[0]+dv*width,c[1]-du*width]
      b.face('aggregate',0x675e51,p(...a,.053),p(...c,.053),p(...c,edge),p(...a,edge),null,[.38,.38,.85,.85])
      b.face('aggregate',0x99856c,p(...a,edge),p(...c,edge),p(...right,edge),p(...left,edge))
      b.face('aggregate',0x796956,p(...right,soil-.013),p(...left,soil-.013),p(...left,edge),p(...right,edge))
    }
    for(let j=0;j<n;j++){
      const a=lo+(hi-lo)*j/n,c=lo+(hi-lo)*(j+1)/n
      beam([a,front],[c,front])
      beam([c,back],[a,back])
      b.face('plantBed',0xe5c9b2,p(a,front,soil),p(c,front,soil),p(c,back,soil),p(a,back,soil),
        [.333,.28,.377,.28,.377,.34,.333,.34])
    }
    beam([lo,back],[lo,front])
    beam([hi,front],[hi,back])
  })
  if(b.level)return
  const rnd=jitterSeed(Math.floor(lo*8793))
  for(let j=0;j<Math.ceil(29*(hi-lo));j++){
    const u=rnd(lo+.141,hi-.141),v=rnd(back+.124,front-.132)
    const [x,z]=at(u,v)
    b.at(x,y(u,v)+soil+.004,z,rnd(-3,3),()=>{
      b.box(0,0,0,rnd(.028,.099),.014,rnd(.018,.046),j%2?0x7a5434:0x493829,'paint')
    },rnd(-.183,.164))
  }
}

export function portersBeds(b){
  if(b.level>=2||!b.covers(534,1351))return
  bed(b,1.447,2.796,.944,2.104)
  bed(b,4.276,6.012,.81,2.417)
  bed(b,6.012,15.14,.832,2.477)
  bed(b,18.65,22.712,.931,2.548)
  const rnd=jitterSeed(511193)
  function plant(u,v,form,h,w,d,hue){
    const [x,z]=at(u,v),key=hash(x,z,7199)
    b.crowns.push({x:x-b.ox,z:z-b.oz,key,y:b.ground(x,z)+soil-.084,dx:0,dz:0,
      form,h,yaw,rx:w,rz:d,light:6.53,deck:true,hue})
  }
  // Leave the step, the forecourt bay and the secondary exit clear.
  for(let i=0;i<12;i++){
    const u=6.37+i*.491
    plant(u,2.051,'hedge',rnd(.513,.627),.415,.372,[.814,.864,.85])
    if(i%3===0)plant(u,1.373,'topiary',rnd(1.26,1.851),.624,.541,[.864,.751,.707])
  }
  plant(14.146,1.724,'shrub',1.348,.793,.677,[.796,.814,.83])
  plant(21.416,1.695,'shrub',1.957,.914,.643,[.84,.887,.977])
  for(const [u,v] of centres){
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3
      plant(u+.419*Math.cos(a),v+.327*Math.sin(a),i%3?'fescue':'sedge',rnd(.221,.353),.214,.193)
    }
  }
}
