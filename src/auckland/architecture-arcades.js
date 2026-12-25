import {courtShops} from './architecture-court-returns.js'
import {clamp,hash,within} from './world.js'
import {shade} from '../mesh.js'
import {frontageTenants} from './architecture-shop-street.js'
import {shopBays,shopNumbers} from './architecture-tenancies.js'
import {pairShopNumbers} from './architecture-shop-numbers.js'
import {parkingFront,courtDoors} from './architecture-shop-aisle.js'
import {orientShops,streetDirectory,directories,diningStock,wallCustomer,streetBays,signJoints,shopCourt,laneShop} from './architecture-shop-orientation.js'
import {displayGrid,entryBay,thresholdBase} from './architecture-shop-entry.js'
import {portalPlan,entryGlass,flatEntryGlass} from './architecture-portal.js'
import {windowDisplays} from './architecture-window-display.js'
import {displayGlass} from './architecture-showroom-room.js'
import {showroomKind} from './architecture-showroom-plan.js'
import {printWindow} from './architecture-shop-print.js'
import {awningLining,shopKick,kickColour,civicTrim,dairyTrim} from './architecture-shop-fittings.js'
import {lobbyPlan} from './architecture-lobby-plan.js'
import {apartmentLobby} from './architecture-lobby.js'
import {topLight,tileBase} from './architecture-shop-cornice.js'
import {insideArcade} from './architecture-walk.js'
import {recess} from './architecture-recess.js'
import {ledge,rib} from './architecture-trims.js'
import {elevation} from './architecture-elevation.js'
import {sharedPlacements} from './architecture-public-furniture.js'
import {coveredBays} from './architecture-identity.js'

const ignore=/^(artwork|public_bookcase|bench|picnic_table|post_box|atm|vending_machine|fountain|parking|taxi|drinking_water|toilets|information|viewpoint|shelter|car_sharing|bicycle_rental|fuel|charging_station|recycling|bus_station|place_of_worship|memorial|attraction|park|grave_yard|parking_entrance)$/
const road=a=>a.k>=3&&a.k<=10&&!(a.flags&6)
const walk=a=>a.k>9&&a.k<=13&&!(a.flags&6)
const length=(a,c)=>Math.hypot(a.x-c.x,a.z-c.z)
export function customers(b,m){
  const {x,z,s,r}=m
  const people=[]
  for(const t of b.region.near(x,z,(m.c-m.a)*.5+1.8,(m.d-m.b)*.5+1.8)){
    for(const [u,v,name,k,detail] of t.n||[]){
      if((k!==1&&k!==2)||!name||ignore.test(detail)||/^(no name|unnamed|unknown|\d+)$/i.test(name))continue
      const px=t.x+u,pz=t.z+v
      if(px<m.a-1||px>m.c+1||pz<m.b-1||pz>m.d+1)continue
      if(!within(r[1],px-s.x,pz-s.z,.1))continue
      if(!wallCustomer(b.region,m,px,pz))continue
      if(people.some(p=>p.name===name&&Math.hypot(px-p.x,pz-p.z)<12))continue
      people.push({x:px,z:pz,name,detail,k})
    }
  }
  return people
}
function publicFace(b,m,e,p,retail,labels){
  const {cx,cz,nx,nz,w}=e
  if(w<2.58)return
  const x=cx+nx*2,z=cz+nz*2
  if(b.region.blocked(x,z,.28,n=>n.id!==m.id&&!insideArcade(n,x,z,.28,b.region)))return
  const route=b.region.roadAt(x,z,16,road)||b.region.roadAt(x,z,12,walk)
  let street=false,clear=6
  if(route){
    const {road:r}=route
    const along=Math.abs(nx*r.tz-nz*r.tx)
    const out=nx*(route.x-cx)+nz*(route.z-cz)
    const facing=out/Math.max(1,Math.hypot(route.x-cx,route.z-cz))
    street=facing>.44&&along>.52
    if(r.k<=9&&street)clear=Math.max(.12,out-r.half-.51)
  }
  if(!street&&!retail)return
  // The back of the Papakura shops faces the station access ramp.
  // Keep the shopfront, without an awning crossing the ramp.
  if(m.id===4203497&&nx>.76&&nz<-.19)clear=.193
  const plan=shopBays(e,p,retail,labels,street,clear)
  const court=!street&&shopCourt(b.region,m,e,p,labels)
  const cuts=streetBays(m,e,p,labels,court||street&&route?.road?.name,plan)
  const units=[]
  for(let k=1;k<cuts.length;k++){
    const t=.5*(cuts[k]+cuts[k-1]),x=cx+nz*t,z=cz-nx*t
    const grade=b.ground(x+nx*.3,z+nz*.3)
    const unit={t,x,z,w:cuts[k]-cuts[k-1],grade}
    if(retail&&!p.special&&!p.distributed&&(p.kind===4||p.kind===5)){
      const site=entryBay(b,m,e,unit,p)
      unit.access=!!site
      if(site){
        unit.threshold=site
        unit.entry=site.index
        unit.grade=site.grade
      }
    }
    units.push(unit)
  }
  coveredBays(m,e,units)
  return {units,court,street,streetName:route?.road.name,clear,retail}
}

