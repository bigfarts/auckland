// Sir Owen G Glenn Building, survey 3972839. The set-out follows the
// eastern auditorium walls. NZTM offsets in metres and NZVD2016 levels
// come from the 2024 Auckland point clouds BA32 3704/3705 and orthophoto.
export const glennFrame=[1923,-395,.8010]
const [x0,z0,angle]=glennFrame,c=Math.cos(angle),s=Math.sin(angle)
export const worldPoint=(u,v)=>[x0+c*u-s*v,z0+s*u+c*v]
export const localPoint=(x,z)=>[(x-x0)*c+(z-z0)*s,(z-z0)*c-(x-x0)*s]
function paint(g){
  g.save()
  g.transform(c,s,-s,c,x0,z0)
}
export function glennPaving(g,b,pad=0){
  if(b.ox>2013+pad||b.ox+b.size<1854-pad||b.oz> -295+pad||b.oz+b.size< -464-pad)return
  paint(g)
  g.fillStyle='#15f364'
  g.fillRect(-41.72,-43.23,23.34,36.44)
  g.fillRect(-37.3,-51.6,18.9,43.1)
  g.fillRect(-25.3,-33.12,78.5,48.82)
  g.fillRect(-37.67,-12.11,12.9,49.7)
  g.fillRect(-19.8,-50,72.9,19.4)
  g.fillRect(14.69,14.8,16.01,22.34)
  g.fillStyle='#00e300'
  g.fillRect(-36.55,-55.24,11.6,7.24)
  g.restore()
}

// The west stair and the narrower flight beside the auditorium both
// reach the forecourt, from different levels on lower Wynyard Street.
export const court=29.68
export const stairs=[
  {left:-37.215,right:-25.32,rails:[-36.96,-33.33,-29.16,-25.56],
    v:[-23.04,-18.1,-16.4,-11.47],y:[25.14,27.33,court],counts:[14,14]},
  {left:-25.06,right:-19.62,rails:[-24.86,-22.42,-19.82],
    v:[-45.55,-40.02,-38.22,-33.05],y:[24.94,27.32,court],counts:[15,14]}
]
const sat=t=>Math.max(0,Math.min(1,t))
export function stairHeight(m,v){
  const [a,b,c,d]=m.v,[p,q,r]=m.y
  return v<c?p+(q-p)*sat((v-a)/(b-a)):q+(r-q)*sat((v-c)/(d-c))
}
export function forecourt(u,v){
  const a=sat((v+52.4)/6.85)
  const low=24.74+.2*a+.2*sat((v+45.55)/22.51)
  return low-.079*sat((-25.3-u)/5.4)*(1-sat((v+43)/4))
}
// Deck boundaries correspond to the open forecourt and the two returns
// under projecting office floors. The same arcs trim the glass roof and
// enclose the public atrium.
export const canopy=[[-12.25,17.18],[-1.05,33.19],[.27,34.75],[1.89,36.03],
  [3.71,36.99],[5.67,37.56],[7.7,37.76],[9.8,37.54],[11.83,36.92],
  [13.68,35.92],[15.3,34.54],[16.65,32.85],[17.42,31.49],[24.33,17.18]]
export const columns=[[-32.51,-6.55],[-26.07,-6.55],[-19.8,-6.55],
  [-30.61,1.27],[-24.16,1.27],[-20.1,6.88],[-25.53,7.87],
  [38.7,-5.8],[43.82,-3.29],[35.96,.77],[41.41,3.3],[32.66,7.49],[29.44,14.09]]
export const tents=[[-9.21,4.32,0xd55532],[-9.16,8.65,0xc3cd84],[9.54,4.3,0xe26540],[9.54,8.6,0xd5db8e],
  [-4.45,12.62,0x515761],[-.82,12.62,0xcdd990],[2.82,12.62,0xd85638],[6.58,12.62,0x485563]]
export const cafe=[[-6.22,19.93],[-3.14,19.88],[12.86,19.89],[16.01,19.97],[19.06,19.83],
  [-3.19,25.18],[12.96,25.22],[16.07,25.16]]
// Restrict dry-weather reflections to the polished foyer and the few
// metres immediately in front of its two glazed doors.
export function nearGlennFloor(x,y,z,toRegion){
  if(!toRegion||y< -26.1||y> -13.2||x<2044||x>2088||z<499||z>548)return false
  const [u,v]=localPoint(...toRegion(x,z))
  return v<17.18?v>12.5&&u> -12.58&&u<24.77:inRing(u,v,canopy)
}
export const plaza=[[-37.63,-11.47],[-25.32,-11.47],[-25.32,-33.05],[-19.62,-33.05],
  [-19.62,-22.18],[27.32,-22.18],[27.32,-48.7],[44.11,-48.7],[44.11,-22.6],
  [36.95,-22.6],[36.95,-11.52],[48.43,-6.1],[44.2,5.42],[30.09,17.18],
  [-12.25,17.18],[-20.02,12.02],[-27.92,9.9],[-32.78,12],[-37.63,12]]
