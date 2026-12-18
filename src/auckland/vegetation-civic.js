// Garden strips attached to the public building model. The hedges
// follow the walking terrain. The bulbs sit inside the brick planters
// and use their own level soil, above the sloped forecourt.
import {hash,jitterSeed} from './world.js'
import {silverdaleNear,silverdalePoint,level as terrace} from './terrain-silverdale.js'

// Panmure Library, building 3926643. Five distinct palm crowns merge
// with the roof in the coarse building mask. The last column is the
// surveyed NZVD2016 elevation of each crown. The two smaller trees
// flank the main entrance, in its separate diagonal coordinate frame.
const wing=(u,v)=>[9246.45+.96540564*u-.26075265*v,4863.3+.26075265*u+.96540564*v]
const door=(u,v)=>[9221.7+.50980239*u-.860291534*v,4850.8+.860291534*u+.50980239*v]
const panmure=[
  [...wing(-26.752,2.738),'palm',2.843,2.52,40.22],
  [...wing(-22.611,2.851),'palm',2.666,2.451,39.90],
  [...wing(-13.069,2.117),'palm',2.388,2.219,38.15],
  [...wing(-3.351,2.567),'palm',3.104,2.627,41.08],
  [...wing(15.61,1.935),'palm',2.392,2.441,36.32],
  [...door(-5.69,4.19),'ti',1.916,1.863,33.24],
  [...door(4.94,3.89),'broad',2.914,2.278,35.54]
]
// Waitākere Central Library. Two rows of small crowns in the pedestrian
// square are separated by the open route to the western doors. The
// taller row stands in the rain garden along the north wall, on the
// planted side of the measured path. Individual trees are estimated
// from the first returns where the canopy merges into one broad patch.
const lane=(u,v)=>[-10417-.9318434*u-.3628607*v,2278.45+.3628607*u-.9318434*v]
const waitakere=[
  [-10498.74,2288.709,'lime',3.93,3.345,21.07],
  [-10494.45,2289.163,'plane',3.611,3.147,20.27],
  [-10489.42,2289.621,'lime',4.391,3.577,21.2],
  [-10484.23,2290.133,'lime',3.446,3.123,19.91],
  [-10496.82,2299.04,'plane',3.542,3.176,18.27],
  [-10493.11,2300.86,'lime',3.533,3.173,18.13],
  [-10489.17,2302.05,'plane',3.654,3.229,18.62],
  [-10485.41,2303.87,'lime',3.021,2.63,17.62],
  [...lane(3.627,4.39),'plane',3.616,3.134,23.58],
  [...lane(9.09,5.21),'lime',3.394,2.868,21.489],
  [...lane(16.66,6.23),'plane',3.782,3.411,23.67],
  [...lane(21.964,7.056),'plane',4.163,3.661,23.77]
]

// Reeves Road. Three crowns on the planted side of the shared path
// were masked by survey return −173266181205 between two other stems.
// Crown peaks from LINZ surface minus bare-earth, all in NZVD2016.
const reeves=[
  [10848.568,6521.899,'broad',4.27,3.79,18.04],
  [10845.164,6527.457,'broad',4.10,3.71,17.68],
  [10833.557,6542.035,'broad',3.40,3.16,16.97]
]

export function* civicTrees(site,r){
  const b=site.block
  const west=Math.abs(b.cx+10460)<r+42&&Math.abs(b.cz-2290)<r+16
  const east=Math.abs(b.cx-10841)<r+10&&Math.abs(b.cz-6532)<r+12&&site.world.bridges?.pakuranga?.size
  if(!west&&!east&&(Math.abs(b.cx-9238)>r+25||Math.abs(b.cz-4859)>r+12))return
  for(const [x,z,form,rx,rz,top] of west?waitakere:east?reeves:panmure){
    if(x<b.cx-r||x>=b.cx+r||z<b.cz-r||z>=b.cz+r)continue
    const key=hash(x,z,83719),rand=jitterSeed(key)
    const y=b.ground(x,z)
    const p={x,z,y,h:top-y,key,form,rx,rz,dx:rand(-.284,.258),dz:rand(-.138,.432),
      raised:west||form==='broad',light:rand(8.68,10.331),reference:true}
    if(west&&x< -10481){
      p.pit=1.274
      p.yaw=.07415+(key&1?Math.PI:0)
    }
    site.reserve(p)
    yield p
  }
}

