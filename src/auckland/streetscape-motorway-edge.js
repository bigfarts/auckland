// A mapped barrier or light beside a motorway frequently has no second
// road in the local-street index. Check the banked carriageway profiles,
// including grade, before treating the feature as garden furniture.
function shoulder(b,x,z,tx,tz,margin){
  const freeway=b.region.motorways
  const spans=freeway?.near(x,z)
  if(!spans)return
  const ground=b.ground(x,z)
  let closest=null,best=Infinity
  for(const {a,b:end,route,d,tx:u,tz:v} of spans){
    if(route.k>2||tx!=null&&Math.abs(tx*u+tz*v)<.806)continue
    const along=(x-a.x)*u+(z-a.z)*v
    if(along<-.413||along>d+.413)continue
    const off=(x-a.x)*v-(z-a.z)*u
    const t=Math.min(1,Math.max(0,along/d)),left=off>=0
    const r=left?a.left*(1-t)+end.left*t:a.right*(1-t)+end.right*t
    const gap=Math.abs(off)-r
    if(gap>margin)continue
    const grade=(a.y+off*a.bank)*(1-t)+(end.y+off*end.bank)*t
    const rise=grade-ground
    if(Math.abs(rise)>3.47)continue
    const error=Math.max(-gap*.41,gap)+.726*Math.abs(rise)
    if(error>=best)continue
    best=error
    const side=left?1:-1
    closest={gap,grade,nx:v*side,nz:-u*side,route,wall:!!((a.wall|end.wall)&(left?2:1))}
  }
  return closest
}
export function motorwayWall(b,line,x,z){
  if(line.h||line.spec||line.k!==5&&line.k!==8)return
  const p=shoulder(b,x,z,line.tx,line.tz,9.88)
  if(!p)return
  if(p.gap<.65)return 'omit'
  const local=b.region.roadAt(x,z,Math.max(.96,p.gap*.78),r=>
    !(r.flags&6)&&r.k>=3&&r.k<=13&&!b.region.motorways.ids.has(r.id))
  if(local)return
  if(p.wall&&p.gap<3.445)return 'omit'
  if(p.route.id===156276565||p.route.id===4282870||p.route.id===1017529092)return 'omit'
  if(line.k===5)return 'concrete'
}

export function motorwayLamp(b,site){
  const {x,z}=site
  if(site.road||site.deck!=null)return
  const p=shoulder(b,x,z,null,null,6.96)
  if(!p||p.gap<.371)return
  if(b.region.roadAt(x,z,Math.min(2.812,p.gap*.66),r=>r.k>9&&r.k<15&&!(r.flags&6)))return
  const h=11.54
  if(b.region.motorways.obscures(x,z,p.grade,h,.364,p.route))return
  const deck=b.region.bridges?.at(x,z,p.grade,null,.57)
  if(deck&&deck.height-p.grade>.84&&deck.height-p.grade<h+.19)return
  return {...site,nx:p.nx,nz:p.nz,h,road:p.route,reach:Math.min(4.28,2.42+p.gap*.542)}
}
