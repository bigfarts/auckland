import {stations,groundPoint,section,surface} from './station-index.js'
import {gallery,glazedLift} from './station-bridge-kit.js'
import {entranceSign,beacon,exitSign} from './station-entrance-details.js'
import {albertHall,kingslandHall} from './station-western.js'
import {sign} from './station-furniture.js'

const navy=0x1a2d43,steel=0x707980,silver=0xb2babc,charcoal=0x343b42
const cast=0xaaa8a0,cap=0xd8d6cc
const at=(b,s,u,v=0)=>b.covers(...groundPoint(s,u,v))

function overhead(b,title,x,y,z,yaw,w){
  b.at(x,y,z,yaw,()=>{
    entranceSign(b,title,0,2.563,0,0,w)
    for(const d of [-1,1]){
      const u=d*(w*.5-.067)
      b.box(u,1.303,0,.098,2.607,.103,steel,'metal')
      b.box(u,.091,0,.168,.214,.17,charcoal,'metal')
      if(!b.level)b.box(u,1.078,0,.102,.256,.109,0xe2b33c)
    }
  })
}

function grafton(b,s){
  if(at(b,s,43.526,.08)){
    glazedLift(b,43.526,.08,65.951,71.613,Math.PI*.5,{w:2.759,d:2.846,color:0x758687})
    // The upper refuge has a long diagonal cut to the road-facing
    // elevation. Give the south lights the same stagger as the eaves.
    const a=-2.491,c=6.394
    const roof=(u,v,d=0)=>[u,75.344-.039*v+d,v]
    const end=v=>50.198-.553*v
    const start=42.058
    b.face('pierFace',0xb9bdba,roof(start,a),roof(start,c),roof(end(c),c),roof(end(a),a))
    for(let [v,w] of [[a,a],[a,c],[c,c]]){
      const l=v===w?start:end(v),r=end(w)
      b.line(...roof(l,v),...roof(r,w),.247,.146,steel,'metal')
      b.line(...roof(l,v,-.093),...roof(r,w,-.093),.084,.172,silver,'metal')
    }
    b.line(...roof(start,a),...roof(start,c),.252,.128,steel,'metal')
    for(let v of [-2.173,1.976,5.977]){
      const l=42.312,r=end(v)-.242
      b.line(...roof(l,v,-.128),...roof(r,v,-.128),.247,.155,steel,'metal')
      if(b.level===0)b.line(...roof(l+.296,v,-.274),...roof(r-.296,v,-.274),.038,.111,0xfff4dd,'stationLight')
      for(let u of [l,r]){
        if(u<43&&v<1.5)continue
        const lower=71.611-.0709*v,top=roof(u,v)[1]
        b.box(u,(lower+top)*.5,v,.148,top-lower,.148,steel,'metal')
      }
    }
    if(b.level<2)for(let v=-1.7;v<c;v+=.912){
      b.line(...roof(start,v,.014),...roof(end(v),v,.014),.031,.039,silver,'metal')
    }
  }
  if(at(b,s,37.306,.119)){
    overhead(b,s.title,37.361,71.601,.103,Math.PI*.5,2.821)
    if(b.level!==2)b.at(37.419,74.176,.103,-Math.PI*.5,()=>{
      sign(b,'name','↑  Park Rd',0,0,0,.169,2.758,.318)
    })
  }
  for(let [u,v,y,o,w] of [
    [-46.338,.19,72.32,-1,2.744],[-83.04,.406,72.036,1,2.015],[81.143,1.21,71.102,-1,2.152]
  ])if(at(b,s,u,v))overhead(b,s.title,u,y,v,o*Math.PI*.5,w)

  // Deep yellow bands distinguish the refuge supports. Place each
  // foot in the centre of the island, clear of the boarding aisles.
  for(let [u,v,h] of [[-46.572,.186,71.996],[-84.983,.642,71.706],[38.631,.11,71.291],[82.108,1.189,70.789]]){
    if(!at(b,s,u,v))continue
    const p=section(s,u),y=surface(p,v)
    b.box(u,(y+h)*.5,v,.516,h-y,.663,cast,'pierFace',.712)
    b.box(u,y+.424,v,.534,.846,.682,0xe8ac1f,'paint')
    b.box(u,h-.182,v,.823,.364,u>70||u< -72?1.844:2.631,cast,'pierFace')
    if(!b.level)b.box(u,y+.064,v,.63,.127,.784,0x777773,'pierFace')
  }
  gallery(b,s,[82.208,.445,71.102],[90.755,.23,68.244],4.343,2.775,
    {bays:3,noGlass:true,frame:steel})
}