// A shop point belongs to the measured shell containing it. Associate its sign
// with the nearest unoccupied shopfront on a public edge, never a random lot.
export function arcades(b,m,lines,p,reserved=[]){
  const result=new Map()
  if(b.level===2&&!p.distributed||![3,4,5,6,7,10].includes(p.kind))return result
  const points=customers(b,m),labels=frontageTenants(m,points)
  const retail=p.kind===4||labels.length>0
  const court=!labels.length&&!p.suite&&!p.special&&!p.distributed&&parkingFront(b.region,m,lines)
  for(const e of lines){
    if(court&&court.e!==e)continue
    const a=publicFace(b,m,e,p,retail,labels)
    if(!a)continue
    if(court){
      a.court=court.name
      const door=a.units[Math.floor(a.units.length*.5)]
      if(door?.access)for(const unit of a.units)if(unit!==door)unit.access=false
    }
    result.set(e,a)
  }
  const candidates=[]
  for(const [e,a] of result){
    for(const unit of a.units){
      if(reserved.some(r=>r.e===e&&Math.abs(r.t-unit.t)<.003))continue
      for(const label of labels){
        const d=length(unit,label)
        if(d>23)continue
        // Prefer an adjacent public bay with a real lintel over a buried
        // sill where the measured location lies between both bays.
        const lowHead=p.suite&&unit.grade+2.16>(m.r[2]+m.r[3])*.1
        const score=d+(a.street?0:3.5)+(e.w<4?4:0)+(lowHead?1.692:0)
        candidates.push({label,unit,score})
      }
    }
  }
  shopNumbers(b.region,m,result)
  candidates.sort((a,c)=>a.score-c.score)
  const fitted=orientShops(b,m,p,result,labels,candidates)
  if(fitted)fitted.sort((a,c)=>a.score-c.score)
  const assigned=new Set()
  for(const {unit,label,level,civic} of fitted||candidates){
    if(assigned.has(label))continue
    if(level){
      if(!streetDirectory(unit,label,level))continue
    }else{
      if(unit.label)continue
      unit.label=label
      if(civic&&unit.number&&parseInt(unit.number,10)!==civic)delete unit.number
    }
    assigned.add(label)
  }
  let title=null,best=-Infinity
  const strip=p.characterRow&&!p.special&&!p.suite&&!p.distributed&&labels.length&&
    [...result.values()].some(a=>a.street&&a.streetName&&a.units.some(u=>u.label))
  for(const [e,a] of result){
    const signed=a.units.some(u=>u.label||u.above)
    if(strip&&!signed&&!laneShop(b.region,e,a)){result.delete(e);continue}
    // Do not replace an interior venue with anonymous shop windows on the service side.
    if(points!==labels&&!signed&&!a.street&&!a.court){result.delete(e);continue}
    // A low path passing an otherwise blank foundation is not a
    // retail approach at street level. Preserve any surveyed tenant.
    if(!signed&&!a.court&&!(a.street&&a.streetName)&&(p.kind===4||p.kind===5)&&
      !p.suite&&!p.special&&!p.distributed&&
      a.units.every(u=>u.grade<m.r[2]*.1-2.07)){result.delete(e);continue}
    if(!signed&&(a.rear||!a.street&&(!retail||e.w<6.2||p.distributed))){result.delete(e);continue}
    const centre=a.units[Math.floor(a.units.length*.5)]
    const score=Math.min(23,e.w)+(a.street?8:0)+(signed?-10:0)
    if(!centre.label&&score>best){best=score;title=centre}
  }
  // A block name identifies the whole property. Don't turn it into a
  // trading name on an unclaimed bay. Real customers were paired above.
  const block=(p.kind===4||p.kind===5)&&!p.suite&&/\b(?:buildings?|towers?|apartments?|residences?)\s*$/i.test(p.title)
  if(title&&p.title&&!block&&!labels.some(l=>l.name.toLowerCase()===p.title.toLowerCase())){
    title.label={name:p.title,detail:'building'}
  }
  if(title&&p.suite)title.primary=true
  if(labels.length&&!reserved.length&&!p.special&&!p.suite&&!p.distributed){
    courtDoors(b,m,lines,p,labels,result,inventory)
    pairShopNumbers(b.region,m,p,result,labels)
  }
  if(labels.length&&!p.distributed)signJoints(result,lines)
  if(p.suite){
    lobbyPlan(b,m,p,result,lines)
    if(title?.label?.detail==='building'&&!title.label.k&&(p.suite.upper||[...result.values()].some(a=>a.lobby?.door)))
      delete title.label
  }
  courtShops(m,lines,result)
  return result
}

