// The 2024 bare-earth survey (BA32_1000_3703) predates the completed
// Lorne Street lobby. Two foundations remain in the measured grade.
// Follow the finished threshold, planter and Mayoral Drive stair shown
// in the UniLodge plans, retaining the existing street on either side.
import {headwall,ease} from './terrain-headwall.js'
import {datum} from './contours.js'

const mix=(a,b,t)=>a+(b-a)*t
const t=1/Math.hypot(2.55,1.55),c=2.55*t,s=1.55*t
const X=1383.872,Z=-400.448

export function campbellBanks(put){
  // Planter and entrance ledge. Upper side to the east. Wall heights
  // exclude the same 132 mm paving as the rest of the survey.
  headwall(put,[
    [1378.46,-406.56,26.858,26.742],[1377.226,-409.297,26.838,26.459],
    [1375.588,-412.946,26.838,25.934],[1373.949,-416.595,26.838,25.554],
    [1373.708,-417.133,26.838,25.548]
  ],false)
  // Preserve the original alignment and grade break on either side
  // of OSM 1460689702. The stair cheeks replace the two rail ends.
  function side(points){
    headwall(e=>{
      e.stairEnd=Math.min(Math.abs(e.a.x-1387.7),Math.abs(e.b.x-1387.7))<2.21
      e.guard=Math.min(Math.abs(e.a.x-1387.7),Math.abs(e.b.x-1387.7))>2.68
      put(e)
    },points)
  }
  side([
    [1381.6,-391.2,29.93,29.26,0],[1383.6,-394.4,29.689,28.94,.677],
    [1384.969,-396.6,29.419,28.566,.926],[1385.652,-397.7,29.233,28.253],
    [1386.215,-398.579,28.633,27.412]
  ])
  side([
    [1389.182,-403.4,28.658,27.24],[1389.922,-404.6,28.395,27.358],
    [1390.662,-405.8,28.292,27.267],[1391.4,-407,28.177,27.19],
    [1392.7,-409.4,28.014,27.108,.989],[1394,-411.8,27.788,27.053,.66],
    [1395.3,-414.2,27.563,27.088,.001],[1397.19,-417.95,27.121,27.121,0]
  ])
}

// Apply on source posts once. This keeps the graded surface in agreement
// across streamed sheets, worker copies and walking-height lookups.
export function campbellPosts(mesh,width,step){
  for(let z=-426;z<=-394;z+=step)for(let x=1372;x<=1400;x+=step){
    const k=(x-1200+(z+1200)*width)/step
    const h=step===1?mesh[k]/64+datum:mesh[k]
    const u=((x-1387.5)*4-(z+423))/Math.sqrt(17)
    const v=((x-1387.5)+(z+423)*4)/Math.sqrt(17)
    // Tangent along the planter. Keep the glass entrance level along
    // the inner face, preserving the fall of Lorne St on the outside.
    const d=.912*(x-1373.708)-.41*(z+417.133)
    const f=.41*(x-1373.708)+.912*(z+417.133)
    const w=ease((v+.024)/1.29)*ease((22.42-v)/3.47)*
      ease((9.42-u-v*.371)/2.51)*ease((d+1.517)/1.26)
    const door=ease((u+4.57)/4.21)*ease((7.3-u)/4.21)
    const plaza=26.847+.059*door+.0151*v+.13*ease((v-11.04)/8.12)
    const pad=ease((f+1.43)/1.46)*ease((14.12-f)/3.52)*ease((6.35-d)/3.08)
    let y=mix(h,mix(plaza,26.838,pad),w)
    if(d<0&&f<11.6)y=h
    // A continuous ramp beneath the nine risers. The last metre on
    // each side is level for the tactile strips and rail returns.
    const a=(x-X)*c+(z-Z)*s,b=(x-X)*s-(z-Z)*c
    const stair=ease((4.96-Math.abs(b-2.46))/1.32)*ease((a+4.61)/2.41)*ease((6.54-a)/1.71)
    if(stair){
      const toe=.119*ease((.934-Math.abs(a))/.713)
      const ramp=(a<0?27.221:Math.min(28.628,27.15+.4789*a))-toe
      y=mix(y,ramp,stair)
    }
    if(y!==h)mesh[k]=step===1?Math.round((y-datum)*64):y
  }
}
