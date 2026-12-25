import {groundAt} from './streetscape-height.js'
import {clamp} from './world.js'
import {closest,isIsland,stopDistance,unsuitable,verge} from './streetscape-survey.js'
import {zebras} from './streetscape-markings.js'
import {clockLocal,nearPrinces} from './streetscape-princes.js'
import {edenRoad} from './streetscape-eden.js'
import {usableRoad} from './streetscape-access.js'
import {reserveRefuge,drawRefuges} from './streetscape-refuge.js'
import {ringSigns,bendPanel} from './streetscape-islands.js'
import {signContext,approachAt,signSite,clearLandings,panelHeading,sameFace,clearDisc} from './streetscape-placement.js'
import {title,bladeChoices,surveyGroups} from './streetscape-names.js'
import {delineators} from './streetscape-delineators.js'
import {resolveFaces,supplements} from './streetscape-directions.js'

const zinc=0x9b9c92,grey=0x92958f,ivory=0xe9e9df
const triangle=type=>type==='give'||type==='rotary'
const circle=new Set(['speed','entry','left','right','beacon','ban','bay'])

export function panel(b,face,x,y,z,w,h,both=false,depth=.018){
  const sign=face.type
  const detail=!b.level
  const thickness=sign==='blade'?.023:triangle(sign)?.006:depth
  const tint=both?sign==='blade'?face.extra?0x1c4382:0x12593e:0xccc8bc:triangle(sign)?0xb4b6b2:grey
  if(circle.has(sign))b.pipe([x,y,z-thickness],[x,y,z],w*.495,tint,'metal',w*.495,detail?20:12)
  else if(sign==='stop')b.at(x,y,z,0,()=>{
    b.pipe([0,0,-thickness],[0,0,0],w*.5385,tint,'metal',w*.5385,8)
  },0,Math.PI*.125)
  else if(sign==='warn')b.at(x,y,z,0,()=>{
    b.box(0,0,-thickness*.5,w*.697,h*.697,thickness,tint,'metal')
  },0,Math.PI*.25)
  else if(triangle(sign)){
    const pts=[[-.493*w,.49*h],[0,-.491*h],[.493*w,.49*h]]
    b.face('metal',tint,...pts.map(([u,v])=>[x+u,y+v,z]))
    b.face('metal',tint,...pts.map(([u,v])=>[x+u,y+v,z-thickness]).reverse())
    for(let i=0;i<3;i++){
      const [u,v]=pts[i],[a,c]=pts[(i+1)%3]
      b.face('metal',tint,[x+u,y+v,z],[x+u,y+v,z-thickness],[x+a,y+c,z-thickness],[x+a,y+c,z])
    }
  }else{
    b.box(x,y,z-thickness*.5,w*.99,h*.985,thickness,tint,'metal')
    if(sign==='blade'&&detail)for(const v of [-1,1])
      b.box(x,y+v*(h*.5-.005),z-.011,w,.009,.037,0x477966,'metal')
  }
  b.label(face,x,y,z+.004,w,h,ivory,green,'traffic')
  if(both)b.at(x,y,z-thickness-.004,Math.PI,()=>b.label(face,0,0,0,w,h,ivory,green,'traffic'))
}
const green=0x086345

function mast(b,x,z,h,white=true,r=.0355){
  const n=b.level?5:9
  const col=white?0xdedfd8:zinc,id=white?'paint':'metal'
  b.pipe([x,-.19,z],[x,h,z],r,col,id,r,n,!b.level)
  if(!b.level){
    b.pipe([x,.005,z],[x,.112,z],r*1.27,0x6d726d,'metal',r*1.27,n)
    b.pipe([x,h-.007,z],[x,h+.024,z],r*1.08,grey,'metal',r*.936,n)
  }
  b.hit(x,z,r*2,r*2)
}

