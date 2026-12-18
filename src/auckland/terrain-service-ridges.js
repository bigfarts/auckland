// Raised arterial and the parallel lower service road. The image
// distinguishes rail, retaining face and lane edge. Heights are the
// separate 2024 NZVD2016 returns at the top and toe of each wall.
// LINZ Auckland Part 1 point clouds BA31 1000 2746 and 2345, and the
// corresponding 7.5 cm urban orthos. The coordinate frame follows each
// upper street. Stations are [chainage, lateral, top, toe] in metres.
const glenfield={
  road:616980510,lane:323014070,raised:false,
  x:-2351.0218,z:-7364.985,tx:.697631642,tz:.716456623,
  steel:[-37,2.276,31,2.651],height:8,
  survey:[
    [-54,3.12,85.628,85.034],[-48,3.318,85.185,84.451],
    [-42,3.693,84.735,83.880],[-36,3.847,84.333,83.267],
    [-30,3.959,83.919,82.652],[-24,3.928,83.534,82.099],
    [-18,3.801,83.145,81.508],[-12,3.762,82.725,80.958],
    [-6,3.768,82.301,80.463],[0,3.763,81.864,79.998],
    [6,3.748,81.444,79.578],[12,3.645,81.074,79.208],
    [18,3.641,80.690,78.812],[24,3.659,80.321,78.483],
    [30,3.862,79.936,78.133],[36,4.071,79.610,77.897],
    [42,4.039,79.305,77.736],[48,4.123,79.021,77.673],
    [54,4.189,78.759,77.577],[60,4.21,78.497,77.525]
  ]
}
const sunset={
  road:7991471,lane:323014078,raised:true,
  x:-2533.4882,z:-10098.775,tx:.295098301,tz:.955466898,
  steel:[-54,-.214,-42,1.212,-36,1.498,23,.876],height:6,
  survey:[
    [-60,.057,101.787,101.711],[-57,.258,101.578,101.342],
    [-54,.588,101.556,100.875],[-48,1.582,101.163,99.887],
    [-42,2.453,100.784,99.217],[-36,2.88,100.386,98.523],
    [-30,2.960,99.990,97.695],[-24,2.890,99.552,96.845],
    [-18,2.820,99.112,96.486],[-12,2.755,98.641,96.200],
    [-6,2.695,98.221,95.843],[0,2.630,97.794,95.353],
    [6,2.567,97.334,94.756],[12,2.505,96.925,94.153],
    [18,2.440,96.489,93.743],[24,2.380,96.038,93.408],
    [30,2.317,95.611,93.189],[36,2.25,95.180,93.017],
    [42,2.187,94.768,93.086],[48,2.089,94.346,93.279],
    [54,1.986,93.839,93.695]
  ]
}

// Class-2 pavement returns and the exposed masonry toe. Columns give
// chainage, toe, lane elevation and wall rise. Preserve turf where the
// trees obscure the bank and interpolate through the short gap at 22 m.
// The road camber runs back from its low edge toward the houses.
const toe=[
  [-42.74,-1.976,21.21,0],[-38,-1.474,20.5,0],[-32,-.325,19.506,0],
  [-26,.294,18.424,0],[-20,.847,17.306,0],[-14,1.584,16.2,0],
  [-11,1.926,15.665,0],[-8,2.174,15.212,0],[-5,2.395,14.862,0],
  [-2,2.468,14.585,0],[1,2.409,14.349,0],[7,2.218,14.319,0],
  [13,1.973,14.432,0],[16,1.818,14.625,0],[19,1.643,14.765,0],
  [25,1.335,15.077,1.138],[31,.778,15.464,1.105],[37,.34,15.77,1.187],
  [43,-.245,16.077,1.168],[49,-.94,16.347,1.155],[55,-1.638,16.631,1.11],
  [61,-2.285,16.978,1.112],[67,-2.923,17.32,.955],[70,-3.109,17.517,.916],
  [73,-3.175,17.745,.83],[76,-3.18,18.055,.615],[77.562,-3.19,18.209,0]
]
const openedMedians=new WeakSet()

// Ngātaringa Road. The coarse seal closes most of the sloping median
// between the through road and the service entrance. The high kerb and
// barrier follow the 2024 LINZ urban ortho BA32 1000 3108. The toe
// under tree cover follows the ground returns on the same LiDAR tile.
const ngataringa={
  road:7634191,lane:115609872,
  x:3520.171275,z:-4272.325424,tx:-.94083062,tz:.33887718,
  steel:[-42.04,-2.38,-23,-2.348,5,-2.534,29,-2.79,51,-3.014,
    61,-3.246,70,-3.354,77.41,-3.373],height:7,
  // Work back along the high kerb. Allow for the map's 5 cm centreline
  // quantisation and retain clearance at the narrow end of the taper.
  median:[
    [78.36,-3.327],[78.286,-3.53],[78.085,-3.661],[77.792,-3.675],
    [60,-3.679],[40,-3.686],[20,-3.698],[-21,-3.568],[-42.716,-3.614],
    [-43.162,-3.552],[-43.543,-3.346],[-43.833,-3.008],[-43.962,-2.68],
    [-43.942,-2.275],[-43.804,-1.994],[-43.519,-1.786],[-43.16,-1.699],
    ...toe.map(([u,v])=>[u,v+.339]),[77.862,-2.94],[78.103,-3.063],[78.292,-3.168],[78.36,-3.327]
  ]
}

