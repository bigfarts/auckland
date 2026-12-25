// L.D. Nathan's bond store, 8 Commerce Street. Survey controls and
// provenance are in scripts/auckland/achilles.md. All Y are NZVD2016.
import {structureStamp} from './architecture-plan-stamp.js'

export const achilles=3972880
export const axes=[1632.7,-1244.4,.351]
const [x0,z0,yaw]=axes,c=Math.cos(yaw),s=Math.sin(yaw)
export function point(u,v){return [x0+c*u-s*v,z0+s*u+c*v]}

// The two streets meet at 88.7 degrees. Fit each elevation to the
// observed wall independently. In front coordinates +x always reads
// from left to right standing across that street. +z faces the street.
const corner=[.451,.055]
export const ring=[corner,[25.878,-.327],[25.886,26.197],[17.47,26.19],[17.43,31.316],[1.604,31.335]]
function front(i,sign){
  const du=ring[i][0]-corner[0],dv=ring[i][1]-corner[1],w=Math.hypot(du,dv)
  const u=sign*du/w,v=sign*dv/w
  return {w,at:(x,z=0)=>[corner[0]+x*u-z*v,corner[1]+x*v+z*u],
    frame:[...point(...corner),yaw+Math.atan2(v,u)]}
}
export const customs=front(1,-1),commerce=front(5,1)
export const hall=[13.254,15.159,.297]

// Include the short return between coffee shop and takeaway in the actual
// walking contour. This leaves the outdoor entrance open up to the grille.
const [a,d,h]=hall
const plan=[...ring,commerce.at(d),commerce.at(d,-h),commerce.at(a,-h),commerce.at(a)]
  .flatMap(q=>point(...q).map((t,i)=>Math.round(10*(t-(i?-2400:1200)))))
const fitted=structureStamp([achilles,plan,35])
export function achillesPlan(r){
  if(r[0]!==achilles||r[6]!==5||r[7]!==6||r[9]!=='Achilles House'||
    r[10]?.length||r[11]?.length||r.length>12)return false
  if(r[3]===631&&r[4]===640&&r[8]===1)return structureStamp(r)===2975362672
  return r[3]===225&&r[4]===247&&r[8]===0&&structureStamp(r)===fitted
}
export function applyAchilles(rows){
  const i=rows.findIndex(r=>r[0]===achilles)
  if(i<0||!achillesPlan(rows[i]))return
  const r=rows[i].slice()
  // The stray high surface belonged to a different building. Carry the
  // correct parapet and plant height into non-mesh clearance queries too.
  r[1]=plan.slice()
  r[3]=225
  r[4]=247
  r[8]=0
  rows[i]=r
}
