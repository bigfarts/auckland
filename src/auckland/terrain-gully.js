// Wellesley Street East above the Grafton Gully Cycleway and SH16.
// u runs southeast from the northern cycleway abutment. v is positive
// towards the Domain. Survey heights NZVD2016, LINZ BA32_1000_3704.
const s=Math.sin(.58276),c=Math.cos(.58276)
const mix=(a,b,t)=>a+(b-a)*t
const clamp=t=>Math.max(0,Math.min(1,t))
const smooth=t=>(t=clamp(t))*t*(3-2*t)
export const gullyUV=(x,z)=>[(x-1708)*s+(z+180)*c,(x-1708)*c-(z+180)*s]
export const gullyXZ=(u,v)=>[1708+s*u+c*v,-180+c*u-s*v]
export const nearGully=(x,z)=>x>1676&&x<1796&&z> -217&&z< -36

// The deck goes from a two-sided crown to a continuous bank around
// the curve. The short return to SH16 is part of this same surface.
// Heights at each cross-section, in centimetres, west to east.
const lateral=[-36,-28,-20,-12,-4,0,8,14]
const grade=[
  [-27,3476,3495,3500,3519,3531,3535,3516,3502],
  [-20,3452,3473,3483,3491,3510,3512,3491,3479],
  [-15,3413,3432,3455,3478,3494,3499,3475,3462],
  [-10,3386,3415,3439,3462,3481,3484,3456,3441],
  [-5,3360,3388,3414,3440,3464,3470,3440,3422],
  [0,3330,3365,3395,3427,3447,3453,3426,3412],
  [5,3312,3343,3379,3415,3431,3438,3411,3397],
  [10,3291,3325,3358,3394,3412,3423,3394,3379],
  [15,3278,3311,3347,3379,3397,3404,3378,3364],
  [20,3262,3291,3321,3355,3377,3385,3362,3350],
  [25,3256,3283,3308,3334,3358,3362,3347,3338],
  [30,3250,3270,3302,3328,3343,3344,3337,3331],
  [35,3245,3278,3308,3325,3326,3326,3324,3320],
  [40,3231,3252,3274,3286,3308,3308,3311,3313],
  [45,3204,3228,3253,3278,3286,3290,3299,3306],
  [50,3182,3211,3237,3260,3269,3274,3293,3305],
  [55,3165,3192,3221,3242,3252,3262,3285,3301],
  [60,3133,3163,3190,3211,3233,3248,3266,3281],
  [65,3112,3140,3162,3190,3213,3226,3244,3259],
  [70,3085,3115,3137,3168,3190,3208,3224,3241],
  [75,3061,3082,3112,3137,3168,3182,3203,3220],
  [80,3030,3058,3084,3109,3143,3159,3179,3193],
  [85,3000,3033,3059,3085,3115,3130,3155,3174],
  [90,2960,2992,3024,3056,3091,3102,3131,3154],
  [95,2931,2964,2998,3036,3062,3073,3105,3123],
  [100,2908,2942,2971,3001,3031,3046,3073,3097],
  [105,2888,2910,2943,2969,2999,3015,3047,3068],
  [110,2876,2893,2915,2934,2966,2985,3020,3045],
  [115,2864,2860,2882,2900,2934,2954,2991,3015],
  [120,2821,2821,2837,2868,2901,2914,2946,2965],
  [125,2767,2779,2811,2830,2860,2870,2889,2914],
  [130,2701,2736,2776,2791,2825,2826,2845,2841],
  [135,2660,2700,2743,2763,2786,2765,2762,2742],
  [140,2611,2656,2701,2730,2742,2720,2705,2681],
  [143.35,2599,2643,2676,2709,2705,2663,2622,2601]
]
function row(u){
  if(u<-20)return 0
  return Math.min(grade.length-2,1+Math.floor((u+20)/5))
}
export function gullyLevel(u,v){
  const i=row(u),a=grade[i],b=grade[i+1]
  let j=1
  while(j<lateral.length-1&&v>lateral[j])j++
  const t=(v-lateral[j-1])/(lateral[j]-lateral[j-1])
  const y=mix(mix(a[j],a[j+1],t),mix(b[j],b[j+1],t),(u-a[0])/(b[0]-a[0]))
  // Small cambers where the motorway inlets sit obliquely on the tee.
  const north=smooth((-v-12)/11)
  const upper=.010*(u-29.37)+.0205*(v+26.39)+32.86
  const lower=.016*(u-43.31)+.0022*(v+25.48)+32.433
  if(north&&u>20&&u<55){
    const arm=u+.358*(v+25)
    return mix(y*.01,mix(upper,lower,smooth((arm-37.95)/5.16)),north*smooth((u-20)/8)*smooth((55-u)/3))
  }
  if(u>=98&&u<=119&&v< -27){
    const stem=28.802-(u-110.47)*.007+(v+36.28)*.013
    return mix(y*.01,stem,smooth((-v-27)/8.96))
  }
  if(u>135&&v< -20){
    // Cut diagonally across the Grafton leg where its crown is
    // rotated away from the portal of the main span.
    const exit=26.389+(v+31.397)*.0424-(u-142.102)*.054
    return mix(y*.01,exit,smooth((u-135)/6.8)*smooth((-v-20)/6.23))
  }
  return .01*y
}
export const gullyPoint=(u,v,h=0)=>{
  const [x,z]=gullyXZ(u,v)
  return [x,gullyLevel(u,v)+h,z]
}

