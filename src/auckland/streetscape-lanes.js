// The separated planting beds on Waitākere Lane occupy part of the
// original carriageway polygon. Fit both sides to the east–west drive,
// retaining the tie-ins at the plaza and the library's service entrance.
export function libraryLane({r,c}){
  const lane=r.find(v=>v[0]===35129612)
  if(!lane)return
  const rings=c.flat()
  const corner=(x,z)=>{
    const a=Math.round((x+10800)*50),b=Math.round((z-1200)*50)
    for(const p of rings){
      for(let i=0;i<p.length;i+=2)if(p[i]===a&&p[i+1]===b)return {p,i}
    }
  }
  const nw=corner(-10449.24,2273.94),ne=corner(-10400.44,2262.82)
  const sw=corner(-10447.26,2282.24),se=corner(-10398.74,2271.18)
  if(!nw||!ne||!sw||!se)return
  const shift=({p,i},x,z)=>{
    p[i]=Math.round((x+10800)*50)
    p[i+1]=Math.round((z-1200)*50)
  }
  shift(nw,-10448.87,2275.61)
  shift(ne,-10400.17,2264.51)
  shift(sw,-10447.73,2280.59)
  shift(se,-10399.03,2269.49)
  lane[2]=510
}

// The rain garden has its own raised surround on the southern side.
export function rainGardenEdge(x,z){
  return x>=-10446&&x<=-10412&&z>2278.1-(x+10448.3)*.227926+2.36&&
    z<2278.1-(x+10448.3)*.227926+2.87
}

// Ngāoho Place, Parnell. These drive aisles share junctions between
// staggered rows of houses. The original lines cut diagonally across
// garage thresholds. Fit between the opposing walls on the 1 m survey
// (BA32 10000 0401), preserving all external links and both sheet collars.
const nw=[2369.5,-791.45],se=[2409.3,-732],sw=[2342.5,-759]
const aisles={
  26804473:[
    [2391.45,-809.8],[2386.95,-807.3],[2383.42,-805.39],[2381.56,-805.1],
    [2372.5,-794.95],nw,[2365.4,-785.45],[2344.1,-760.75],sw,
    [2333.55,-749.35],[2330.75,-746.3],[2324.7,-739.75]
  ],
  26804475:[
    [2424.3,-770.35],[2424.35,-765.9],[2424.8,-746.65],[2414.65,-734.55],se,
    [2402,-728],[2397.9,-725.55],[2396.2,-724.55],[2393.5,-724.05],
    [2391.5,-723.6],[2387.1,-720.15],[2384.5,-721.05],[2381.3,-724.6],
    [2347.65,-754.2],sw
  ],
  276909783:[
    se,[2406,-736.55],[2403.6,-739.9],[2401.9,-743],[2399.5,-749.1],
    [2394.2,-756.45],[2391.6,-761.6],[2387,-771],[2382.1,-781.2],
    [2381.6,-781.75],[2373.65,-788.9],[2370.55,-791.1],nw
  ]
}
export const ngaohoAisle=id=>!!aisles[id]

export function ngaohoLanes(roads,i){
  for(const r of roads){
    const way=aisles[r[0]]
    if(!way||r[1]!==9)continue
    r[7]=way.flatMap(([x,z])=>[Math.round(20*(x-1200*i)),Math.round(20*(z+1200))])
    // The gap between two rows narrows to 4.03 m. Keep both door sills
    // and the projecting edge trim outside this last service lane.
    if(r[0]===276909783)r[2]=350
  }
}
