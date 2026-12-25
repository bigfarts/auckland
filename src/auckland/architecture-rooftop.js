import {priorOccupancy} from './architecture-occupied-data.js'
import {surveyedDeck} from './architecture-counted-floors.js'
import {supportedTier} from './architecture-support.js'
import {checkedPlant} from './architecture-plant-check.js'
import {plateTints,plateHousing,plateInlay} from './architecture-plate-finish.js'
import {plateSurvey} from './architecture-plate-plan.js'
import {within,clamp,hash} from './world.js'
import {coverTypes} from './roof-levels.js'
import {roofCowl} from './roof-cowl.js'
import {rooftopSolar} from './architecture-solar.js'
import {serviceRoof} from './architecture-plant.js'
import {lowerDeck} from './architecture-lower-deck-plan.js'
import {drawLowerDeck} from './architecture-lower-deck.js'
import {podium} from './architecture-podium.js'
import {terrace,openDeck} from './architecture-terraces.js'
import {wingCover} from './architecture-lower-wings.js'

const zinc=[0x868885,0xa1a59f,0xb2b1a5,0x848c8e,0x9b9e98]
const aluminium=[0xb9bdb7,0xb8b7b0,0xa1a49f,0x858e92,0xa8aaa5]
const vent=0x454e52

// The roof survey stores footprints in *plan*, not in the pitch plane.
// Test the centre, corners and midpoints against the same clipped shapes
// used to draw the roof. An upper storey, covered arcade or courtyard can
// otherwise leave a cabinet in mid-air when the street mesh takes over.
function patch(x,z,w,d,c,s,foot,holes,skin,layers,low){
  const pt=(u,v)=>[x+c*u-s*v,z+s*u+c*v]
  let tier=-1
  const probe=(u,v)=>{
    const [a,b]=pt(u,v)
    if(!within(foot,a,b)||holes.some(p=>within(p,a,b)))return null
    let level=0,pitch
    for(const face of layers)if(face.h>level&&within(face.path,a,b)){
      level=face.h
      pitch=face.pitch
    }
    if(tier<0)tier=level
    if(tier!==level)return null
    return pitch?pitch(a,b):level?low+level:skin(a,b)
  }
  const center=probe(0,0)
  if(center==null)return
  const left=probe(-w*.5,0),right=probe(w*.5,0),back=probe(0,-d*.5),front=probe(0,d*.5)
  if(left==null||right==null||front==null||back==null)return
  const grade=(right-left)/w,fall=(front-back)/d
  let a=center,b=center,curve=0
  for(const u of [-w*.5,w*.5])for(const v of [-d*.5,d*.5]){
    const y=probe(u,v)
    if(y==null)return
    a=Math.min(a,y);b=Math.max(b,y)
    curve=Math.max(curve,Math.abs(center+grade*u+fall*v-y))
  }
  const point=(u,y,v)=>[x+c*u-s*v,y,z+s*u+c*v]
  const surface=(u,v,rise)=>point(u,center+u*grade+v*fall+rise,v)
  return {tier,center,point,surface,a,b,curve}
}

function daylight(b,q,width,depth,seed){
  if(q.curve>.189)return
  const {surface:at}=q
  const w=width*.452,d=depth*.452
  const plane=(x,z,y,col,rise,id='paint')=>{
    b.face(id,col,at(-x,z,y),at(x,z,y),at(x,-z,y+rise),at(-x,-z,y+rise))
  }
  if(b.level===3){
    if(width*depth>=4.4)plane(w,d,.136,0xbbcbc9,0)
    return
  }
  // Clear corrugated sheet with a lapped zinc perimeter. The bright
  // polycarbonate is set a few centimetres above the coloured iron.
  const h=.066+q.curve
  const opal=[0xadbdbe,0xbec6bb,0x99b3bb,0xbec3c3][seed%4]
  plane(w+.074,d+.074,h*.624,0x535c5c,.014)
  plane(w,d,h+.027,opal,.015,'metal')
  if(b.level===2)return
  const trim=0xabb2b2
  for(const z of [d,-d]){
    const y=h+.013+(z>0?0:.014)
    b.face('paint',trim,at(-w-.035,z+.058,y),at(w+.035,z+.058,y),
      at(w+.035,z-.058,y+.025),at(-w-.035,z-.058,y+.025))
  }
  const n=Math.max(1,Math.round(width/1.176))
  for(let k=0;k<=n;k++){
    const x=w*(k*2/n-1)
    b.face('paint',trim,at(x-.018,d,h+.051),at(x+.018,d,h+.051),
      at(x+.018,-d,h+.069),at(x-.018,-d,h+.069))
  }
}

