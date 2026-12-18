import {wharfPots,wharfPotRow,wharfSites} from './architecture-wharf-plans.js'
import {plazaTrees} from './streetscape-plaza-layout.js'
import {plazaBeds,plazaSoil} from './quay-plaza.js'
import {shoreDistance} from './vegetation-ponds.js'
import {hash,jitterSeed,pathBounds} from './world.js'

// The elevation survey includes gantries, straddle carriers, lights,
// stacks of containers and construction cranes at their full height.
// Bound the freight yards by the quay and rail-side vegetation visible
// in the LINZ BA32 2024–25 overviews. Do not classify a public pier or
// a marine hardstand as empty by default. Many have real tree planters.
export function freightYard(x,z){
  if(z< -1856||z> -1008||x<1943||x>3459)return false
  if(x<2381)return z< -1339
  if(x<2908)return z<Math.min(-1008,-1151+.292*(x-2381))
  return z< -1095||x<3146&&z< -1010
}

// Temporary tower cranes and the mast at Silo Park. The cutoffs retain
// the low roadside planting along either side of these works.
export function nonTreeReturn(x,z,h){
  // Keep both mouths of the Quay Street freight tunnel clear, while
  // preserving the neighbouring trees above its buried approaches.
  if(z> -1008)return x>3020&&x<3135&&((x-3024.75)**2+(z+959.65)**2<4.3**2||
    (x-3130.1)**2+(z+920.15)**2<4.3**2)
  if(z< -2218)return false
  if(x>=1943)return freightYard(x,z)
  if(x<389||x>932||h<9.7)return false
  if(x>634&&x<674&&z> -1540&&z< -1497)return h>24
  if(x<446&&z> -1442&&z< -1409)return h>16
  return x>593&&x<630&&z> -1896&&z< -1852
}

// The ferry plaza projects over the water. Its paired rows of tree
// pits sit on the slab, well above the seabed encoded by the DEM.
const deckDatum=plazaSoil-.065
export function deckTree(t){
  if(t.x<1453||t.x>1491||t.z< -1524||t.z> -1508)return t
  return {...t,y:deckDatum,deck:true,tideGarden:true,grove:false,raised:true,
    form:t.h>4.82?'coast':'verge',hue:[1.048,.891,.832]}
}

// Two planters below the separate crown threshold on the western and
// southern sides of Te Wānanga. The soil top is at 3.31 m NZVD2016.
const ferryBeds=[[1437.72,-1518.49,5.28,3.402],[1470.57,-1506.88,3.78,2.191]]
export function* wharfCanopy(site,r){
  const b=site.block
  if(Math.abs(b.cx-1454)>r+18||Math.abs(b.cz+1512)>r+8)return
  for(const [x,z,h,rx] of ferryBeds){
    if(x<b.cx-r||x>=b.cx+r||z<b.cz-r||z>=b.cz+r)continue
    const t={x,z,h,y:deckDatum,rx,rz:rx*.871,light:7.84,key:hash(x,z,9914),
      dx:.153,dz:-.142,form:h>5?'coast':'verge',grove:false,tideGarden:true,
      deck:true,raised:true,beside:true,reference:true,hue:[1.085,.881,.877]}
    site.reserve(t)
    yield t
  }
}

// The mobile steel tree boxes at Silo Park postdate the peak survey.
// Use the same centres and filled soil level as the street scene. Keep
// the root flare (55 mm above trunk datum) inside each 1.29 m planter.
export function* plazaCanopy(site,r){
  const b=site.block
  if(Math.abs(b.cx-614)>r+49||Math.abs(b.cz+1899)>r+93)return
  for(const [x,z] of plazaTrees){
    if(x<b.cx-r||x>=b.cx+r||z<b.cz-r||z>=b.cz+r)continue
    const key=hash(x,z,509),random=jitterSeed(key)
    const h=random(3.109,4.024),rx=h*random(.271,.354)
    yield {x,z,y:site.elevation(x,z)+.914,h,key,rx,rz:rx*random(.831,1.082),
      dx:random(-.091,.091),dz:random(-.083,.083),form:'verge',deck:true,beside:true,
      light:random(7.4,11.2),hue:[1.107,1.019,1.237]}
  }
}

export function planterShoots(b,t){
  if(!t.deck||t.tideGarden||t.grate||t.form==='verge'||t.key%4===1||b.level)return
  const rnd=jitterSeed(t.key+17)
  const h=rnd(.179,.328)
  b.crowns.push({x:t.x+rnd(-.154,.154),z:t.z+rnd(-.154,.154),y:t.y,h,
    rx:.164,rz:.131,dx:0,dz:0,light:5.76,key:t.key+1,deck:true,form:'karamu'})
}

