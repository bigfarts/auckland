import {hallFrame,curtain,overhead,white,zinc,steel,silver,ivory,inside,light,navy} from './ferry-hall.js'
import {timberLink} from './ferry-timber.js'
import {outerShelters} from './ferry-shelter-plan.js'
import {wall} from './ferry-walk.js'

const canopy=0xe7e6dc
function portal(f,m){
  const {b}=f
  const {l,w,depth,point:p,name}=m
  const stage=m.kind==='stage'
  const rise=stage?.357:.214
  const n=Math.max(2,Math.round(l/(stage?3.187:2.079)))
  const segments=f.coarse?2:8
  const at=(t,d,h=0)=>p(t,d,depth+rise*(1-d*d/(w*w))+h)
  const brace=(a,c,width,tint=white,mat=inside)=>{
    if(f.coarse)f.line(a,c,width,tint)
    else b.line(...a,...c,width,width,tint,mat)
  }
  // Arched translucent strips bolt onto a narrow aluminium truss.
  for(let j=0;j<segments;j++){
    const a=w*(2*j/segments-1),d=w*(2*(j+1)/segments-1)
    const q=[at(0,d),at(l,d),at(l,a),at(0,a)]
    if(f.far)f.face(canopy,...q)
    else b.face('stationSail',canopy,...q,[0,.5+d/(w*2),n,.5+d/(w*2),n,.5+a/(w*2),0,.5+a/(w*2)])
  }
  const cap=stage?.125:.087
  for(const side of [-1,1]){
    const d=(w-.06)*side
    brace(at(0,d,-.076),at(l,d,-.076),cap+.038,zinc)
    if(f.far)continue
    if(!stage){
      brace(p(0,d,.143),p(l,d,.143),.103,silver)
      const line=p(0,d,.186),edge=p(l,d,.186)
      b.face('stationMesh',0xbcc7c8,line,edge,p(l,d,1.044),p(0,d,1.044),
        [0,.186,l,.186,l,1.044,0,1.044])
      brace(p(0,d,1.101),p(l,d,1.101),.067,zinc)
    }
    for(let i=0;i<=n;i++){
      const t=i*l/n
      brace(p(t,d),at(t,d,-.068),cap,white)
      if(f.coarse)continue
      brace(p(t,d),p(t,d,.236),cap+.069,zinc,'metal')
      if(i===n)continue
      const u=(i+1)*l/n
      if(!stage){
        const foot=i%2?t:u,head=i%2?u:t
        brace(p(foot,d,.174),at(head,d,-.134),.071,silver)
        if(!b.level)brace(p(t,d+.013*side,.848),p(u,d+.013*side,.848),.041,steel,'metal')
      }else if(m.bench&&side===m.bench){
        b.face('airportPane',0xb5c3cb,p(t,d,.128),p(u,d,.128),at(u,d,-.228),at(t,d,-.228),
          [t,0,u,0,u,2.24,t,2.24])
      }
    }
  }
  if(f.coarse)return
  const angle=-Math.atan2(m.s,m.c)
  for(let i=0;i<=n;i++){
    const t=l*i/n
    for(let k=0;k<segments;k++)brace(at(t,w*(2*k/segments-1),-.074),at(t,w*(2*(k+1)/segments-1),-.074),.089)
    if(i%2===1&&i<n){
      const length=Math.min(1.356,w*1.452)
      const c=at(t,0,-.17)
      b.at(...c,angle,()=>{
        b.box(0,0,0,.142,.097,length,silver,inside)
        b.box(0,-.064,0,.117,.055,length-.106,0xfdf6e0,light)
      })
    }
  }
  if(m.bench){
    for(let i=1;i<n;i++){
      const a=(i-.523)*l/n,c=(i+.374)*l/n
      const d=m.bench*(w-.502)
      brace(p(a,d,.215),p(a,d,.486),.139,steel,'metal')
      for(const u of [a,c])brace(p(u,d,.031),p(u,d,.436),.087,steel,'metal')
      for(let j=-2;j<=2;j++)brace(p(a-.176,d+.103*j,.462),p(c+.176,d+.103*j,.462),.091,
        j%2?0x9d7761:0x9c7359)
      for(let j=0;j<3;j++)brace(p(a-.176,d+.263*m.bench,.694+j*.095),
        p(c+.176,d+.263*m.bench,.694+j*.095),.083,0xa97b60)
      b.at(...p((a+c)*.5,d),angle,()=>b.hit(0,0,c-a+.313,.547))
    }
  }
  if(name){
    if(stage){
      for(const side of [-1,1]){
        const width=Math.min(l*.719,name.length*.197+.809)
        b.at(...at(l*.5,side*w,.211),angle+(side<0?Math.PI:0),()=>{
          b.box(0,0,0,width,.444,.111,navy,inside)
          b.label(name,0,0,.067,width-.173,.283,white,navy,'backlit')
        })
      }
    }else{
      const q=p(.527,0,depth-.053)
      b.at(...q,angle-Math.PI*.5,()=>{
        b.box(0,.075,0,2*w-.093,.291,.077,navy,inside)
        b.label(name,0,.071,.042,2*w-.221,.196,white,navy,'backlit')
      })
    }
  }
}

