import {wallSeat} from './architecture-foundation.js'
import {clamp,hash} from './world.js'
import {corners,edges} from './roofs.js'
import {profile} from './architecture-elevation.js'
import {facade} from './architecture-survey-wall.js'
import {retailWalls} from './architecture-retail-elevations.js'
import {surveyRoof,surveyKey,drawSurveyRoof} from './architecture-roof-survey.js'
import {appearanceFor} from './architecture-appearance.js'
import {observations} from './architecture-observations-data.js'
import {campusPalette} from './architecture-campus.js'
import {drawCrowns} from './architecture-roof-crowns.js'
import {rooftop} from './architecture-rooftop.js'
import {loggia,entries,crossGable} from './architecture-survey-arcade.js'
import {surveyFrontage} from './architecture-survey-front.js'
import {marketVenue} from './architecture-market-venue.js'
import {containerShell} from './architecture-container.js'
import {surveyedRow} from './architecture-shop-shell.js'
import {retractableShell} from './architecture-retractable.js'

function scheme(m,base,lines,profileData){
  const p=profileData??profile(m),r=m.r
  const usage=p.use||p.title||''
  const measured=appearanceFor(m.id)
  const pair=observations[m.id],finish=pair&&surveyKey(r)===pair[0]?pair[1]:null
  const teaching=r[6]===7&&!/medical|museum|hospital|laborator|clinic|auditorium|university/i.test(usage)
  const palette=teaching?campusPalette(m,p):null
  const old=finish?.old??(p.kind===8&&p.height>6.5&&p.height<19&&measured?.finish!=='metal')
  const hall=palette?.hall||/gymnasium|gym|hall|sports|swimming|theatre|auditorium|arena/i.test(usage)
  const material=palette?.material??({brick:'archBrick',concrete:'plaster',stone:'rock',wood:'siding',metal:'batten'}[measured?.finish]||'plaster')
  const body=measured?.wall??palette?.body??p.body
  const axis=lines.find(e=>entries(m.id,e).length>1)
  return {...p,...palette,body,teaching,hall,base,old,material,axis,curved:!!(axis&&finish?.pediment),
    trim:palette?.trim??0xdbd8ca,frame:palette?.frame??(old?0xeee8da:0x4a4c47),tile:measured?.steep?.roof??0x985a49,
    form:hall?10:old?4:material==='archBrick'?8:2,...finish}
}

function section(e,a,c){
  return {...e,w:c-a,x:e.x+e.nz*a,z:e.z-e.nx*a,u:e.x+e.nz*c,v:e.z-e.nx*c,
    cx:e.x+e.nz*(a+c)*.5,cz:e.z-e.nx*(a+c)*.5}
}

// Several plane cuts along a gable still form one wall. Preserve every
// eave vertex and split the bay run only at a physical vertical break.
export function wallSpans(roof,e,nominal){
  const lines=roof.runs(e),groups=[]
  let stop=0
  const add=(a,b,y0,y1)=>{
    if(b-a<.00001)return
    let g=groups.at(-1)
    if(!g||Math.abs(g.end-y0)>.913){
      g={l:a,low:Infinity,high:-Infinity,parts:[]}
      groups.push(g)
    }
    g.end=y1;g.r=b
    if(y0>g.high||y1>g.high)g.ridge=y0>y1?a:b
    g.low=Math.min(g.low,y0,y1)
    g.high=Math.max(g.high,y0,y1)
    g.parts.push({a,b,y0,y1})
  }
  for(const q of lines){
    if(q.a-stop>.00001){
      const y=groups.at(-1)?.end??q.y0
      add(stop,q.a,y,q.y0)
    }
    add(Math.max(q.a,stop),q.b,q.y0,q.y1)
    stop=Math.max(stop,q.b)
  }
  if(stop<e.w-.00001){
    const y=groups.at(-1)?.end??nominal
    add(stop,e.w,y,y)
  }
  return groups
}

function cap(w,a,c,y,left,right){
  const l=left-y>.00001,r=right-y>.00001
  if(!l&&!r)return
  if(!l)w.poly([[a,y],[c,y],[c,right]])
  else if(!r)w.poly([[a,y],[c,y],[a,left]])
  else w.poly([[a,y],[c,y],[c,right],[a,left]])
}