function openMedian(objects,s){
  // Both ends must still be the collapsed ring. If a later survey
  // supplies the real verge, keep its geometry instead of layering it.
  for(const rings of objects.c||[])for(let j=1;j<rings.length;j++){
    const p=rings[j]
    if(p.length!==42||p[0]!==54648||p[1]!==26877||p[20]!==56973||p[21]!==26001)continue
    rings[j]=s.median.flatMap(([u,v])=>{
      const [x,z]=point(s,u,v)
      return [Math.round((x-2400)*50),Math.round((z+4800)*50)]
    })
    openedMedians.add(objects.c)
    return true
  }
}

function narrowLane(tile,put){
  if(!openedMedians.has(tile.c))return
  let a
  for(const [u,v,y,rise] of toe){
    const [x,z]=point(ngataringa,u,v)
    const strength=Math.min(1,(u-toe[0][0])/5.18,(toe.at(-1)[0]-u)/4.23)
    const b={x,z,u,v,hi:y+rise-.029,lo:y-.029,strength,reach:.431}
    if(a){
      const dx=x-a.x,dz=z-a.z,len=Math.hypot(dx,dz)
      // A distance from a tapered edge has a component along the lane.
      // Subtract that part of its grade when projecting the crossfall.
      const camber=.015-(b.lo-a.lo)/(u-a.u)*(v-a.v)/len
      put({a,b,len,dx,dz,nx:-dz/len,nz:dx/len,spec:'concrete_block',guard:false,
        upperWalk:true,camber,fall:.05,lowSeal:true})
    }
    a=b
  }
}

function point(s,t,d){
  return [s.x+t*s.tx+d*s.tz,s.z+t*s.tz-d*s.tx]
}

// Supply the same alignment to poles, driveway openings and the
// ordinary steel guard-rail model. Never override an OSM barrier.
export function laneRail(i,j,objects){
  const s=i===-2&&j===-7?glenfield:i===-3&&j===-9?sunset:i===2&&j===-4?ngataringa:null
  if(!s||!objects.r?.some(r=>r[0]===s.road)||!objects.r.some(r=>r[0]===s.lane))return
  if(s.median&&!openMedian(objects,s))return
  const p=[]
  for(let k=0;k<s.steel.length;k+=2){
    const [x,z]=point(s,s.steel[k],s.steel[k+1])
    p.push(Math.round((x-1200*i)*10),Math.round((z-1200*j)*10))
  }
  // The source may acquire its own barrier on a later survey.
  for(const [type,,,line] of objects.l)if(type===8){
    for(let k=2;k<line.length;k+=2){
      const dx=line[k]-line[k-2],dz=line[k+1]-line[k-1],len=dx*dx+dz*dz
      if(!len)continue
      for(let q=0;q<p.length;q+=2){
        const x=p[q]-line[k-2],z=p[q+1]-line[k-1]
        const t=Math.min(1,Math.max(0,(x*dx+z*dz)/len))
        if((x-t*dx)**2+(z-t*dz)**2<64)return
      }
    }
  }
  objects.l.push([8,s.height,'steel',p])
}

export function serviceBanks(tile,put,margin){
  if(tile.i===2&&tile.j===-4)return narrowLane(tile,put)
  const s=tile.i===-2&&tile.j===-7?glenfield:tile.i===-3&&tile.j===-9?sunset:null
  if(!s||!tile.r?.some(r=>r[0]===s.road)||!tile.r.some(r=>r[0]===s.lane))return
  let a
  for(const [u,v,top,bottom] of s.survey){
    const [x,z]=point(s,u,v)
    // Both surfaces are outside the upper carriageway seal.
    // Subtract the pavement lift once, in the shared terrain datum.
    const strength=Math.min(1,(u-s.survey[0][0])/7.1,(s.survey.at(-1)[0]-u)/7.1)
    const b={x,z,u,hi:top-.132,lo:bottom-.132,strength,reach:margin(x,z)-.221}
    if(a){
      const dx=x-a.x,dz=z-a.z,len=Math.hypot(dx,dz)
      // Keep both endpoints continuous at the shortest road margin,
      // including where the road flares between control stations.
      const count=Math.ceil(len/.32)
      let over=0
      for(let k=1;k<count;k++){
        const t=k/count,room=margin(a.x+dx*t,a.z+dz*t)-.221
        over=Math.max(over,a.reach+(b.reach-a.reach)*t-room)
      }
      a.reach-=over
      b.reach-=over
      put({a,b,len,dx,dz,nx:-dz/len,nz:dx/len,spec:'concrete',guard:false,
        upperWalk:true,camber:s.raised?-.016:.012,fall:s.raised?0:.027})
    }
    a=b
  }
}