const signs=[0x314243,0x3e4f3d,0x2a2c2f,0xe8e1d8,0x932f28,0x443a34,0x324764,0x5d3233,0xe3dbb3,0x272f36]
const food=[0x22362f,0x3c3330,0x6c2920,0x992a27,0xd4c4a2,0x352d28,0xa06d38]
function palette(label,seed){
  const {name='',detail,k}=label||{}
  if(/^Ray White\b/i.test(name))return [0xf4d32d,0x373837]
  if(/^Barfoot (?:&|and) Thompson\b/i.test(name))return [0x1f3453,0xf7f7f3]
  if(/^Harcourts\b/i.test(name))return [0x16375b,0xf7fcff]
  if(/^Bayleys\b/i.test(name))return [0x173465,0xfcfdfd]
  if(/^Repco\b/i.test(name))return [0xad211e,0xf5efde]
  if(/^Hammer Hardware\b/i.test(name))return [0x9f2421,0xfff2d9]
  if(/^Mitre 10\b/i.test(name))return [0xd06b27,0xfff4df]
  if(/^Paper Plus\b/i.test(name))return [0x313335,0xfafbfc]
  if(/^ANZ\b/i.test(name))return [0x005799,0xe7fafc]
  if(/^ASB\b/i.test(name))return [0xf5c42c,0x141619]
  if(/^Westpac\b/i.test(name))return [0xbc1527,0xffffff]
  if(/^BNZ\b/i.test(name))return [0x103867,0xffffff]
  if(/^Kiwibank\b/i.test(name))return [0x2e8b37,0xffffff]
  if(/^Subway\b/i.test(name))return [0x176732,0xffdc45]
  if(/^Life Pharmacy|^Mikko\b|^H\x26M\b/i.test(name))return [0xf1ece4,0x171818]
  if(/^One NZ\b/i.test(name))return [0x29473f,0xecf5de]
  if(/^Noel Leeming|^Bunnings|^Flight Centre|^Farmers Trading|^New World|^Westfield\b|^The Warehouse|^McDonald|^Pizza Hut/i.test(name))return [0xb5212d,0xfefcf4]
  if(/^PAK.nSAVE|^JB Hi.Fi/i.test(name))return [0xf3cb1d,0x181812]
  if(/^Four Square\b/i.test(name))return [0x2b6346,0xfffaf0]
  if(/^House of Travel|^AA Auto|^Pet Direct|^AS Colour|^Ford\b/i.test(name))return [0x1c3f74,0xfbfaf5]
  if(/^The Coffee Club|^Coffee Supreme|^Tank Juice/i.test(name))return [0x212626,0xf7f2e5]
  if(/^Starbucks\b/i.test(name))return [0x164335,0xf1efe4]
  if(/Pharmacy|Chemist/i.test(name)||detail==='pharmacy')return [0x18704b,0xffffff]
  if(/Farmers|^Nike\b/i.test(name))return [0x16181b,0xf4f3ef]
  if(/Countdown|Woolworths/i.test(name))return [0x215a37,0xe6f4df]
  const range=k===1?food:signs
  const bg=range[(seed>>>3)%range.length]
  return [bg,bg>0xc00000?0x252626:0xfff9eb]
}

