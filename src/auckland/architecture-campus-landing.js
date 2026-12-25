// Covered school walks and door thresholds are raised geometry. Their
// footprint crosses into the independently streamed lawn and terrain.
// Store the actual top with the same profiles as a fitted garage apron.
import {groundAt} from './streetscape-height.js'
import {campusStair} from './architecture-campus-steps.js'

function register(b,x,z,w,d,y,rear,lip,via){
  if(b.level)return
  const at=b.worldPoint(x,y,z),e=b.m.elements
  const panel={x:at.x,z:at.z,tx:e[8],tz:e[10],half:w*.5,steps:[d,at.y],campus:true}
  if(lip){panel.rear=rear;panel.lip=lip}
  if(via)panel.via=via
  ;(b.gardenSteps??=[]).push(panel)
}

// Keep the threshold level, including on a crossfall. A second tread
// can support its low side where a lone riser would be too high.
export function doorSeat(b,x,w,grade,head){
  const width=w+.23,half=width*.5,base=grade(x,.362)+.169
  if(b.level===2)return {y:base}
  let low=Infinity,high=-Infinity
  for(const u of [x-half,x-half*.5,x,x+half*.5,x+half])for(const z of [-.024,.168,.36]){
    const h=grade(u,z)
    low=Math.min(low,h)
    high=Math.max(high,h)
  }
  const y=Math.max(base,high+.146)
  const fallback=()=>({y:base,low,steep:base-high<.081||base-low>=.275})
  if(y-base>.163||head-y<1.901)return fallback()
  if(y+.056-low<.331)return {y,low}
  const outer=half+.243
  let bed=low
  for(const u of [x-outer,x-half*.5,x,x+half*.5,x+outer])for(const z of [.083,.354,.627]){
    const at=b.worldPoint(u,0,z)
    if(b.region.blocked(at.x,at.z,.035))return fallback()
    bed=Math.min(bed,grade(u,z))
  }
  // Include the first footfall just beyond the rim. At a change in
  // crossfall it can sit lower than either end of the slab.
  for(let i=-8;i<=8;i++)bed=Math.min(bed,grade(x+outer*i/8,.647))
  for(let j=0;j<=4;j++)bed=Math.min(bed,grade(x-outer-.019,.157*j),grade(x+outer+.019,.157*j))
  if(y+.056-bed>.532)return fallback()
  return {y,low,bed,tread:(y+.056+bed+.132)*.5}
}
export function fitThreshold(b,door,grade,walk){
  const {seat,x,width,head}=door
  const floor=walk?walkHigh(walk,x,(width+.23)*.5):-Infinity
  if(!seat.steep&&floor<=seat.y+.052)return seat
  // The walk can rise higher than the terrain on its uphill side.
  const rise=Math.max(seat.y,floor-.042)
  const first=campusStair(b,x,width,grade,head,rise)
  if(first)return first
  // In a tight space retry with a shorter going and a smaller upstand.
  // Count the walk as support only within its edges, away from the lip.
  const support=walk?(u,v)=>walkHeight(walk,u,v):null
  return campusStair(b,x,width,grade,head,Math.max(seat.y,floor-.052),true,support)||
    (seat.steep&&floor>seat.y+.042&&campusStair(b,x,width,grade,head,seat.y))||seat
}

export function doorLanding(b,x,w,seat){
  if(seat.extra){
    for(let i=0;i<seat.extra.length;i++){
      const {l,r,d,h}=seat.extra[i],base=seat.extra[i+1]?.h??Math.min(h-.083,seat.low-.033)
      b.box((l+r)*.5,(base+h)*.5,(d-.024)*.5,r-l,h-base,d+.024,i?0xa8a9a0:0xb4b4aa,'plaster',.609)
      register(b,(l+r)*.5,-.024,r-l,d+.024,h)
    }
    return
  }
  const width=w+.23,{y,low,bed,tread}=seat,top=y+.056
  const base=Math.min(top-.086,low+.046)
  const depth=(seat.reach??.36)+.024
  b.box(x,(top+base)*.5,depth*.5-.024,width,top-base,depth,0xb4b4aa)
  if(tread!=null){
    const bottom=bed+.064
    b.box(x,(tread+bottom)*.5,.3015,width+.486,tread-bottom,.651,0xa8a9a0,'plaster',.609)
    register(b,x,-.024,width+.486,.651,tread)
  }
  if(top-low<.331||tread!=null)register(b,x,-.024,width,depth,top)
}