// On the north slope the walk sits between the steel rail and the
// retaining wall. Follow both back to the ends of the surveyed footpaths
// even where the upper road changes between one- and two-way centrelines.
const crest=[[-59.621,-.647],[-54,.187],[-48,1.043],[-42,1.804],
  [-36,2.136],[-30,2.203],[24,1.617],[44,1.402],[55.172,1.269]]
export function registerHighWalks(plans){
  for(const key of [616684521,816580703,sunset.road]){
    const plan=plans.get(key)||{rows:new Map()}
    plan.ridge=sunset
    plans.set(key,plan)
  }
}

export function highWalk(s,part,a,b){
  const chain=(x,z)=>(x-s.x)*s.tx+(z-s.z)*s.tz
  const lines=[]
  const at=(x,z)=>{
    let t=chain(x,z)
    if(t< -62||t>55.18)return [t,x,z]
    // Both sides of the carriageway split must meet at the same station.
    if(x===a.sx&&z===a.sz)t=chain(a.x,a.z)
    if(x===b.sx&&z===b.sz)t=chain(b.x,b.z)
    if(t< -57)t=crest[0][0]
    for(let k=1;k<crest.length;k++){
      const [r,e]=crest[k]
      if(t>r)continue
      const [l,d]=crest[k-1]
      return [t,...point(s,t,d+(e-d)*(t-l)/(r-l))]
    }
    return [t,x,z]
  }
  const width=u=>u< -53.99?.354:u< -42?.458:.598
  let adjusted=false
  for(const edge of part.lines){
    let [u,x,z]=at(edge.ax,edge.az)
    const [v,X,Z]=at(edge.bx,edge.bz)
    if(Math.max(u,v)< -62||Math.min(u,v)>55.18){lines.push(edge);continue}
    adjusted=true
    for(const [t,d] of crest)if(t>u+.01&&t<v-.01){
      const [bx,bz]=point(s,t,d)
      lines.push({ax:x,az:z,bx,bz,half:width(u),join:false})
      x=bx
      z=bz
      u=t
    }
    lines.push({ax:x,az:z,bx:X,bz:Z,half:edge.join?.845:width(u),join:edge.join})
  }
  return adjusted?{lines,cuts:part.cuts,ridge:true}:part
}

function pairAt(x,z){
  if(Math.abs(x-glenfield.x)<66&&Math.abs(z-glenfield.z)<66)return glenfield
  if(Math.abs(x-sunset.x)<43&&Math.abs(z-sunset.z)<71)return sunset
}

// A long road changes direction on several short OSM legs. Allow those
// legs to receive a driveway only if the original connection would
// cross a surveyed drop from the upper road onto this same service lane.
export function lowerLane(x,z,nx,nz,depth){
  const s=pairAt(x,z)
  if(!s)return
  const t=(x-s.x)*s.tx+(z-s.z)*s.tz,d=(x-s.x)*s.tz-(z-s.z)*s.tx
  const dt=nx*s.tx+nz*s.tz,dd=nx*s.tz-nz*s.tx
  if(dd<.93)return
  for(let i=1;i<s.survey.length;i++){
    const [a,b,top,toe]=s.survey[i-1],[c,e]=s.survey[i]
    const slope=(e-b)/(c-a),k=(b+(t-a)*slope-d)/(dd-dt*slope)
    if(k<.25||k>depth-1.4||t+dt*k<a||t+dt*k>c||top-toe<.6)continue
    return s.lane
  }
}

// The posts are narrow enough for a ground-plane error on a sloping
// shoulder to leave air under their feet. Use the actual supporting
// triangle for these rails, leaving ordinary lot boundary datums alone.
export function serviceRailAt(x,z,tx,tz,world){
  const s=Math.abs(x-ngataringa.x)<77&&Math.abs(z-ngataringa.z)<33?ngataringa:pairAt(x,z)
  if(s?.median&&!openedMedians.has(world?.at?.(x,z)?.c))return false
  if(!s||Math.abs(tx*s.tx+tz*s.tz)<.975)return false
  const t=(x-s.x)*s.tx+(z-s.z)*s.tz,d=(x-s.x)*s.tz-(z-s.z)*s.tx
  for(let i=2;i<s.steel.length;i+=2){
    const a=s.steel[i-2],b=s.steel[i-1],c=s.steel[i],e=s.steel[i+1]
    if(t>=a-.06&&t<=c+.06&&Math.abs(d-b-(e-b)*(t-a)/(c-a))<.08)return s
  }
  return false
}
