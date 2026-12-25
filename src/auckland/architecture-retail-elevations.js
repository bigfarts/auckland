// Strip windows and shop piers surveyed on more than one side of the
// same building. Measurements follow a wall from its first corner, in
// metres, so that each side may have its own module, reveals and shade.
import {facade} from './architecture-survey-wall.js'
import {cutPanels} from './architecture-survey-panels.js'
import {structureStamp} from './architecture-plan-stamp.js'
import {shopWalls} from './architecture-retail-dimensions.js'
import {identitySite,identityTop,coveredAddition} from './architecture-identity.js'
import {hallRoof} from './architecture-podium.js'
import {corners,edges,fascia} from './roofs.js'

export function retailElevation(r){
  const site=shopWalls[r[0]]
  if(site&&site.stamp===structureStamp(r)&&coveredAddition(r))return site
}

// Narrow dark metal projections above individual openings. The cantilever
// casts its own shadow and the return stops at the inner frame of the bay.
function shade(w,{l,r,head},depth){
  const metal=w.p.frame
  w.band(l-.074,r+.074,head+.052,head+.117,depth,-.013,metal,true,true)
  if(!w.close)return
  const n=Math.max(1,Math.ceil((r-l)/1.872))
  for(let j=0;j<=n;j++){
    const x=l+.051+(r-l-.102)*j/n
    w.band(x-.019,x+.019,head+.009,head+.057,depth-.032,-.024,0x47433e)
    w.poly([[x,head-.062,-.049],[x,head+.057,-.049],[x,head+.057,depth*.61]],metal,0,'paint')
  }
}

function mullions(w,wall){
  const {b,p}=w
  if(wall.panel){
    const [l,r,a,c]=wall.panel
    w.band(l,r,a,c,.485,-.13,p.frame)
    w.band(l+.184,r-.159,a+.14,c-.14,.498,.483,0xcecec2)
    if(b.level<2)for(const t of [.312,.852]){
      const y=a+(c-a)*t
      w.band(l+.182,r-.157,y-.012,y+.012,.503,.495,0x6e7475)
    }
  }
  if(b.level>1)return
  for(const x of wall.drains??[]){
    const y=p.base+p.edgeHeight
    b.line(...w.pos(x,p.base-1.51,.09),...w.pos(x,y,.09),.103,.113,0x383b3b)
    if(w.close)for(let h=p.base+1.08;h<y-.11;h+=2.364)
      w.band(x-.073,x+.073,h-.018,h+.018,.156,-.006,0x4a4b48)
  }
}

// A pair of hangers, metal frame and unlettered opal faces. Use the
// actual slab above each fixing. A rising footway can cross a step.
function pendants(w,wall,cover){
  if(!wall.blades)return
  const metal=w.p.frame
  for(const u of wall.blades){
    const [x,,z]=w.pos(u,0,1.22)
    const y=identityTop(cover,x,z)-cover.step.depth
    const bottom=y-.656,top=y-.246,l=.576,r=1.885
    for(const d of [l+.217,r-.217])w.bar(u,top,u,y+.019,d,.029,metal)
    const mid=(top+bottom)/2
    w.b.line(...w.pos(u,mid,l),...w.pos(u,mid,r),top-bottom,.111,metal)
    for(const sign of [1,-1]){
      const X=u+.057*sign,d=sign===1?[r-.067,l+.067]:[l+.067,r-.067]
      w.poly([[X,bottom+.052,d[0]],[X,bottom+.052,d[1]],
              [X,top-.052,d[1]],[X,top-.052,d[0]]],0xc6c3b4,0,'paint')
    }
  }
}

// Keep suspended fixtures with the sheet that owns their canopy. Ties
// attach to the observed wall, so they require both registrations.
export function coverDetails(b,m,cover){
  if(b.level>1||!cover.step||!cover.addition)return
  const r=m.s.b.find(q=>q[0]===cover.addition[0])
  const site=r&&retailElevation(r)
  if(site?.companion!==m.r[0])return
  const lines=edges(corners(r[1],m.s))
  for(const [i,wall] of site.edges.entries()){
    const w=facade(b,lines[i],{base:site.base,frame:site.trim})
    pendants(w,wall,cover)
    for(const u of wall.ties??[]){
      const [x,,z]=w.pos(u,0,1.84)
      const y=identityTop(cover,x,z)
      w.band(u-.064,u+.064,y+.846,y+.93,.126,0,site.trim)
      b.line(...w.pos(u,y+.89,.116),...w.pos(u,y-.016,1.84),.016,.016,0x626468)
    }
  }
}

function storefront(b,e,site,wall,p){
  const base=p.base,y=base+site.edgeHeight
  const parts=(a,c)=>[{a:0,b:e.w,low0:a,low1:a,y0:c,y1:c}]
  const lower=facade(b,e,{...p,body:site.ground})
  const floor=base-3
  const upper=facade(b,e,p)
  // The street rises continuously while lintels and sills step by unit.
  // Only the shopfronts get displays. Fixed returns and the unobserved
  // rear use non-retail glass; no tenant names follow from this evidence.
  const ground=wall.shop.map(([l,r,sill,head,lights,kind])=>({
    l,r,sill,head,below:lights,above:lights,door:kind!=='fixed',
    recess:!kind,stock:kind?undefined:0,transom:kind?head:Math.min(head-.16,sill+2.425)
  }))
  cutPanels(lower,{ribbed:true},parts(floor,site.datum),ground)
  const openings=[]
  for(const [sill,head] of site.rows)for(const [l,r,lights] of wall.upper)
    openings.push({l,r,sill,head,below:lights,above:lights,upper:true})
  const panes=cutPanels(upper,{ribbed:true},parts(site.datum,y),openings)
  if(wall.shade&&b.level<2)for(const f of panes)shade(upper,f,wall.shade)
  mullions(upper,wall)
}

export function retailWalls(b,m,outline,lines,base,profile){
  const site=retailElevation(m.r)
  if(!site||lines.length!==site.edges.length||
     lines.some((e,i)=>Math.abs(e.w-site.edges[i].width)>.025))return false
  if(site.companion&&b.level<3){
    // The distant stream already verifies the host and companion pair.
    const r=m.s.b?.find(q=>q[0]===site.companion)
    if(!r||!identitySite(r))return false
  }
  const y=base+site.edgeHeight
  const p={...profile,base,edgeHeight:site.edgeHeight,body:site.body,frame:site.trim,trim:site.trim,material:'archBrick',old:false}
  const mode=b.mode
  if(b.level===3)b.mode=19
  const roof=hallRoof(b,m,outline,[],lines,y,base+site.top,m.r[8],m.r[5])
  if(b.level===3)b.mode=mode
  for(const [i,e] of lines.entries()){
    storefront(b,e,site,site.edges[i],p)
    fascia(b,e,y,roof,site.body,site.trim,b.level<2,false,'archBrick',.113)
  }
  return true
}