function panmureBeds(site){
  const b=site.block
  const clump=([x,z],form,h,r,hue)=>{
    if(!b.covers(x,z)||!site.clear(x,z,r*1.28))return
    const key=hash(x,z,21678)
    b.crowns.push({x:x-b.ox,z:z-b.oz,y:site.elevation(x,z),key,h,rx:r,rz:r*.937,
      form,dx:0,dz:0,light:6.118+key%7*.374,hue})
  }
  // Keep the sightline to the freestanding sign and the handrails on
  // both sides of the landing. The rest of the verge remains mown.
  const golden=[1.383,1.159,.849],bronze=[1.527,.624,.849]
  for(const [u,v,form,h,r,tone] of [
    [-4.351,4.918,'flax',.891,.713],[-4.138,3.893,'flax',.653,.553],
    [-5.022,2.994,'karamu',1.83,1.018],[-5.177,4.792,'sedge',.514,.444],
    [-6.077,3.291,'astelia',1.093,.913],[-7.329,4.124,'shrub',1.247,.794],
    [-7.926,5.068,'sedge',.863,.811,golden],[-8.787,5.356,'sedge',.795,.692,golden],
    [-9.732,5.267,'flax',1.113,.818,bronze],[-10.834,5.032,'karamu',1.412,.943],
    [-11.785,4.781,'sedge',.914,.729,golden],[-12.834,4.643,'sedge',.826,.687,golden],
    [4.336,3.949,'kawakawa',1.27,.727],[4.754,4.843,'flax',1.036,.824],
    [6.385,4.247,'flax',1.341,1.036],[6.748,5.531,'sedge',.894,.756],
    [7.771,4.537,'sedge',1.215,.847],[8.617,3.186,'sedge',.814,.625],
    [9.614,3.112,'flax',1.233,.876],[10.573,2.631,'sedge',.995,.682]
  ])clump(door(u,v),form,h,r,tone)
}

// The planted rain garden below the timber walk widens towards the
// plaza. Follow the sloping soil of the lane along its full length.
function rainGarden(site){
  const b=site.block
  const start=-3.11,end=23.87
  for(let j=0;j<7;j++)for(let i=0;i<37;i++){
    const key=hash(i,j,97411),rand=jitterSeed(key)
    const u=start+(i+.5+rand(-.29,.29))*(end-start)/37
    const v=3.092+j*.671+rand(-.117,.154)
    const edge=Math.min(u-start+.22,end-u,4.674+.148*u-v,v-2.65)
    if(edge<.312)continue
    const [x,z]=lane(u,v)
    if(!b.covers(x,z)||!site.vacant(x,z,.121))continue
    const r=Math.min(.74*edge,rand(.338,.523))
    const shade=rand(.877,1.046)
    const form=key%8<5?'sedge':key%3===1?'flax':'fescue'
    b.crowns.push({x:x-b.ox,z:z-b.oz,y:site.elevation(x,z),key,form,
      h:r*rand(1.034,1.39),rx:r,rz:.978*r,dx:0,dz:0,light:rand(7.4,9.1),
      hue:[1.587*shade,1.154*shade,.768*shade]})
  }
}

// Remuera Library, west and east wing. Start/end x,z followed by
// height and planted width. Raised beds provide soil elevation too.
const remuera=[
  [4440.295,2794.357,4432.472,2793.671,1.58,1.19],
  [4421.730,2791.940,4413.714,2791.237,1.48,1.21],
  [4440.215,2789.207,4433.831,2788.647,.41,1.27,82.226,true],
  [4422.072,2787.616,4416.140,2787.095,.41,1.27,82.281,true]
]
function row(site,[ax,az,bx,bz,h,width,soil,bulbs=false]){
  const b=site.block
  const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz)
  const yaw=Math.atan2(-dz,dx),raised=soil!==undefined
  const n=Math.ceil(length/(bulbs?.437:.851)),pitch=length/n
  for(let j=0;j<(bulbs?2:1);j++)for(let i=0;i<n;i++){
    const key=hash(i,j,hash(ax,az,36971))
    const r=jitterSeed(key)
    const t=(i+.5+(bulbs?(j-.5)*.36+r(-.083,.083):0))/n
    const q=bulbs?((j-.5)*.381+r(-.052,.052))*width:0
    const x=ax+dx*t+dz*q/length,z=az+dz*t-dx*q/length
    if(!b.covers(x,z))continue
    const radius=width*(bulbs?r(.232,.271):r(.438,.452))
    const end=raised&&!bulbs&&(i===0||i===n-1)
    b.crowns.push({x:x-b.ox,z:z-b.oz,y:raised?soil-.132:site.elevation(x,z),
      form:bulbs?(key%9?'iris':'lily'):'hedge',
      h:h*(bulbs?r(.98,1.176):raised?r(1.048,1.144):r(1.028,1.054)),
      rx:bulbs?radius:(end?.514:.639)*pitch,rz:radius,
      dx:0,dz:0,yaw:bulbs?r(0,6.283):yaw,light:bulbs?r(6.6,9.6):r(4.37,5.49),
      hue:bulbs?[.932,1.074,.814]:[.693,.771,.714],deck:raised,key})
  }
}