// Jellicoe Street. Use the same frame as the reconstructed Auckland Fish
// Market frontage. Exclude its roofed dining court from garden infill.
const cos=Math.cos(.3155),sin=Math.sin(.3155)
const point=(u,v)=>[578.7+cos*u-sin*v,-1753.4+sin*u+cos*v]
export function marketCourt(x,z){
  if(x<593||x>648||z< -1715||z> -1673)return false
  const u=(x-578.7)*cos+(z+1753.4)*sin
  const v=(z+1753.4)*cos-(x-578.7)*sin
  return u>=38.1&&u<=77.9&&v>=33.1&&v<=52.9
}

// The third palm appears in the canopy peaks at a slight offset.
// Preserve its measured 4.8 m height and register it with the other
// three standards shown on the Wynyard Quarter Fish Market frontage.
const frontage=[[40,4.68,1.764],[49.7,5.114,1.847],[61,4.8,1.811],[70,5.087,1.704]]
export function* marketCanopy(site,r){
  const b=site.block
  if(Math.abs(b.cx-632)>r+19||Math.abs(b.cz+1738)>r+8)return
  for(const [u,h,span] of frontage){
    const [x,z]=point(u,-2.14)
    if(x<b.cx-r||x>=b.cx+r||z<b.cz-r||z>=b.cz+r)continue
    const key=hash(x,z,568949)
    const tree={x,z,y:b.ground(x,z),key,h,rx:span,rz:span,dx:0,dz:0,form:'nikau',
      kind:4,light:7.67+key%4,market:true,reference:true,beside:true,grove:false}
    site.reserve(tree)
    yield tree
  }
}

export function palmGrate(site,x,z){
  const b=site.block
  if(b.level===2)return
  const corner=(u,v,h)=>{
    const a=x+cos*u-sin*v,c=z+sin*u+cos*v
    return [a,site.elevation(a,c)+.132+h,c]
  }
  const strip=(u,v,w,d,h,col,id='paint')=>{
    b.face(id,col,corner(u,v,h),corner(u,v+d,h),corner(u+w,v+d,h),corner(u+w,v,h))
  }
  strip(-.389,-.389,.778,.778,.012,0x6b5644,'bark')
  strip(-.362,-.362,.724,.724,.018,0x26231f)
  for(const sign of [-1,1]){
    const v=sign>0?.345:-.389
    strip(v,-.389,.044,.778,.026,0x595a52)
    strip(-.345,v,.69,.044,.026,0x595a52)
    const u=sign>0?.147:-.348
    for(let i=0;i<16;i++){
      const q=-.346+i*.043
      if(Math.abs(q+.014)<.152)strip(u,q,.201,.024,.022,0x474a45)
      else if(sign===1)strip(-.348,q,.696,.024,.022,0x474a45)
    }
  }
}