export const slips=[[-37.215,-25.32,-47.33,-23.04],[-25.32,-19.62,-47.33,-45.55]]
// Cut one continuous opening. The visible deck overlaps the boundary
// slightly to hide the soft edge of the terrain mask at grazing angles.
const outline=[plaza[0],[-37.215,-11.47],[-37.215,-47.33],[-19.62,-47.33],
  ...plaza.slice(4,14),...canopy.slice().reverse(),...plaza.slice(15)]
function inward([x,z],[u,v]){
  const d=Math.hypot(x-u,z-v)
  return [(z-v)/d,(u-x)/d]
}
const cut=outline.map((p,i)=>{
  const n=outline.length
  const [a,b]=inward(outline[(i+n-1)%n],p),[c,d]=inward(p,outline[(i+1)%n])
  const t=.242/(1+a*c+b*d)
  return [p[0]+t*(a+c),p[1]+t*(b+d)]
})
export function glennCut(g){
  paint(g)
  g.beginPath()
  for(const [u,v] of cut)g.lineTo(u,v)
  g.closePath()
  g.fill()
  g.restore()
}
function inRing(x,z,line){
  let inside=false
  for(let i=0,j=line.length-1;i<line.length;j=i++){
    const [a,b]=line[i],[c,d]=line[j]
    if((z>b)!==(z>d)&&x<a+(z-b)*(c-a)/(d-b))inside=!inside
  }
  return inside
}
function height(u,v){
  if(v< -11.43&&u>=-37.25&&u<=-19.61){
    if(v< -47.33)return null
    const m=stairs[+(u> -25.19)]
    if(v<m.v[0])return forecourt(u,v)
    return stairHeight(m,v)
  }
  if(u>=-6.88&&u<=7.68&&v>=-10.94&&v<=10.87)return 30.14
  if(inRing(u,v,plaza)||(v>=17.15&&inRing(u,v,canopy)))return court
  return null
}
// The street stair is on the Grafton Road alignment. Its two short
// intermediate landings are absent from the smoothed ground mesh.
export const grafton=[
  [-374.72,29.67,10],[-371.30,31.4,0],[-370.37,31.4,10],
  [-366.95,33.13,0],[-366.02,33.13,11],[-362.21,35.11,0],[-303.28,35.11,0]
]
export function terraceEdges(z){
  return [1869.88+.089*(z+374.72),1882.34+Math.max(0,z+363.4)*.252]
}
function graftonGrade(x,z){
  if(z< -374.72||z> -303.28)return null
  const [left,right]=terraceEdges(z)
  if(x<left||x>right)return null
  for(let i=1;i<grafton.length;i++){
    const [end,top]=grafton[i]
    if(z>end)continue
    const [start,bottom]=grafton[i-1]
    return bottom+(top-bottom)*(z-start)/(end-start)
  }
  return null
}
export const terraceColumns=Array.from({length:8},(_,i)=>{
  const z=-361.4+7.82*i
  return [terraceEdges(z)[1]-1.05,z]
})
function graftonGuard(x,z,r){
  if(z< -375.03-r||z> -302.94+r)return false
  const [left,right]=terraceEdges(z)
  if(x<left-r-.76||x>right+r+.32)return false
  if(x<left+.165+r||x>right-.18-r||z> -303.68-r)return true
  if(z< -361.9+r&&(Math.abs(x-1874.04)<r+.034||Math.abs(x-1878.16)<r+.034))return true
  if((x-1876.4)**2+(z+374.9)**2<(r+.228)**2||(x-1877.06)**2+(z+361.4)**2<(r+.231)**2)return true
  for(const [a,b] of terraceColumns)if((x-a)**2+(z-b)**2<(r+.219)**2)return true
  return false
}
const here=(x,z)=>x>=1860&&x<=2008&&z>=-464&&z<=-295
export function glennFloor(x,z,current){
  if(!here(x,z))return null
  return graftonGrade(x,z)??height(...localPoint(x,z))
}
function obstacle(u,v,r){
  // Handrails on the two flights have solid returns. At the central
  // retaining wall the two walk planes are up to 4.55 m apart.
  for(const m of stairs){
    if(v<m.v[0]-.28-r||v>m.v[3]+.28+r)continue
    for(const x of m.rails)if(Math.abs(u-x)<r+.031)return true
  }
  const box=(l,a,t,b)=>u>l-r&&u<a+r&&v>t-r&&v<b+r
  if(box(-37.46,-37.215,-43.33,-11.49)||box(-25.32,-25.06,-45.55,-11.55)||
     box(-19.62,-19.41,-45.56,-33.05)||box(44.01,44.27,-48.74,-22.56)||
     box(27.1,44.27,-48.85,-48.57))return true
  if(box(-19.62,27.24,-22.48,-22.17)&&!(u>8.82+r&&u<12.73-r))return true
  for(const [x,z] of columns)if((u-x)**2+(v-z)**2<(.268+r)**2)return true
  for(const [x,z] of tents)if((u-x)**2+(v-z)**2<(1.115+r)**2)return true
  if(v>=17)for(const [x,z] of cafe)if((u-x)**2+(v-z)**2<(1.017+r)**2)return true
  if(box(3.04,11.96,30.25,31.72)||box(-6.07,-3.19,21.84,22.75)||box(14.82,17.7,21.84,22.75))return true
  if(box(-12.63,-.32,17.1,17.29)||box(3.08,6.92,17.1,17.29)||
     box(10.32,24.74,17.1,17.29)||box(4.12,5.87,19.87,20.86))return true
  return false
}
export function glennArcade(id,x,z,r=.218){
  if(id!==3972839||!here(x,z))return false
  const [u,v]=localPoint(x,z)
  if(graftonGrade(x,z)!=null)return !graftonGuard(x,z,r)
  if(x<1882.66-r&&z> -392.24&&z< -374.64)return !graftonGuard(x,z,r)
  return height(u,v)!=null&&!obstacle(u,v,r)
}
export function glennBlocked(x,z,r=.218,current=null){
  if(!here(x,z))return false
  const [u,v]=localPoint(x,z)
  return graftonGuard(x,z,r)||obstacle(u,v,r)
}