// Birkenhead Library. The planter follows the plan of the timber screen.
// Taller tufts correspond to first returns along the entry elevation.
function birkenhead(site){
  const b=site.block,c=-.663855,s=.7478613,soil=76.292
  const world=(u,v)=>[-1998+c*u-s*v,-4887.35+s*u+c*v]
  row(site,[...world(-18.93,.946),...world(-17.74,.946),.84,.84,soil])
  row(site,[...world(-3.86,1.39),...world(18.704,1.39),.84,1.21,soil])
  const yaw=Math.atan2(-s,c)
  for(const [u,v,form,h,rx,rz] of [
    [-2.964,1.348,'kawakawa',1.519,.778,.531],
    [-1.776,1.497,'kawakawa',1.281,.853,.447],
    [.319,1.44,'nikauYoung',2.912,1.289,1.061],
    [1.204,1.301,'kawakawa',1.379,.927,.485],
    [3.913,1.438,'flax',1.132,.784,.436],
    [6.662,1.492,'ti',3.672,.918,.749],
    [8.379,1.391,'kawakawa',1.221,.784,.493],
    [12.216,1.422,'ti',4.658,1.076,.761],
    [17.253,1.431,'flax',1.458,.829,.494],
    [17.977,1.304,'kawakawa',1.223,.584,.389]
  ]){
    const [x,z]=world(u,v)
    if(!b.covers(x,z))continue
    const key=hash(x,z,13549)
    b.crowns.push({x:x-b.ox,z:z-b.oz,y:soil-.132,deck:true,
      key,form,h,rx,rz,dx:0,dz:0,yaw:yaw+(key&1?Math.PI:0),
      light:6.37+key%7*.399,hue:[.842,.931,.858]})
  }
}

// Golden tussocks under the cafe sign, beside the lower stair and above
// the shop in a shallow trough at the north edge of the parking deck.
function silverdale(b){
  const tuft=(u,v,y,h,r,shade)=>{
    const [x,z]=silverdalePoint(u,v)
    if(!b.covers(x,z))return
    const key=hash(x,z,8307)
    b.crowns.push({form:key%4?'sedge':'fescue',x:x-b.ox,z:z-b.oz,
      y:y-.132,h,rx:r,rz:r*.968,dx:0,dz:0,light:8.89,
      hue:[2.794*shade,1.522*shade,.812],deck:true,key})
  }
  const rand=jitterSeed(19067)
  for(let i=0;i<13;i++){
    const u=2.827+.505*i+rand(-.114,.114)
    tuft(u,-3.49+rand(-.119,.083),21.582,rand(.426,.668),rand(.352,.47),rand(.893,1.114))
    tuft(u+rand(-.186,.192),-3.25+rand(-.108,.064),21.582,
      rand(.292,.487),rand(.239,.332),rand(.772,.914))
  }
  for(let i=0;i<3;i++)for(let j=0;j<4;j++)
    tuft(15.198+i*.602+rand(-.123,.118),-3+j*.565+rand(-.081,.087),
      21.819,rand(.481,.966),rand(.321,.47),rand(.716,1.065))
  for(let i=0;i<39;i++)tuft(-.294+i*.439,.421+rand(-.056,.057),terrace(0)+.2425,
    rand(.341,.538),rand(.193,.305),rand(.834,1.006))
}

// The visitor building on Puhi Huia Road has a narrow line of
// strap-leaved bulbs beside its bollards, then low straw-coloured
// grasses along the timber screen (LTD Architectural photographs).
function puhiHuia(site){
  const b=site.block
  for(const [from,to,v,n,bulb] of [[-4.65,-.04,-4.08,13,true],[.26,11.37,-3.981,32,false]]){
    for(let i=0;i<n;i++){
      const key=hash(i,n,7183),rand=jitterSeed(key)
      const u=from+(i+.5+rand(-.072,.072))*(to-from)/n,d=v+rand(-.031,.031)
      const x=1244.9349684+.8790669*u+.47669842*d,z=2047.442366-.47669842*u+.8790669*d
      if(!b.covers(x,z))continue
      const r=rand(.198,.248)
      b.crowns.push({x:x-b.ox,z:z-b.oz,y:site.elevation(x,z),key,
        form:bulb?(key%3?'iris':'lily'):key%7?'sedge':'fescue',
        h:bulb?rand(.257,.386):rand(.242,.365),rx:r,rz:bulb?r*1.02:r*.731,
        yaw:.496895096+(key&1?Math.PI:0),dx:0,dz:0,light:rand(6.861,9.232),
        hue:bulb?[1.194,1.219,.714]:[2.483,1.584,1.039]})
    }
  }
}

export function civicBeds(site){
  const b=site.block
  if(b.level===2)return
  if(Math.abs(b.cx-9220)<b.size*.5+15&&Math.abs(b.cz-4852)<b.size*.5+17)
    panmureBeds(site)
  if(Math.abs(b.cx+10429)<b.size*.5+18&&Math.abs(b.cz-2278)<b.size*.5+10)
    rainGarden(site)
  if(Math.abs(b.cx-4427)<b.size*.5+14&&Math.abs(b.cz-2791)<b.size*.5+5)
    for(const bed of remuera)row(site,bed)
  if(Math.abs(b.cx+1999)<b.size*.5+14&&Math.abs(b.cz+4888)<b.size*.5+16)
    birkenhead(site)
  if(silverdaleNear(b.cx,b.cz,b.size*.5))silverdale(b)
  if(Math.abs(b.cx-1246)<b.size*.5+8&&Math.abs(b.cz-2042)<b.size*.5+5)puhiHuia(site)
}