function mountAlbert(b,s){
  const h=albertHall
  // Carrington Road gallery runs between the tracks and turns into
  // the perpendicular glass-and-steel link over Ballast Lane.
  gallery(b,s,[-128.524,3.825,51],[-72.779,1.272,h],4.052,3.174,{bays:17,noGlass:true})
  gallery(b,s,[-68.346,-3.361,h],[-69.836,-16.686,51.619],3.627,2.845,
    {bays:5,noGlass:true,downlights:true,frame:charcoal,cap:navy,soffit:charcoal})
  for(const u of [-117.743,-103.981,-90.227,-76.451]){
    const t=(u+129.093)/56.207,v=3.849-2.571*t
    if(!at(b,s,u,v))continue
    const y=u<-81?b.ground(...groundPoint(s,u,v))-.786:surface(section(s,u),v)
    const top=50.658+t*.746
    b.box(u,(y+top)*.5,v,.582,Math.max(.143,top-y),.815,cast,'pierFace',.645)
    b.box(u,top-.198,v,.741,.429,3.943,cast,'pierFace')
    for(const d of [-1,1])b.line(u,top-1.368,v,u,top-.291,v+d*1.507,
      .267,.185,steel,'metal')
  }
  if(at(b,s,-68.67,.73)){
    glazedLift(b,-67.833,2.347,46.577,h,Math.PI*.5,{w:2.159,d:2.797,reverse:true,color:0x475966})
    // Upper hall: the high ridgeline and dark fin are prominent from
    // the town square. Keep the glazed passage open underneath.
    b.box(-68.023,56.987,-.92,10.674,.273,10.811,0x878b89,'metal')
    b.box(-68.023,56.836,-.92,10.286,.105,10.58,cap,'pierFace')
    b.box(-71.842,54.723,3.483,.276,5.826,1.318,charcoal,'metal')
    for(let d of [-1,1]){
      const x=d<0?-72.825:-64.071
      b.box(x,56.644,-.967,.197,.478,10.898,steel,'metal')
      b.box(x,56.389,-.843,.121,.049,9.152,0xffefd8,'stationLight')
      // The leading roof is a cantilever over the stairs. Take the
      // columns down to the actual landing, behind its first nosing.
      const at=d<0?-72.712:-66.061
      for(const v of d<0?[-2.378,3.222]:[-1.546,1.449]){
        b.box(at,54.198,v,.239,4.991,.246,steel,'metal')
        b.line(at,55.641,v,x,56.621,v-Math.sign(v)*1.339,.129,.147,silver,'metal')
        b.box(at,h+.066,v,.283,.142,.302,charcoal,'metal')
      }
    }
    b.box(-68.904,51.544,-5.429,5.121,.256,.469,charcoal,'metal')
    for(const u of [-71.197,-66.603]){
      b.box(u,54.328,-5.429,.268,5.082,.261,steel,'metal')
      b.box(u,52.656,-5.429,.413,2.461,.403,charcoal,'metal')
    }
    b.box(-68.094,54.646,-5.448,10.157,.345,.261,steel,'metal')
    b.box(-68.094,54.765,-5.449,9.302,.039,.296,silver,'metal')
    b.at(-65.833,h,.178,Math.PI*.5,()=>{
      b.box(0,2.646,.114,2.82,.387,.111,navy,'metal')
      sign(b,'name','↙  2             Mount Albert             1  ↘',0,0,2.647,.172,2.75,.347)
      for(const d of [-1,1])b.box(1.247*d,3.851,.117,.046,2.019,.055,charcoal,'metal')
    })
    exitSign(b,'Carrington Rd',-72.466,54.34,1.364,Math.PI*.5,1)
  }
  for(const d of [-1,1]){
    const u=-69.751+d*1.571
    if(at(b,s,u,-15.635)){
      const z=-15.635,low=b.ground(...groundPoint(s,u,z))-.734
      b.box(u,(51.409+low)*.5,z,.346,Math.max(.165,51.434-low),.392,steel,'metal')
      b.box(u,51.294,z,.662,.637,.719,charcoal,'metal')
      if(b.level<2)b.box(u,low+.748,z,.584,1.386,.568,cast,'pierFace')
    }
  }
  if(at(b,s,-70.765,-20.839)){
    // In the 2025 entrance photograph, the sign is recessed into the
    // covered connector at the first landing above the town square.
    b.at(-69.851,51.619,-16.779,Math.PI+.1114,()=>{
      b.box(0,2.723,0,4.12,.642,.217,navy,'metal')
      b.box(0,3.039,.016,4.14,.029,.233,0xf2bf31,'paint')
      sign(b,'entry','Mt Albert',0,0,2.722,.113,2.031,.46)
      b.at(0,2.554,-.122,Math.PI,()=>{
        sign(b,'name','↑  New North Rd',0,0,0,0,2.344,.29)
      })
      if(!b.level){
        // The light wells sit flush with the steel soffit. A small
        // centreline dome is suspended between the first pair.
        b.box(0,2.848,-.088,3.598,.051,.087,charcoal,'metal')
        b.pipe([.075,2.824,-.474],[.075,2.747,-.474],.093,0xbfbfb7,'paint',.078,12)
        b.pipe([.075,2.747,-.474],[.075,2.685,-.474],.067,0x10191f,'metal',.031,12)
      }
    })
    beacon(b,-68.037,50.291,-20.27,Math.PI+.176)
  }
  if(at(b,s,-124.413,3.64))overhead(b,s.title,-124.416,51.057,3.637,-Math.PI*.5,3.991)
}


