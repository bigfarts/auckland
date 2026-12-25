// The short gable ends face the shared path and the bay. Water can be
// seen between piles even at distance. Numbering here is spatial order
// from north to south, not the numbers on the real gates.
import {storagePlan} from './coastal-storage-plan.js'
import {shoreStore} from './coastal-storage.js'
import {boatSurvey} from './coastal-boatshed-plan.js'
import {at,shedRoof} from './coastal-boatshed-roof.js'
import {appearanceFor} from './architecture-appearance.js'

const cream=0xe8ded1,trim=0xf1ede3,shade=0x77756c,metal=0x838480,timber=0x60594d
const paint=[0x657147,0x3e5c47,0x375740,0x4c6249,0x566858,0x254d42,0x59774e,
  0x245049,0x384540,0x386250,0x59634e,0x3d6358,0x2f665c,0x394543,0x4e655d,0x38493e,0x434b46]
const roller=new Set([2,3,4,5,8,9,12,13,15,17])
const crown=new Set([1,3,4,5,6,7,8,12,13,17])

function panel(b,e,l,r,y,h,d,colour,horizontal=false){
  const u=l/.57,v=r/.57,s=y/.57,t=h/.57
  b.face('batten',colour,at(e,l,y,d),at(e,r,y,d),at(e,r,h,d),at(e,l,h,d),
    horizontal?[s,u,s,v,t,v,t,u]:[u,s,v,s,v,t,u,t],[.69,.69,.97,.97])
}

// A vertical beam has no horizontal tangent of its own. Use the face
// orientation for jambs, meter boxes, handles and glazing bars.
function trimAt(b,e){
  return (x,z,u,v,d,h,w,c)=>{
    if(x===u)b.at(e.cx,0,e.cz,e.yaw,()=>b.box(x,(v+z)*.5,d,h,Math.abs(v-z),w,c))
    else b.line(...at(e,x,z,d),...at(e,u,v,d),h,w,c)
  }
}

function fittings(b,e,num,y,right,bar){
  // The small divided opening is set high beside the street doors.
  if(num===12){
    const x=.27*e.w,h=y+1.64
    b.face('glass',0x806f50,at(e,x-.56,h-.39,.021),at(e,x+.56,h-.39,.021),
      at(e,x+.56,h+.39,.021),at(e,x-.56,h+.39,.021))
    for(const a of [-.56,0,.56])bar(x+a,h-.43,x+a,h+.43,.068,a?.075:.056,.085,trim)
    for(const a of [-.39,0,.39])bar(x-.638,h+a,x+.638,h+a,.07,a?.083:.049,.098,trim)
    if(!b.level)bar(x-.63,h-.449,x+.63,h-.449,.082,.041,.18,0xcac7bd)
  }
  if(![8,12,14,15].includes(num)||b.level>1)return
  const x=right+.31
  bar(x,y+1.32,x,y+1.82,.075,.41,.151,0xbfbcb3)
  bar(x,y+1.346,x,y+1.8,.157,.351,.022,0xe3e1da)
  for(const h of [1.53,1.71])bar(x-.12,y+h,x+.12,y+h,.17,.074,.013,0x4e5151)
  bar(x-.17,y,x-.17,y+.36,.094,.204,.201,shade)
  bar(x-.17,y+.18,x-.17,y+1.33,.041,.028,.032,metal)
}

