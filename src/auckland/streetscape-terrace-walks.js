// LINZ Auckland urban imagery (2024–25, 121752) and Auckland 2024
// point returns (Part 1), BA31 2735 and BA31 2832. In local 5 cm units,
// retain both endpoint junctions and all other parts of each mapped way.
function matches(r,kind,width,flags,nodes){
  return r&&r[1]===kind&&r[2]===width&&r[4]===flags&&r[7].length===nodes.length&&
    nodes.every((v,n)=>v===r[7][n])
}
export function terraceWalks(roads,i,j){
  // The opposite side of the corner continues past two rows of homes.
  // Both overlapping copies share this bend and the surveyed inner edge.
  if(i===-7&&(j===-7||j===-6)){
    const walk=roads.find(r=>r[0]===1409918850)
    const dz=j===-6?-24000:0
    if(matches(walk,12,156,1184,[18563,24001+dz,18160,23817+dz,16870,23176+dz]))
      walk[7].splice(4,0,18063,23782+dz,16886,23211+dz,16869,23196+dz)
  }
  if(i===-7&&j===-7){
    // Onekiritea. The long diagonal originally cut across the last
    // doorsteps. Follow the parallel strip between the planted pockets.
    const walk=roads.find(r=>r[0]===1509418321)
    if(matches(walk,12,156,1184,[16636,23064,16631,23080,14675,22153,14178,21890]))
      walk[7].splice(4,0,16285,22933,14712,22169)
  }else if(i===-8&&j===-6){
    // Te Rito. The separated walk continues on both sides of the row.
    // A second strip inferred from the road tag crosses the tree berm.
    const walk=roads.find(r=>r[0]===1227475506)
    const road=roads.find(r=>r[0]===627010693)
    // Ringa Matau. A straight chord between the junctions runs through
    // the side planting. Preserve the back lane and both shared nodes.
    const side=roads.find(r=>r[0]===1227475526)
    if(matches(side,12,156,1184,[19693,7936,19753,8496,19798,9261,19722,9277,18461,9400,17983,9446]))
      side[7].splice(10,0,18409,9425,18011,9466)
    if(matches(road,5,677,896,[17463,8670,17539,8855,17649,9115,17813,9494,17855,9590])&&
       matches(walk,11,265,1153,[17486,8160,17479,8225,17543,8390,17710,8786,17983,9446])){
      walk[7].splice(8,0,17726,8864,17956,9415)
      road[4]&=~256
    }
  }
}
