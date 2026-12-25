// Wall layout for houses and terraces with registered photographs. Opposite
// elevations are deliberately kept separate from the photographed record.
import {wingFittings,downpipes,wingPiers,dressedEntry} from './architecture-wing-fittings.js'
import {shade} from '../mesh.js'
import {bandRoof,closeBands} from './architecture-band-roof.js'
import {rowPorch} from './architecture-row-porch.js'
import {balconyRuns} from './architecture-balconies.js'
import {rectangle,reveal,bandLight,leaf,relievingArch} from './architecture-band-joinery.js'
import {measuredSides,sideFinish} from './architecture-street-cladding.js'
import {terrainBand} from './architecture-foundation.js'
import {entryMasonry} from './architecture-entry-masonry.js'
import {landing} from './architecture-steps.js'
import {glazedEntry,fanlight,gableJoin,turnLanding,archedTrim} from './architecture-veranda.js'
import {openGable} from './architecture-gable-frames.js'
import {gableCourse} from './architecture-panelling.js'
import {veneerUV} from './architecture-veneer.js'
import {fascia,edgeLevel} from './roofs.js'

const steel=0x343639
// Run a single board pitch through the aperture cuts and up the rakes.
// Clip each course to the strip so there is no sawtooth above the roof.
function weatherboards(b,p,l,r,bottom,left,right,tone){
  const pitch=p.wallCourse,low=Math.min(left,right),high=Math.max(left,right)
  const at=h=>l+(r-l)*Math.max(0,Math.min(1,(h-left)/(right-left)))
  for(let j=Math.floor(bottom/pitch);j*pitch<high;j++){
    const a=j*pitch,d=Math.max(bottom,a),c=Math.min(high,a+pitch)
    if(c-d<.0001)continue
    const detail=h=>.029-(h-a)/pitch*.018
    const row=(y,z)=>{
      if(z-y<.0001)return
      const i=left<right?at(y):l,k=left>right?at(y):r
      const m=left<right?at(z):l,n=left>right?at(z):r
      if(k-i<.0001)return
      const P=[i,y,detail(y)],Q=[k,y,detail(y)],R=[n,z,detail(z)],S=[m,z,detail(z)]
      const uy=(j+.17+.69*(y-a)/pitch)/21,uz=(j+.17+.69*(z-a)/pitch)/21
      b.face('siding',tone,P,Q,R,n-m<.0001?null:S,
        [uy,i/2.4,uy,k/2.4,uz,n/2.4,uz,m/2.4],[1,1,.836,.836])
      if(y===a)b.face('paint',shade(tone,.55),[i,y,.004],[k,y,.004],Q,P)
    }
    if(low>d&&low<c){row(d,low);row(low,c)}
    else row(d,c)
  }
}

function strip(b,p,l,r,a,c,d,f,tone=p.body,z=0){
  if(p.lower&&Math.min(a,c)<p.lower.top){
    const {top,body}=p.lower
    const upper={...p,lower:null}
    strip(b,p.lower.paint??upper,l,r,a,c,Math.min(d,top),Math.min(f,top),body,z)
    if(Math.max(d,f)>top)strip(b,upper,l,r,top,top,d,f,tone,z)
    return
  }
  const material=b.level===2?'far':p.brick?'homeBrick':p.material
  if(r-l<.0001||Math.max(d-a,f-c)<.0001)return
  const uv=p.brick?veneerUV(p,l,r,a,d):[l,a,r,c,r,f,l,d]
  if(p.brick&&(a!==c||d!==f)){
    const side=veneerUV(p,l,r,c,f)
    uv[3]=side[3]
    uv[5]=side[5]
  }
  if(!p.brick&&p.material==='siding'){
    if(!b.level&&p.wallCourse&&z===0&&Math.abs(a-c)<.0001)
      return weatherboards(b,p,l,r,a,d,f,tone)
    const {first,span}=gableCourse(p)
    uv.splice(0,8,first+a/span,l/2.4,first+c/span,r/2.4,first+f/span,r/2.4,first+d/span,l/2.4)
  }
  if(!p.brick&&p.material==='batten'&&p.wallCourse){
    const repeat=.135/p.wallCourse
    for(let i=0;i<uv.length;i+=2)uv[i]*=repeat
  }
  b.face(material,tone,[l,a,z],[r,c,z],[r,f,z],[l,d,z],uv)
}

