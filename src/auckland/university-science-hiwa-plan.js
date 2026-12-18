// Hiwa. The Symonds Street entrance is one split level below the
// Student Plaza. Keep the steps, collision and ground stencil on the
// same axes. Dimensions in the axes of university-science-parts.js.
export const west=-42.831,east=-4.871,north=-135.73,south=-114.839
export const gym=-2.543,northGym=-105.454,southGym=-72.587
export const bottom=42.858,upper=45.284
export const left=-127.076,right=-122.941
export const seats=-122.079
export const base=-13.381,span=2.245
export const order=[...Array.from({length:6},(_,i)=>[0,.347,.694].map(x=>base-i*span-x)).flat()]
export const stepY=i=>bottom+i*(upper-bottom)/order.length
export const openings=[-141.632,-116.751,-94.938,-79.259]
export const columns=[-38.682,-31.165,-10.416]
export const tables=[[-37.99,-131.401],[-34.788,-131.396],[-31.714,-131.363],[-35.447,-118.122],[-38.956,-118.161]]
export const platforms=Array.from({length:6},(_,i)=>base-i*span)

export function hiwaCut(g){
  g.save()
  const c=Math.cos(.6999),s=Math.sin(.6999)
  g.transform(c,s,-s,c,1659.2,-313.7)
  g.fillRect(west+.035,north+.022,east-west-.071,south-north-.057)
  g.fillRect(-16.485,northGym+.086,gym+16.404,southGym-northGym-.127)
  // The Princes Street vestibule lies below the upper plaza grade.
  g.fillRect(-117.046,-79.197,11.62,10.717)
  g.restore()
}
export function hallFloor(u,v){
  if(u<west-.139||u>east+.143||v<north||v>south)return null
  if(u>=base)return bottom
  let count=0
  for(const x of order){
    if(x<u)break
    count++
  }
  return stepY(count)
}
const near=(x,X,z,Z,r)=>Math.abs(x-X)<r&&Math.abs(z-Z)<r
export function hallBlocked(u,v,r){
  if(u>2+r||u< -49.446-r||v< -146.581-r||v> -69.835+r)return false
  for(const x of [-45.538,-1.324])for(const z of openings){
    if(near(u,x,v,z,.888+r))return true
  }
  if(v<north-r||v>south+r){
    if(v< -136.47-r)return false
    if(v< -71.448+r&&u>= -45.21-r&&u<=(v<northGym?east:gym)+r)return true
    return false
  }
  if(u<west-r||u>east+r)return false
  if(v<=north+r+.097||v>=south-r-.067)return true
  if((u<west+r+.085||u>east-r-.117)&&(v<left+r||v>right-r))return true
  if(u>base-span*6-r&&u<base+r&&(v< -127.837+r||v>seats-r))return true
  if(u>base-span*6-r+.411&&u<base+r&&Math.abs(v+124.964)<.111+r)return true
  for(const x of columns)for(const z of [-132.511,-119.786]){
    if(near(u,x,v,z,.377+r))return true
  }
  for(const [x,z] of tables)if(Math.abs(u-x)<1.026+r&&Math.abs(v-z)<1.357+r)return true
  return u< -27.92+r&&u> -40.271-r&&v<north+2.116+r||
    u< -27.198+r&&u> -33.832-r&&v>south-1.283-r
}