function kiosk(f,m){
  const {b}=f
  f.box(-1385.286,5.851,-3777.214,3.763,.182,11.746,zinc,ivory,true)
  f.box(-1382.687,3.013,-3779.89,6.266,2.959,5.761,0x586165,zinc)
  for(let i=0;i<3;i++){
    const x=-1385.576+2.023*i
    f.glass(0x677a7e,0,2,1,[x,3.962,-3776.969],[x+1.779,3.962,-3776.969],
      [x+1.779,5.338,-3776.969],[x,5.338,-3776.969])
  }
  if(f.coarse)return
  for(const t of [1.041,4.723])for(const d of [-1.531,1.531]){
    const p=m.point(t,d)
    b.pipe(p,[p[0],5.843,p[2]],.082,silver,'metal',.083,8)
  }
  b.hit(-1382.687,-3779.89,6.266,5.761)
}

function birkenhead(f,m){
  const {b}=f
  const {l,w,point:p}=m
  const angle=-Math.atan2(m.s,m.c)
  const high=d=>3.561+.887*(1-d*d/(w*w))
  const crown=(t,d,h=0)=>p(t,d,high(d)+h)
  const n=f.coarse?4:14
  for(let i=0;i<n;i++){
    const a=w*(i*2/n-1),d=w*((i+1)*2/n-1)
    const q=[crown(-1.46,d),crown(l+2.381,d),crown(l+2.381,a),crown(-1.46,a)]
    f.face(0xcbd3d1,...q,27)
    if(!f.far)b.face(inside,ivory,...q.toReversed().map(([x,y,z])=>[x,y-.117,z]))
  }
  for(const side of [-1,1]){
    const d=side*w
    f.line(crown(-1.47,d,-.099),crown(l+2.4,d,-.099),.255,silver)
  }
  // The upper lookout is set back from the western cafe frontage.
  const tower=(t,d,h)=>p(t,d,h)
  for(const [i,j] of [[0,1],[1,2],[2,3],[3,0]]){
    const ring=[[10.101,1.092],[16.168,1.092],[16.168,-1.721],[10.101,-1.721]]
    const u=ring[i],v=ring[j]
    f.glass(0x87a4a8,0,i%2?2:4,1,tower(...u,4.021),tower(...v,4.021),tower(...v,6.278),tower(...u,6.278))
    f.line(tower(...u,4.118),tower(...u,6.382),.183,white)
  }
  f.face(zinc,tower(9.714,1.58,6.401),tower(16.52,1.58,6.401),tower(16.52,-2.14,6.401),tower(9.714,-2.14,6.401),27)
  if(f.far)return
  for(const [a,c]of [[1.99,13.161],[21.446,l-.471]]){
    const [x,,z]=p(a,-4.682),[u,,v]=p(c,-4.682)
    curtain(f,wall([x,z],[u,v]),3.031,6.654,-1)
  }
  const [x,,z]=p(2.471,3.966),[u,,v]=p(l-.433,3.966)
  curtain(f,wall([x,z],[u,v]),3.031,6.891,1)
  if(f.coarse)return
  for(let i=0;i<9;i++){
    const t=.289+4.582*i
    for(const side of [-1,1]){
      const d=side*4.054
      if(side===-1&&i<6)continue
      b.pipe(p(t,d,-.037),crown(t,d,-.159),.088,white,inside,.091,8)
    }
    b.line(...p(t,-4.886,3.298),...p(t,4.891,3.298),.169,.149,white,inside)
    b.line(...p(t,-1.311,3.174),...p(t,1.314,3.174),.069,.119,white,light)
  }
  overhead(b,...p(11.163,-1.625,2.719),angle+Math.PI*.5,'Birkenhead',3.166,'Hinemoa Street')
  overhead(b,...p(11.163,-1.625,2.719),angle-Math.PI*.5,'Ferries',3.166,'Downtown Auckland')
}

export function landingShelter(b,id){
  const list=outerShelters.get(id)
  if(!list)return false
  const f=hallFrame(b)
  for(const m of list){
    if(m.kind==='wood')timberLink(f,m)
    else if(m.kind==='birkenhead')birkenhead(f,m)
    else if(m.kind==='kiosk')kiosk(f,m)
    else portal(f,m)
  }
  return true
}