const stockKind={beds:18,living:19,electrical:20,lighting:21,shoes:22,fabric:23,general:24}
export function inventory(label,shop,seed){
  const d=label?.detail||'',name=label?.name||''
  if(!shop)return 0
  const menu=diningStock(label)
  if(menu)return menu
  // A mapped use outranks words in a co-tenant or shopping centre name.
  // Only actual grocers and pharmacies get their labelled product walls.
  if(/^(?:pharmacy|chemist)$/.test(d))return 7
  if(/^(?:optician|optometrist|optometry|eyewear|hearing_aids|medical_supply|doctors?|dentist|clinic|hospital|veterinary|physiotherapist|massage|pet_grooming|gallery|art|art_gallery)$/.test(d))return 5
  if(/^(?:beauty|cosmetics|perfumery)$/.test(d))return /\bclinic\b/i.test(name)?5:11
  if(/^(?:hairdresser|barber|nails)$/.test(d))return 11
  if(/^(?:supermarket|convenience|dairy|grocery|grocer)(?:;|$)/.test(d))
    return showroomKind(name,d)==='market'?13:1
  if(/^(?:alcohol|wine|liquor|pet|tobacco|baby_goods|health_food|nutrition_supplements)$/.test(d))return 24
  if(/^(?:laundry|dry_cleaning|butcher|seafood|fishmonger|travel_agency|car_repair|loading_dock)$/.test(d))return 0
  const generic=!d||/^(?:building|yes|shop|retail)$/.test(d)
  const kind=showroomKind(name,d)
  if(stockKind[kind]!=null)return stockKind[kind]
  if(generic&&kind==='grocery')return 1
  if(kind==='market')return 13
  if(kind==='apparel')return 4
  if(/hotel|apartment|lobby/.test(d))return 17
  if(/bank|insurance|financial|office|estate_agent/.test(d))return 16
  if(/musical_instrument/.test(d)||/\b(?:musicworks|rockshop|guitars|music store)\b/i.test(name))return 6
  if(generic&&/\b(?:pharmacy|chemist)\b/i.test(name))return 7
  if(/\b(?:dentist|dental|physio(?:therapy)?|therapy|massage|doctor|medical|health|clinic|optometr(?:y|ist)|opticians?|eyewear|podiatry|veterinary)\b/i.test(name))return 5
  if(/clothes|shoe|department_store|fashion|tailor|bag/.test(d))return 4
  if(/hardware|doityourself|car_parts|paint|tools/.test(d)||/hardware|mitre 10|^bunnings|^repco\b/i.test(name))return 10
  if(/hair|beauty|nail|barber/.test(d)||/hairdress|barbers?|nail spa/i.test(name))return 11
  if(/florist|garden_centre|plant_nursery/.test(d)||/\b(?:florists?|flowers)\b/i.test(name))return 12
  if(/greengrocer|produce/.test(d)||/fruit (?:world|mart|market)/i.test(name))return 13
  if(/bakery|confectionery|pastry/.test(d)||/bakehouse|bakery|pâtisserie/i.test(name))return 14
  if(/books|stationery|newsagent|library/.test(d)||/^Paper Plus|bookshop|bookstore/i.test(name))return 15
  if(/\b(?:coffee|espresso|caf[eé]|roastery|tea house)\b/iu.test(name))return 2
  if(/\b(?:restaurant|takeaways?|pizzeria|pizza|kebab|noodles?|fish.bar|grill|kitchen|sushi|burgers?|eatery)\b/i.test(name))return 3
  if(generic&&/\b(?:grocer|dairy|dairies|mini mart|supermarket|superette|convenience store)\b/i.test(name))return 1
  if(/bank|building|office|travel_agency|hotel|agency|lawyer|financial|estate|service|centre|studio/.test(d))return 0
  if(/doctor|dentist|medical|health|vet|clinic/.test(d))return 5
  if(/electronics|copyshop|computer|car|repair|parts|interior|kitchen|lighting|art/.test(d))return 0
  if(label?.k===1)return /cafe|coffee|ice_cream/.test(d)?2:3
  if(label)return 0
  return [0,0,16,2,3,4,5][seed%7]
}
function board(b,l,r,y,top,z,col,shade=.72){
  if(r<=l||top<=y)return
  b.face('paint',col,[l,y,z],[r,y,z],[r,top,z],[l,top,z],null,[shade,shade,.977,.977])
}
// Physical aluminium sections up close, two-triangle profiles in the
// middle band. Contact recesses keep the glass seated in the sash.
function bar(b,l,r,y,h,z,col){
  if(!b.level)ledge(b,l,r,y,h,z,col)
  else board(b,l,r,y-h*.5,y+h*.5,z,col)
}
function stile(b,x,y,h,w,z,col){
  if(!b.level)rib(b,x,y,h,w,z,col)
  else board(b,x-w*.5,x+w*.5,y,h,z,col)
}
function door(b,x,base,head,w,metal,sign,letter,name,seed,number,plate){
  const l=x-w*.5,r=x+w*.5
  bar(b,l,r,base+.063,.126,.19,metal)
  bar(b,l,r,head,.096,.185,metal)
  if(b.level)return
  const hinge=seed&2?-1:1,handle=x+hinge*(w*.5-.143)
  ledge(b,l,r,base+.017,.054,.426,0x838377)
  thresholdBase(b,l+.017,r-.017,base-.008)
  board(b,l+.064,r-.064,base+.07,base+.164,.197,0xa2a4a0)
  b.pipe([handle,base+.77,.226],[handle,base+1.28,.226],.018,0xc3baaa,'metal',.018,5,true)
  for(const v of [.812,1.243])b.pipe([handle,base+v,.084],[handle,base+v,.227],.014,0xbeb69d,'metal',.014,5,false)
  const other=x-hinge*(w*.5-.114)
  board(b,other-.084,other+.084,head-.126,head-.042,.17,metal)
  // Short commercial openings can leave 1.924 m below the transom.
  // Check measured plates against the top of the lower vinyl name.
  if(number&&w>.79&&(plate?head-.183-.085>base+1.582+.055+.014:head-base>1.927)){
    const y=head-.183,width=.113+number.length*.079
    if(plate)civicTrim(b,x,y,width)
    board(b,x-width*.5,x+width*.5,y-.078,y+.078,.091,0x232a2a)
    b.label(number,x,y,.095,width-.033,.137,0xf4efda,0x232a2a,'number')
  }
  if(name&&(seed%3!==1||seed%7===3)){
    const span=clamp(name.length*.051,.317,w-.395)
    b.label(name,x,base+1.582,.089,span,.109,0xf8f3e8,null,'shopfront')
    for(let k=0;k<3;k++){
      const d=k===0?.069:k===1?.113:.091
      board(b,x-d,x+d,base+1.442-.024*k,base+1.451-.024*k,.088,0xdedacf)
    }
  }else{
    const edge=w*.5-.203
    for(let j=-3;j<=3;j++){
      const u=x+j*edge/3
      board(b,u-.024,u+.024,base+1.037,base+1.072,.089,0xc2c2b9)
    }
  }
  if((seed&4)===4){
    const u=x+hinge*(w*.5-.169)
    board(b,u-.073,u+.073,base+1.399,base+1.446,.095,sign)
    board(b,u-.051,u+.051,base+1.418,base+1.43,.098,letter)
  }
}
const parasols=sharedPlacements.filter(q=>q.tint&&(q.type==='picnic'||q.type==='cafe'))
function blade(b,x,y,z,d,bg,fg,name){
  const lo=y-.253
  // Hanging boards and parasols occupy the same overhead clearance.
  // Keep the fascia and the door name where a terrace fills the bay.
  const p=b.worldPoint(x,lo,z)
  for(const q of parasols){
    const dx=q.x-p.x,dz=q.z-p.z
    if(Math.abs(dx)>2.5||Math.abs(dz)>2.5)continue
    const r=(q.type==='picnic'?1.133:.997)*Math.SQRT2+.072+d*.5
    if(dx*dx+dz*dz<r*r)return
  }
  b.box(x,lo,z,.089,.289,d,bg)
  for(const side of [-1,1]){
    b.box(x,y-.086,z+side*d*.36,.039,.176,.039,0x272a2b)
    b.at(x+side*.049,lo,z,side*Math.PI*.5,()=>b.label(name,0,0,0,d*.948,.237,fg,bg,'shopfront'))
  }
}
function fasciaPanel(b,t,w,y,ht,z,boardCol,sign,letter,label,seed,large,unit,dairy){
  const l=t-w*.5,r=t+w*.5
  const alpha=boardCol===sign
  const tall=!dairy&&!!label&&alpha&&seed%5===1&&ht>.398&&w>4.318
  const y0=y-ht*.5,y1=y+ht*.5
  const front=z+.072
  // Dark lettering is cut out of a larger backlit fascia. Draw the
  // illuminated sheet at full width, with transparent atlas margins.
  const backlit=label&&letter<0x999999&&alpha&&!tall
  if(backlit)b.face('archSign',boardCol,[l,y0,front],[r,y0,front],[r,y1,front],[l,y1,front],null,[.831,.831,.967,.967])
  else board(b,l,r,y0,y1,front,boardCol,.893)
  if(b.level<2){
    b.face('paint',boardCol,[l,y1,front],[r,y1,front],[r,y1,z-.096],[l,y1,z-.096])
    for(const u of [l,r])b.face('paint',boardCol,[u,y0,z-.092],[u,y0,front],[u,y1,front],[u,y1,z-.092])
    b.at(0,0,z-.091,0,()=>bar(b,l,r,y1,.036,.172,shade(boardCol,1.13)))
    if(!b.level){
      const edge=shade(boardCol,.451)
      board(b,l,l+.02,y0,y1,front+.004,edge)
      board(b,r-.022,r,y0,y1,front+.004,edge)
      board(b,l,r,y0,y0+.024,front+.004,edge)
    }
  }
  if(!label||b.level===2)return
  const name=label.name
  const start=l+(unit.mitreLeft?unit.mitreLeft*front+.052:0)
  const end=r-(unit.mitreRight?unit.mitreRight*front+.052:0)
  const free=end-start
  if(free<.833)return
  if(unit.fascia){
    const q=unit.fascia
    const words=q.lines===2?name.split(/ (?=& )/):[name]
    const x=start+free*(q.start+q.end)*.5
    const h=ht*(words.length>1?.458:.843)
    for(const [i,text] of words.entries()){
      const v=y+h*(.5*(words.length-1)-i)*.951
      b.label(text,x,v,front+.009,free*(q.end-q.start),h,letter,boardCol,'vinyl')
    }
    return
  }
  const enamel=dairy&&alpha
  const height=enamel?Math.min(ht*.941,free*.91/(.386*name.length)):ht*(tall?.958:.866)
  const width=clamp(name.length*height*(enamel?.551:large?.504:.461)+.188,.739,free*.91)
  const shifted=!enamel&&!large&&free-width>1.487&&seed%7===6
  const anchor=shifted?start+.431+width*.5:.5*(start+end)
  if(!b.level&&enamel)dairyTrim(b,start,end,y0,y1,front,width,letter,sign,seed)
  const plaque=!alpha||tall
  if(plaque){
    const margin=tall?.154:.089
    const high=height+margin*.659
    b.box(anchor,y,front+.014,width+margin*1.14,high,.084,shade(sign,.79),'paint',.78)
    board(b,anchor-width*.5-margin*.479,anchor+width*.5+margin*.479,y-high*.5+.022,y+high*.5-.021,front+.059,sign)
  }
  const print=letter>0x999999||backlit?null:sign
  b.label(name,anchor,y,front+(plaque?.063:.006),width,height,letter,print,'shopfront')
}
// A tenancy follows the grade at its door. At the ends of a wide
// display the same datum can leave daylight beneath the kickboard or
// put the bottom rail well below the pavement. Fit the solid base to
// the individual panes, keeping the door opening and transom fixed.
function shopPlinth(b,wall,grid,base,sill,head,low){
  const {e,bottom}=wall,{left,span,count}=grid
  const n=Math.max(1,Math.ceil(span/.812))
  const grade=u=>b.ground(e.cx+e.nz*u+e.nx*.177,e.cz-e.nx*u+e.nz*.177)-low
  let end=grade(left),foot=base-.44,tops
  for(let i=0;i<count;i++){
    let bed=end,crest=end
    for(let j=1;j<=n;j++){
      end=grade(left+span*(i+j/n))
      bed=Math.min(bed,end)
      crest=Math.max(crest,end)
    }
    if(bed<foot-.046)foot=Math.min(foot,Math.max(bottom,bed-.177))
    // Step a full course at a mullion rather than sloping the frame.
    // Allow for the raised .132 m walking surface and the metal rail.
    if(crest+.169>sill){
      const courses=Math.ceil((crest+.218-sill)/.127)
      const y=Math.min(head-.179,sill+courses*.127)
      if(y>sill)(tops??=[])[i]=y
    }
  }
  return {foot,tops}
}
export function display(b,unit,cap,low,p,a,k,room=false,wall){
  const {t,w,grade,label}=unit
  const seed=hash(unit.x,unit.z,p.seed)
  const base=grade-low+.149
  const h=cap-base
  const lowTenant=p.suite&&(!!label?.k||a.raised)&&h<2.383
  const short=lowTenant||!!p.role&&h<2.383
  if(h<(lowTenant?1.481:short?2.044:2.1))return
  const detail=b.level===0
  const shop=a.retail||!!label
  const [sign,letter]=unit.sign||palette(label,seed)
  const stock=unit.stock??(unit.above&&!label?17:inventory(label,shop,seed))
  const dairy=stock===1&&label?.k===2&&/^(convenience|dairy)$/.test(label.detail)&&
    (p.kind===4||p.kind===5)&&!p.role&&!p.suite&&!p.special&&!p.hall&&!p.distributed&&
    unit.access&&w<=14&&a.retail
  const heritage=p.podium===4||p.podium===8
  const dark=heritage?0x392d24:0x272c2f
  const metal=unit.fascia?.frame??a.frame??((seed&1)||!shop?p.trim:heritage?0x503e30:0x7d8081)
  const depth=unit.covered?0:a.depth??Math.min(a.clear,shop?(heritage?2.58:2.318):1.169)
  const canopy=!short&&depth>.59&&(shop||!!label||!k)
  const head=short?cap-.019:a.head==null?base+clamp(h-.53,2.04,shop?2.79:3.24):clamp(a.head,base+2.116,cap-.14)
  const grid=displayGrid(unit,shop,seed)
  const {jamb,count,span,left,right}=grid
  const entry=unit.entry??grid.entry
  // Below door height a low return can only take a display window.
  const doors=unit.access!==false&&(!lowTenant||h>=2.026)&&(shop||!!label||k===Math.floor(a.units.length*.5))
  const frame=head-base
  const sill=base+(dairy?seed%3===1?.336:.259:shop?heritage&&seed%3===1?.436:.183:.279)
  const plinth=wall&&shopPlinth(b,wall,grid,base,sill,head,low)
  const down=plinth?.foot??base-.44
  const split=base+Math.min(2.173,frame-(short?.031:.116))
  const trim=heritage?p.body:metal
  const small=b.level===2
  stile(b,t-w*.5,down,cap,jamb,.263,trim)
  if(k===a.units.length-1)stile(b,t+w*.5,down,cap,jamb,.261,trim)
  if(cap>head){
    board(b,left,right,head,cap,.114,metal)
    if(cap-head>1.634){
      elevation(b,left,head+.558,right,cap-.152,.129,0,p.salt,metal,1,count)
      if(!small)bar(b,left,right,cap-.067,.135,.257,metal)
    }
  }
  const portal=portalPlan(b,p,span,frame,seed,room&&doors&&shop)
  // A short lintel can prevent a recessed entry while leaving full
  // display windows either side. Preserve the surveyed flat entrance.
  const flat=!portal&&dairy&&room&&doors&&frame>=2.037
  const cases=(portal||flat)&&windowDisplays(b,unit,grid,entry,stock,seed,sill,head,metal)
  const glass=(portal||cases)&&entryGlass(b,portal,left,right,entry,count,base,split,head,stock,(seed>>>8)&1023,dark,metal,cases)
  if(!glass){
    if(unit.showroom)displayGlass(b,left,right,base,head,.067)
    else if(doors&&entry<7&&count<64)
      flatEntryGlass(b,left,right,entry,count,base,head,.067,stock,(seed>>>8)&1023,dark)
    else elevation(b,left,base,right,head,.067,16+stock,(seed>>>8)&1023,dark,1,count)
  }
  if(small)board(b,left,right,down,sill,.179,dark)
  else{
    // One continuous masonry plinth supports the coloured boards on
    // the low side. Stop at the structural wall base above open space.
    const toe=Math.max(down,base-.867)
    if(toe>down)board(b,left,right,down,toe,.177,shade(p.body,.641),.446)
    const darkFrame=shade(metal,.647)
    const inset={left,right,base,head,z:.073}
    const rail=frame>2.43&&(heritage||seed%5!==1)
    const barHeight=base+Math.min(frame-.169,seed%6===4?2.46:split-base)
    const corner=dairy||stock===1&&p.role==='corner'
    const fasciaColour=unit.fascia?.plinth??(corner?kickColour(seed):stock===5||stock===7?0xc0c4b9:dark)
    const tiled=p.characterRow?seed%4!==2:heritage&&seed%5===1
    const estate=label&&(/estate|realty|barfoot|harcourts|bayleys|ray white|LJ Hooker|Harcourts/i.test(label.name)||label.detail==='estate_agent')
    for(let i=0;i<count;i++){
      const l=left+i*span,r=l+span,x=l+span*.5
      stile(b,l,base,head,.065,.158,metal)
      recess(b,inset,l,base+frame*.5,.074,frame,.079,.494)
      if(p.characterRow&&detail&&rail&&shop)topLight(b,l+.033,r-.034,barHeight+.023,head-.084,p,seed)
      if(doors&&i===entry){
        const opening=()=>door(b,x,base,split,glass?.width||span,metal,sign,letter,label?.name,seed,unit.number,unit.plate)
        if(glass)b.at(0,0,-glass.shift,0,opening)
        else opening()
        continue
      }
      const top=plinth?.tops?.[i]??sill
      const kick=base+(top-sill)
      board(b,l,r,toe,top,.177,tiled&&!dairy?shade(sign,.637):fasciaColour,.489)
      if(!detail)continue
      bar(b,l+.023,r-.023,top,.052,.232,metal)
      const occupied=printWindow(b,l,r,base,barHeight,seed,unit,stock,estate,i,entry,count,sign,metal,
        unit.fascia?.strip?Math.max(top,base+.99):top)
      if(unit.fascia?.strip&&top<base+.62){
        board(b,l+.033,r-.033,top+.024,base+.674,.085,0x9cb1b2)
        board(b,l+.033,r-.033,base+.674,base+.965,.085,unit.fascia.strip)
      }else if(unit.fascia?.plinth)bar(b,l+.026,r-.026,top-.049,.059,.195,metal)
      else if(corner)shopKick(b,l+.004,r-.004,kick,top,seed)
      else if(tiled&&p.characterRow)tileBase(b,l+.006,r-.006,kick,top,seed)
      else if(tiled){
        for(let j=1;j<4;j++){
          const v=top-j*.096
          board(b,l,r,v-.004,v+.004,.183,0x797672)
        }
      }
      if(!occupied)board(b,l+.031,r-.031,base+1.039,base+1.054,.085,0xbabbb2)
      if(!occupied&&(seed&32)===32)board(b,l+.031,r-.031,base+1.062,base+1.074,.084,0xbbbfb8)
      recess(b,inset,x,top,span,.086,.137,.39)
    }
    stile(b,right,base,head,.065,.158,metal)
    bar(b,left,right,head,.104,.188,metal)
    if(rail)bar(b,left,right,barHeight,.064,.163,metal)
    if(detail){
      board(b,left,right,head-.098,head-.048,.141,darkFrame)
      if(heritage&&rail&&frame>2.64&&seed%5===2){
        for(let i=0;i<count;i++)stile(b,left+(i+.5)*span,barHeight,head,.038,.138,metal)
      }
    }
  }
  if(unit.above)directories(b,unit,base,head,canopy?depth:0,left,right,entry,count)
  if(short){
    // On a low cottage eave the name sits on the internal blind. A
    // full-depth verandah would occupy the slope of the surveyed roof.
    if(!small&&label){
      const y=head-.229
      const width=Math.min(w-jamb-.21,Math.max(.962,label.name.length*.124))
      board(b,t-width*.5-.062,t+width*.5+.062,y-.147,y+.147,.163,sign)
      b.label(label.name,t,y,.168,width,.263,letter,sign,'shopfront')
    }
    return
  }
  if(!canopy&&!label)return
  const projection=canopy?depth:.194
  const ordinary=clamp(h*.134,.36,.666)
  const fasciaH=a.thickness??(dairy&&!a.sheltered&&canopy?
    Math.max(ordinary,Math.min(cap-head-.035,.491+.023*(seed%4))):ordinary)
  const y=head+.014+fasciaH*.48
  const finish=a.board??(shop||label?sign:metal)
  const mask={left:t-w*.5,right:t+w*.5,base:down,head:cap,z:.126}
  recess(b,mask,t,head+.013,w,.164,canopy?.663:.28,canopy?.516:.374)
  const l=t-w*.5,r=t+w*.5
  b.face('paint',metal,[l,head+.121,projection],[r,head+.121,projection],[r,head+.121,0],[l,head+.121,0])
  b.face('paint',0xbebbad,[l,head-.029,0],[r,head-.029,0],[r,head-.029,projection],[l,head-.029,projection],null,[.398,.398,.941,.941])
  fasciaPanel(b,t,w-.008,y,fasciaH,projection,finish,sign,letter,label,seed,a.distributed,unit,dairy)
  if(!canopy||b.level>=2)return
  if(a.sheltered&&cap>y+fasciaH*.5)
    board(b,l,r,y+fasciaH*.5,cap,projection,p.body)
  const lamps=w>5.4?[-.293,.293]:[0]
  const z=projection*.536
  const basis=b.m.elements
  const yaw=Math.atan2(basis[8],basis[0])
  for(const u of lamps){
    const x=t+w*u
    const width=seed%4===2?.254:.816
    const {x:east,y:height,z:south}=b.worldPoint(x,head-.061,z)
    const above=height-b.ground(east,south)-.12
    if(above>1.8&&above<4.81){
      b.canopyLights??=[]
      b.canopyLights.push([east,south,height,above,yaw])
    }
    if(detail)b.face('paint',0x91928c,[x-width*.5-.036,head-.04,z-.079],[x+width*.5+.036,head-.04,z-.079],[x+width*.5+.036,head-.04,z+.079],[x-width*.5-.036,head-.04,z+.079])
    b.face('archLantern',0xfbf4cd,[x-width*.5,head-.051,z-.056],[x+width*.5,head-.051,z-.056],[x+width*.5,head-.051,z+.056],[x-width*.5,head-.051,z+.056])
  }
  if(!detail)return
  // Close both exposed ends up to the fascia. A glazed corner can
  // leave the underside and an isolated upright visible in profile.
  for(const x of [l,r]){
    const exposed=x===l?!k&&!unit.mitreLeft:k===a.units.length-1&&!unit.mitreRight
    const edge=exposed?a.sheltered?cap:y+fasciaH*.5:head+.121
    const from=x===l?0:projection,to=projection-from
    b.face('paint',exposed?finish:metal,[x,head-.03,from],[x,head-.03,to],[x,edge,to],[x,edge,from])
  }
  const edge=shade(metal,.634)
  board(b,l,r,head-.071,head+.014,projection+.038,edge)
  if(shop&&label&&projection>1.06&&head-base>2.092)
    awningLining(b,l,r,head,projection,w,metal,seed)
  for(const u of [-.327,.327]){
    const x=t+w*u
    if(cap-head>1.29)b.pipe([x,cap-.16,.119],[x,head+.117,projection-.17],.021,metal,'paint',.021,5,false)
  }
  if(label&&projection>1.32&&head-base>2.494&&label.name.length<=19){
    blade(b,t-w*.31,head,projection*.53,Math.min(1.398,projection*.69),sign,letter,label.name)
  }
}