// Outer edge of the wearing course, traced in the same frame as the
// survey. Breaks for the on/off ramps land exactly on motorway sections.
// West starts on the city side. East returns from Grafton Road.
export const westLip=[
  [-27,-9.78],[-22,-10.04],[-18,-11.24],[-13,-12.34],[-8,-12.78],
  [0,-12.87],[10,-12.68],[18.6,-12.59],[20,-12.74],[21.4,-13.12],
  [22.6,-13.84],[23.64,-15.08],[24.38,-16.44],[25.32,-18.81],[29.37,-26.39]
]
export const northFork=[
  [29.37,-26.39],[37.18,-23.36],[43.31,-25.48],[51.42,-22.74]
]
export const mainLip=[
  [51.42,-22.74],[49.26,-16.88],[48.31,-13.81],[48.02,-12.68],
  [47.95,-11.66],[48.18,-10.5],[48.67,-9.59],[49.52,-8.82],
  [50.6,-8.29],[51.84,-8.03],[53.1,-7.96],[55,-7.99],
  [60,-8.15],[65,-8.41],[70,-8.83],[75,-9.38],[80,-10.04],
  [85,-10.80],[90,-11.77],[95,-12.86],[99.66,-14.02],[100.55,-14.44],
  [101.04,-15.03],[101.42,-16.22],[102.9,-22.86],[104.38,-29.03],[106.39,-36.59]
]
export const rampLip=[
  [114.68,-35.96],[115.71,-33.58],[116.87,-31.38],[117.88,-30.02],
  [118.97,-28.93],[120.14,-28.36],[122.58,-27.78],[125.14,-27.39],
  [128.01,-28.04],[130.76,-28.67],[136.35,-29.99],[142.1,-31.4]
]
export const eastLip=[
  [-27,9.71],[-17,9.96],[-8,10.31],[0,10.62],[10,11.04],[20,11.42],
  [32,11.85],[45,12.18],[55,12.27],[60,12.23],[65,12.03],
  [70,11.68],[75,11.25],[80,10.62],[85,9.82],[90,8.91],
  [95,7.91],[100,6.74],[105,5.42],[110,4.03],[115,2.59],
  [120,.97],[125,-.55],[130,-1.91],[135,-2.68],[139,-2.96],[143.35,-3.03]
]
export const outline=[...westLip,...northFork.slice(1),...mainLip.slice(1),
  ...rampLip,[143.35,-26.48],...eastLip.slice().reverse()]
