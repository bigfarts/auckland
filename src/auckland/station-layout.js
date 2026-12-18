import {section,surface,sideV,sides,number,groundPoint} from './station-index.js'
import {canopies} from './station-plans.js'
import {sailPlan} from './station-arches.js'
import {platformLights,beneathSlab} from './night-lamps-platform.js'

// All furniture is located from the *boarding* line, not from the rail
// corridor centre. A train, the cabin display and a pedestrian test the
// same surveyed edges even where the platform curves or tapers.
const cache=new Map()
export const deckMid=p=>(p.a+p.b)*.5
export const screenV=(s,p)=>s.island?deckMid(p):s.low?p.b-.391:p.a+.391
const within=(x,l,r)=>x>l&&x<r
const fit=(x,a,b)=>Math.max(a,Math.min(x,b))
export const mastHeight=5.647
export const canopyHeight=3.195
export function atPlatform(s,u,v){
  const p=section(s,u)
  v=typeof v==='function'?v(p):v
  const [x,z]=groundPoint(s,u,v)
  return {u,v,x,z,y:surface(p,v)}
}
export function sheltered(s,u){
  return s.enclosed||layout(s).roofs.some(r=>within(u,r.l,r.r))
}

// Keep stair landings free of posts and seats. Numbers are longitudinal
// ranges in the same frame as the platform geometry.
const openings={
  Drury:[[[-44,-35],[-13,-8],[2,9]],[[-46,-37],[-28,-18]]],
  Paerata:[[[-64,-19]],[[-66,-32]]],
  Ellerslie:[[[-98,-71],[72,99]]],'Glen Innes':[[[-78,-39],[12,42]]],
  Greenlane:[[[-76,-70]]],Grafton:[[[-94,-30],[21,52],[76,93]]],Henderson:[[[-127,-91]],[[119,142]]],
  Homai:[[[46,81]]],Kingsland:[[[-78,-69],[14,45]],[[-76,-69],[1,19]]],Manurewa:[[[-47,-31]],[[-49,-37]]],Manukau:[[[-90,-44],[41,90]],[[-90,-44],[41,90]]],
  Maungawhau:[[[-35,32],[44,72]],[[-74,-20],[97,116]]],
  Morningside:[[[-74,-42],[73,81]]],
  Meadowbank:[[[5,29]]],Middlemore:[[[-89,-80],[8,22]],[[-87,-67],[2,25]]],'Mt Albert':[[[-82,-48],[64,78]]],
  Newmarket:[[[15,35],[52,91]],[[15,35],[52,91]]],Orakei:[[[36,76]]],
  Otahuhu:[[[-39,-23],[41,80]],[[-78,-54],[0,3],[24,46]]],
  Parnell:[[[-36,-29],[15,26]],[[-37,-26]]],
  Panmure:[[[-87,-56],[-27,-4],[31,53]],[[-85,-45],[-23,-2],[17,44]]],
  Papakura:[[[-37,-14]],[[-101,-96],[25,42],[69,79],[93,103]],[[-58,-52],[-26,-19]]],Papatoetoe:[[[32,80]]],
  Penrose:[[[-77,-34]],[[-54,-17],[33,47]]],Puhinui:[[[-88,-50]]],Pukekohe:[[[17,54]],[[-57,-28]]],
  Remuera:[[[27,74]]],Swanson:[[[-39,-34],[-1,4],[9,27]],[[9,27]]],'Sylvia Park':[[[26,64]]],
  'The Strand':[[[-77,-67],[68,77]],[[-71,-61],[5,13],[85,91]]],
  Takaanini:[[[53,87]]],'Te Mahia':[[[-98,-57]]],
  Waitemata:[[[-87,-54],[68,89]],[[-87,-54],[68,89]],[[-87,-54],[68,89]]],
  'Te Waihorotiu':[[[-89,-51],[-29,-4],[37,78]]],
  'Karanga-a-Hape':[[[-86,-59],[-8,14],[47,79]],[[-84,-52],[-8,17],[41,78]]]
}
export function accessLane(s,u,pad=0){
  return !!openings[s.name]?.[s.order]?.some(([l,r])=>u>l-pad&&u<r+pad)
}