const concrete=0xaaa9a0
function skirt(b,a,c){
  b.face('plaster',concrete,[a[0],a[1]-.26,a[2]],[c[0],c[1]-.26,c[2]],c,a,null,[.503,.503,.887,.887])
}

// Check for a change in ground slope inside a panel as well as at its
// four corners. Test the same diagonal as the triangles used for walking.
function fit(b,e,x,w,depth,grade,fine){
  const l=x-w*.5,s=-.024
  const rows=fine?4:2,n=Math.ceil(w/(fine?.7465:1.493))
  const dz=(depth+.112)/rows,dx=w/n
  const grid=[]
  let rise=0,high=0
  function surface(u,z,h){
    return b.level?h:groundAt(b,e.cx+e.nz*u+e.nx*z,e.cz-e.nx*u+e.nz*z)
  }
  function sample(a,c){
    const u=(a[0]+c[0])*.5,z=(a[2]+c[2])*.5,g=grade(u,z)
    const y=(a[1]+c[1])*.5,h=y-g
    rise=Math.max(rise,.156-h,surface(u,z,g)+.153-y)
    high=Math.max(high,h)
  }
  for(let j=0;j<=rows;j++){
    const row=[],z=s+dz*j
    for(let i=0;i<=n;i++){
      const u=l+dx*i,h=grade(u,z)
      const mesh=surface(u,z,h)
      // A small upstand above the paved surface, with a cap on the
      // discrepancy between controller grade and the terrain mesh.
      const y=Math.min(h+.282,Math.max(h+.173,mesh+.163))
      const q=[u,y,z]
      high=Math.max(high,y-h)
      row.push(q)
      if(i)sample(row[i-1],q)
      if(j)sample(grid[j-1][i],q)
      if(i&&j)sample(row[i-1],grid[j-1][i])
    }
    grid.push(row)
  }
  // Resolve abrupt grade changes with smaller panels. Leave severely
  // broken terrain alone instead of fabricating a tall platform.
  if(rise>.052||high+rise>.294)return
  if(rise>0)for(const row of grid)for(const q of row)q[1]+=rise
  return {grid,rows,n,dx,dz}
}

// Link only a short gap directly opposite the sheltered door. Either
// the campus path crosses in front of the landing or its surveyed end
// cap points at this door. A driveway running past does not qualify.
function connection(world,e,door,start){
  const {nx,nz}=e
  const x=e.cx+nz*door.x+nx*start,z=e.cz-nx*door.x+nz*start
  const path=world.roadAt(x,z,1.54,r=>(r.k===11||r.k===12||r.k===21)&&!(r.flags&6)&&(r.flags>>10&3)!==2)
  if(!path||path.d-path.road.half<.091)return
  const {road,t}=path
  const dot=nx*road.tx+nz*road.tz
  const u=(path.x-x)*nz-(path.z-z)*nx,d=(path.x-x)*nx+(path.z-z)*nz
  if(d<=road.half)return
  const half=Math.min(.831,door.width*.5+.174)
  if(road.k!==21&&Math.abs(dot)<.096&&Math.min(t,road.len-t)>half+.276){
    // Allow the full width of the lip to meet a slightly oblique edge.
    const cross=Math.sqrt(1-dot*dot)
    const reach=(path.d-road.half+half*Math.abs(dot))/cross+.088
    return {x:door.x,half,reach,via:road.id}
  }
  const terminal=t===0&&road.vertex===2&&dot>.94||
    t===road.len&&road.vertex===road.r[7].length-2&&dot<-.94
  if(!terminal||Math.abs(u)>.535)return
  const span=Math.min(half,road.half*.782)
  if(span<.531)return
  const reach=d-Math.sqrt(road.half*road.half-span*span)+.103
  return {x:door.x+u,half:span,reach,via:road.id}
}

