// Local NZTM x, z, NZVD2016 walking height and number of risers in
// the following flight. 2024 ground and unclassified laser returns
// identify the platforms, including the timber landings under foliage.
// OSM way 23616403 supplies the total of 100 steps. The division into
// flights and the levels over short gaps in the survey are estimated.
const cheltenham=[
  [5603.483,-3325.745,18.527],
  [5603.368,-3326.427,18.527,17],
  [5602.657,-3331.014,15.763],
  [5602.419,-3332.195,15.763,17],
  [5601.694,-3336.857,12.924],
  [5601.72,-3338.881,12.924,15],
  [5601.747,-3343.015,10.437],
  [5601.72,-3344.144,10.437,15],
  [5601.791,-3348.184,7.948],
  [5601.786,-3349.151,7.948],
  [5599.397,-3349.062,7.948,7],
  [5597.684,-3348.174,6.836],
  [5596.392,-3347.533,6.836,5],
  [5595.241,-3346.775,6.003],
  [5594.784,-3346.443,6.003,14],
  [5591.457,-3344.354,3.741],
  [5590.565,-3343.654,3.741,10],
  [5588.196,-3342.216,2.104],
  [5585.967,-3341.817,2.104]
]

// Follow the cantilevered walkway and the two curves at the searchlight
// rather than the interpolated bare-earth surface under them. The
// southern connection beyond the slip is absent from this model.
const eastTrack=[
  [5714.822,-3279.54,4.104],
  [5715.852,-3276.184,4.172],
  [5718.864,-3269.322,4.238],
  [5720.382,-3263.537,4.189],
  [5721.01,-3260.599,4.054],
  [5722.715,-3255.893,3.211],
  [5723.405,-3252.094,2.723],
  [5722.292,-3249.42,2.627],
  [5719.656,-3247.946,2.577],
  [5716.116,-3246.302,2.538],
  [5714.51,-3242.876,2.462],
  [5714.894,-3238.155,2.466],
  [5716.273,-3235.8,2.549],
  [5720.252,-3232.823,3.081],
  [5722.534,-3230.833,3.463],
  [5724.497,-3228.404,3.527],
  [5723.957,-3225.192,3.535],
  [5722.746,-3222.876,3.455],
  [5723.835,-3219.052,3.291],
  [5725.178,-3215.284,3.119],
  [5726.64,-3211.561,2.976],
  [5728.967,-3208.29,2.871],
  [5730.951,-3205.084,2.894],
  [5731.914,-3200.443,2.997],
  [5733.564,-3196.091,3.175],
  [5736.136,-3192.989,3.511],
  [5738.748,-3189.259,3.811],
  [5741.35,-3185.054,4.186],
  [5743.226,-3181.555,4.469],
  [5745.689,-3177.161,4.691],
  [5748.445,-3169.661,5.232],
  [5750.126,-3163.053,5.617],
  [5751.173,-3157.145,5.671],
  [5751.88,-3153.208,5.544],
  [5752.8,-3149.336,4.722],
  [5752.99,-3145.44,3.631],
  [5752.42,-3142.457,3.36],
  [5751.308,-3137.489,3.348],
  [5750.725,-3130.503,3.312],
  [5750.84,-3125.497,3.171],
  [5751.461,-3120.476,2.946],
  [5752.164,-3117.452,2.672],
  [5752.098,-3113.465,2.468],
  [5751.465,-3109.502,2.308],
  [5750.497,-3104.563,2.244],
  [5750.019,-3099.585,2.216],
  [5750.185,-3094.557,2.27]
]

const bound=x=>Math.min(1,Math.max(x,0))