const edges=[]
for(let i=0;i<outline.length;i++){
  const a=outline[i],b=outline[(i+1)%outline.length]
  if(a[0]!==b[0])edges.push([a,b])
}
function lateralAt(a,b,u){
  return mix(a[1],b[1],(u-a[0])/(b[0]-a[0]))
}
// Split at every corner before subdivision. The two re-entrant curves
// produce more than one interval in some sections of the north fork.
export const bands=[]
const levels=[...new Set([...outline.map(a=>a[0]),...grade.map(a=>a[0]),1.17,17.71,46.81,121.83])].sort((a,b)=>a-b)
for(let i=1;i<levels.length;i++){
  const a=levels[i-1],b=levels[i],u=(a+b)*.5
  const active=edges.filter(([p,q])=>(p[0]<u)!==(q[0]<u)).sort((p,q)=>lateralAt(...p,u)-lateralAt(...q,u))
  for(let k=0;k<active.length;k+=2){
    const left=active[k],right=active[k+1]
    bands.push({a,b,l:lateralAt(...left,a),r:lateralAt(...right,a),p:lateralAt(...left,b),q:lateralAt(...right,b)})
  }
}
const bins=Array.from({length:172},()=>[])
for(const r of bands){
  for(let i=Math.floor(r.a+27);i<=Math.floor(r.b+27);i++)bins[i].push(r)
}
export function gullyBand(u,v,margin=0){
  if(u< -27-margin||u>143.35+margin)return
  const at=Math.max(-27,Math.min(143.35,u))
  for(const r of bins[Math.floor(at+27)]){
    if(at<r.a||at>r.b)continue
    const t=(at-r.a)/(r.b-r.a)
    const l=mix(r.l,r.p,t),h=mix(r.r,r.q,t)
    if(v>=l-margin&&v<=h+margin)return {l,h}
  }
}


const routes=new Set([
  118776326,154109434,1227066206,1227066207,1227066208,1227066209,626769588,
  626769589,626769590,626769591,118776325,1026639841,32776179,623897133,
  623897134,384612540,521213212,118776321,118778202
])
const ramps=new Set([623918617,623918621,623918626,623918631,
  88776951,635037677,118776353,384612543])
const route={name:'Wellesley Street East',k:4,id:1026639841,speed:50,lanes:2,flags:16515}
export const gullyWay=id=>routes.has(id)
export const gullyApproach=(x,z,id)=>routes.has(id)&&inGully(x,z)
export function inGully(x,z,margin=0){
  if(!nearGully(x,z))return false
  return !!gullyBand(...gullyUV(x,z),margin)
}

