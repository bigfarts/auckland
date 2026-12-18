import {span} from './ferry-walk.js'

// At the floating stages the surface model records the roof at a
// different tidal level from the wharf rings. The passenger floor stays
// attached to the existing walk, with weather protection above it.
function roof(kind,west,east,width,depth,options={}){
  const [x,z,y]=west,[u,v,h=y]=east
  return {...span([x,z],[u,v],width,y,h),kind,depth,...options}
}
const bridge=(a,b,w,q={})=>roof('bridge',a,b,w,2.438,q)
const stage=(name,a,b,w,q={})=>roof('stage',a,b,w,2.668,{name,...q})
const promenade=(name,a,b,w,d,q={})=>roof('wood',a,b,w,d,{name,...q})

export const outerShelters=new Map([
  [-972451080,[
    bridge([1533.012,-3804.1,2.714],[1539.583,-3812.3],2.187,{name:'Bayswater'}),
    bridge([1539.583,-3812.3,2.714],[1541.914,-3828.483],2.227),
    bridge([1541.914,-3828.483,2.714],[1542.391,-3831.521,2.517],2.227)
  ]],
  [-1188628772,[
    stage('Beach Haven',[-6252.398,-7531.61,1.5],[-6252.497,-7521.776],4.804,{bench:1})
  ]],
  [-1188628773,[bridge([-6250.024,-7532.586,1.518],[-6226.095,-7532.509,3.196],2.237)]],
  [-1188628774,[bridge([-6224.412,-7531.168,3.215],[-6215.667,-7518.768,5.139],2.651)]],
  [-1056179412,[
    bridge([-1335.053,-3771.953,1.519],[-1361.935,-3773.756,3.028],2.317,{name:'Birkenhead'}),
    bridge([-1362.79,-3774.86,3.024],[-1363.142,-3768.231],3.568)
  ]],
  [-319536064,[roof('birkenhead',[-1381.411,-3763.739,3.021],[-1343.493,-3761.11],10.201,4.442)]],
  [-883109339,[
    stage('Birkenhead',[-1379.898,-3765.196,3.021],[-1385.141,-3771.188],3.702),
    roof('kiosk',[-1385.144,-3771.145,3.021],[-1384.345,-3782.908],3.693,2.963)
  ]],
  [-1042804689,[
    bridge([3873.47,-25711.27,.912],[3857.119,-25687.98],2.421,{name:'Gulf Harbour'}),
    bridge([3857.119,-25687.98,.915],[3849.403,-25676.954,2.369],2.386),
    bridge([3858.611,-25689.684,.916],[3851.119,-25694.885],2.333)
  ]],
  [-889483194,[
    stage('Half Moon Bay',[12915.051,2828.343,1.5],[12898.367,2843.634],4.749)
  ]],
  [-892145184,[
    bridge([12915.942,2835.101,1.516],[12932.278,2852.024,3.706],2.829),
    promenade('Half Moon Bay',[12996.127,2919.631,3.692],[12932.567,2852.067],4.237,3.527)
  ]],
  [3673536,[
    stage('Hobsonville Point',[-6792.519,-7789.431,1.5],[-6778.814,-7776.058],4.296),
    bridge([-6795.181,-7781.182,1.517],[-6805.391,-7761.261,3.071],2.374)
  ]],
  [-1002167124,[
    promenade('Hobsonville Point',[-6837.096,-7701.158,3.058],[-6806.25,-7761.45],4.251,3.224,{east:true})
  ]]
])

// Closed steel members and soffits occlude the voxels above head height.
// Never bake the LIDAR bridge shadow as a solid slab down to the sea.
export function roofShadow(m){
  const {l,w,point:p}=m
  const q=[p(0,-w),p(l,-w),p(l,w),p(0,w)]
  return {path:q.flatMap(([x,,z])=>[x,z]),bottom:Math.min(m.y,m.h)+m.depth-.271,top:Math.max(m.y,m.h)+m.depth+.174}
}