function lightBand(w,l,r,floor,top,p,seed,door=false,upper=false){
  const width=r-l,room=top-floor
  const {b,fill,band,window}=w
  const old=p.old,tall=p.hall&&!door
  if(width<1.04||room<1.14){
    fill(l,r,floor,top)
    return
  }
  const side=clamp(width*(old?.239:tall?.184:.119),.173,old?.896:.696)
  const sill=door?floor:tall?top-Math.min(1.371,room*.35):
    floor+Math.min(.965,room*(old?.191:upper?.162:.264))
  const head=door?Math.min(floor+2.32,top-.234):top-Math.min(old?.465:.338,room*(tall?.08:.146))
  if(head-sill<.47||width<side*2+.371){
    fill(l,r,floor,top)
    return
  }
  fill(l,l+side,floor,top)
  fill(r-side,r,floor,top)
  const depth=old?.23:tall?.106:.129
  const arch=old&&p.kind===8&&room>2.8
  window(l+side,r-side,floor,head,{top,sill,door,depth,seed,rise:arch?Math.min((width-2*side)*.42,.89):0})
  if(b.level>1)return
  if(!old&&!tall&&!door&&room>2.1){
    if((seed&3)===2&&p.teaching){
      const y=head+.058
      band(l+side-.101,r-side+.101,y,y+.102,.472,-.034,p.trim)
      if(!b.level)for(const x of [l+side+.144,r-side-.144]){
        w.bar(x,head,x,y+.055,.231,.052,0x5d635e)
      }
    }
  }
  if(!b.level&&old&&!door&&!arch)band(l+side-.071,r-side+.071,head,head+.073,.048,-.042,p.trim)
}

function illuminate(w,l,r,floor,top,p,hints,upper=false){
  const {b,e}=w
  const height=top-floor,width=r-l,room=p.old?4.16:p.teaching?3.544:3.761
  if(width<1.286||height<1.354){
    w.fill(l,r,floor,top)
    return
  }
  const rows=(p.hall||p.kind===8)?1:clamp(Math.round(height/room),1,24)
  const rise=height/rows
  const verified=hints.filter(q=>q.u>l+.46&&q.u<r-.46&&q.y<top-1.856&&q.y>floor-.61)
  const special=p.curved&&upper&&height>1.798
  if(w.far&&!special){
    b.wall(section(e,l,r),floor,0,height,p,p.form,rows,0)
    return
  }
  const interval=p.spacing&&p.old?Math.min(3.121,p.spacing*.74):p.hall?4.57:p.old?2.512:p.teaching?3.542:2.99
  const count=clamp(Math.round(width/interval),1,63)
  const plan=[]
  const unit=width/count
  for(let i=0;i<count;i++){
    const a=l+unit*i,c=i===count-1?r:a+unit
    const q=verified.find(q=>q.u>=a&&q.u<c)
    if(!q||q.u-a>.702&&c-q.u>.702)plan.push({a,c,q})
    else if(q.u-a<=.702&&i&&plan.at(-1).c===a&&!plan.at(-1).q){
      plan.pop()
      plan.push({a:a-unit,c,q})
    }else if(i<count-1){
      plan.push({a,c:c+unit,q});i++
    }else plan.push({a,c})
  }
  const key=hash(e.x,e.z,p.salt)
  for(let j=0;j<rows;j++){
    const y=floor+j*rise
    for(let i=0;i<plan.length;i++){
      const {a,c,q}=plan[i]
      const high=y+rise,seed=key+i+5*j
      const door=!!(q&&q.y>=y-.611&&q.y<high-1.856)
      if(door){
        const width=clamp(q.width,.93,1.982)
        const left=clamp(q.u-width*.5,a+.078,c-.151)
        const right=Math.min(c-.078,left+width)
        const low=Math.max(y,q.y)
        w.fill(a,left,y,high);w.fill(right,c,y,high);w.fill(left,right,y,low)
        w.window(left,right,low,Math.min(high-.167,low+2.239),{top:high,door:true,depth:.229,seed})
      }else lightBand(w,a,c,y,high,p,seed,false,upper)
    }
    if(j&&!w.far)w.band(l,r,y-.138,y+.064,.069,-.041,p.trim,false,b.level<2)
  }
}