export const margins=[
  [[-18,-1.01,-.98],[-17.6,-1.25,-.68],[-11,-1.23,-.53],[-4,-1.19,-.35],
   [4,-1.11,-.088],[12,-.92,.15],[19.85,-.63,.45],[23.27,-.09,.47],[23.88,.121,.36],[24,.22,.24]],
  [[54.62,.76,.81],[54.79,.51,1.18],[55.2,.32,1.36],[61,.26,1.46],[66,-.072,1.12],
   [71,-.5,.716],[76,-1.08,.118],[81,-1.77,-.553],[86,-2.61,-1.389],
   [90.41,-3.49,-2.31],[90.63,-3.47,-2.47],[90.73,-3.12,-2.82]],
  [[105.91,-6.41,-6.38],[106.082,-6.92,-6.17],[106.48,-7.18,-6.03],
   [110,-8.24,-7.04],[115,-9.86,-8.61],[120,-11.63,-10.34],[125,-13.55,-12.23],
   [130,-15.625,-14.26],[135,-17.83,-16.44],[140,-20.14,-18.76],[143.35,-21.90,-20.38]]
]
// The two ramp islands are different. The north fork is a raised
// reddish concrete refuge. The small triangular give-way island to
// the south has a low mountable edge close to the wearing course.
// Traces from the same 15 cm aerial and spot heights as the carriageways.
export const northIsland=[
  [32.93,-11.46,-11.34],[33.14,-11.92,-10.87],[33.47,-12.71,-10.63],
  [33.9,-13.81,-10.57],[34.5,-15.34,-10.72],[35.4,-17.59,-11.25],
  [36.74,-20.98,-12.38],[37.72,-23.45,-13.34],[38.8,-23.84,-14.56],
  [39.7,-24.13,-15.96],[40.36,-24.37,-17.4],[41.85,-24.9,-21.69],
  [42.97,-25.29,-25.13]
]
export const southIsland=[
  [108.76,-15.84,-15.47],[109.16,-17.17,-15.47],[110.69,-22.4,-16.17],
  [111.44,-24.87,-16.47],[111.89,-25.84,-16.68],[112.21,-25.63,-16.82],
  [113.26,-24.36,-17.29],[114.25,-23.26,-17.71],[115.34,-22.37,-18.21],
  [116.86,-21.53,-18.86],[118.65,-20.93,-19.68],[119.99,-20.61,-20.24],
  [120.18,-20.46,-20.4]
]
export const islands=[...margins,northIsland,southIsland]
export const kerbRise=strip=>strip===southIsland?.048:.128
export function islandHeight(u,v){
  for(const strip of islands){
    if(u<strip[0][0]||u>strip.at(-1)[0])continue
    for(let j=1;j<strip.length;j++){
      const a=strip[j-1],b=strip[j]
      if(u>b[0])continue
      const t=(u-a[0])/(b[0]-a[0])
      if(v>=mix(a[1],b[1],t)&&v<=mix(a[2],b[2],t))return kerbRise(strip)
      break
    }
  }
  return 0
}

// Pole bases on the upper deck. The three cantilevers align with the
// measured clusters between 5.8 and 7.6 m above the road. Bearing is
// relative to the deck, facing back towards each incoming vehicle.
// [station, lateral, bearing, side, outreach, ramp phase]
export const gullyMasts=[
  [23.37,10.94,Math.PI+.036,1,3.23,0],
  [23.08,.17,Math.PI+.036,-1,0,0],
  [43.61,11.49,Math.PI+.029,1,0,0],
  [53.41,-7.41,-.011,1,3.39,0],
  [55.67,.83,-.011,-1,0,0],
  [21.16,-12.4,-.054,1,3.22,0],
  [34.72,-12.94,-1.209,-1,0,1],
  [39.82,-17.08,-1.239,1,0,1]
]

// The five ramp sections are openings, including the narrow gore at
// the south end. Distance to a swept edge works on both return curves.
export const rails=[westLip.slice(2),mainLip,rampLip.slice(0,6),eastLip.slice(2,-4)]
export const gullyYield=[111.84,-24.08]
export function gullyBarrier(u,v){
  if((u-gullyYield[0])**2+(v-gullyYield[1])**2<.327**2)return true
  if(u>20&&u<57)for(const [a,b,,,arm] of gullyMasts)
    if((u-a)**2+(v-b)**2<(arm?.417:.353)**2)return true
  for(const lip of rails)for(let i=1;i<lip.length;i++){
    const [a,l]=lip[i-1],[b,r]=lip[i]
    if(u<Math.min(a,b)-.59||u>Math.max(a,b)+.59)continue
    const dx=b-a,dy=r-l,t=clamp(((u-a)*dx+(v-l)*dy)/(dx*dx+dy*dy))
    if((u-a-t*dx)**2+(v-l-t*dy)**2<.546**2)return true
  }
  return false
}
export function gullyDeck(x,z,prior,preferred,margin){
  if(preferred&&!routes.has(preferred.id)&&!ramps.has(preferred.id)&&preferred.name!==route.name)return
  const [u,v]=gullyUV(x,z)
  const band=gullyBand(u,v,margin)
  if(!band)return
  const lift=preferred?0:islandHeight(u,v)
  const h=gullyLevel(u,v)+lift
  if(prior!=null&&Math.abs(prior-h)>1.14)return
  const radius=.5*(band.h-band.l)
  return {height:h-.052,route,off:v-band.l-radius,radius,dist:u+27,gully:true,u,v}
}

