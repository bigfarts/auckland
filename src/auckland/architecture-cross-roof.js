// The long ridge is the lower of two planes. A projecting gable replaces
// those planes only above the valley, never across its whole bounding box.
// U runs along the row, V towards the street, Y is an absolute elevation.
const epsilon=1e-7
const pitch=(h,a,b)=>({h,a,b,at:(u,v)=>h+a*u+b*v})
const rect=(l,r,a,c)=>[[l,c],[r,c],[r,a],[l,a]]
function split(list,a,b){
  const front=[],back=[]
  let p=list.at(-1),d=a.at(...p)-b.at(...p)
  for(const q of list){
    const e=a.at(...q)-b.at(...q)
    if(d*e<0&&Math.abs(d)>epsilon&&Math.abs(e)>epsilon){
      const t=d/(d-e)
      const joint=[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]
      front.push(joint)
      back.push(joint)
    }
    if(e>=-epsilon)front.push(q)
    if(e<=epsilon)back.push(q)
    p=q
    d=e
  }
  return [front,back]
}
function partition(a,b,cuts){
  const out=[a,...cuts.filter(t=>t>a+epsilon&&t<b-epsilon),b]
  out.sort((x,y)=>x-y)
  return out.filter((t,i)=>!i||t-out[i-1]>epsilon)
}
function geometry({planes,stops}){
  const [[left,dl],[front,df,rear,dr,slope,...panels],[right,dg]]=planes
  const end=[pitch(left,dl,0),null,pitch(right,dg,0)]
  const run=[pitch(rear,0,dr),pitch(front,0,df)]
  const ridge=(rear-front)/(df-dr)
  const centres=[],gables=[],stations=[]
  for(let j=0;j<panels.length;j+=2){
    const u=panels[j],y=panels[j+1]
    if(j)stations.push((u+panels[j-2]+(panels[j-1]-y)/slope)*.5)
    stations.push(u)
    centres.push(u)
    gables.push(pitch(y-u*slope,slope,0),pitch(y+u*slope,-slope,0))
  }
  const panel=u=>{
    let i=0
    while(i<stations.length&&u>stations[i])i++
    return gables[i]
  }
  const main=v=>run[v<ridge?0:1]
  const height=(k,u,v)=>k===1?Math.max(panel(u).at(u,v),main(v).at(u,v)):end[k].at(u,v)
  // A cut may cross a ridge, an internal valley and a second ridge.
  // Include only roots on this segment. All evaluations use the same
  // equations as the roof faces and thresholds.
  function cuts(k,[u,v],[x,z]){
    if(k!==1)return [0,1]
    const dx=x-u,dz=z-v,ts=[]
    if(Math.abs(dx)>epsilon)for(const a of stations)ts.push((a-u)/dx)
    if(Math.abs(dz)>epsilon)ts.push((ridge-v)/dz)
    const marks=partition(0,1,ts)
    for(let i=1;i<marks.length;i++){
      const a=marks[i-1],b=marks[i],t=(a+b)*.5
      const roof=main(v+dz*t),gable=panel(u+dx*t)
      const rise=(roof.a-gable.a)*dx+(roof.b-gable.b)*dz
      if(Math.abs(rise)<epsilon)continue
      const root=(gable.at(u,v)-roof.at(u,v))/rise
      if(root>a+epsilon&&root<b-epsilon)ts.push(root)
    }
    return partition(0,1,ts)
  }
  function caps([k,l,r,a,c],visit){
    if(k!==1)return visit(end[k],rect(l,r,a,c))
    const us=partition(l,r,stations),vs=partition(a,c,[ridge,...stops])
    for(let i=1;i<us.length;i++)for(let j=1;j<vs.length;j++){
      const wing=panel((us[i]+us[i-1])*.5),base=main((vs[j]+vs[j-1])*.5)
      const [p,q]=split(rect(us[i-1],us[i],vs[j-1],vs[j]),base,wing)
      if(p.length>2)visit(base,p)
      if(q.length>2)visit(wing,q)
    }
  }
  return {height,cuts,caps,centres,ridge}
}