// Partition the real elevation only at jambs, ridge changes and colour
// joins. This leaves actual openings and continuous brick courses around
// windows with unequal heads. y is relative to the surveyed datum.
export function elevation(b,p,l,r,foot,top,bends,cuts,tint){
  const path=[l,r,...bends]
  for(const q of cuts)path.push(q.l,q.r)
  const points=[...new Set(path)].sort((x,y)=>x-y)
  for(let k=1;k<points.length;k++){
    const x=Math.max(l,points[k-1]),u=Math.min(r,points[k])
    if(u-x<.0001)continue
    const inner=cuts.filter(q=>q.l<u-.0001&&q.r>x+.0001).sort((a,d)=>a.a-d.a)
    let a=foot,c=foot
    for(const q of inner){
      const slope=(q.d-q.c)/(q.r-q.l)
      strip(b,p,x,u,a,c,q.a,q.a,tint)
      a=q.c+(x-q.l)*slope
      c=q.c+(u-q.l)*slope
    }
    strip(b,p,x,u,a,c,top(x),top(u),tint)
  }
}

function sill(data,x,y){
  const [l,r,a,c,d,bar,rail]=data
  const rails=Array.isArray(rail)?rail.map(h=>y+h*.01):undefined
  return {l:x+l*.01,r:x+r*.01,a:y+a*.01,c:y+c*.01,d:y+(d??c)*.01,
    bar:bar==null?null:Array.isArray(bar)?bar.map(b=>x+b*.01):x+bar*.01,
    rails,rail:rail==null?null:rails?.[0]??y+rail*.01}
}

// The same opening can face a covered threshold or a fully separate
// side street. Keep its cuts, coverings and glass in one reference frame.
export function tracedLight(b,o,x,y,i,data){
  const q=sill(data,x,y)
  if(o.postHalf&&i<o.windows.length)q.postHalf=o.postHalf
  if(o.tilt?.[i])q.vented=o.tilt[i]
  if(o.railPanes?.[i])q.railPanes=o.railPanes[i]
  if(o.slats?.[i])q.slats=o.slats[i]
  if(o.coverings?.[i])Object.assign(q,o.coverings[i])
  if(o.whiteBlinds?.[i]!=null){
    // Measure from the head of the clear glass to the hem, allowing
    // for the top and bottom stops on the detailed sash.
    const trim=b.level===2?0:.034
    q.roller=(q.c-trim-y-o.whiteBlinds[i])/(q.c-q.a-2*trim)
  }
  return q
}

export function landingBase(b,p,steps,grade){
  if(!steps)return
  const {l,r,x,y,depth}=steps
  const bottom=Math.min(grade(l,0),grade(l,depth),grade(r,0),grade(r,depth),y-.128)-.254
  const centre=(l+r)*.5
  b.box(centre,(bottom+y-.06)*.5,depth*.5,r-l,y-.06-bottom,depth,0x978d7e,'plaster',.58)
  b.box(centre,y-.03,depth*.5,r-l+.026,.06,depth+.044,0xb8b4aa,'paint',.74)
  if(b.level<2){
    landing(b,{...p,eraStyle:'postwar'},steps,grade)
    if(steps.court)return entryMasonry(b,p,steps,grade)
    if(y-grade(x,depth)>.531)for(const u of [l+.061,r-.061]){
      b.box(u,y+.46,.082,.042,.931,.042,steel)
      b.box(u,y+.92,depth/2,.049,.052,depth,steel)
      b.box(u,y+.32,depth/2,.029,.031,depth,steel)
      if(!b.level)for(let z=.183;z<depth;z+=.118)b.box(u,y+.62,z,.019,.596,.02,steel)
    }
  }
}

