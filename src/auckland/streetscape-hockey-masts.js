// Stadium lamp banks between Cello 1 and TigerTurf 2. Positions and
// levels from the same survey as the folded canopy, counts from the
// west elevation photograph. See scripts/auckland/hockey-centre.md.
import {hockeyAxis,hockeyPoint,hockeyCentreID,isHockeyCentre} from './architecture-hockey-centre-plan.js'
import {shedCourt} from './architecture-hockey-shed-plan.js'
import {sportBank} from './night-lamps-sport.js'
import {groundAt} from './streetscape-height.js'

// Shaft, local ground, tiers [top elevation, head count] from high to low.
const lights=[
  [-1.07,-52.01,32.18,[[57.84,4],[56.8,3],[55.75,3],[50.58,3],[49.67,3],[48.68,3]]],
  [37.65,-52.01,32.23,[[57.74,4],[56.73,3],[55.69,3],[50.56,3],[49.6,3],[48.61,3]]],
  [-17.22,-31.39,33.97,[[52.03,3]]],
  [17.34,-31.47,33.95,[[51.76,3]]]
]
const banks=lights.map(q=>[...hockeyPoint(q[0],q[1]),...q.slice(2)])
const steel=0xb5bcbd

export function hockeyBank(b,x,z,y,rows,yaw,through=false,focus=0){
  const coarse=b.level===2,id=coarse?'far':'metal'
  // The two larger masts emerge from the support shafts already in
  // the building model. Continue them through the membrane. The
  // opposite pair are freestanding in the western eave recesses.
  const foot=through?41.25:y-.19
  const top=rows[0][0]
  b.pipe([x,foot,z],[x,top-.16,z],rows.length>1?.154:.127,steel,id,.077,b.level?6:10)
  if(through){
    b.pipe([x,41.94,z],[x,42.24,z],.508,0xd9d9d7,id,.243,b.level?6:12)
  }else{
    b.box(x,y+.102,z,.368,.302,.368,0x868887,id)
    b.hit(x,z,.368,.368)
  }
  const heads=[],opposite=[]
  b.at(x,0,z,yaw,()=>{
    for(const [h,n,spacing=n===4?.907:1.055,reach=.164] of rows){
      const span=(n-1)*spacing,offset=reach-Math.sign(reach)*.164
      if(offset)b.box(0,h-.282,offset*.5,.085,.081,Math.abs(offset)+.065,steel,id)
      b.box(0,h-.282,offset,span+.307,.079,.114,steel,id)
      for(let i=0;i<n;i++){
        const u=i*spacing-span*.5
        b.at(u,h-.211,reach,0,()=>{
          const lights=reach<0?opposite:heads
          lights.push(b.worldPoint(0,-.088,0))
          b.box(0,0,0,.752,.151,.765,0x727979,id)
          if(!coarse)b.face('paint',0xd2d4cd,[-.34,-.081,.344],[-.34,-.081,-.344],
            [.34,-.081,-.344],[.34,-.081,.344])
        },reach<0?.369:-.369)
      }
    }
  })
  sportBank(b,y,yaw,heads,focus)
  sportBank(b,y,yaw+Math.PI,opposite,-focus)
}

// The southeast mast stands clear of the shed and the turning path.
// Two groups of two tiers face into the pitch at a measured angle.
const foot=hockeyPoint(70.61,-55.06)
const tiers=[[57.68,6],[56.84,5],[50.49,4],[49.57,5]]
export function serviceMast(b){
  const [x,z]=foot
  if(!b.covers(x,z)||!shedCourt(b.region.at(x,z)))return
  const y=groundAt(b,x,z)
  if(Math.abs(y-31.85)<.42)hockeyBank(b,x,z,y,tiers,Math.PI-hockeyAxis[2]+.78)
}

export function hockeyMasts(b){
  for(const [x,z,h,rows] of banks){
    if(!b.covers(x,z))continue
    const q=b.region.at(x,z)?.b?.find(r=>r[0]===hockeyCentreID)
    if(!isHockeyCentre(q))continue
    const grade=groundAt(b,x,z)
    if(Math.abs(grade-h)>.52)continue
    const through=rows.length>1
    hockeyBank(b,x,z,grade,rows,(through?Math.PI:0)-hockeyAxis[2],through)
  }
}
