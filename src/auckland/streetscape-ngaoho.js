// Ngāoho Place, from the LINZ orthophoto, the four registered palm
// stems and Auckland_skyline_PA01. Paved shoulders continue to the
// stepped patio walls. The pink aggregate lay-bys between the palms are
// below that path, with their own channels and curved kerb returns.
const x0=2391.45,z0=-809.8,length=Math.hypot(24.25,32.7)
const tx=24.25/length,tz=32.7/length
const point=(u,d)=>[x0+tx*u-tz*d,z0+tz*u+tx*d]
const near=(b,r)=>Math.abs(b.cx-2406)<r+22&&Math.abs(b.cz+788)<r+28

const palms=[[15.298,5.057],[35.206,5.056],[15.074,-4.446],[35.222,-4.518]]
const shoulder=5.117
const kerb=[[6.124,2.85],[6.747,3.097],[7.164,3.59],[7.609,4.437],[8.263,5.008],[8.771,shoulder]]
for(const [u] of palms.slice(0,2)){
  // Use the same tangencies for pavement edges and stonework.
  const arc=[[0,2.989],[.442,3.049],[.861,3.266],[1.212,3.655],
    [1.443,4.198],[1.663,4.843],[1.887,5.073],[2.103,shoulder]]
  for(let j=arc.length-1;j>0;j--)kerb.push([u-arc[j][0],arc[j][1]])
  for(const [t,d] of arc)kerb.push([u+t,d])
}
kerb.push([37.826,shoulder],[38.325,4.912],[38.753,4.441],
  [39.286,3.515],[39.728,3.082],[40.075,2.918])

// One extra edge per sheet at x=2392 or 2408 is the archive collar.
// Work in absolute coordinates so both chunks use the same return at
// x=2400, even though the rings start at different points.
export function ngaohoKerb(c,i){
  const ox=1200*i
  for(const rings of c)for(const p of rings){
    for(let j=2;j<p.length;j+=2){
      const ax=ox+p[j-2]*.02,az=p[j-1]*.02-1200
      const bx=ox+p[j]*.02,bz=p[j+1]*.02-1200
      if(Math.abs(ax-(i===1?2389.2:2392))>.011||
         Math.abs(az+(i===1?808.04:804.28))>.011||
         Math.abs(bx-(i===1?2408:2413.38))>.011||
         Math.abs(bz+(i===1?782.74:775.42))>.011)continue
      const add=[]
      let last
      for(const [u,d] of kerb){
        const [x,z]=point(u,d)
        if(x>bx&&last){
          p[j+1]=Math.round((last.z+(z-last.z)*(bx-last.x)/(x-last.x)+1200)*50)
          break
        }
        add.push(Math.round((x-ox)*50),Math.round((z+1200)*50))
        last={x,z}
      }
      p.splice(j,0,...add)
      return
    }
  }
}

export function ngaohoPaint(g,b){
  if(!near(b,b.size*.5+2))return
  g.save()
  g.transform(tx,tz,-tz,tx,x0,z0)
  g.beginPath()
  for(const [x,z] of [[-1.87,5.08],[8.61,8.211],[15.19,8.15],[30.84,7.951],
    [39.65,7.867],[47.65,8.269],[50.469,7.828],[53.478,2.984],[53.109,-9.671],
    [47.179,-9.245],[44.115,-7.897],[35.223,-6.205],[.722,-6.208],
    [-3.628,-6.78],[-4.947,-2.193]])g.lineTo(x,z)
  g.closePath()
  g.fillStyle='#03df26'
  g.fill()
  g.clip()
  // Pour joints and the eased margin along the boundary wall.
  g.beginPath()
  for(let i=0;i<31;i++){
    const u=i*1.97-4.404
    g.moveTo(u,-11)
    g.lineTo(u,10)
  }
  g.moveTo(6.441,8.018)
  g.lineTo(39.732,7.712)
  g.lineTo(47.65,8.11)
  g.strokeStyle='#18df26'
  g.lineWidth=.028
  g.setLineDash([])
  g.stroke()
  for(const [u,d] of palms){
    const south=d>0
    const centre=south?4.77:d
    g.beginPath()
    g.ellipse(u,centre,south?1.192:.839,south?1.451:.945,0,0,Math.PI*2)
    g.fillStyle='#05df08'
    g.fill()
    g.beginPath()
    g.ellipse(u,centre,south?.966:.681,south?1.184:.758,0,0,Math.PI*2)
    g.fillStyle='#005600'
    g.fill()
  }
  g.restore()
}

// A thin mineral finish on the already lowered strips. The shared
// concrete splitter fits the exact triangle plane on this sloping road.
export function ngaohoBays(b,panel){
  if(!near(b,b.size*.5+1))return
  const at=(u,d)=>point(u,d)
  for(let j=1;j<kerb.length;j++){
    const [u,r]=kerb[j-1],[v,s]=kerb[j]
    const n=Math.ceil((v-u)/2.753)
    for(let k=0;k<n;k++){
      const a=u+(v-u)*k/n,c=u+(v-u)*(k+1)/n
      const v1=r+(s-r)*k/n,v2=r+(s-r)*(k+1)/n
      const [x,z]=at((a+c)*.5,(v1+v2+5.78)*.25)
      if(!b.covers(x,z))continue
      const quad=[at(a,2.84),at(a,v1),at(c,v2),at(c,2.84)]
      panel(quad,0xcbb69c,.004)
    }
  }
}