// Potted ribbon leaves and upright young trees on the public terraces.
// Use the same coordinates and filled soil level as the wharf furniture.
// Buried leaf bases and stem collars differ by species, so register the
// plant's own foot with the soil surface rather than the pavement.
export function wharfPlants(b){
  if(b.level>=2||Math.abs(b.cx-695)>b.size*.5+98||Math.abs(b.cz+1762)>b.size*.5+43)return
  for(const [id,offsets] of Object.entries(wharfPots)){
    const [a,c,theta]=wharfSites[id],u=Math.cos(theta),v=Math.sin(theta)
    const row=wharfPotRow(+id),pavilion=+id===3955090
    for(let i=0;i<offsets.length;i++){
      const x=a+offsets[i]*u-row*v,z=c+offsets[i]*v+row*u
      if(!b.covers(x,z))continue
      const key=hash(x,z,295),rnd=jitterSeed(key)
      const soil=b.ground(x,z)+.731
      const form=pavilion?'karamu':i%3===1?'dragon':i%3===2?'sedge':'pukio'
      const h=pavilion?rnd(1.17,1.55):form==='dragon'?rnd(1.583,1.894):rnd(.674,.921)
      const r=pavilion?.367:form==='dragon'?.582:rnd(.327,.476)
      const hue=pavilion?[.923,.916,1.081]:form==='sedge'?[1.256,1.264,.893]:[.947,1.183,.861]
      const y=soil-(pavilion||form==='dragon'?.055:.132-.041*h)
      b.crowns.push({key,form,x:x-b.ox,y,z:z-b.oz,h,rx:r,rz:r*.937,dx:0,dz:0,light:10.27,hue,deck:true})
      for(let j=0;j<(pavilion?6:3);j++){
        const angle=j*2.39996+key*.00421,d=rnd(.132,.193)
        const h=rnd(.173,.31)
        b.crowns.push({form:'fescue',key:key+j+1,x:x-b.ox+d*Math.cos(angle),z:z-b.oz+d*Math.sin(angle),
          y:soil-.132+.041*h,h,rx:.137,rz:.113,dx:0,dz:0,light:7.89,hue,deck:true})
      }
    }
  }
}
// Jellicoe Street continues around the corner of ASB North Wharf.
// Match the broad crowns in the surface survey, offsetting the trunks
// onto the narrow paved strip between the footway and the kerb. Values
// are local coordinates in the frontage frame and height over soil.
export const asbTrees=[
  [6.71,-4.18,8.4],[21,-4.20,6],[32,-4.26,9],[37,-4.31,9],
  [44,-4.37,10],[55,-4.44,6],[66.6,-4.62,10],[76,-4.67,10],
  [81,-4.71,7],[94,-4.83,7],[108,-4.96,5]
]
export function* asbCanopy(site,r){
  const b=site.block
  if(Math.abs(b.cx-715)>r+55||Math.abs(b.cz+1710)>r+21)return
  const [a,c,theta]=wharfSites[3954672],cos=Math.cos(theta),sin=Math.sin(theta)
  for(const [u,v,h] of asbTrees){
    const x=a+u*cos-v*sin,z=c+u*sin+v*cos
    if(x<b.cx-r||x>=b.cx+r||z<b.cz-r||z>=b.cz+r)continue
    const key=u===6.71?1839231754:hash(x,z,856),rnd=jitterSeed(key)
    const rx=h*rnd(.374,.428),rz=Math.min(3.561,rx*rnd(.837,1.063))
    const lean=rnd(.307,.638)
    const tree={x,z,y:b.ground(x,z)+.047,h,key,rx,rz,
      dx:lean*sin+rnd(-.182,.182),dz:-lean*cos,form:h<7?'verge':key%3?'lime':'plane',
      light:rnd(7.67,9.39),hue:[.86,.96,1.193],reference:true,beside:true,deck:true,
      raised:true,grate:true,grove:false}
    site.reserve(tree)
    yield tree
  }
}
// Coastal hebe and low tussocks extend through the surveyed planters.
// A smaller rosette at the perimeter keeps the lip and benches clear.
const beds=plazaBeds.map(p=>[...p,p[0],p[1]])
export function quayBeds(b){
  if(Math.abs(b.cx-1464)>b.size*.5+35||Math.abs(b.cz+1514)>b.size*.5+13)return
  for(let i=0;i<beds.length;i++){
    const p=beds[i],bounds=pathBounds(p)
    if(bounds.a>=b.ox+b.size||bounds.b>=b.oz+b.size||bounds.c<=b.ox||bounds.d<=b.oz)continue
    const rnd=jitterSeed(33813+i)
    for(let u=bounds.a;u<bounds.c;u+=.443)for(let v=bounds.b;v<bounds.d;v+=.456){
      const x=u+rnd(-.157,.154),z=v+rnd(-.149,.143)
      if(!b.covers(x,z))continue
      const edge=shoreDistance(p,x,z)
      if(edge<.146)continue
      const key=hash(x,z,9935),seed=jitterSeed(key)
      const phase=Math.sin((x+z)*1.437+.64*i)+Math.cos(x*1.132-z*.619)
      const corner=edge<.316
      const herb=phase+seed(-.341,.341)+(i===1?.56:0)
      const form=corner||herb>1.114?'fescue':herb< -1.241?'astelia':'hebe'
      const h=(form==='hebe'?seed(.526,.854)-.074*phase:form==='astelia'?seed(.386,.652):seed(.372,.634))
        *Math.min(1,.496+edge*.824)
      const rx=Math.min(edge*.819,seed(.331,.479))
      const tint=seed(.781,1.19)
      const hue=form==='hebe'?[seed(.71,1.073),.844*tint,seed(.681,.927)]:
        form==='astelia'?[.756,.862*tint,.783]:[.512,.631*tint,.628]
      b.crowns.push({form,deck:true,quayBed:true,bank:true,key,h,rx,rz:rx*.938,x:x-b.ox,z:z-b.oz,
        dx:seed(-.033,.038),dz:seed(-.037,.032),y:plazaSoil-.132+.041*h,light:seed(5.317,8.26),hue})
    }
  }
}
