// Silo Park, city coordinates in metres. +u points through the three
// courts towards the wharves and +v from the silos towards the shed.
// LINZ 2024–25 urban orthophotos BA32 1000 3402 and 3502. The trees
// stand in movable tubs. Their surveyed positions drift between years.
export const plazaAngle=-.746,baseX=539.5,baseZ=-1887.5
export const cos=Math.cos(plazaAngle),sin=-Math.sin(plazaAngle)
export function plazaPoint(u,v){
  return [baseX+cos*u+sin*v,baseZ+sin*u-cos*v]
}
export function inPlaza(x,z,margin=0){
  if(x<510-margin||x>694+margin||z< -1986-margin||z> -1824+margin)return false
  const u=(x-baseX)*cos+(z-baseZ)*sin
  const v=(x-baseX)*sin-(z-baseZ)*cos
  return u>=-2.01-margin&&u<73.63+margin&&v>=-1.79-margin&&v<109.47+margin
}
export const plazaTrees=[
  [11.4,58.9],[11.4,55.4],[11.4,52],[31.6,67],[26.5,59],
  [31.7,54.2],[31.3,50.3],[37.9,63],[43.3,63],[45.5,54.2],
  [35.3,42.2],[39.2,42.2],[45.6,43],[64.7,2.3],[55.7,7.9],
  [55.7,17.7],[55.7,24.4],[55.7,34.1],[54.4,63.9],[54.4,71.6],
  [54.4,81.9],[65.4,68.8],[65,89.5],[59.5,87.7],[53.2,89.5],
  [1.3,100.1],[1.3,96.9],[53.9,105.9],[60,106.2],[66.2,105],
  [52.5,98.9],[52.5,95.4],[66.5,98.9],[66.5,95.3]
].map(([u,v])=>plazaPoint(u,v))

// The park is a public hardstand with two stretches of artificial turf
// interrupted by broad diagonal paths. The tank court and gantry share
// this raised surface. Real vehicle routes and their paint go above it.
export function plazaPaint(g,b){
  const pad=b.size*.5+2
  if(b.cx<501-pad||b.cx>682+pad||b.cz< -1984-pad||b.cz> -1807+pad)return
  function polygon(points){
    g.beginPath()
    g.moveTo(...points[0])
    for(let i=1;i<points.length;i++)g.lineTo(...points[i])
    g.fill()
  }
  g.save()
  g.fillStyle='#00edbf'
  polygon([[506,-1877],[539,-1907],[581,-1856],[607,-1841],
    [594,-1809],[534,-1830],[499,-1857]])
  g.transform(cos,sin,sin,-cos,baseX,baseZ)
  g.fillRect(-7.94,-2.47,85.16,119.87)
  g.fillStyle='#00edff'
  g.fillRect(-2.04,-1.47,77.38,111.32)
  g.fillRect(-7.85,32.19,6.29,6.18)
  g.fillStyle='#002800'
  polygon([[53.82,.86],[65.66,.86],[65.66,15.38],[53.82,10.28]])
  polygon([[53.82,13.89],[65.66,19.31],[65.66,26.99],[53.82,26.99]])
  polygon([[53.82,33.07],[65.66,33.07],[65.66,60.38],[53.82,65.41]])
  polygon([[53.82,69.45],[65.66,64.26],[65.66,82.95],[53.82,78.15]])
  polygon([[53.82,82.27],[65.66,87.16],[65.66,105.34],[53.82,105.34]])
  g.restore()
}

export const courtU=.65,courtV=-1.12
// The mesh inherits the exact DEM edges and each cell's diagonal from
// landMesh. A small vertical bias isolates the top coat from the slab.
export function courtSurface(b,heights,n,step){
  if(b.level>1||!inPlaza(b.cx,b.cz,b.size*.716))return
  const tile=b.batch('court')
  const indices=new Map()
  function vert(i,j,k){
    if(indices.has(k))return indices.get(k)
    const x=i*step,z=j*step
    const dx=x+b.ox-baseX,dz=z+b.oz-baseZ
    const u=(dx*cos+dz*sin-courtU)/53,v=(dx*sin-dz*cos-courtV)/32
    const nx=heights[k-(i>0?1:0)]-heights[k+(i<n-1?1:0)]
    const nz=heights[k-(j>0?n:0)]-heights[k+(j<n-1?n:0)]
    const ny=2*step,d=Math.hypot(nx,ny,nz)
    const id=tile.p.length/3
    tile.p.push(x,heights[k]+(b.level?.161:.141),z)
    tile.c.push(1,1,1)
    tile.n.push(nx/d,ny/d,nz/d)
    tile.u.push(u,v)
    indices.set(k,id)
    return id
  }
  for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){
    const x=b.ox+(i+.5)*step-baseX,z=b.oz+(j+.5)*step-baseZ
    const u=x*cos+z*sin-courtU,v=x*sin-z*cos-courtV
    if(u<-.72*step||u>53+.72*step||v<-.72*step||v>32+.72*step)continue
    const k=j*n+i
    const p=vert(i,j,k),q=vert(i+1,j,k+1),r=vert(i,j+1,k+n),s=vert(i+1,j+1,k+n+1)
    tile.i.push(p,r,q,r,s,q)
  }
}