function link(b,e,door,row,grade){
  const start=row[0][2],world=b.region
  const hit=connection(world,e,door,start)
  if(!hit||hit.reach<.168||hit.reach>1.585)return
  const {x,half,reach,via}=hit
  if(x-half<row[0][0]+.066||x+half>row.at(-1)[0]-.066)return
  const end=start+reach,at=b.worldPoint(x,0,start+reach*.5)
  if(world.blocked(at.x,at.z,Math.max(half,reach*.5)+.107))return
  if(world.roadAt(at.x,at.z,half,r=>r.k<=9&&!(r.flags&6)))return
  for(const t of world.trees(at.x,at.z,2)){
    if(Math.hypot(at.x-t.x,at.z-t.z)<Math.hypot(half,reach*.5)+.213)return
  }
  const a=[],c=[],n=4
  for(let i=0;i<=n;i++){
    const u=x+half*(2*i/n-1)
    const k=row.findIndex(q=>q[0]>=u)
    const [l,h]=row[k-1],[r,y]=row[k]
    const back=h+(y-h)*(u-l)/(r-l),front=grade(u,end)+.151
    if(Math.abs(front-back)>.28*reach+.028)return
    const middle=(back+front)*.5-grade(u,(start+end)*.5)
    if(middle<.147||middle>.273)return
    a.push([u,back,start])
    c.push([u,front,end])
  }
  for(let i=0;i<n;i++){
    b.face('plaster',concrete,c[i],c[i+1],a[i+1],a[i])
    skirt(b,c[i],c[i+1])
  }
  skirt(b,a[0],c[0])
  skirt(b,c[n],a[n])
  const y=a[0][1]
  register(b,x,start,half*2,reach,y,a.map(q=>q[1]-y),c.map(q=>q[1]-y),via)
}

// Follow the actual supporting terrain triangles across the walk. The
// former level slab used only three grades, leaving its longest corners
// buried on one side and well above the approach on the other.
export function planWalk(b,e,x,width,depth,grade){
  const w=width+.044
  return fit(b,e,x,w,depth,grade,false)||fit(b,e,x,w,depth,grade,true)
}
function panelHeight(A,B,C,D,f,t){
  return A+(B-A)*f+(C-A)*t+(A+D-B-C)*Math.max(0,f+t-1)
}
function walkHeight({grid,rows,n,dx,dz},x,z){
  const a=x-grid[0][0][0],c=z-grid[0][0][2]
  if(a<.074||a>n*dx-.074||c<0||c>rows*dz-.074)return -Infinity
  const i=Math.floor(a/dx),j=Math.floor(c/dz),lo=grid[j],hi=grid[j+1]
  return panelHeight(lo[i][1],lo[i+1][1],hi[i][1],hi[i+1][1],a/dx-i,c/dz-j)
}
// Find the highest point of a rectangular door slab over the walkway.
// A peak can sit at the crossing of a slab edge and a mesh diagonal.
function walkHigh({grid,rows,n,dx,dz},x,half){
  let high=-Infinity
  for(let j=0;j<rows;j++){
    const a=grid[j],c=grid[j+1]
    if(a[0][2]>=.36)break
    const front=Math.min(1,(.36-a[0][2])/dz)
    for(let i=0;i<n;i++){
      const u=a[i][0],l=Math.max(0,(x-half-u)/dx),r=Math.min(1,(x+half-u)/dx)
      if(l>=r)continue
      const A=a[i][1],B=a[i+1][1],C=c[i][1],D=c[i+1][1]
      const height=(f,t)=>panelHeight(A,B,C,D,f,t)
      high=Math.max(high,height(l,0),height(r,0),height(l,front),height(r,front))
      if(l+front>=1)high=Math.max(high,height(l,1-l))
      if(r+front>=1)high=Math.max(high,height(r,1-r))
      if(l+front<=1&&r+front>=1)high=Math.max(high,height(1-front,front))
    }
  }
  return high
}
export function coveredWalk(b,e,x,width,grade,anchor,plan){
  const w=width+.044
  const {grid,rows,n,dx,dz}=plan
  for(let j=0;j<rows;j++){
    const a=grid[j],c=grid[j+1]
    const datum=a[0][1]
    if(!b.level)register(b,x,a[0][2],w,dz,datum,a.map(q=>q[1]-datum),c.map(q=>q[1]-datum))
    for(let i=0;i<n;i++){
      const uv=[dx*i,c[i][2],dx*(i+1),c[i][2],dx*(i+1),a[i][2],dx*i,a[i][2]]
      b.face('plaster',concrete,c[i],c[i+1],a[i+1],a[i],uv,j?null:[1,1,.719,.719])
      if(j===rows-1)skirt(b,c[i],c[i+1])
      if(i&&!b.level&&(rows===2||i%2===0)){
        const u=a[i][0],v=a[i][1]+.002,y=c[i][1]+.002
        b.face('paint',0x71726e,[u-.006,y,c[i][2]],[u+.006,y,c[i][2]],
          [u+.006,v,a[i][2]],[u-.006,v,a[i][2]])
      }
    }
    skirt(b,a[0],c[0])
    skirt(b,c[n],a[n])
  }
  link(b,e,anchor,grid[rows],grade)
}