export function layout(s){
  if(cache.has(s))return cache.get(s)
  const roofs=canopies(s),pieces=[],hits=[],lights=[],boards=[]
  const add=(kind,u,v,side=1,data={})=>{
    const p={kind,...atPlatform(s,u,v),side,...data}
    pieces.push(p)
    return p
  }
  const obstacle=(u,v,w,d)=>hits.push([u,v,w*.5,d*.5])
  const light=(p,h,side)=>lights.push([p.x,p.z,p.y+h,h,s.yaw+(side>0?0:Math.PI)])
  const mast=(u,inset=0)=>{
    if(accessLane(s,u,.64)||beneathSlab(s,u))return
    // The long Papakura ramp passes directly above the back of P3.
    // Mount columns on its clear side without closing the boarding lane.
    if(s.name==='Papakura'&&s.order===1&&u< -21)inset+=2.837
    // Kingsland's shop canopy covers the rear metre of this platform.
    if(s.name==='Kingsland'&&s.order===0&&u< -56)inset+=1.101
    const p=section(s,u)
    const v=s.island?deckMid(p):sideV(p,s.low?1:-1,.323+inset)
    const m=add('mast',u,v,s.low?-1:1)
    obstacle(u,v,.237,.237)
    if(!s.enclosed)for(const side of sides(s)){
      const lamp=atPlatform(s,u,v+side*.714)
      light(lamp,mastHeight,side)
    }
  }
  const departure=(u,side,h,inset=1.475,arm=false)=>{
    const p=section(s,u),v=sideV(p,side,inset)
    const facing=side<0?1:-1
    const loc=add('display',u,v,side,{height:h,facing,platform:number(s,side),arm})
    boards.push(loc)
  }
  function screens(left,right,style){
    const n=Math.max(1,Math.round((right-left)/6.12))
    const narrow=style==='narrow'
    const step=(right-left)/n
    for(let j=0;j<=n;j++){
      const u=left+j*step,p=section(s,u),v=screenV(s,p)
      if(accessLane(s,u,.62))continue
      const end=j===0||j===n
      const partition=end||j%2===0
      const support=add('support',u,v,1,{style,end,partition,widths:[]})
      obstacle(u,v,.217,.217)
      for(const side of sides(s)){
        const reach=Math.abs(sideV(p,side)-v)
        const w=fit(reach-2.284,.084,narrow?1.026:1.744)
        if(style!=='open'&&partition&&w>.441){
          support.widths.push([side,w])
          obstacle(u,v+side*w*.5,.088,w)
        }
      }
    }
    for(let j=0;j<n;j++){
      const l=left+step*j,r=l+step,u=(l+r)*.5,p=section(s,u),v=screenV(s,p)
      const q=section(s,l),t=section(s,r)
      const vl=screenV(s,q),vr=screenV(s,t)
      for(const side of sides(s)){
        if(s.name==='Ellerslie'&&style==='open'&&side<0)continue
        const loc=atPlatform(s,u,sideV(p,side,1.156))
        if(!s.enclosed&&style!=='tree'&&style!=='wing')light(loc,canopyHeight-.04,side)
      }
      if(accessLane(s,u,step*.39)||style==='open')continue
      const span=Math.hypot(r-l,vr-vl)
      const yaw=Math.atan2(vl-vr,r-l)
      const screen=add('screen',u,(vl+vr)*.5,1,{style,span,yaw,open:j%3===2&&step>4})
      obstacle(u,(vl+vr)*.5,span,.064+Math.abs(vr-vl))
      for(const side of sides(s)){
        const reach=Math.abs(sideV(p,side)-v)
        if(reach<2.63||step<2.41)continue
        const w=fit(step-.937,1.387,style==='narrow'?2.196:3.146)
        const pos=(vl+vr)*.5+side*.439
        const front=add('bench',u,pos,side,{width:w,yaw:screen.yaw})
        obstacle(front.u,front.v,w,.58+Math.abs(vr-vl)*w/span)
      }
    }
  }

  let best
  for(const roof of roofs){
    const {l,r,style}=roof
    if(r-l<1.1||style==='historic')continue
    const large=style==='tree'||style==='wing'||style==='link'||style==='span'
    const bays=large?8.08:5.9
    const count=Math.max(1,Math.round((r-l)/bays))
    roof.joints=Array.from({length:count+1},(_,j)=>l+(r-l)*j/count)
    if(s.name==='Manukau'){
      // The continuous soffit has recessed lamps and wall-mounted
      // benches instead of the island shelter's steel framing.
      for(const u of [-40.447,-26.086,-13.032,1.147,14.761,28.113,40.615,52.885,67.974,81.113]){
        const p=section(s,u),side=s.low?-1:1,v=sideV(p,-side,.527)
        add('bench',u,v,side,{width:2.247,yaw:0})
        obstacle(u,v,2.257,.546)
      }
    }else if(style==='fabric'){
      const sail=roof.sail=sailPlan(s,roof,roofs.indexOf(roof),accessLane)
      for(const [index,f] of sail.frames.entries())if(f.pillar){
        obstacle(f.u,f.post,.185,.416)
        // The lamp faces up. Register the luminous patch it forms
        // on the cloth, with no corresponding point of glare below.
        const side=sail.side
        const q=atPlatform(s,f.u,f.v-.338*side)
        lights.push([q.x,q.z,f.y-.105,f.y-.105-q.y,s.yaw+(side>0?0:Math.PI),0,1])
        const u=f.u+3
        if(u>=r||accessLane(s,u,1.831))continue
        const pos=(f.post+sail.frames[index+2].post)*.5+side*.379
        add('bench',u,pos,side,{width:2.32,yaw:0})
        obstacle(u,pos,2.32,.58)
      }
    }else if(style==='open')screens(l+.254,r-.254,style)
    else if(large){
      // Long concourse canopies carry separate banks of wind screens.
      for(let u=l+2;u<r-6.4;u+=18.67){
        if(accessLane(s,u+2.97,3.62))continue
        screens(u,Math.min(r-1.03,u+6.14),style)
      }
    }else screens(l+.319,r-.319,style)
    if(!best||r-l>best.r-best.l)best=roof
  }

  if(s.enclosed){
    for(let u=Math.ceil((s.left+4)/17.7)*17.7;u<s.right-3;u+=17.7){
      if(accessLane(s,u,2))continue
      const p=section(s,u)
      for(const side of sides(s)){
        const v=screenV(s,p)+side*.362
        add('bench',u,v,side,{width:2.706,yaw:0})
        obstacle(u,v,2.706,.61)
      }
    }
    for(const side of sides(s)){
      for(let u of [-41.4,20.4])if(!accessLane(s,u))departure(u,side,3.288)
    }
  }else{
    const n=Math.max(2,Math.ceil((s.right-s.left-7.34)/23.95))
    for(let i=0;i<=n;i++){
      const u=s.left+3.67+(s.right-s.left-7.34)*i/n
      if(!roofs.some(({l,r})=>within(u,l-2.13,r+2.13)))mast(u)
    }
    if(best){
      const {l,r,style}=best
      for(const side of sides(s)){
        const length=r-l
        const count=Math.max(1,Math.floor(length/30)+1)
        for(let i=0;i<count;i++){
          const u=l+1.138+i*(length-2.276)/count
          if(accessLane(s,u,.572)&&length>12)continue
          departure(u,side,['tree','wing','span','link'].includes(style)?3.487:canopyHeight)
        }
      }
    }
  }

  if(!boards.length){
    const villa=roofs.find(r=>r.style==='historic')
    for(const side of sides(s)){
      if(villa){
        const u=villa.r-2.107
        departure(u,side,3.078,s.name==='Parnell'?1.97:1.556)
      }else if(s.name==='The Strand'){
        const pole=pieces.find(q=>q.kind==='mast'&&q.u>0)
        if(pole)departure(pole.u,side,3.21,1.611,pole.v)
      }
    }
  }

  // Ticket vending machines and assistance points flank a shelter.
  let ticket=false
  for(const [u,dir] of !s.enclosed&&best?[[best.r+1.424,1],[best.l-1.424,-1]]:[]){
    if(!within(u,s.left+3,s.right-3)||accessLane(s,u,1.38)||roofs.some(({l,r})=>within(u,l-.864,r+.864)))continue
    const p=section(s,u)
    if(p.b-p.a<(s.island?5.93:3.324))continue
    const v=s.island?deckMid(p):sideV(p,s.low?1:-1,.665)
    if(hits.some(([f,g,w])=>Math.abs(f-u)<w+1.6&&Math.abs(g-v)<1.9))continue
    add('ticket',u,v,s.low?-1:1,{dir})
    obstacle(u,v,1.6,.781)
    ticket=true
    break
  }
  // A stair opening can remove the last regularly spaced mast before
  // a platform shelter. Fit a replacement inside the clear interval.
  // Keep the waiting area, gate, ticket machines and all boarding lanes
  // open. The historic shelters have individual lighting layouts.
  if(!s.enclosed&&!s.trench&&roofs.length&&!roofs.some(p=>p.style==='historic')){
    for(const [l,r] of openings[s.name]?.[s.order]||[])for(const dir of [-1,1]){
      const edge=dir<0?l:r
      let distance=Infinity
      for(const roof of roofs){
        const d=dir<0?edge-roof.r:roof.l-edge
        if(d>0)distance=Math.min(distance,d)
      }
      if(distance<9.55||distance>21.04)continue
      const u=edge+dir*Math.min(5.7,distance*.39)
      if(!within(u,s.left+3.5,s.right-3.5)||accessLane(s,u,1.69))continue
      if(pieces.some(p=>p.kind==='mast'&&Math.abs(p.u-u)<16.5))continue
      if(roofs.some(p=>within(u,p.l-5.2,p.r+5.2)))continue
      const p=section(s,u)
      if(p.b-p.a<(s.island?6.76:3.57))continue
      const v=s.island?deckMid(p):sideV(p,s.low?1:-1,.323)
      if(hits.some(([f,g,w])=>Math.abs(f-u)<w+1.6&&Math.abs(g-v)<1.9))continue
      mast(u)
    }
  }
  if(!s.enclosed)platformLights(s,add,obstacle,lights)
  const covered=s.enclosed||s.trench
  const plan={roofs,pieces,hits,lights,boards,covered,ticket}
  cache.set(s,plan)
  return plan
}