export function storeys(b,e,p,a,low,bottom,cap){
  if(p.suite&&a.lobby)return apartmentLobby(b,e,p,a,low,bottom,cap)
  const {w}=e
  // Base recessed behind the displays. Each tenancy has its own threshold so
  // awnings and shop doors can climb steep streets a few centimetres at a time.
  const left=-w*.5,right=w*.5
  const room=!b.level&&!a.distributed&&(p.kind===4||p.kind===5)&&
    a.units.every(u=>cap-u.grade+low>2.337)
  const z=room?-.602:0
  const back=shade(p.body,.744)
  b.face('plaster',back,[left,bottom,z],[right,bottom,z],[right,cap,z],[left,cap,z],null,[.29,.29,.836,.836])
  if(room){
    for(const x of [left,right])
      b.face('plaster',back,[x,bottom,z],[x,bottom,0],[x,cap,0],[x,cap,z],null,[.283,.507,.927,.616])
    b.face('paint',back,[left,cap,0],[right,cap,0],[right,cap,z],[left,cap,z],null,[.854,.854,.353,.353])
  }
  if(!a.distributed)for(let k=0;k<a.units.length;k++){
    const u=a.units[k]
    if(u.returnWall){
      // A stepped upper wing may extend beyond the lower boundary.
      // Keep its residential windows clear of sunken shopfronts.
      elevation(b,u.t-u.w*.5,bottom,u.t+u.w*.5,cap,.019,6,p.salt,p.body,1,Math.max(1,Math.round(u.w/3.29)))
    }else display(b,u,cap,low,p,a,k,room,{e,bottom})
  }
}