// LiDAR returns trace a 10.3 m inner radius turning between two
// tangents. The termini of the ribbons continue past the end walls.
export const west=[[-18.21,-7.51],[-18.21,4.9],[-18.04,6.67],[-17.62,8.34],[-16.97,9.87],[-16.1,11.26]]
export const courtWall=[[37.46,-8.53],...canopy.slice().reverse(),...west.slice().reverse()]
export const streetWall=[[-35.71,-7.51],[-20.73,14.55],[-27.55,19.13],[-22.11,26.94],
  [-27.83,30.26],[-9.11,48.46],[-4.48,52.49],[-.97,55.04],[4.15,58.49],
  [10.53,62.24],[52.84,85.17]]
export const valleyWall=[[55.71,65.87],[30.32,61.67],[30.31,37.18],[54.85,23.59]]
export const eastWall=[[45.46,6.67],[47.8,-3.38]]
export const officeRing=[...courtWall,...streetWall,...valleyWall,...eastWall]
export const spine=[[-32.37,11.03],[-28.59,8.58],[-7.51,38.1],[-4.52,41.24],[-1.23,43.39],
  [2.66,44.86],[6.76,45.58],[10.78,45.24],[15.95,43.78],[23.69,43.78],
  [23.69,58.82],[18.28,59.46],[12.19,58.41],[6.42,56.11],[.51,52.86],[-6.17,47.18],[-11.19,41.26]]

// Explicit gaps in the built form admit daylight below the office
// cantilevers. Do not rasterize a solid box across the open plaza.
export const glennVolumes=[[3972839,glennFrame,[
  [officeRing,33.63,53.78],[spine,52.73,56.78],
  [-19.62,-48.59,8.54,-22.19,20.13,36.22],[12.96,-50.08,27.32,-22.19,20.13,36.22],
  [8.54,-47.81,12.96,-24.64,18.72,34.42],[36.82,-22.62,51.55,-7.27,11.6,36.44],
  [27.27,-48.64,44.11,-17.34,12.41,29.53],[44.16,-48.54,53.32,-22.62,10.44,29.35],
  [-19.62,-54.11,12.94,-48.69,20.13,29.58],
  [[[30.43,37.19],[54.68,23.53],[54.64,60.93],[47.98,64.74],[30.41,61.78]],7.8,18.96],
  [plaza,29.19,court],[canopy,16.3,court],
  // A thin open structure below the inclined roof lets light enter
  // through the front glazing and the roof itself.
  [[[-12.25,17.18],[24.33,17.18],[21.03,24],[-7.47,24]],34.72,34.95],
  [[[-7.47,24],[21.03,24],[17.62,31],[-2.58,31]],38.34,38.58],
  [[[-2.58,31],[17.62,31],[12.8,36.34],[2.78,36.34]],41.61,41.84]
]]]