// Single Give Way supports on ordinary verges have a white, square
// section. Darken the painted foot down into the grass or pavement.
function squarePost(b,h,angle){
  b.at(0,0,0,angle,()=>{
    const foot=-.195,cap=h+.015
    b.box(0,(foot+cap)*.5,0,.078,cap-foot,.074,0xdedfd7,'paint',.79)
    if(!b.level){
      b.box(0,-.052,0,.081,.222,.077,0xb7b6ab,'paint',.52)
      b.box(0,h+.019,0,.08,.012,.076,0xc7c8c2,'paint')
    }
    b.hit(0,0,.078,.074)
  })
}

function bracket(b,y,w,h,type){
  if(b.level)return
  if(triangle(type)){
    // Follow the tapered back plate. A rectangular rail on the lower
    // fixing otherwise sticks past both sides of the visible triangle.
    for(const [v,span] of [[.394,.841],[-.188,.235]]){
      const mid=y+v*h
      b.box(0,mid,.052,span*w,.028,.035,zinc,'metal',.73)
      b.box(0,mid,0,.094,.039,.086,0x888c87,'metal')
      for(const side of [-1,1])b.box(side*.034,mid,-.048,.014,.015,.013,0xc3c5c1,'metal')
    }
    return
  }
  const width=Math.max(.115,Math.min(w*.583,.417))
  for(const off of [-.194,.194]){
    const mid=y+off*h
    b.box(0,mid,.042,width,.032,.034,zinc,'metal')
    b.box(0,mid,0,.09,.044,.096,0x777b74,'metal')
    for(const side of [-1,1])b.box(side*.039,mid,-.052,.02,.019,.014,0xb5b6b4,'metal')
  }
}

const times=s=>{
  const match=s.toLowerCase().match(/\b(\d{1,2}(?:[:.]\d\d)?)\s*(am|pm)?\s*(?:[-–]|to)\s*(\d{1,2}(?:[:.]\d\d)?)\s*(am|pm)/)
  if(!match)return ''
  return match[1]+(match[2]&&match[2]!==match[4]?match[2]:'')+'–'+match[3]+match[4]
}
const days=s=>{
  if(/school days/i.test(s))return 'School Days'
  if(/race days/i.test(s))return 'Race Days'
  const a=s.match(/(mon|tue|wed|thu|fri|sat|sun)[a-z]*\s*(?:[-–]|to)\s*(mon|tue|wed|thu|fri|sat|sun)/i)
  return a?title(a[1])+' – '+title(a[2]):''
}
const arrows=s=>/\bleft\b/i.test(s)?/\bright\b/i.test(s)?0:-1:/\bright\b/i.test(s)?1:0
function boardsOn(p,q,bus){
  const labels=[]
  const add=(type,w,h,msg,extra)=>{
    if(labels.some(a=>a.face.type===type&&a.face.msg===msg))return
    labels.push({face:{type,msg,extra},w,h})
  }
  const notes=p.boards.map(a=>a.note).join(' ')
  const time=times(notes)
  const rural=q.road.speed>65
  const size=rural?.9:.75
  for(const {code,note} of p.boards){
    if(code==='RG 5')add('stop',size,size)
    else if(code==='RG 6'||code==='RG 6R')add(code==='RG 6'?'give':'rotary',size*1.1547,size)
    else if(code.startsWith('RG 1-')||code==='RG 2.1'){
      const msg=code==='RG 2.1'?'end':code.slice(5).match(/^\d+/)?.[0]
      const d=rural?.785:.61
      if(msg)add('speed',d,d,msg)
    }else if(code==='RG 9')add('entry',.6,.6)
    else if(code==='RG 7'||code==='RG 8')add('ban',.62,.62,code==='RG 7'?'right':'left')
    else if(code==='RG 35'&&edenRoad(q.road.id)){
      add('priority',.603,.898,'Bus',q.tz>0)
      add('schedule',.603,.306,q.tz>0?'4 PM – 6 PM':'7 AM – 10 AM',q.tz>0)
    }else if(code==='RG 35'||code==='RG 26'||code==='RG 35.1'||code==='RG35.1A')
      add('lane',.6,.6,code==='RG 35'?'Bus':code==='RG 26'?'Cycle':note.includes('T2')?'T2':'T3')
    else if((code==='RP 5'||code==='RP 5.1')&&!bus)add('bus',.3,.44)
    else if(/^RP\s*[123](?:\.|$)/.test(code)){
      if(!labels.some(v=>v.face.type==='clear'))
        add('clear',.309,.502,code.startsWith('RP 3')?'CLEARWAY':'',{time,days:days(notes),arrow:arrows(note)})
    }
    else if(/^RP (4|7|10|11|12)/.test(code)){
      if(labels.some(v=>v.face.type==='park'||v.face.type==='priority'))continue
      const paid=/^RP 1[12]/.test(code),loading=code.startsWith('RP 7')
      const disabled=code==='RP 10'||/mobility card|disabled/i.test(note)
      const msg=notes.match(/\bP\s*(?:\+\s*)?(\d{1,3})(?!\d|\s*[-:.]|\s*[ap]m)/i)?.[1]||
        note.match(/^\s*(\d{1,3})\s*$/)?.[1]||''
      const day=days(notes)
      add('park',.306,time||paid||loading||day?.544:.455,msg,{time,paid,loading,disabled,days:day,arrow:arrows(note)})
    }else if(code==='IG 1')add('noexit',.836,.35)
    else if(code==='IG 12'&&note&&note.length<28&&!/information|unknown|supp|place name|symbol|default/i.test(note))
      add('info',clamp(note.length*.095+.15,.62,1.37),.283,title(note))
    else if(code.startsWith('PW ')){
      const key=code.slice(3)
      if(['1','2','3','5','8','16','17','18','19','20','21','22','23','29','30','31','39','43','44'].includes(key)){
        const side=rural?1.046:.835
        add('warn',side,side,key,note)
      }else if(key==='25'){
        if(!p.boards.some(a=>/^PW (1[6-9]|2[0-3]|39)$/.test(a.code)))continue
        const speed=note.match(/\b(\d\d)\s*(?:km|$)/i)?.[1]
        if(speed)add('advice',.578,.387,speed)
      }else if(key==='32')add('advice',.638,.256,'SCHOOL')
      else if(key==='67'||key==='66'||key==='66.4'||key==='68'||key==='69'){
        const n=key==='67'?1:4
        add('chevron',n===1?.488:1.96,.584,String(n),/right/i.test(note))
      }
    }
  }
  return labels
}