function gates(b,e,q,sea,y,body){
  const num=q.index+1,a=e.w*.5,top=q.eave,dx=sea?-q.back:q.front
  const tint=paint[q.index],roll=sea?roller.has(num):num===13
  const [pos,width]=sea?[0,num===6?.58:.69]:({
    7:[-.225,.435],8:[-.236,.412],12:[-.272,.355],13:[.128,.516],
    14:[-.13,.313],15:[.026,.26],16:[-.108,.38]
  }[num]??[0,.411])
  const l=e.w*(pos-width*.5),r=e.w*(pos+width*.5)
  const head=Math.min(top-.147,y+(sea?2.71:2.174))
  const far=b.level===3,d=far?0:-.072
  const bar=trimAt(b,e)
  const sheet=(l,r,y,h)=>panel(b,e,l,r,y,h,0,body)
  sheet(-a,l,y,top)
  sheet(r,a,y,top)
  sheet(l,r,head,top)
  panel(b,e,l,r,y,head,d,tint,roll)
  const crest=at(e,dx,q.peak)
  b.face('batten',body,at(e,-a,top),at(e,a,top),crest,null,
    [-a/.57,top/.57,a/.57,top/.57,dx/.57,q.peak/.57])
  if(far)return
  for(const x of [l,r])bar(x,y,x,head,.006,.137,.198,trim)
  bar(l-.109,head,r+.109,head,.012,.12,.222,trim)
  bar(l,y+.02,r,y+.02,.006,.084,.23,shade)
  const bottom=top-.047
  for(const x of [-a,a]){
    const side=Math.sign(x)
    bar(x-side*.053,y,x-side*.053,top,.052,.111,.139,body)
    bar(x+side*.054,bottom,dx,q.peak,.081,.176,.179,trim)
    if(b.level<2)bar(x+side*.078,bottom+.088,dx,q.peak+.088,.093,.045,.203,0x4e5955)
  }
  if(b.level>1)return
  // Projecting flashings, king posts and the exposed ends of the braces.
  if(crown.has(num)){
    const tie=q.peak-.461
    bar(dx-.793,tie,dx+.793,tie,.098,.042,.061,trim)
    for(const s of [-1,1])bar(dx,tie,dx+s*.301,q.peak-.184,.099,.043,.052,trim)
    bar(dx,tie-.086,dx,q.peak+.263,.116,.048,.059,trim)
  }
  if(sea&&[7,10,15,16].includes(num)){
    const width=num===7?.832:1.46
    bar(dx-width,top+.307,dx+width,top+.307,.036,.572,.054,num===15?0x8ea0a5:0x485053)
    for(let i=-4;i<=4;i++)bar(dx+width*i*.25,top+.018,dx+width*i*.25,top+.606,.071,.046,.054,metal)
  }
  if(!sea){
    if(num===13||num===15){
      const x=(l-a)*.5
      panel(b,e,x-.44,x+.44,y,head,.011,tint)
      for(const u of [x-.44,x+.44])bar(u,y,u,head,.055,.096,.115,trim)
      bar(x-.475,head,x+.475,head,.065,.103,.128,trim)
    }
    fittings(b,e,num,y,r,bar)
  }
  const mid=(l+r)*.5
  if(roll){
    bar(l,head-.065,r,head-.065,-.019,.051,.134,shade)
    bar(l,y+.087,r,y+.087,-.026,.067,.105,metal)
  }else{
    bar(mid,y,mid,head,d+.009,.043,.04,0x273733)
    for(const x of [l,r]){
      const hand=x===l?1:-1
      for(const h of [y+.373,head-.391])bar(x,h,x+hand*.276,h,-.028,.042,.068,metal)
      if(!b.level){
        const a=mid+hand*.087
        bar(a,y+.885,a,y+1.039,d+.076,.023,.024,metal)
        for(const h of [.893,1.03])bar(a,y+h,a,y+h+.018,d+.04,.021,.08,metal)
      }
    }
  }
  // Individual rivet heads are confined to the walking model.
  if(!b.level)for(const h of [y+.117,y+.924,top-.211])for(let x=.143-a;x<a-.115;x+=.231)
    if(x<l-.094||x>r+.094||h>head+.108)b.face('paint',shade,
      at(e,x-.012,h,.012),at(e,x,h-.012,.012),at(e,x+.012,h,.012),at(e,x,h+.012,.012))
}