function outside(b,e,p,roof,m,plinth){
  const base=p.base
  const hints=entries(m.id,e,true)
  const publicDoors=entries(m.id,e)
  const groups=wallSpans(roof,e,base+m.r[3]*.1)
  for(const g of groups){
    const {l,r,low,high,parts,ridge}=g
    const outer=section(e,l,r)
    const foot=b.level===3?base-6.86:
      wallSeat(b,outer,Math.min(base,b.ground(outer.x,outer.z),b.ground(outer.u,outer.v),
        b.ground(outer.cx,outer.cz))-.675)
    const floor=publicDoors.length?publicDoors[0].y:
      p.curved?entries(m.id,p.axis)[0].y:Math.min(base,low-.123)
    const arcade=publicDoors.length>=2&&groups.length===1&&loggia(b,e,p,publicDoors,low,foot)
    const w=facade(b,e,p)
    if(!arcade){
      const ground=Math.min(foot,low-.137,floor-.037)
      const bottom=Math.min(plinth??floor,low)
      if(plinth==null)w.fill(l,r,ground,bottom,0,0x837b6d,'plaster',[.33,.33,.888,.888])
      const gable=p.curved&&crossGable(w,bottom,low,high,l,r,ridge,p)
      if(!gable)illuminate(w,l,r,bottom,low,p,[...publicDoors,...hints])
      if(!b.level&&r-l>.755&&low-bottom>.856){
        w.band(l,r,bottom-.106,bottom+.022,.049,-.024,0x897d6e,false)
      }
    }
    for(const {a,b:c,y0,y1} of parts){
      cap(w,a,c,low,y0,y1)
      if(arcade||b.level>=2||c-a<.089)continue
      const A=w.pos(a,y0-.042,.026),C=w.pos(c,y1-.042,.026)
      b.line(...A,...C,.124,.095,p.trim)
      if(!b.level&&Math.abs(y1-y0)<(c-a)*.097&&c-a>.747){
        b.line(...w.pos(a,y0-.066,.107),...w.pos(c,y1-.066,.107),.073,.111,p.old?0x594b41:0x565a57)
      }
    }
  }
}

function stepWall(b,e,p){
  const low=Math.max(e.low0,e.low1),high=Math.min(e.y0,e.y1)
  if(high-low<(p.old?1.353:1.659)||e.w<1.874||e.w<high-low-.965)return false
  const w=facade(b,e,p)
  if(e.low0<low)w.poly([[0,e.low0],[e.w,low],[0,low]])
  if(e.low1<low)w.poly([[0,low],[e.w,e.low1],[e.w,low]])
  illuminate(w,0,e.w,low,high,p,[],true)
  cap(w,0,e.w,high,e.y0,e.y1)
  if(b.level<2)w.bar(0,e.y0-.02,e.w,e.y1-.02,.038,.127,p.trim)
  return true
}

export function surveyShell(b,m,outline,lines,base,p){
  // Retain the separate podium, entrance, public halls and apartment
  // floors where dedicated builders already resolve their vertical tiers.
  if(m.r[6]===3||p?.special||p?.hall)return false
  if(m.r[6]===5&&retailWalls(b,m,outline,lines,base,p))return true
  if(m.id===4034183&&marketVenue(b,m,outline,lines,base))return true
  if(m.r[6]===4&&containerShell(b,m,outline,lines,base))return true
  if(m.r[6]===4&&surveyedRow(b,m,p))return true
  if(m.r[6]===11&&retractableShell(b,m))return true
  const roof=surveyRoof(m)
  if(!roof)return false
  const palette=scheme(m,base,lines,p),r=m.r
  const holes=(r[11]??[]).map(path=>corners(path,m.s)).filter(q=>q.length>=3)
  const street=surveyFrontage(b,m,base,palette,roof,lines)
  const wall=street?.wall??palette
  for(const e of lines)if(!street?.measured.has(e))outside(b,e,wall,roof,m,street?.risers.get(e))
  for(const ring of holes)for(const e of edges(ring.slice().reverse()))outside(b,e,wall,roof,m)
  drawSurveyRoof(b,roof,{body:wall.body,material:wall.material,colour:r[5]||0x918a80,
    finish:slope=>appearanceFor(m.id,slope),step:e=>street?.steps.has(e)||stepWall(b,e,wall)})
  if(r[13]?.length){
    const skin=roof.height
    skin.wall=base+r[3]*.1
    rooftop(b,m,lines,outline,holes,skin,[],base,wall,true)
  }
  drawCrowns(b,m,roof.height,wall)
  return true
}