// Preserve measured disc posts. Where the crossing graph is more complete
// than the board inventory, supply the missing opposite pole at the outer
// edge of the lowered kerb.
function crossingPoles(b,ctx){
  const {all}=ctx
  const consumed=new Set()
  for(const c of zebras(b,all.points,all.posts)){
    const {x,z,tx,tz,half}=c
    if(Math.abs(x-b.cx)>b.size*.5+half+15||Math.abs(z-b.cz)>b.size*.5+half+15)continue
    for(const p of c.nearby)consumed.add(p)
    if(c.road.id===874479618&&Math.abs(clockLocal(x,z)[1]-11.7)<3)continue
    for(const side of [-1,1]){
      const nx=tz*side,nz=-tx*side
      const pair=c.beacons?.[side<0?0:1]
      if(pair){
        const [along,out]=pair
        const u=x+tx*along+nx*out,v=z+tz*along+nz*out
        if(clearDisc(ctx,u,v,tx,tz)){
          if(b.covers(u,v))beacon(b,u,v,tx,tz)
          continue
        }
      }
      const measured=closest(c.nearby,x+nx*half,z+nz*half,6.02,
        p=>(p.x-x)*nx+(p.z-z)*nz>half*.225)
      const along=measured?(measured.x-x)*tx+(measured.z-z)*tz:-1.768*side
      const offset=clamp(Math.abs(along),1.687,3.192)*(Math.sign(along)||-side)
      const clearance=measured?clamp((measured.x-x)*nx+(measured.z-z)*nz-half,.55,1.331):.571
      search:for(const d of [offset,offset+Math.sign(offset)*.822,-offset,-offset-Math.sign(offset)*.81]){
        for(const inset of [clearance,.684,.918,1.374,1.937,2.748]){
          const u=x+nx*(half+inset)+tx*d,v=z+nz*(half+inset)+tz*d
          if(!clearDisc(ctx,u,v,tx,tz))continue
          if(b.covers(u,v))beacon(b,u,v,tx,tz,!measured)
          break search
        }
      }
    }
    // The mapped footway may still point to the pre-upgrade island.
    // Keep the actual landing clear when fitting the next give-way post.
    if(c.swedish)for(const side of [-1,1]){
      const d=(half+.749)*side
      ctx.fixtures.push({x:x+d*tz,z:z-d*tx,r:c.width*.5+.253,head:1.156})
    }
  }
  return consumed
}