// Photo-identified closed housings. The folded lid is the widest part,
// inside the registered plan, with an inset body and no fan graphics.
function closedHousing(b,q,w,d,y,seed){
  const close=b.level===0
  const shell=(inset,h,foot=false)=>{
    const u=w-inset,v=d-inset
    const at=(x,z)=>foot?q.surface(x,z,h):q.point(x,h,z)
    return [at(-u,v),at(u,v),at(u,-v),at(-u,-v)]
  }
  const light=.89+(seed%13)*.009
  const patina=[light*.94,light,light*.93,light*.89]
  function fold(a,c,material,tint,low,high){
    for(let k=0;k<4;k++){
      const j=(k+1)%4,p=patina[k],s=patina[j]
      b.face(material,tint,a[k],a[j],c[j],c[k],null,[low*p,low*s,high*s,high*p])
    }
  }

  // Form the plinth over the supporting plane only on a gentle fall.
  // On a fold, continue the casing into the roof below the low corner.
  let foot
  if(q.curve<.042){
    const seat=q.curve+.006
    const turn=shell(.026,seat+.021,true)
    foot=shell(.061,seat+.053,true)
    if(close)fold(shell(.004,seat,true),turn,'paint',0x575d5b,.44,.87)
    fold(close?turn:shell(.004,seat,true),foot,'paint',0x808782,.87,.24)
  }else foot=shell(.061,q.a-.086)

  const course=shell(.061,y-.103)
  const lip=shell(.047,y-.067)
  const hem=shell(0,y-.056)
  const cap=shell(close?.014:0,close?y-.004:y)
  if(close){
    // Return each corner over the next face. A rolled seam catches
    // light alongside a few millimetres of shadow at the break.
    for(let k=0;k<4;k++){
      const j=(k+1)%4
      const dx=course[j][0]-course[k][0],dz=course[j][2]-course[k][2]
      const length=Math.hypot(dx,dz)
      const along=(ring,distance,out)=>ring[k].map((a,i)=>a+(ring[j][i]-a)*distance/length+
        (i===0?-dz:i===2?dx:0)*out/length)
      const left=along(foot,.029,.003),leftTop=along(course,.029,.003)
      const right=along(foot,.038,0),rightTop=along(course,.038,0)
      b.face('metal',0xaeb4b3,foot[k],left,leftTop,course[k],null,[.33,.52,.96,.81])
      b.face('paint',0x646b69,left,right,rightTop,leftTop,null,[.26,.39,.88,.71])
      b.face('paint',0x606663,course[k],leftTop,rightTop)
      b.face('paint',0x606663,right,left,foot[k])
      b.face('paint',0x9da6a4,right,foot[j],course[j],rightTop,null,
        [.44,.31,patina[j]*.92,patina[k]*.76])
    }
  }else fold(foot,course,'paint',0xa3aba9,.36,.92)
  fold(course,lip,'paint',0x6f7774,.86,.37)
  fold(lip,hem,'paint',0x3f484a,.47,.63)
  if(close){
    const edge=shell(0,y-.013)
    fold(hem,edge,'metal',0xa8afae,.77,.96)
    fold(edge,cap,'metal',0xbac1be,.96,1)
    const centre=q.point(0,y,0)
    for(let k=0;k<4;k++){
      const j=(k+1)%4
      b.face('metal',0xc4c9c4,cap[k],cap[j],centre,null,null,[patina[k]*.83,patina[j]*.83,1])
    }
  }else{
    fold(hem,cap,'metal',0xa8afae,.77,.96)
    b.face('metal',0xc7cbc7,...cap,null,patina)
  }
}