function trace(rows,id,wood,half){
  const path=rows.map(([x,z,y,n=0])=>({x,z,y,n}))
  const spans=[]
  let s=0
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i]
    const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)
    spans.push({a,b,d,tx:dx/d,tz:dz/d,half,s,id,wood,n:a.n,first:i===1,last:i===path.length-1})
    s+=d
  }
  for(let j=0;j<path.length;j++){
    const a=spans[Math.max(0,j-1)],b=spans[Math.min(j,spans.length-1)]
    const k=1+a.tx*b.tx+a.tz*b.tz
    const p=path[j]
    p.nx=(a.tz+b.tz)/k
    p.nz=-(a.tx+b.tx)/k
  }
  for(const e of spans){
    e.total=s
    e.left=e.a.nx*e.tx+e.a.nz*e.tz
    e.right=e.b.nx*e.tx+e.b.nz*e.tz
  }
  return spans
}
export const beachStairs=trace(cheltenham,23616403,true,.822)
export const headPath=trace(eastTrack,958324132,false,.808)
// The 2018 line continues up a sheer wall. Only the lower approach
// and the terrace are distinguishable in the later survey. Leave the
// cliff above them bare up to the existing high trail.
export const headSpur=trace([
  [5745.453,-3140.091,6.347],
  [5745.991,-3139.098,6.347,8],
  [5747.049,-3137.117,5.015],
  [5747.381,-3136.434,5.015,10],
  [5748.675,-3133.991,3.31992],
  [5749.349708,-3132.144006,3.31992],
  [5750.046286,-3132.085874,3.31992]
],654182617,true,.754)
const coastal=[...headPath,...headSpur]
export const hasHeadDeck=id=>id===beachStairs[0].id||id===headPath[0].id||id===headSpur[0].id
export function headSite(x,z,pad=0){
  return x>5582-pad&&x<5607+pad&&z> -3353-pad&&z< -3322+pad||
    x>5710-pad&&x<5757+pad&&z> -3284-pad&&z< -3090+pad
}

// The two local trails turn sharply in places. Share the exact mitre
// plane and diagonal with each pair of deck triangles. Where two
// corners meet outside the deck, use the closer segment for grading.
export function headAt(x,z,pad=0){
  if(!headSite(x,z,pad))return
  const spans=x<5650?beachStairs:coastal
  let pick,closest=Infinity
  for(const e of spans){
    const {a,b,tx,tz,d,half,left,right}=e
    const dx=x-a.x,dz=z-a.z
    const side=dx*tz-dz*tx
    const outside=Math.abs(side)-half
    if(outside>pad)continue
    const u=tx*dx+tz*dz-side*left
    const len=d+side*(right-left)
    if(u< -pad||u>len+pad||len<.001)continue
    const along=Math.max(0,-u,u-len)
    const score=along*along+Math.max(0,outside)**2
    if(score>=closest)continue
    const t=bound(u/len),station=t*d+e.s
    const r=(side/half+1)*.5
    const slope=(right-left)*half
    const frac=u<r*(d+slope)?u/(d+slope):1-(len-u)/(d-slope)
    const step=e.n?Math.min(e.n,1+Math.floor(t*e.n+1.e-8))/e.n:bound(frac)
    const h=a.y+(b.y-a.y)*step
    const end=e.id===headSpur[0].id?station:Math.min(station,e.total-station)
    pick={e,h,t,station,side,end,outside,along,
      approach:e.first?-u:e.last?u-len:-1}
    closest=score
    if(!score)break
  }
  return pick
}

export function headGrade(x,z,raw){
  const q=headAt(x,z,2.241)
  if(!q)return raw
  const {e,side,t,outside,along,end,approach}=q
  const y=e.a.y+(e.b.y-e.a.y)*t
  const clearance=e.wood?.621:.461
  const drop=clearance*bound((end-.18)*.677)
  const support=y-.156-drop
  const dist=Math.hypot(Math.max(0,outside),along)
  const blend=bound(1-(dist-1.161)*.93)
  // Keep the rock face and water under the outer half of the slab.
  // Anchor the inner edge to the headland where the original DEM
  // blended the overhanging surface into the seabed.
  const bank=e.wood?0:bound((-.39-side)*1.33)
  const join=bound((1.04-end)*1.425)*bound(1.68-approach)
  const lift=Math.max(bank,join)
  return raw+blend*(support-raw)*(raw>support?1:lift)
}