export function crossRoof(b,group,lines,colour){
  const {cross,edge}=group
  const {base:[x,z,c,s],bands,span}=cross
  const toLocal=(i,j)=>[c*(i-x)+s*(j-z),c*(j-z)-s*(i-x)]
  const toWorld=([u,v],h)=>[x+c*u-s*v,h,z+s*u+c*v]
  const {height,cuts,caps,centres,ridge}=geometry(cross)
  const zone=u=>span&&(u-span[0])*span[1]<0?span[1]>0?0:2:1
  const top=(i,j)=>{
    const [u,v]=toLocal(i,j)
    return height(zone(u),u,v)
  }
  if(!b)return top
  const near=b.level<2,thickness=.098
  const rim=0x393a3a,under=0xaba797
  function draw(f,p){
    // Iron seams follow the fall of each plane and pass continuously
    // over cuts in the same roof. Keep lengths local for packed UVs.
    const world=p.map(q=>toWorld(q,f.at(...q)))
    const uv=p.map(([u,v])=>f.a?[v/.615,u*Math.hypot(1,f.a)/.615]:[u/.615,v*Math.hypot(1,f.b)/.615])
    for(let i=1;i<p.length-1;i++){
      const pts=[world[0],world[i],world[i+1]]
      b.face('archIron',colour,...pts,null,[...uv[0],...uv[i],...uv[i+1]])
      if(near)b.face('paint',under,...pts.reverse().map(([x,y,z])=>[x,y-thickness,z]))
    }
  }
  function trim(k,p,q,h2=null){
    const marks=cuts(k,p,q)
    const at=t=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]
    for(let i=1;i<marks.length;i++){
      const a=at(marks[i-1]),d=at(marks[i])
      const y=height(k,...a),w=height(k,...d)
      const lo=h2?h2(...a):y-thickness,hi=h2?h2(...d):w-thickness
      if(y+w<=lo+hi+.001)continue
      b.face('paint',rim,toWorld(a,lo),toWorld(d,hi),toWorld(d,w),toWorld(a,y))
      if(near&&!h2)b.line(...toWorld(a,y-.013),...toWorld(d,w-.013),.042,.033,rim,'paint')
    }
  }
  // Make a continuous edge around the real drips including the projecting
  // bays. Shared edges vanish, except for an exposed change of roof height.
  function border(at){
    const [k,l,r,a,d]=at
    trim(k,[l,d],[r,d])
    trim(k,[r,a],[l,a])
    for(const sign of [-1,1]){
      const u=sign<0?l:r
      const adjacent=bands.filter(q=>q!==at&&Math.abs(q[sign<0?2:1]-u)<epsilon)
      const marks=partition(a,d,adjacent.flatMap(q=>[q[3],q[4]]))
      for(let i=1;i<marks.length;i++){
        const low=marks[i-1],high=marks[i],v=(low+high)*.5
        const other=adjacent.find(q=>q[3]<v&&q[4]>v)
        const start=[u,sign<0?low:high],stop=[u,sign<0?high:low]
        if(other){
          if(k===other[0]||k===1)continue
          const ts=cuts(other[0],start,stop)
          const point=t=>[u,start[1]+(stop[1]-start[1])*t]
          for(let j=1;j<ts.length;j++)trim(k,point(ts[j-1]),point(ts[j]),
            (x,z)=>height(other[0],x,z)-.018)
        }else if(k!==1||!edge.includes(-1)||!lines.some((e,i)=>{
          if(edge[i]!==-1)return false
          const [x]=toLocal(e.cx,e.cz)
          return Math.abs(x-u)<.095
        }))trim(k,start,stop)
      }
    }
  }
  for(const band of bands){
    caps(band,draw)
    border(band)
    if(!near||band[0]!==1)continue
    const [,l,r,a,d]=band
    for(const u of centres)if(u>l&&u<r){
      const y=height(1,u,0)+.012
      b.line(...toWorld([u,a],y),...toWorld([u,d],y),.128,.041,rim,'paint')
    }
    const marks=cuts(1,[l,ridge],[r,ridge])
    for(let i=1;i<marks.length;i++){
      const lo=l+(r-l)*marks[i-1],hi=l+(r-l)*marks[i]
      const h=height(1,(lo+hi)*.5,ridge)
      if(h<height(1,lo,ridge)-.001||h<height(1,hi,ridge)-.001)continue
      b.line(...toWorld([lo,ridge],h+.013),...toWorld([hi,ridge],h+.013),.109,.039,rim,'paint')
    }
  }
  for(const [i,e] of lines.entries()){
    const k=zone(toLocal(e.cx,e.cz)[0])
    const h=(i,j)=>height(k,...toLocal(i,j))
    e.tier=Object.assign(h,{wall:group.r[2]*.1+group.r[3]*.1,peak:(group.r[2]+group.r[4])*.1,
      style:2,colour,skin:'roof',bends:t=>cuts(k,toLocal(t.x,t.z),toLocal(t.u,t.v))})
    e.bandFace=edge[i]
  }
  return Object.assign(top,{sides:lines.filter(q=>q.bandFace!==-1),joint:[]})
}
