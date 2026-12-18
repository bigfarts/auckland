// The footbridge cuts across hillside trees, and its hairpin passes over
// itself. Check every section the crown might reach, including the upper
// landing when the stem is nearer to the lower one.
import {species} from './vegetation-species.js'
import {cutBounds,section,wellesleyAxis} from './terrain-wellesley-cut.js'
import {wellesleySections as span} from './terrain-wellesley.js'
import {terraceEdges} from './university-glenn-plan.js'
import {campusGardenClear} from './university-levels.js'
import {pavedCampus} from './streetscape-campus-paving.js'
import {princesParking} from './streetscape-princes.js'
import {clamp,mix,nearSegment} from './world.js'

const prunable=new Set(['broad','bush','thicket','plane','lime','verge','coast','rock','podocarp','kauri','fig','poplar'])

function crossesBridge(x,z,r){
  if(x<1511-r||x>1556+r||z< -458-r||z> -395+r)return false
  for(let i=1;i<span.length;i++){
    const a=span[i-1],b=span[i]
    if(nearSegment(x,z,a.x,a.z,b.x,b.z)<(r+Math.max(a.w,b.w))**2)return true
  }
  return false
}

export function campusGardens(x,z,r){
  if(x<=1480||x>=2240||z<= -986||z>= -66)return false
  if(pavedCampus(x,z,r)||(x-1571.339)**2+(z+526.504)**2<(12.1+r)**2)return true
  // University House has an open portico and paved entrance, beneath
  // the long branch over Princes Street. Preserve the measured canopy.
  if(x>1752-r&&x<1767+r&&z> -842-r&&z< -829+r&&
     nearSegment(x,z,1755.48,-837.535,1764.73,-833.974)<(1.67+r)**2)return true
  if(x>1818-r&&x<1930+r&&z> -808-r&&z< -695+r){
    const c=Math.cos(.94133),s=Math.sin(.94133)
    const u=(x-1852.735)*c+(z+725.825)*s,v=(z+725.825)*c-(x-1852.735)*s
    if(u> -30-r&&u<27+r&&v> -52-r&&v<.87+r)return true
  }
  // Keep the central mown field free of woodland infill, including the
  // annular paths between the fountain, fan palms and monument.
  return ((x-1599)/60)**2+((z+668)/55)**2<1
}

// B119's open cloister is not a closed building footprint. Trees either
// side frame this passage, but need a trimmed shoulder over the handrail.
const arcC=Math.cos(.762),arcS=Math.sin(.762)
function nearArcade(x,z){
  return (x-1771)**2+(z+652)**2<63*63
}
function arcade(x,z){
  return [(x-1770.8)*arcC+(z+651.6)*arcS,(z+651.6)*arcC-(x-1770.8)*arcS]
}
function inArts(x,z,r){
  if(!nearArcade(x,z))return false
  const [u,v]=arcade(x,z)
  return u> -11.23-r&&u<5.67+r&&v> -1.01-r&&v<4.83+r||
    u>5.37-r&&u<40.81+r&&v> -2.42-r&&v<17.324+r
}
function frameCloister(t){
  if(!nearArcade(t.x,t.z))return t
  const [u,v]=arcade(t.x,t.z)
  if(u< -14.6||u>42.42||v< -17||v>16.45)return t
  const margin=u>4.361?v<0?-2.76-v:v-17.62:v<0?-.963-v:v-4.723
  const a=(t.yaw||0)+.762
  const breadth=Math.hypot(t.rx*Math.sin(a),t.rz*Math.cos(a))
  const side=t.dz*arcC-t.dx*arcS
  const spread=1.376*breadth+Math.max(0,-Math.sign(v)*side)*1.29
  const scale=clamp(margin/spread,.25,1)
  return scale<1?{...t,trim:{nx:-arcS,nz:arcC,scale}}:t
}

// West of OGGB a long terrace projects over the slope. Broad crowns
// survey above and below this deck. Keep their stems and longitudinal
// spread while reducing the shoulder on the walkway side only.
function onTerrace(x,z,r){
  if(x<=1866-r||x>=1902+r||z<=-374.72-r||z>=-303.28+r)return false
  const [left,right]=terraceEdges(z)
  return x>=left-r-.156&&x<=right+r
}
function trimTerrace(t){
  const {x,z,y,h}=t
  if(x<1847||x>1918||z< -394||z> -274||y+h<29||y>37)return t
  const [left,right]=terraceEdges(z)
  if(x>right+1.6)return t
  const reach=Math.max(t.rx,t.rz)
  const room=left-x
  if(t.infill&&onTerrace(x,z,reach*1.028))return
  if(room>reach*1.531+Math.abs(t.dx))return t
  if(z> -303.28&&z+303.28>reach*1.46)return t
  if(room<.618)return
  const slope=.089,q=Math.hypot(1,slope)
  const nx=1/q,nz=-slope/q
  const available=(room-.456)/q
  const scale=clamp(available/(reach*1.321+Math.max(0,t.dx*nx+t.dz*nz)*1.166),.13,1)
  return {...t,raised:true,trim:{nx,nz,scale}}
}

