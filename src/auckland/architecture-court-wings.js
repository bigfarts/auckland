// Stepped apartment courts. The dark inner decks, pitched perimeter,
// low triangular roofs and the higher eastern block share a signed
// set of facets in all three builders. See scripts/auckland/abbotts.md.
import {surfaceFacets,drawSurveyRoof} from './architecture-roof-survey.js'
import {wallSpans} from './architecture-survey-shell.js'
import {facade} from './architecture-survey-wall.js'
import {wallSeat} from './architecture-foundation.js'
import {profile} from './architecture-elevation.js'
import {apartmentProfile} from './architecture-apartment-plan.js'
import {apartmentFront} from './architecture-apartments.js'

const ivory=0xded7c9,biscuit=0xc1b3a0,bronze=0x544742
const pan={roof:0x8a6557,cover:'tile'}
const deck={roof:0x40444c}

function front(b,e,p,floor,top,rows,recess=0){
  const a=facade(b,e,p)
  if(e.w<3.4||top-floor<2.22){
    a.fill(0,e.w,floor,top)
    return
  }
  if(b.level===3)return b.wall(e,p.base,floor-p.base,top-p.base,p,p.form,rows,floor-p.base)
  if(recess){
    // Keep the returns above the low roof entirely inside the eave.
    const d=-recess,w=e.w
    a.poly([[0,top,d],[w,top,d],[w,top],[0,top]])
    a.poly([[0,floor],[0,floor,d],[0,top,d],[0,top]])
    a.poly([[w,floor,d],[w,floor],[w,top],[w,top,d]])
  }
  b.at(e.cx-e.nx*recess,p.base,e.cz-e.nz*recess,e.yaw,()=>{
    apartmentFront(b,e,p,floor-p.base,top-p.base,rows,false)
  })
}

function cap(w,a,b,y,left,right){
  if(left-y<.00001&&right-y<.00001)return
  if(left-y<.00001)w.poly([[a,y],[b,y],[b,right]])
  else if(right-y<.00001)w.poly([[a,y],[b,y],[a,left]])
  else w.poly([[a,y],[b,y],[b,right],[a,left]])
}

// Three light-framed covers over the paved approaches. Their top is
// distinct from the roof of the taller bay. Exact glazing is inferred.
function hood(w,l,r,start,top,measurement){
  const [d,h]=measurement,y=w.p.base+h
  const width=r-l,margin=width*.228
  for(let i=0;i<4;i++){
    const a=start+(top-start)*i/4,c=start+(top-start)*(i+1)/4
    w.fill(l,l+margin,a,c)
    w.fill(r-margin,r,a,c)
    w.window(l+margin,r-margin,a,i?a+2.38:y-.41,{sill:a+(i?.77:.22),top:c,
      sash:bronze,trim:biscuit,seed:w.p.salt+i,room:true})
  }
  w.band(l,r,y-.115,y+.09,d,d-.122,ivory)
  w.band(l,l+.127,y-.115,y+.09,d-.122,0,ivory)
  w.band(r-.127,r,y-.115,y+.09,d-.122,0,ivory)
  w.band(l+.127,r-.127,y-.068,y-.016,d-.123,0,0x495358)
  if(w.b.level<2)for(const a of [l+width/3,r-width/3]){
    w.band(a-.024,a+.024,y-.076,y+.023,d-.123,0,bronze)
  }
}

function outer(b,p,roof,e,coords,cover){
  const {base}=p,w=facade(b,e,p)
  for(const g of wallSpans(roof,e,base+p.height)){
    const {l,r,low}=g
    const side={...e,w:r-l,x:e.x+l*e.nz,z:e.z-l*e.nx,u:e.x+r*e.nz,v:e.z-r*e.nx,
      cx:e.x+(l+r)*.5*e.nz,cz:e.z-(l+r)*.5*e.nx}
    const [u,v]=coords(side.cx,side.cz)
    // The building steps twice along its 300 m frontage. On the high
    // corner the first level runs into the rising ground.
    const upper=u>310||u>300&&v>27
    const floor=base+(u<69.58?-.94:u<196.1?.034:upper?4.02:1.01)
    const foot=b.level===3?base-5:wallSeat(b,side,Math.min(floor,
      b.ground(side.x,side.z),b.ground(side.u,side.v),b.ground(side.cx,side.cz))-.46)
    const start=Math.min(floor,low-.049)
    w.fill(l,r,foot,start,0,0x9b9082,'plaster',[.31,.31,.88,.88])
    if(cover)hood(w,l,r,start,low,cover)
    else if(low<base+6)w.fill(l,r,start,low,0,biscuit)
    else front(b,side,p,start,low,Math.round((low-start)/3.1))
    for(const {a,b:c,y0,y1} of g.parts){
      cap(w,a,c,low,y0,y1)
      if(b.level<2&&c-a>.109)
        w.bar(a,y0-.066,c,y1-.066,.034,.125,bronze)
    }
  }
}

export function courtWings(b,m,site,lines){
  const {vertices,faces,axis:[c,t],origin:[x,z]}=site
  const coords=(u,v)=>[(u-m.s.x-x)*c+(v-m.s.z-z)*t,(v-m.s.z-z)*c-(u-m.s.x-x)*t]
  const roof=surfaceFacets(m.s,vertices,faces,c,t)
  const p=apartmentProfile(m,profile(m))
  const base=m.r[2]*.1
  Object.assign(p,{base,body:ivory,material:'plaster'})
  Object.assign(p.suite,{wall:ivory,surround:ivory,accent:ivory,
    metal:bronze,clad:biscuit,rail:0x80746a,rails:0xcebeaa,step:3.97,
    style:'gallery',industrial:false,courtyard:true})
  for(const [i,e] of lines.entries())outer(b,p,roof,e,coords,site.hoods[i])
  // Facing the low roofs, keep the upper rooms instead of sealing a
  // setback with a single opaque wall right up to the eaves.
  const step=e=>{
    const bottom=Math.max(e.low0,e.low1),top=Math.min(e.y0,e.y1)
    if(top-bottom<6.2||Math.abs(e.low0-e.low1)>.0001||e.w<2.9)return false
    front(b,e,p,bottom,top,Math.round((top-bottom)/3.1),.28)
    cap(facade(b,e,p),0,e.w,top,e.y0,e.y1)
    return true
  }
  const finish=(slope,f)=>{
    const y=f.a[1]-base
    if(y>16.1||y<6)return deck
    if(slope<.04&&[13.92,14.84,15.87].some(h=>Math.abs(h-y)<.01))return deck
    return pan
  }
  drawSurveyRoof(b,roof,{body:ivory,material:'plaster',skin:'archDeck',finish,step})
  return true
}
