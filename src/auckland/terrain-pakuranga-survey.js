// LINZ Auckland 2024–25 urban colour orthophotos, BA32 1000 4622,
// 4623, 4722 and 4723. Worksites at each abutment now occupy the
// older building footprints. On William Roberts Road, the newer
// surveyed terraces replace 4040513 and 4040514. The irregular return
// beside the school (-173266181205) is a group of trees.
//
// Per historical AKV2 page: vertex and index counts, then records of
// [superseded FID, first vertex, vertex count, packed XYZ checksum].
// Keep all newer survey sheets, roofs and distant packets intact.
export const formerParcels={
  8:[166529,217965,[
    [4039923,19822,22,4146470240],
    [4039924,19844,94,2087880585],
    [4076535,75307,22,2844408815],
    [4076537,75329,22,1388056603],
    [4076539,75351,120,236611301],
    [4077340,114904,113,2078518044],
    [4077342,115017,22,3866683719],
    [4077346,115186,22,3234327397],
    [4077351,115367,153,2111302274],
    [4078156,131064,176,3285538485],
    [4078160,131554,160,719479016],
    [4078186,132552,270,3544284352]
  ]],
  9:[212850,280338,[
    [4041540,677,122,2578526692],
    [4039791,1122,22,1895632008],
    [4039787,6450,243,2365947072],
    [4040513,68483,90,2899884758],
    [4040514,68573,194,1624221634],
    [4040515,68767,101,2278961771],
    [4041541,103191,73,888993303],
    [4041542,103264,171,3063938245],
    [4041543,103435,186,3248083922],
    [4041544,103621,119,3970855356],
    [4041545,103740,208,293944434],
    [4041546,103948,239,3269012714],
    [4041547,104187,218,522090441],
    [4041548,104405,227,4158216046],
    [4041549,104632,334,808635603],
    [4041551,105120,295,2555418290],
    [4041552,105415,247,1202597610],
    [4041553,105662,112,3046645330],
    [-173266181205,209269,183,2458035173]
  ]]
}
const obsolete=new Set(Object.values(formerParcels).flatMap(([, ,rows])=>rows.map(r=>r[0])))
export const formerPakuranga=id=>obsolete.has(id)

// Require both flyover directions on the loaded sheet. The survey
// extends beyond each sheet edge and has clipped line coordinates.
export function activePakuranga(i,j,roads){
  if(j!==5||i!==8&&i!==9)return false
  let east=false,west=false
  for(const [id,k,,,flags,,,path] of roads){
    if(k!==3||!(flags&2))continue
    if(id===723015462)east=i===9?path[0]===2745&&path[1]===7466:
      path.at(-2)===17432&&path.at(-1)===15020
    if(id===1107687998)west=i===9?path.at(-2)===2586&&path.at(-1)===7419:
      path[0]===17433&&path[1]===14823
  }
  return east&&west
}

// Hold the original junction nodes and bend only the links that pass
// through the outlines of 4679210 and Pakūranga Plaza. The detours
// remain on the pedestrian side of the kerb and preserve both entrances.
// Coordinates below are in the same twentieth-metres as the road survey.
export function reevesLinks(i,roads){
  for(const [id,,,,,,,path] of roads){
    const insert=(x,z,points)=>{
      for(let j=0;j<path.length-2;j+=2){
        if(path[j]!==Math.round((x-1200*i)*20)||path[j+1]!==Math.round((z-6000)*20))continue
        path.splice(j+2,0,...points.flatMap(([x,z])=>[Math.round((x-1200*i)*20),Math.round((z-6000)*20)]))
        return
      }
    }
    if(id===1377990930)insert(10689.15,6661.5,[
      [10693.15,6656.05],[10695.4,6653.85],[10705.8,6644.1],[10711.75,6639.55]
    ])
    if(id===1180134119)insert(10851.05,6483.55,[
      [10850,6485.3],[10845.65,6489.3],[10841.25,6493.45]
    ])
  }
}

// Repacked sheets already omit the replaced geometry. Skip only the
// matching ranges in original packets, leaving every other triangle
// (including previous, independent roof replacements) unchanged.
export function pakurangaRanges(i,j,p,n,size,rows,shapeHash){
  const page=j===5&&formerParcels[i]
  if(!page||page[0]!==n||page[1]!==size)return rows
  let merged=rows
  for(const [,first,count,hash] of page[2]){
    if(first+count>n||shapeHash(p,n,first,count)!==hash)continue
    if(merged===rows)merged=rows?rows.slice():[]
    merged.push({first,end:first+count})
  }
  if(rows&&merged!==rows)merged.sort((a,b)=>a.first-b.first)
  return merged
}