function campusExtent(x,z,r){
  if(onTerrace(x,z,r))return true
  if(inArts(x,z,r))return true
  // Keep the buttress of the big planes back from the walking surface
  // at the Symonds underpass mouth and the west Engineering stair.
  if(Math.abs(x-1886)<11+r&&Math.abs(z+525)<11+r&&
     nearSegment(x,z,1888.192,-522.341,1882.896,-527.763)<(2.436+r)**2)return true
  if(Math.abs(x-1760)<11+r&&Math.abs(z+389)<14+r){
    const c=Math.cos(.6999),s=Math.sin(.6999)
    const u=(x-1659.2)*c+(z+313.7)*s,v=(z+313.7)*c-(x-1659.2)*s
    if(u>=27.51-r&&u<30.65+r&&v>=-123.03-r&&v<=-116.1+r)return true
  }
  // Owen G Glenn plaza, including the two raised external staircases.
  if(Math.abs(x-1923)<83+r&&Math.abs(z+395)<83+r){
    const a=.801,c=Math.cos(a),s=Math.sin(a)
    const u=(x-1923)*c+(z+395)*s,v=(z+395)*c-(x-1923)*s
    if(u>=-25-r&&u<=53+r&&v>=-50-r&&v<=45+r)return true
    if(u>=-37.23-r&&u<=-25+r&&v>=-23-r&&v<=-11.5+r)return true
  }
  // The projecting cantilever of building 302 extends past its footprint.
  if(Math.abs(x-1659.2)<66+r&&Math.abs(z+313.7)<66+r){
    const c=Math.cos(.6999),s=Math.sin(.6999)
    const u=(x-1659.2)*c+(z+313.7)*s,v=(z+313.7)*c-(x-1659.2)*s
    if(u>=-46-r&&u<=1.75+r&&v>=-39-r&&v<=16.9+.298*u+r)return true
  }
  return false
}

// Supersede the old grassy median below Symonds. The east shoulder
// broadens near Engineering and the two portals carry a separate deck.
export function inWellesleyCut(x,z,r){
  if(!cutBounds(x,z))return false
  const [u,v]=wellesleyAxis(x,z)
  if(u<= -114-r||u>=79+r)return false
  const [,,lo,hi]=section(u)
  return v>Math.min(-7.07,lo)-r&&v<Math.max(10.55,hi)+r
}

export function campusHardscape(x,z,r){
  if(x<1480||x>2240||z< -986||z> -66)return false
  return inWellesleyCut(x,z,r)||!campusGardenClear(x,z,r)||princesParking(x,z,r)||crossesBridge(x,z,r)||campusExtent(x,z,r)
}

export function clearFootbridge(t){
  const {x,z,y,h,rx,rz,dx,dz}=t
  // Plane-tree crowns rise over the Symonds underpass on a shallow
  // planting bed. Their buried taproots must end above the soffit.
  if(x>1858&&x<1895&&z> -558&&z< -516&&
     nearSegment(x,z,1885.1,-525.5,1861.19,-549.65)<6.25**2)return {...t,shallow:true}
  if(x>1846&&x<1919&&z> -395&&z< -273)return trimTerrace(t)
  if(x<1483||x>1587||z< -490||z> -367)return frameCloister(t)
  const reach=Math.max(rx,rz)*1.52+Math.hypot(dx,dz)+.46
  if(!crossesBridge(x,z,reach))return t
  let limit=1,hit
  for(let i=1;i<span.length;i++){
    const a=span[i-1],b=span[i]
    const l=b.s-a.s,tx=(b.x-a.x)/l,tz=(b.z-a.z)/l
    const along=clamp((x-a.x)*tx+(z-a.z)*tz,0,l)
    const u=x-a.x-along*tx,v=z-a.z-along*tz
    const d=Math.hypot(u,v),room=d-mix(a.w,b.w,along/l)
    if(room>reach)continue
    const rise=mix(a.y,b.y,along/l)-y+.052
    if(rise>h*1.18+.54)continue
    if(room<Math.max(.44,.087*reach))return
    if(t.infill&&room<3.91)return
    if(rise+2.88<h*.222)continue
    const nx=u/d,nz=v/d,drift=dx*nx+dz*nz
    const width=Math.max(rx,rz)
    const spread=clamp((rise+2.83)/h,.083,.879)
    const factor=clamp((room-.391+Math.min(0,drift)*spread*1.4)/
      (width*(.361+clamp((spread-.271)*5.4,0,1)*1.039)),.11,1)
    if(factor<limit){limit=factor;hit={nx,nz}}
  }
  // A raised scaffold retains its full measured canopy except at the
  // ramp itself. Preserve the axis along the bridge when reducing depth.
  const raised=t.raised||prunable.has(species(t))&&t.vault===undefined
  if(!hit)return {...t,raised}
  return {...t,raised,trim:{...hit,scale:limit}}
}