function cabinet(b,q,width,depth,height,seed,sealed=false){
  const far=b.level===3
  if(far&&width*depth<7.7&&height<2.24)return
  if(q.curve>1.16||q.b-q.a>Math.max(1.348,height*1.147))return
  const {point:at,surface}=q
  const w=width*.5,d=depth*.5
  const side=sealed?0xabb2b0:zinc[seed%5]
  const lid=sealed?0xc9cecc:aluminium[(seed>>>9)%5]
  const wall=width*depth>62&&height>1.94
  const y=Math.max(q.b+.285,q.center+height)
  if(sealed&&b.level<2)return closedHousing(b,q,w,d,y,seed)
  const l=q.a-.171
  const boundary=(a,b,y)=>[at(-a,y,b),at(a,y,b),at(a,y,-b),at(-a,y,-b)]
  const bottom=boundary(w,d,l),top=boundary(w,d,y)
  if(!far&&q.curve<.123){
    const h=q.curve+.034
    b.face('paint',0x404544,surface(-w-.226,d+.218,h),surface(w+.226,d+.218,h),
      surface(w+.226,-d-.218,h),surface(-w-.226,-d-.218,h))
  }
  for(let k=0;k<4;k++){
    const j=(k+1)%4
    const length=k%2?depth:width
    const grill=!sealed&&!wall&&((k%2===0)===(width>depth)||b.level<2&&(seed&1))
    const uv=far||!grill?null:[0,32,length,32,length,33,0,33]
    b.face(uv?'ventilation':'paint',side,bottom[k],bottom[j],top[j],top[k],uv,[.371,.371,.937,.937])
  }
  if(far){
    b.face('paint',wall?lid:0x687072,...top)
    return
  }
  const fans=!sealed&&!wall&&(seed%7!==1||height<1.95)
  if(fans){
    const m=clamp(Math.round(width/1.576),1,6)
    const n=clamp(Math.round(depth/1.576),1,6)
    b.face('ventilation',lid,...top,[0,0,m,0,m,n,0,n])
  }else b.face('paint',lid,...top)
  if(b.level>=2)return
  // Folded lid and a shadow gap under the perimeter. Retain the large
  // rooftop enclosures as screened rooms, with slats on both long sides.
  const cap=boundary(w+.081,d+.081,y+.054)
  for(let k=0;k<4;k++){
    const a=cap[k],v=cap[(k+1)%4]
    b.line(...a,...v,.12,.088,lid)
  }
  if(wall){
    for(const dir of [-1,1]){
      const v=(d+.027)*dir
      b.face('ventilation',vent,at(-w*.763*dir,y-height*.72,v),at(w*.763*dir,y-height*.72,v),
        at(w*.763*dir,y-height*.157,v),at(-w*.763*dir,y-height*.157,v),
        [0,32,width*.763,32,width*.763,33,0,33])
    }
  }
}

function measured(b,m,ring,holes,skin,layers,low,p){
  const units=m.r[13],plates=plateSurvey(m.r)
  const occupied=new Set()
  if(!units&&!plates||p.special||m.r[6]===10)return occupied
  const tier=supportedTier(m.r)
  const foot=ring.flat(),voids=holes.map(h=>h.flat())
  function install(group,covers,wall){
    const checks=!wall&&checkedPlant(m.r)
    const tones=wall&&plateTints(m.r[0],wall,group)
    const t=group[0]*Math.PI/720,c=Math.cos(t),s=Math.sin(t)
    for(let k=1;k+4<group.length;k+=5){
      const fix=tier&&!wall?tier[3].find(([slot])=>slot===(k-1)/5):null
      // A direct skyline may carry a refined plan in addition to height.
      // Check the same corners and supporting level after moving the unit.
      const moved=fix?.length>2,plan=moved?fix:group,j=moved?2:k
      const x=m.s.x+plan[j]*.1,z=m.s.z+plan[j+1]*.1
      const w=plan[j+2]*.1,d=plan[j+3]*.1
      const q=patch(x,z,w,d,c,s,foot,voids,skin,layers,low)
      const seat=fix?tier[2]:wall
      if(!q||seat&&Math.abs(q.center-low-seat*.1)>.015)continue
      const seed=hash(x,z,m.id)
      const h=(fix?.[1]??group[k+4])*.1
      if(h){
        occupied.add(q.tier)
        if(moved){
          plateHousing(b,q,w,d,h,fix[6],null,fix[7]*.001,fix[8]*.001)
          continue
        }
        if(wall){
          const slot=1+(k-1)/5
          plateHousing(b,q,w,d,h,tones?.[slot],plateInlay(m.r[0],tones,slot))
          continue
        }
        const cover=covers[(k-1)/5]
        // Leave the tier occupied even when the original projection
        // duplicates the deck. Otherwise generic plant fills its place.
        if(checks&&(!cover||cover==='.')&&q.b-q.a<.01&&q.curve<.01){
          const row=checks.find((v,n)=>n&&v[0]===(k-1)/5)
          if(row&&Math.abs(q.center-low-row[1]*.1)<.015){
            if(row[2])plateHousing(b,q,w,d,h,row[2])
            continue
          }
        }
        if(cover==='r'||cover==='t')roofCowl(b,q,w,h,cover==='t')
        else cabinet(b,q,w,d,h,seed,cover==='w')
      }else daylight(b,q,w,d,seed)
    }
  }
  if(units)install(units,coverTypes(m.s,m.r))
  // A raised volume supplies no evidence for a window or fan pattern.
  // Keep existing surveyed fittings and use a closed shell for additions.
  if(plates)for(const [,wall,group] of plates)install(group,null,wall)
  if(tier?.[4].length)install(tier[4],null,tier[2])
  return occupied
}

