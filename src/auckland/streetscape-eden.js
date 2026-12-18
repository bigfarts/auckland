// Dominion Road, St Albans Avenue to the shops south of Mt Pleasant Rd.
// KartaView sequences 1344029 and 1339635. Street photographs 363639457,
// 363639459, 363639461, 363639463, 363639465, 359426849 and 359426857
// show the stone and picket frontages, shared entry, and old blue blades.
// These are dimensions and layout observations only, in survey metres.
export const edenRoad=id=>id===1112063988||id===1112250239
export const edenFronts=new Map([
  [4023817,{kind:'wall',rise:.731,start:2941.34,end:2953.82}],
  [4023814,{kind:'basalt',rise:1.01,start:2985.54,end:3004.12}],
  [4023813,{kind:'basalt',rise:1.068,start:3004.12,end:3023.29}],
  [4023798,{kind:'picket',rise:.964,start:3027.54,end:3044.74}]
])
export function edenAccess(edge){
  const {m,foot}=edge
  // Shared steep approaches below the Norfolk pine at 508–510.
  // KartaView 363639473, 363639475, 363639477, 363639483.
  if(m.id===4024200){
    edge.drive={ax:-189.21,az:3120.87,bx:-205.89,bz:3116.31,half:1.48,
      drive:true,joined:false,t:-3.39,observed:true}
    edge.paths.push({ax:-194.94,az:3131.58,bx:-208.69,bz:3127.79,half:1.48,
      drive:true,joined:false,t:8.41,observed:true})
    if(foot){foot.bx=-191.46;foot.bz=3120.26;foot.joined=true}
    return
  }
  const observed=edenFronts.get(m.id)
  if(!observed)return
  edge.observed=observed
  if(m.id!==4023813&&m.id!==4023798)return
  // Drive shared by the adjoining properties. Connect the front steps
  // behind the retaining wall rather than breaking the stone twice.
  const ax=-166.5,az=3029
  if(foot){
    foot.bx=ax;foot.bz=az;foot.joined=true
  }
  if(m.id===4023798)edge.drive={ax,az,bx:-182.24,bz:3024.5,
    half:1.645,drive:true,joined:false,t:-3.98,observed:true}
}

// Chainages are stored as NZTM southings relative to the local origin.
// They survive sheet boundaries and changes in the block level of detail.
// KartaView 363639443, 363639447, 363639453, 363639459, 363639463,
// 363639469, 363639475, 359426835, 359426841, 359426849, 359426857.
export const edenMedian=.781,edenPitch=3.192
export const edenMedians=[[2752.1,2802.6],[2818.3,2869.1],[2884.7,2901.33],
  [2914.6,2967.9],[2982.7,3049.47],[3064.4,3125.83],[3134.6,3147.4]]
export const medianSpacing=(lo,hi)=>(hi-lo)/Math.max(1,Math.round((hi-lo)/7.874))
// Blue stud and yellow triangle on the western edge of the flush
// median beside the shared driveway. KartaView 363639463, 359426853.
export const edenHydrant={x:-185.46,z:3024.6}
export const edenBreaks=[
  [[2846.8,2885.3],[2957.8,2981.9],[3127.43,3132.32]],
  [[2780,2816.3],[2853.24,2883.6],[2889.05,2915.17],[2947.4,2983.74],
    [3007.44,3063.18],[3127.43,3132.32],[3140,3155]]
]
export const edenPanels=[[2787.56,2858.2,2932.18,3000.9,3119.61],[2761.85,2824.3,
  2924.57,2996.74,3076.58,3144.34]]
export const edenLights=[[2856.5,-1],[2893.2,1],[2914.7,-1],[2950.6,1],[2979.32,-1],
  [3013.1,1],[3040.3,-1],[3072.8,1],[3103.44,-1],[3120.21,1],[3147.3,-1]]
export const oldBlade=(x,z)=>x> -199&&x< -159&&
  (z>2960&&z<2988||z>3047&&z<3063)

// The paired stone frontages below the Norfolk pine are interrupted
// by two steep drives. Their road-side face sits behind the footway.
export const clinicX=z=>-206.03-.276*(z-3132)
export const clinicWalls=[
  {start:3119.19,end:3126.94,lo:54.094,hi:54.781},
  {start:3130.56,end:3151.34,lo:54.082,hi:55.145}
]
export function clinicBanks(put){
  for(const {start,end,lo,hi} of clinicWalls){
    const count=Math.ceil((end-start)/1.643)
    let a
    for(let j=-1;j<=count+1;j++){
      const z=j<0?start-.434:j>count?end+.434:start+(end-start)*j/count
      const x=clinicX(z)
      const b={x,z,lo,hi,u:(z-start)*Math.hypot(.276,1),strength:j<0||j>count?0:1}
      if(a){
        const dx=x-a.x,dz=z-a.z,len=b.u-a.u
        put({a,b,len,dx,dz,nx:dz/len,nz:-dx/len,spec:'basalt',clinic:true})
      }
      a=b
    }
  }
}