function entry(b,p,o,s,x,y,Q,inside){
  const {l,r,a,c}=Q,z=-o.recess[4]*.01
  const [left,right,low,leafY,over,colour]=o.door
  const door=[x+left*.01,x+right*.01,y+low*.01,y+leafY*.01,y+over*.01,colour]
  const doorCut={l:door[0],r:door[1],a:door[2],c:door[4],d:door[4]}
  const body=o.board??p.body
  const base=s?.y??door[2]-.037
  reveal(b,p,l,r,a,c,c,z,o.post!=null)
  b.at(0,0,z,0,()=>{
    const trim={...p,brick:!o.board,body,material:o.board?'batten':p.material}
    elevation(b,trim,l,r,a,()=>c,[],[doorCut,...inside],shade(body,.67))
    if(o.board&&!b.level){
      // Narrow vertical boards stop at each surveyed reveal.
      for(let u=door[1]+.07;u<r-.02;u+=.108){
        const window=inside.find(q=>u>q.l-.012&&u<q.r+.012)
        rectangle(b,u,u+.009,a,window?.a??c,.007,shade(body,.32))
      }
    }
    leaf(b,p,door,0)
    for(const q of inside)bandLight(b,trim,q)
    b.box((l+r)*.5,base-.023,-z*.5,r-l,.046,-z+.018,0xa39d93)
  })
  if(o.post!=null&&b.level<2){
    // The recessed wall meets an open corner. The decimetre ring can
    // rotate a short return slightly off square, so wrap the inner edge
    // with a continuous jamb, soffit and a sill under the steel post.
    const u=x+o.post*.01
    b.box(l+.022,(a+c)*.5,z+.017,.141,c-a+.045,.103,p.body)
    b.box(l+.026,c-.03,z*.5,.143,.071,.047-z,p.body)
    b.box(l+.047,base-.071,z*.5,.244,.168,.165-z,0x9e998c)
    b.box(u,(c+base)*.5-.017,.004,.106,c-base+.087,.102,steel)
    b.box((u+r)*.5,c-.036,.004,r-u+.092,.076,.099,steel)
    if(!b.level)b.box((door[0]+door[1])*.5,c-.053,z*.54,.22,.044,.14,0xe7ddc2)
  }else if(b.level<2){
    const u=x+.543
    b.box(u,c+.523,.064,.246,.116,.15,0x37383b)
    b.box(u,c+.512,.147,.187,.076,.024,0xc9c9bc)
    b.box(u,c+6.405,.083,.326,.127,.19,steel)
    if(!b.level)b.box(u,c+6.465,.106,.372,.036,.246,0x757472)
  }
}

// Features projecting from the cladding, not texture marks. In the deep
// hoods, the weatherboard and glass remain on the measured setback.
function surrounds(b,p,o,x,y,l,r,top){
  if(o.hood){
    const [half,low,d,side]=o.hood
    const left=x-half*.01,right=x+half*.01,a=y+low*.01,depth=d*.01
    const trim=0xdcd8ca,lip=.109
    for(const dir of [-1,1]){
      const u=dir<0?left:right,stop=top(u)-.075
      const t=dir<0?l:r,w=Math.abs(u-t)
      if(w>.015){
        const j=Math.min(t,u),k=Math.max(t,u)
        const height=Math.min(stop,top(t)-.075)
        b.box((t+u)/2,(height+a)*.5,depth*.44,w,height-a,depth*.886,side,'plaster')
        if(!b.level)for(let s=j+.049;s<k-.02;s+=.088)
          b.box(s,(height+a)*.5,depth*.885,.007,height-a,.015,shade(side,.44))
      }
      b.box(u,(a+stop)*.5,depth*.5,lip,stop-a+.044,depth+.024,trim,'paint',.64)
      b.line(u,stop,depth,x,top(x)-.074,depth,.14,.118,trim,'paint')
      b.box(u,a+.028,depth*.5,lip+.019,.067,depth+.07,shade(trim,.79))
    }
    b.box(x,a-.049,depth*.5,half*.02+.09,.127,depth+.011,trim,'paint',.74)
    if(!b.level){
      const t=x+.974,h=y+24.944
      b.box(t,h,.067,.127,.212,.135,0x69685f)
      b.box(t,h,.137,.106,.165,.028,0xede6d0)
    }
  }
  if(o.surround){
    const [i,j,low,high,d]=o.surround
    const left=x+i*.01,right=x+j*.01,a=y+low*.01,h=y+high*.01,z=d*.01
    for(const u of [left,right])b.box(u,(a+h)*.5,z/2,.117,h-a,z,p.trim)
    for(const v of [a,h])b.box((left+right)*.5,v,z/2,right-left+.117,.115,z,p.trim)
  }
}