// The bare-earth ramp at the inside of the bend is already sloped.
// A short retaining lip closes the last gap to the timber threshold
// above terrain interpolated down beneath the piles.
function rampLip(b,e,y){
  const w=e.w*.5-.024,base=y-.875
  const point=(x,d,h)=>at(e,x*w,h,d)
  const l=point(-1,0,y-.049),r=point(1,0,y-.049)
  const a=point(-1,.936,y-.092),c=point(1,.936,y-.092)
  const u=point(-1,.936,base),v=point(1,.936,base)
  b.face('tidalConcrete',0x74726b,l,a,c,r,[0,0,0,.71,4.155,.71,4.155,0],[.687,.913,.928,.651])
  b.face('tidalConcrete',0x5c5851,u,v,c,a)
  b.face('tidalConcrete',0x676562,point(-1,0,base),u,a,l)
  b.face('tidalConcrete',0x676562,v,point(1,0,base),r,c)
}

function below(b,street,sea,y,num){
  if(num===11&&b.level<3)rampLip(b,street,y)
  const x=sea.w*.5-.18,low=y-.222
  const pile=c=>{
    const a=[c[0],-1.94,c[2]]
    if(b.level>=2)b.line(...a,...c,.236,.24,timber)
    else b.pipe(a,c,.136,timber,'paint',.123,8,false)
  }
  for(const u of [-x,0,x])pile(at(sea,u,low,-.187))
  if(b.level>=2)return
  for(const sign of [-1,1]){
    const u=sign*x
    const from=at(sea,u,low,-.178),to=at(street,-sign*(street.w*.5-.183),low,-.173)
    const span=Math.hypot(to[0]-from[0],to[2]-from[2])
    for(const d of [3.8,7.6])pile(from.map((v,i)=>v+(to[i]-v)*d/span))
    b.line(...from,...to,.205,.215,timber)
  }
  b.line(...at(sea,-x,low,-.135),...at(sea,x,low,-.135),.204,.238,timber)
  if(num===6){
    for(let i=0;i<6;i++)b.line(...at(sea,-2.25,low-i*.139),...at(sea,2.25,low-i*.139),.089,.062,0xb2aa96)
    for(const u of [-2,-1,0,1,2])b.line(...at(sea,u,low-.739,-.066),...at(sea,u,low,-.066),.093,.075,0x968a76)
  }
}

export function boatshed(b,m,lines){
  const storage=storagePlan(m.r)
  if(storage)return shoreStore(b,m,lines,storage)
  const q=boatSurvey(m.r)
  if(!q||m.s.x!==4800||m.s.z!==-1200||lines.length*2!==q.raw[1].length)return false
  const num=q.index+1,street=lines[q.street],sea=lines[q.bay]
  // Street thresholds follow the path. The older and smaller shed at
  // the inside of the bend sits lower, with its entry set back inland.
  const y=q.floor
  const body=num===11?0xb7b6ad:num===15?0xc6c8bf:num===7?0xd5c5aa:cream
  for(const e of lines){
    const a=e.w*.5
    if(e===street||e===sea)gates(b,e,q,e===sea,y,body)
    else{
      // Sharing a cadastral edge does not imply a party wall. Keep a
      // narrow reveal between the neighbouring sheets and their piles.
      panel(b,e,-a,a,y,q.eave,-.024,body)
      if(!b.level&&[7,10,11,15].includes(num))for(let x=.321-a;x<a-.129;x+=.631){
        const h=y+.14+.65*Math.pow(Math.cos(x*11),12)
        b.face('batten',0x956343,at(e,x,y,-.016),at(e,x+.061,y,-.016),
          at(e,x+.021,h,-.016),null,[0,0,.11,0,.023,.67])
      }
    }
    b.face('paint',timber,at(e,-a,y-.227,-.032),at(e,a,y-.227,-.032),
      at(e,a,y,-.032),at(e,-a,y,-.032))
    b.face('paint',0x413c34,at(e,a,y-.227),at(e,-a,y-.227),[m.x,y-.227,m.z])
  }
  below(b,street,sea,y,num)
  const tip=lines.length===5?lines[(q.street+lines.length-1)%lines.length]:null
  shedRoof(b,q,street,sea,appearanceFor(m.id)?.roof??m.r[5],tip&&at(tip,-tip.w*.5,q.eave))
  return true
}
