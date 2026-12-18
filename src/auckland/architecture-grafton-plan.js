// Grafton Bridge. u is distance in metres from the Symonds St end,
// v is transverse and positive to the south, heights are NZVD2016.
// Both motion and rendered detail follow the same profile, sampled on
// the aligned survey centreline. Avoid dependencies on the mesh builder.
const X=1233.7,Z=229.8
export const graftonLength=Math.hypot(1456.5-X,404.15-Z)
const C=(1456.5-X)/graftonLength,S=(404.15-Z)/graftonLength
const profile=[72.06,71.882,71.706,71.526,71.358,71.196,71.038,70.885,70.736,70.588,70.44,70.301,70.159,70.015,69.876,69.728,69.59,69.452,69.313,69.175,69.037,68.898,68.77,68.643,68.525,68.427,68.338,68.259,68.2]
export function graftonGrade(u){
 const s=Math.max(0,Math.min(28,u*28/graftonLength)),i=Math.min(27,Math.floor(s))
 return profile[i]+(s-i)*(profile[i+1]-profile[i])
}
export const graftonXY=(u,v)=>[X+C*u-S*v,Z+S*u+C*v]
export const graftonUV=(x,z)=>[(x-X)*C+(z-Z)*S,(z-Z)*C-(x-X)*S]
export const graftonRoute=id=>id===163899694||id===623580299||id===1023963535||id===1023963538
export const graftonGlass=id=>id===-429541500||id===-429541501

// Measured pairs of bronze lanterns. Only the southern face has the
// extra two lanterns at the western approach, under the pōhutukawa.
export const graftonFixtures=[3.8,20.4,43.6,66.6,89.7,114.45,139.9,167.2,194.3,219.7,245.4,269.2]
 .flatMap((u,i)=>(i<2?[1]:[-1,1]).map(sign=>[u,5.56*sign,graftonGrade(u)+.052+4.2]))
export const graftonLamps=graftonFixtures.map(([u,v,y])=>[...graftonXY(u,v),y])

export const kerb=3.712,walkCentre=4.548,railEdge=5.384,step=.157
// At the two short aprons the cycle and footways flare. Keep their
// outer survey edges and align both inner edges to the carriageway.
// u, road centre, half-width, road grade, then the two outer edges
// and their walking heights. Nulls mark where a way meets terrain.
const mouth=u=>[u,0,kerb,graftonGrade(u),-railEdge,graftonGrade(u)+step,railEdge,graftonGrade(u)+step]
const west=[mouth(0),
 [-2.91,.251,3.81,72.10,-5.201,72.182,5.963,72.191],
 [-5.396,.482,3.912,72.135,-5.468,72.114,6.509,72.112],
 [-8.392,.745,3.977,72.174,-6.231,72.029],
 [-8.789,.782,3.99,72.18]]
const east=[mouth(graftonLength),
 [286.726,-.013,3.844,68.023,-6.161,68.117,5.814,68.146],
 [286.904,-.014,3.85,68.01],
 [290.05,-1.752,3.946,67.91,-7.357,68.117]]
const links=new Map([
 [927593139,[west,0]],[1023963539,[west,-1]],[1023963536,[west,1]],
 [923235395,[east,0]],[1023963537,[east,-1]],[1023963534,[east,1]]])
export function graftonApertures(id){
 const [rows,s]=links.get(id)
 const out=[]
 for(const [u,x,w,y,left,a,right,h] of rows){
   const v=s<0?left:s>0?right:x+w
   if(v==null)continue
   if(!s&&u>287)break
   const inner=s?x+w*s:x-w,top=s<0?a:s>0?h:y
   out.push({u,inner,outer:v,top})
 }
 return out
}
function setPoint(p,u,v){
 const [x,z]=graftonXY(u,v)
 p.x=x;p.z=z
 p.y=graftonGrade(u)+(v===0?0:step)
}
// The four independent OSM ways were fitted to the surface raster
// separately. One bridge carries all four, with the same cross section
// throughout. Stitch each landing to the neighbouring surveyed path.
export function graftonLevel(route,points){
 const {id}=route
 if(graftonRoute(id)){
   route.grafton=true
   route.half=route.k<10?kerb-.25:walkCentre-kerb-.04
   const v=route.k<10?0:id===1023963535?walkCentre:-walkCentre
   for(const p of points){
     const [u]=graftonUV(p.x,p.z)
     setPoint(p,u<.2?0:u>graftonLength-.2?graftonLength:u,v)
   }
 }else if(links.has(id)){
   route.graftonLink=true
   points.length=0
   for(const a of graftonApertures(id)){
     const [x,z]=graftonXY(a.u,(a.inner+a.outer)/2)
     points.push({x,z,y:a.top,span:a})
   }
 }
}
export function graftonFootway(deck,x,z){
 if(deck?.route?.grafton&&deck.route.k>9){
   // Treat the kerb as a traversable step. The outside rail, unlike the
   // inside kerb, is a continuous barrier at both approaches.
   deck.walk=true
   deck.radius=railEdge
   deck.off=graftonUV(x,z)[1]
 }
 return deck
}