function details(b,p,e,row,layout,grade,base,cuts,top){
  for(const o of row){
    const x=o.x*.01,y=o.y*.01-base
    const Q=o.recess&&sill(o.recess.slice(0,4),x,y)
    const inside=[]
    if(Q){
      Q.l=o.post!=null?-e.w/2:Math.max(Q.l,-e.w/2)
      cuts.push(Q)
    }
    if(e.registeredWing)wingFittings(b,p,o,x,e.w,cuts,top,grade)
    const lights=o.secondary?[...o.windows,...o.secondary]:o.windows
    for(const [i,data] of lights.entries()){
      const q=tracedLight(b,o,x,y,i,data)
      if(Q&&q.a>=Q.a&&q.d<=Q.d)inside.push(q)
      else{
        if(o.segment?.[0]===i){
          q.segment=o.segment
          q.vented=[]
          const h=q.c+o.segment[1]+o.segment[2]+.018
          cuts.push({...q,c:h,d:h})
        }else cuts.push(q)
        const finish=p.lower?.paint&&q.c<=p.lower.top+.011?p.lower.paint:p
        bandLight(b,finish,q)
        if(o.fanlights?.[i])fanlight(b,p,q,o.fanlights[i])
        if(o.relieving?.[0]===i)relievingArch(b,p,q,o.relieving)
        if(o.arch?.[0]===i)archedTrim(b,p,q,o.arch)
      }
    }
    for(const band of o.bands||[]){
      const q=sill(band,x,y)
      cuts.push(q)
      strip(b,p,q.l,q.r,q.a,q.a,q.c,q.c,o.cream)
    }
    if(Q){
      const steps=layout?.units?.find(q=>q.opening===o)?.steps
      entry(b,p,o,steps,x,y,Q,inside)
      landingBase(b,p,steps,grade)
    }
    if(!Q&&o.door){
      const [l,r,a,h,d,body]=o.door
      const door=[x+l*.01,x+r*.01,y+a*.01,y+h*.01,y+d*.01,body]
      const cut={l:door[0],r:door[1],a:door[2],c:door[4],d:door[4]}
      const side=o.sidelight
      if(side){
        const end=x+side[0]
        if(end<cut.l)cut.l=end
        else cut.r=end
      }
      cuts.push(cut)
      const steps=layout?.units?.find(q=>q.opening===o)?.steps
      if(o.veranda)glazedEntry(b,p,steps,grade,cut,door[3],body)
      else{
        if(o.reveal)dressedEntry(b,p,door,o.reveal,cut,side&&y+side[1],o.flatLeaf)
        else{
          reveal(b,p,cut.l,cut.r,cut.a,cut.c,cut.c,-.094)
          leaf(b,p,door,-.079,o.slots)
        }
        if(steps?.deckRail)turnLanding(b,p,steps,grade)
        else landingBase(b,p,steps,grade)
      }
    }
    if(o.link){
      // A pale lower light is visible below the upper cladding, with
      // the gate obscuring its bottom. Keep its estimated divisions out
      // of the surveyed window tally.
      const [l,r,a,c,h,body]=o.link
      const q={l:l*.01,r:r*.01,a:a*.01-base,c:c*.01-base,d:c*.01-base,bar:(l+r)*.005}
      bandLight(b,{...p,trim:body},q)
      cuts.push(q)
      p.lower={top:h*.01-base,body}
    }
    if(o.hood||o.surround)surrounds(b,p,o,x,y,-e.w/2,e.w/2,top)
    if(o.divider){
      const [at,low,high]=o.divider,u=x+at*.01,h=(high-low)*.01,v=y+low*.01+h*.5
      b.box(u,v,.052,.164,h,.12,steel)
      if(!b.level){
        b.pipe([u,v-h*.5,.148],[u,v+h*.5,.148],.057,0x414241,'paint',.057,7)
        for(let dy=1;dy<h;dy+=2.4)b.box(u,v-h*.5+dy,.133,.164,.046,.165,0x515351)
      }
    }
  }
}

