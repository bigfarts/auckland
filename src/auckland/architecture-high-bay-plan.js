import {highBayFinish} from './architecture-high-bay.js'
import {facetTag,facetWings} from './architecture-facet-planes.js'

// Sheet, upper contour index, working datum (dm NZVD2016), and the
// fitted planes in the same format as the measured street roofs.
// Heights, cuts and local coordinates are replayed by high-bay-roofs.py.
const planes={
  4013926:[6,5,6,381,1865,2,102,511,-10659,-103,-512,48019,3],
  4067514:[1,11,0,351,2087,1,-869,-112,22607,1],
  4102561:[10,9,0,371,5269,2,705,169,-26919,-704,-171,132225,3],
  4136693:[8,13,3,602,2030,2,797,-321,5891,-843,350,34767,3],
  '-1134679022':[15,25,0,445,3646,2,71,719,-13534,-69,-723,86173,3]
}

export function highBayPitch(r,s){
  const row=planes[r[0]]
  if(!row||s.x!==1200*row[0]||s.z!==1200*row[1]||!highBayFinish(r))return
  const index=row[2],wall=row[3]*.1,data=[facetTag,...row.slice(4)]
  const [rise,path]=r[10][index]
  let x=Infinity,z=Infinity
  for(let k=0;k<path.length;k+=2){
    x=Math.min(x,path[k])
    z=Math.min(z,path[k+1])
  }
  const [faces]=facetWings(data,s.x+x*.1,s.z+z*.1,0)
  const height=(x,z)=>{
    let h=Infinity
    for(const f of faces)h=Math.min(h,f[0]*x+f[1]*z+f[2])
    return wall+Math.max(0,h)
  }
  return {index,wall,data,rise,path,height,peak:wall+data[1]*.001}
}