function surveyedDisc(b,ctx,p,q,owner){
  const a=verge(b,p,.611)
  if(a&&closest(ctx.used,a.x,a.z,3.227,u=>u.disc))return
  const tryPost=(x,z)=>{
    if((x-p.x)**2+(z-p.z)**2>5.9**2||!clearDisc(ctx,x,z,q.tx,q.tz))return false
    if(owner)beacon(b,x,z,q.tx,q.tz)
    return true
  }
  if(a&&tryPost(a.x,a.z))return
  for(const d of [0,.547,-.547,1.296,-1.296,1.886,-1.886,2.341,-2.341])
    for(const h of [.568,.739,.947,1.384,2.182,2.819])
      if(tryPost(q.x+q.tx*d+q.nx*h,q.z+q.tz*d+q.nz*h))return
}

export function beacon(b,x,z,tx,tz,globe=false){
  if(unsuitable(b,x,z))return
  b.at(x,groundAt(b,x,z)+.132,z,Math.atan2(tx,tz),()=>{
    for(let i=0;i<7;i++)b.pipe([0,.3*i-(i?0:.213),0],[0,.3*(i+1),0],.038,
      i%2?ivory:0x22282b,'paint',.038,b.level?5:8,false)
    if(globe){
      b.pipe([0,2.054,0],[0,2.167,0],.045,0x2e3538,'metal',.077,8)
      const n=b.level?4:7
      for(let i=0;i<n;i++){
        const a=Math.PI*(i/n-.5),c=a+Math.PI/n
        b.pipe([0,2.305+.154*Math.sin(a),0],[0,2.305+.154*Math.sin(c),0],
          .154*Math.cos(a),0xffad0f,'paint',.154*Math.cos(c),b.level?7:12,false)
      }
    }else{
      panel(b,{type:'beacon'},0,2.3,.009,.4,.4,true)
      if(!b.level)b.box(0,2.081,0,.084,.042,.081,0x393d3f,'metal')
    }
    b.hit(0,0,.078,.078)
  })
}

function chevronBoard(b,x,z,angle,w,h,base,face={type:'chevron',msg:'4',extra:false}){
  const y=groundAt(b,x,z)+.132
  b.at(x,y,z,angle,()=>{
    for(const side of [-1,1]){
      const u=side*w*.346
      const px=x+Math.cos(angle)*u,pz=z-Math.sin(angle)*u
      const dy=groundAt(b,px,pz)+.132-y
      b.at(u,dy,0,0,()=>mast(b,0,0,base+h-.091-dy,true,.038))
    }
    for(const t of [.256,.746])b.box(0,base+t*h,.042,w*.905,.043,.035,zinc,'metal')
    panel(b,face,0,base+h*.5,.075,w,h)
  })
}