// Openings on unseen garden sides are estimates. Never replay an observed
// doorway, projecting balcony or window row on a neighbouring elevation.
function rear(b,p,e,high,start,cuts){
  if(e.w<2.3||high-start<2.15)return
  const n=Math.max(1,Math.round(e.w/4.59)),rows=p.timber&&!p.upperStorey?1:Math.max(1,Math.round((high-start)/2.92))
  const span=(high-start)/rows
  const width=Math.min(1.716,e.w/n-.864)
  for(let j=0;j<n;j++)for(let k=0;k<rows;k++){
    const x=e.w*((j+.5)/n-.5)
    const a=start+k*span+Math.min(span*.315,.918),c=start+k*span+Math.min(span-.361,2.291)
    const q={l:x-width/2,r:x+width/2,a,c,d:c,bar:x}
    cuts.push(q)
    bandLight(b,{...p,roomSalt:p.roomSalt+j*4+k},q)
  }
}

export function bandResidence(b,m,group,layout,p,outline,lines,base){
  const roof=bandRoof(b,group,m.s,outline,lines,p.roof)
  const observed=measuredSides(m)
  const brick=observed?.[0].centre??p
  const trims={...p,...brick,material:'archBrick',brick:true,modern:true,trim:steel,
    period:'terrace',eraStyle:'recent',frame:0x2a2c2b,old:false,cottage:false,bungalow:false}
  if(group.cross)Object.assign(trims,{material:'plaster',body:group.cross.unseen,brick:false,
    frame:0xd7d5cb,trim:0xdfdbce,old:false})
  const section=group.sections
  if(section)Object.assign(trims,brick,{trim:section.trim,frame:section.frame,brick:brick.brick,
    material:brick.material,period:'modern',eraStyle:'recent',old:false})
  const deck=section?.timber&&layout?.units?.find(q=>q.steps?.veranda)?.steps
  if(section?.timber){
    if(m.r[7]===1)Object.assign(trims,{timber:true,modern:false,old:true,period:'bevel',eraStyle:'country'})
    else Object.assign(trims,{timber:true,upperStorey:true,modern:true,old:false})
  }
  if(section?.carport)Object.assign(trims,{brick:false,material:'siding',wallCourse:section.carport.mm*.001})
  if(section?.dormers)gableJoin(b,trims,section,roof,base,elevation)
  else closeBands(b,roof,trims.body)
  if(roof.carport)openGable(b,m,trims,roof,section,base,elevation)
  if(section?.arcade)rowPorch(b,section,base,trims)
  if(section?.balconies)balconyRuns(b,section,base,trims)
  if(section?.piers)wingPiers(b,section,roof,base,trims,elevation)
  const site=new Map(group.trace)
  // Side eaves only mitre into the same volume. The lower side of a
  // discontinuity is captured between two adjoining masonry walls.
  for(const [j,e] of lines.entries()){
    for(const [key,i] of [['left',(j+lines.length-1)%lines.length],['right',(j+1)%lines.length]]){
      const next=lines[i]
      if(next.tier!==e.tier)continue
      const div=Math.max(.56,1+e.nx*next.nx+e.nz*next.nz)
      e[key]=[(e.nx+next.nx)/div,(e.nz+next.nz)/div]
    }
  }
  const tones=new Map()
  let observedFront
  for(const e of lines){
    const wall=observed&&sideFinish(observed,e,trims)?.wall
    if(wall){
      tones.set(e.tier,wall)
      observedFront??=wall
    }
  }
  for(const [j,e] of lines.entries()){
    if(e.bandFace===-1)continue
    const h=e.tier,{w,nx,nz,cx,cz}=e
    const finish=observed&&sideFinish(observed,e,trims)?.wall
    // Continue an observed end panel around the corner without
    // transferring the middle field or any windows to the return.
    let corner
    if(section&&observed&&!finish){
      const next=lines[(j+1)%lines.length],prior=lines[(j+lines.length-1)%lines.length]
      const first=sideFinish(observed,next,trims)?.wall?.claddingBands
      const last=sideFinish(observed,prior,trims)?.wall?.claddingBands
      if(first?.length>1)corner=first[0].paint
      else if(last?.length>1)corner=last.at(-1).paint
    }
    const tone=finish||corner||tones.get(h)||(section&&observedFront)||trims
    const panels=section&&finish?.claddingBands
    const paint={...tone,roomSalt:p.salt+67*j}
    if(section){
      e.registeredWing=true
      paint.aluminium=!section.timber
      const first=paint.claddingBands?.[0]
      if(first?.upper){
        const low={...paint,...first.paint,roomSalt:paint.roomSalt}
        Object.assign(paint,first.upper.paint,{roomSalt:paint.roomSalt})
        paint.lower={body:low.body,top:first.upper.line,paint:low}
      }
    }
    const grade=(x,z)=>b.ground(cx+x*nz+z*nx,cz-x*nx+z*nz)-base
    const foot=terrainBand(grade,w,null,b.level).foot
    const top=t=>h(cx+t*nz,cz-t*nx)-base
    const high=edgeLevel(e,h)-base
    const l=-w/2-(e.suspendStart?.[0]??0),r=w/2+(e.suspendEnd?.[0]??0)
    const full=e.suspendStart||e.suspendEnd?{x:cx+l*nz,z:cz-l*nx,u:cx+r*nz,v:cz-r*nx}:e
    const points=h.bends(full).slice(1,-1).map(t=>l+t*(r-l))
    const row=site.get(j)
    const next=site.get((j+1)%lines.length)?.[0]
    const cuts=[]
    b.at(cx,base,cz,e.yaw,()=>{
      if(row)details(b,paint,e,row,layout,grade,base,cuts,top)
      else if(e.bandFace===2)rear(b,paint,e,high,Math.max(deck?.y??.135,grade(0,.16)+.102),cuts)
      // A deep entrance wraps the street corner and has a post in lieu of
      // the last section of brick. Remove the side return only up to its head.
      if(e.bandFace===3&&next?.post!=null){
        const [, ,a,c,d]=next.recess,y=next.y*.01-base
        cuts.push({l:w*.5-d*.01,r:w*.5,a:y+a*.01,c:y+c*.01,d:y+c*.01})
      }
      if(e.suspendStart){
        const [,c]=e.suspendStart
        cuts.push({l,r:-w/2,a:foot,c,d:c})
      }
      if(e.suspendEnd){
        const [,c,d=c]=e.suspendEnd
        cuts.push({l:w/2,r,a:foot,c,d})
      }
      if(panels?.length>1){
        // Apply horizontal returns only on their photographed face. The
        // door and glass cuts are shared across any material joints.
        let start=l
        for(const {end,paint:low,upper} of panels){
          const stop=end===1?r:(end-.5)*w
          const stripe={...paint,...(upper?.paint??low),lower:upper&&
            {body:low.body,top:upper.line,paint:low}}
          elevation(b,stripe,start,stop,foot,top,points,cuts)
          start=stop
        }
      }else elevation(b,paint,l,r,foot,top,points,cuts)
      if(section?.timber&&paint.material==='siding'&&b.level<2&&!e.suspendStart){
        // A mitre at grade still opens into a slit higher up where
        // projecting board noses meet. A single corner box covers both
        // returns, stopping at the lower of their two soffits.
        const previous=lines[(j+lines.length-1)%lines.length]
        if(previous?.tier&&!previous.suspendEnd&&previous.nz*nx-previous.nx*nz>.91){
          const height=Math.min(top(l),previous.tier(e.x,e.z)-base)-.045
          if(height>foot+.182)b.box(l+.042,(foot+height)*.5,-.038,.16,height-foot,.159,paint.trim)
        }
      }
      if(section)downpipes(b,paint,section.pipes,j,w,top,grade)
      if(group.cross&&cuts.length&&b.level<2){
        // Recesses are opaque rooms. Stop thin rays around an aluminium
        // frame from projecting its silhouette onto the opposite return.
        rectangle(b,-w/2+.08,w/2-.08,foot+.08,high-.04,-.297,0x313131)
      }
    })
    const over=h.spine ? .296:e.bandFace===0?.159:.103
    if(b.level<2&&!group.cross&&!section)fascia(b,e,h.peak+.12,h,paint.body,steel,true,false,'archBrick',over,paint)
  }
}