export const cycleFloor=(u,v)=>29.494-.017*v-.002*(u-10)
export function gullyGrade(x,z,h){
  if(!nearGully(x,z))return h
  const [u,v]=gullyUV(x,z)
  if(u< -29||u>145||v< -39||v>17)return h
  // Grafton Gully Cycleway passes right through the road embankment.
  // Leave the measured slopes beyond its daylight openings intact.
  if(u>-.8&&u<21&&v> -18&&v<16){
    const run=smooth((u+.8)/5)*smooth((21-u)/4.3)*smooth((v+18)/5)*smooth((16-v)/4.5)
    const lower=cycleFloor(u,v)+.062*Math.max(0,Math.abs(u-10)-2)
    if(run>0)h=mix(h,lower,run)
  }
  const end=smooth((u+29)/2.2)*smooth((145-u)/2.14)
  if(end<.0001)return h
  const at=Math.max(-27,Math.min(143.35,u)),band=gullyBand(at,v,2.1)
  if(!band)return h
  const d=Math.max(band.l-v,v-band.h,0)
  const top=gullyLevel(at,v)
  // The lower motorway, its banks and the public cycleway are distinct
  // surfaces. At the two landings tuck the raster below the top course.
  const below=top-h
  if(below>1.42)return h
  const tuck=.019+.188*smooth((at+27)/3.45)*smooth((143.35-at)/3.83)
  return mix(h,Math.min(h,top-tuck),end*smooth((2.1-d)/1.37))
}

// Beside the motorway on-ramp the ordinary motorway cut extends
// several metres into the adjacent street. Ease the exposed asphalt
// into the end of the deck without excavating the intact through lane.
export function gullyExit(x,z,h){
  const [u,v]=gullyUV(x,z)
  if(u<141||u>=150||v< -27.6||v> -19)return h
  const weight=smooth((u-141)/2.35)*smooth((150-u)/5.4)*smooth((v+27.6)/1.06)*smooth((-19-v)/2.14)
  const join=gullyLevel(143.35,v)-.037-.055*(u-143.35)
  return mix(h,join,weight)
}

// Traffic stations use the same crossfall as the mesh. The motorway
// geometry stops at the five matched sections in the outline. Segments
// outside those limits, including both lower through roads, are unchanged.
export function fitGullyRamps(fw){
  const arms=[
    [623918617,35,27,34],[623918631,36,28,35],[623918621,5,0,4],[623918626,5,0,4],
    [88776951,7,0,6],[635037677,11,0,10],[118776353,8,0,7],[384612543,11,4,10]
  ]
  for(const [id,n,a,b] of arms){
    const r=fw.routes.get(id)
    if(r?.count!==n)continue
    r.gullyFrom=a+1
    for(let j=a;j<=b;j++){
      // Use the surveyed highway data at each exact transfer, so the
      // unmodified piece of motorway shares its last three coordinates.
      if(j===a&&j>0||j===b&&(id===635037677||id===118776353))continue
      const key=r.first+j,p=fw.station(key)
      const sample=v=>gullyLevel(...gullyUV(p.x+p.nx*v,p.z+p.nz*v))
      const y=sample(0)-.052
      p.bank=(sample(1)-sample(-1))*.5
      p.lift+=y-p.y;p.y=y
      fw.shoulders.set(key,p)
    }
  }
}