function renderSite(b,q,site){
  const {x,z,walk,items,blades,mount}=site
  const chevron=items[0]?.face.type==='chevron'
  const control=items.some(a=>['give','rotary','stop'].includes(a.face.type))
  const square=!mount&&!blades.length&&items.length===1&&items[0].face.type==='give'
  const vergeHeight=q.road.flags&128?(square?2.165:2.015):1.52
  const bottom=mount?.height?mount.height-items[0].h*.5:
    walk?2.508:chevron?1.036:vergeHeight
  if(chevron&&items[0].w>1&&items.length===1&&!blades.length){
    const {angle,w,h,face}=items[0]
    chevronBoard(b,x,z,angle,w,h,bottom,face)
    return
  }
  const height=bottom+items.reduce((sum,a)=>sum+a.h+.043,0)
  let top=height-.112
  const labels=[]
  if(blades.length){
    // Work upwards from the lowest clear edge so a supplementary plate
    // cannot obscure a Give Way or parking restriction on the same post.
    top=mount?4.146:Math.max(2.815,height+.041)
    for(let i=blades.length-1;i>=0;i--){
      const {tx,tz,msg,length,h,legacy,dead,poppy}=blades[i]
      const angle=Math.atan2(-tz,tx)
      const add=(text,w,d)=>{
        labels.push({text,w,h:d,legacy,poppy:text===msg&&poppy,angle,y:top+d*.5})
        top+=d+.036
      }
      if(dead)add('No Exit',.584,.167)
      add(msg,length,h)
    }
    top+=.016
  }
  b.at(x,mount?b.ground(x,z)+.121:groundAt(b,x,z)+.132,z,0,()=>{
    // Every surviving panel has a support, even when a duplicate name
    // was suppressed in favour of an adjoining, better surveyed pole.
    if(mount){
      if(!mount.arm){
        b.pipe([0,4.071,0],[0,top,0],.051,zinc,'metal',.047,b.level?6:10)
        b.pipe([0,top-.023,0],[0,top+.011,0],.052,grey,'metal',.049,8)
      }
    }else if(square)squarePost(b,top,items[0].angle)
    else mast(b,0,0,top,!!blades.length||control||items[0]?.w>.591,blades.length?.043:.0355)
    for(const {text,w,h,y,angle,legacy,poppy} of labels){
      b.at(0,y,0,angle,()=>{
        const start=mount?.arm?.153:mount?.082:.068
        panel(b,{type:'blade',msg:text,extra:legacy,poppy},start+w*.5,0,.012,w,h,true)
        b.box(start*.5,0,0,start+.047,h*.784,.053,zinc,'metal')
        if(mount&&!b.level){
          const r=mount.arm?.123:.066
          for(const t of [-1,1])b.pipe([0,t*h*.246-.019,0],[0,t*h*.246+.019,0],r,zinc,'metal',r,9,false)
        }
      })
    }
    let y=height
    for(const {face,w,h,angle,back} of items){
      y-=h*.5+.043
      b.at(0,y,0,angle,()=>{
        panel(b,face,0,0,.075,w,h)
        bracket(b,0,w,h,face.type)
      })
      if(back)b.at(0,y,0,angle+Math.PI,()=>{
        panel(b,back,0,0,.075,w,h)
        if(!b.level)for(const s of [-.194,.194])b.box(0,s*h,.042,w*.57,.032,.034,zinc,'metal')
      })
      y-=h*.5
    }
  })
}

function missingControls(ctx){
  const {b,w,all}=ctx
  for(const j of all.nodes){
    if(!j.branch||j.gate)continue
    for(const e of j.in){
      // Only a surveyed stop, give-way, or circulating entry is evidence
      // of a board. A traffic simulation's implicit priority is not.
      if(e.internal||e.over||e.flags&70||!(e.stop||e.yield||e.circle))continue
      if(ctx.used.some(s=>s.arm===e.key))continue
      const distance=e.circle?e.limit-2.973:stopDistance(e,j)
      const {tx,tz}=e,t=distance+.269
      const x=j.x-t*tx+tz*e.width*.5,z=j.z-t*tz-tx*e.width*.5
      const p={x:x+tz*.741,z:z-tx*.741,stop:true,sources:[]}
      if(Math.abs(p.x-b.cx)>b.size*.5+10||Math.abs(p.z-b.cz)>b.size*.5+10)continue
      const near=w.roadAt(x,z,6.37,r=>r.id===e.id&&usableRoad(r))
      if(!near)continue
      const q={x,z,tx,tz,nx:tz,nz:-tx,road:near.road,near,approach:{j,e,distance},hand:1}
      const code=e.circle?'RG 6R':e.stop?'RG 5':'RG 6'
      p.boards=[{code,note:''}]
      const items=boardsOn(p,q,false)
      for(const a of items)a.angle=panelHeading(p,q,a.face)
      if(closest(ctx.used,p.x,p.z,7.597,s=>s.items.some(a=>sameFace(a,items[0]))))continue
      const site=signSite(ctx,p,q,items,[])
      if(site&&b.covers(site.x,site.z))renderSite(b,q,site)
    }
  }
}