// Folded amber cladding on the overbridge. The metal breaks at each
// crest and projects out from the main girder, clear of the wires.
function kingsland(b,s){
  const L=Math.hypot(8.067,13.987),h=kingslandHall
  if(at(b,s,17.68,7.24)){
    b.at(21.717,h,.257,Math.atan2(-13.987,-8.067),()=>{
      const peaks=[0,.117,.285,.391,.473,.632,.801,.908,1]
      const ys=[-.086,.625,-.197,.781,-.089,.568,-.163,.724,-.096]
      for(const side of [-1,1]){
        b.box(L*.5,-.379,1.365*side,L+.23,.323,.243,0x525755,'metal')
        const point=(i,k)=>[L*peaks[i],ys[i]-(1-k)*.241,side*(1.493+k*.617)]
        for(let i=1;i<peaks.length;i++){
          const tint=i%2?0xdca032:0xb87223
          const a=point(i-1,0),p=point(i-1,1),q=point(i,1),r=point(i,0)
          b.face('pierFace',tint,a,p,q,r,null,[.423,.948,1,.471])
          b.line(...p,...q,.146,.087,tint,'metal')
          b.line(...p,...a,.086,.08,0xefba45,'metal')
          if(!b.level){
            const m=[p[0],p[1]+.081,p[2]]
            b.line(...m,q[0],q[1]+.081,q[2],.027,.033,0xffcb5e,'metal')
          }
        }
      }
    })
  }
  // Three circular piers leave room for the validators and the
  // passage along the rear of the city-bound platform.
  for(let [u,v,y,top] of [[40.28,-1.328,47.846,51.374],[31.46,-1.26,47.791,51.927],
    [22.612,-1.489,47.704,52.29],[14.073,14.655,46.41,52.293]]){
    if(!at(b,s,u,v))continue
    b.pipe([u,y-.962,v],[u,top,v],.204,cast,'pierFace',.244,b.level?6:13)
    b.box(u,top+.103,v,.646,.26,1.596,steel,'metal')
    b.pipe([u,y+.059,v],[u,y+.306,v],.281,charcoal,'metal',.235,b.level?6:13)
  }
  if(at(b,s,35.23,-7.543)){
    overhead(b,s.title,34.773,50.677,-7.816,Math.PI,2.752)
  }
  if(at(b,s,17.822,-2.13)){
    beacon(b,17.091,47.607,-2.39,Math.PI)
  }
  if(at(b,s,57.155,-12.769)){
    overhead(b,s.title,57.174,50.316,-12.579,Math.PI*.708,2.657)
  }
  if(at(b,s,9.479,21.87)){
    beacon(b,9.24,46.08,21.778,0)
    overhead(b,s.title,11.037,46.141,21.771,-.375,2.839)
  }
  if(at(b,s,-96.137,15.114)){
    entranceSign(b,s.title,-94.977,44.205,13.05,-.584,2.771)
    beacon(b,-97.918,41.659,14.393,-.543)
  }
}

export function westernBridges(b){
  for(const [name,build] of [['Grafton',grafton],['Mt Albert',mountAlbert],['Kingsland',kingsland]]){
    const s=stations.get(name)[0]
    if(Math.hypot(s.x-b.cx,s.z-b.cz)>148+b.size*.711)continue
    b.at(s.x,0,s.z,s.yaw,()=>build(b,s))
  }
}