// The survey locates the top of the slab. Fit the parapet on its inner
// side, with a coping, continuous flashings and a shaded membrane at the toe.
function coping(b,lines,y,p,sheet=null){
  if(b.level===3&&!sheet||lines.length>235)return
  const tall=p.height>19.36
  const width=tall?.253:.176
  const rise=tall?.472:.275
  const lip=tall?.116:.073
  const edge=(p.seed>>>13)%4
  const metal=[0x838a8c,0x656b6b,0x959b9b,0xa1a098][edge]
  const fill=[0x797874,0x757b7e,0x807b70,0x8c887e][edge]
  const offset=(a,d,x,z,w)=>{
    const q=w/Math.max(.677,1+a.nx*d.nx+a.nz*d.nz)
    return [x+(a.nx+d.nx)*q,y,z+(a.nz+d.nz)*q]
  }
  const tier=(point,h)=>[point[0],y+h,point[2]]
  for(let i=0;i<lines.length;i++){
    const e=lines[i]
    if(e.w<.289)continue
    const prev=lines[(i+lines.length-1)%lines.length],next=lines[(i+1)%lines.length]
    const a=offset(prev,e,e.x,e.z,-width),d=offset(e,next,e.u,e.v,-width)
    const l=offset(prev,e,e.x,e.z,lip),r=offset(e,next,e.u,e.v,lip)
    if(!sheet)b.face('paint',fill,a,tier(a,rise),tier(d,rise),d,null,[.24,.737,.737,.24])
    b.face('paint',metal,tier(l,rise),tier(r,rise),tier(d,rise),tier(a,rise))
    b.face('paint',fill,tier(l,-.03),tier(r,-.03),tier(r,rise),tier(l,rise),null,[.548,.548,.845,.845])
    if(sheet){
      // Split the liner and flashing at the actual crossing of the
      // ridge with each inside edge. A straight connection across a
      // valley would bridge air or run through the raised sheet.
      const left=offset(prev,e,e.x,e.z,-width-.145),right=offset(e,next,e.u,e.v,-width-.145)
      const cuts=(a,b)=>sheet.bends({x:a[0],z:a[2],u:b[0],v:b[2]})
      const stations=[...cuts(a,d),...cuts(left,right)].sort((a,b)=>a-b)
      const at=(a,b,t,h=0)=>{
        const x=a[0]+(b[0]-a[0])*t,z=a[2]+(b[2]-a[2])*t
        return [x,sheet(x,z)+h,z]
      }
      for(let k=1;k<stations.length;k++){
        const t=stations[k-1],u=stations[k]
        if(u-t<.0001)continue
        const l=at(a,d,t),r=at(a,d,u)
        b.face('paint',fill,l,tier(l,rise),tier(r,rise),r,null,[.24,.737,.737,.24])
        if(b.level<2)b.face('paint',0x4d5355,at(a,d,t,.044),at(a,d,u,.044),
          at(left,right,u,.013),at(left,right,t,.013),null,[.296,.296,.967,.967])
      }
    }else{
      if(b.level===2&&e.w<4.1)continue
      const left=offset(prev,e,e.x,e.z,-width-.145),right=offset(e,next,e.u,e.v,-width-.145)
      b.face('paint',0x4d5355,tier(a,.098),tier(d,.098),tier(right,.031),tier(left,.031),
        null,[.296,.296,.967,.967])
    }
    if(b.level===0){
      const A=tier(l,rise+.024),D=tier(r,rise+.024)
      b.line(...A,...D,.051,.074,metal)
    }
  }
}

export function rooftop(b,m,lines,ring,holes,skin,layers,low,p,custom=false){
  if(layers.length&&wingCover(m.r))custom=true
  // The new roof descends behind the original, level shop parapet.
  // Surveyed plant, solar, parking and tiers have already been reserved.
  if(skin.inset)return coping(b,lines,low+m.r[3]*.1,p,skin)
  const lower=lowerDeck(m.r)
  if(lower)drawLowerDeck(b,lower)
  const park=terrace(m)
  if(park)podium(b,m,lines,ring,holes,layers,low,skin.wall)
  if(!custom&&!p.special&&b.level<3){
    if(!skin.style&&!openDeck(park))coping(b,lines,skin.wall,p)
    for(const {h,walls,ring,pitch} of layers)if(!pitch&&!openDeck(park,h,ring))coping(b,walls,low+h,p)
  }
  if(b.level<3&&!layers.length&&skin.style&&!park&&!skin.nursery)rooftopSolar(b,m,skin)
  const occupied=park?new Set():measured(b,m,ring,holes,skin,layers,low,p)
  if(custom||park&&!layers.length||layers.length&&surveyedDeck(m.r))return
  // These formerly industrial plans have measured decks. Avoid
  // introducing generic plant as a side effect of the facade change.
  if(p.kind===3&&priorOccupancy(m.r))return
  if(!layers.length&&!occupied.has(0)&&!skin.style)serviceRoof(b,lines,ring,skin.wall,p,holes)
  for(const {h,ring,walls,pitch} of layers){
    if(pitch)continue
    if(h>=p.height-.12&&!occupied.has(h)&&!openDeck(park,h,ring))serviceRoof(b,walls,ring,low+h,p)
  }
}
