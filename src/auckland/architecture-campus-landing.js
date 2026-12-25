// Covered school walks and door thresholds are raised geometry. Their
// footprint crosses into the independently streamed lawn and terrain.
// Store the actual top with the same profiles as a fitted garage apron.
import {groundAt} from './streetscape-height.js'

function register(b,x,z,w,d,y,rear,lip){
  if(b.level)return
  const at=b.worldPoint(x,y,z),e=b.m.elements
  ;(b.gardenSteps??=[]).push({x:at.x,z:at.z,tx:e[8],tz:e[10],half:w*.5,steps:[d,at.y],rear,lip})
}

export function doorLanding(b,x,y,w,grade){
  const width=w+.23,top=y+.056
  // Continue the toe below local grade. The old 76 mm step could
  // leave an air gap even on flat ground.
  const l=x-width*.5,r=x+width*.5
  let low=Infinity
  for(const u of [l,x,(l+x)*.5,(r+x)*.5,r]){
    low=Math.min(low,grade(u,-.024),grade(u,.168),grade(u,.36))
  }
  const base=Math.min(top-.086,low+.046)
  b.box(x,(top+base)*.5,.168,width,top-base,.384,0xb4b4aa)
  // Do not create an abrupt new step on a steep, unresolved bank.
  if(top-low<.331)register(b,x,-.024,width,.384,top)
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

// Follow the actual supporting terrain triangles across the walk. The
// former level slab used only three grades, leaving its longest corners
// buried on one side and well above the approach on the other.
export function coveredWalk(b,e,x,width,depth,grade){
  const w=width+.044
  const plan=fit(b,e,x,w,depth,grade,false)||fit(b,e,x,w,depth,grade,true)
  if(!plan)return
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
}