export function signposts(b,all){
  if(b.level>=2||!all.posts.length&&!all.points.some(p=>p.k===2&&p.note==='zebra')&&
    !all.nodes.some(j=>j.type==='roundabout'||j.in.some(e=>e.stop||e.yield)))return
  const ctx=signContext(b,all)
  ringSigns(ctx,chevronBoard)
  const used=crossingPoles(b,ctx)
  const groups=surveyGroups(all.posts)
  supplements(groups)
  const pending=ctx.columns.length?[]:null
  for(const p of groups){
    // Solve the adjacent cells too, then emit only the owning survey
    // record. Across a seam both blocks see the same priority order.
    if(Math.abs(p.x-b.cx)>b.size*.5+23||Math.abs(p.z-b.cz)>b.size*.5+23)continue
    const codes=p.boards.map(a=>a.code)
    const owner=b.covers(p.x,p.z)
    if(codes.some(isIsland))reserveRefuge(ctx,p,owner)
    const q=approachAt(ctx,p)
    if(!q)continue
    if(codes.includes('PW 65')&&!p.sources.some(a=>used.has(a))){
      // Both poles at Old Arts combine the crossing disc with an
      // overhead lantern. They are fitted together in campusLampPosts.
      if(!nearPrinces(p.x,p.z)||Math.abs(clockLocal(p.x,p.z)[1]-10)>13)
        surveyedDisc(b,ctx,p,q,owner)
    }
    const bus=codes.some(c=>c==='RP 5'||c==='RP 5.1')&&ctx.stops.some(s=>{
      const dx=p.x-s.x,dz=p.z-s.z
      return Math.abs(dx*s.tx+dz*s.tz)<6.725&&Math.abs(dx*s.nx+dz*s.nz)<5.22
    })
    const repeated=q.approach&&ctx.used.some(s=>s.arm===q.approach.e.key&&s.hand===q.hand)
    const replaced=p.stop&&!q.approach&&closest(all.nodes,p.x,p.z,15.5,n=>n.gate||n.type==='roundabout')
    const items=resolveFaces(ctx.w,p,q,boardsOn(p,q,bus)).filter(a=>{
      if(a.face.type==='chevron')return bendPanel(ctx,p,q,a)
      if((repeated||replaced)&&['give','rotary','stop'].includes(a.face.type))return false
      return !(a.face.type==='warn'&&a.face.msg==='5')
    })
    let names=p.name?bladeChoices(b,p,all.nodes):[]
    for(const a of items)a.angle??=panelHeading(p,q,a.face)+(a.reverse?Math.PI:0)
    // The AT layers can include a previous survey and the replacement
    // sign at slightly different positions. Compare final orientations
    // so opposing faces on another approach are preserved.
    for(const u of ctx.used){
      const d=(u.x-p.x)**2+(u.z-p.z)**2
      if(d>6.554**2)continue
      names=names.filter(a=>!u.blades.some(k=>k.key===a.key))
      if(d<3.293**2)for(let i=items.length-1;i>=0;i--)
        if(u.items.some(v=>sameFace(v,items[i])))items.splice(i,1)
    }
    if(!items.length&&!names.length)continue
    const site=signSite(ctx,p,q,items,names)
    if(!site)continue
    if(pending)pending.push({site,q})
    else if(b.covers(site.x,site.z))renderSite(b,q,site)
  }
  if(pending?.length){
    clearLandings(ctx,pending)
    for(const {site,q} of pending)if(site&&b.covers(site.x,site.z))renderSite(b,q,site)
  }
  missingControls(ctx)
  delineators(ctx,groups)
  if(ctx.refuges)drawRefuges(ctx,panel)
}
