import {displayOutput} from './hdr-display.js'
import {climatePanel} from './auckland/climate-panel.js'
import {travelControls} from './travel.js'
import {ridePrompt} from './auckland/ride-prompt.js'
import {FerryRide} from './auckland/ferry-ride.js'
import {TrainRide} from './auckland/train-ride.js'
import {minimap} from './auckland/minimap.js'
import {locator,regionalURL} from './auckland/locator.js'
import {toRegion,toVilla,home as origin} from './auckland/archive.js'
import {V,PI,clamp,mix} from './mesh.js'
import {locations} from './auckland/viewpoints.js'
import {asset} from './materials.js'
import {together} from './auckland/together.js'
import {guideMenu} from './guide.js'
import {ambience} from './ambience.js'
import {outputSize} from './photograph.js'

const $=key=>document.getElementById(key)
export function controls(view,quality,initial){
  const audio=ambience(view)
  const region=view.region,atlas=$('atlas')
  let travelling=false
  const grade=(x,z,y=null)=>region.floor(x,z,y)
  const {camera,renderer}=view,canvas=renderer.domElement
  const hud=$('hud'),guide=$('guide'),joy=$('joystick'),keys=new Set()
  const p=camera.position
  const smooth=!matchMedia('(prefers-reduced-motion: reduce)').matches
  const touch=matchMedia('(pointer:coarse)').matches
  let exporting=null,resizePending=false,lastWind=0,phase=0
  let elevation=0
  let last=performance.now(),lastStep=0,walked=0,eye=0,pace=0
  let yaw=0,pitch=0,zoom=1,dirty=true,idle=0,hidden=false,lastInput=0
  let drag=null,stick=null,stickX=0,stickY=0
  const fingers=new Map()
  let tapStart=0,pair=false
  const title=$('locality'),street=$('street')
  function positionName(x,z){
    const name=region.trains?.aboard?.label||ferryRide?.label||region.label(x,z)
    const sub=ferryRide?.info||region.area(x,z)||'Auckland'
    if(title.textContent!==sub){
      title.textContent=sub
      document.title=sub==='Auckland'?'Auckland · Tāmaki Makaurau':'Auckland · '+sub
    }
    if(street.textContent!==name)street.textContent=name
    navigation.update(x,z,yaw,name)
  }
  let field=44.85
  function locationURL(){
    const url=regionalURL(...toRegion(p.x,p.z,yaw,pitch),ferryRide?.aboard?'':title.textContent,travel.flying?[p.y+origin.alt,field]:[])
    if(!travel.flying&&Math.abs(grade(p.x,p.z)-elevation)>.3)
      url.searchParams.set('deck',(elevation+origin.alt).toFixed(3))
    return url
  }
  const currentURL=()=>view.climate.url(locationURL())
  function setLocation(){
    try{history.replaceState(null,'',currentURL())}catch{/* Local file access can be read-only. */}
  }
  async function visit({pose,sub,arrival,companion,deck}){
    if(exporting||travelling)return
    const dest=pose
    const local=[...toVilla(...dest),...dest.slice(4)]
    if(local.length===4&&Number.isFinite(deck))local.push(undefined,undefined,deck)
    resetRide()
    travelling=true
    reset()
    try{
      if(guide.open)guide.close()
      if(Math.hypot(p.x-local[0],p.z-local[1])>17){
        const progress=n=>{
          const message=(dest.length>4?'Preparing the view · ':'Preparing the street · ')+Math.round(100*Math.min(1,n))+'%'
          if(atlas.open)$('atlasStatus').textContent=message
          else notify(message)
        }
        progress(0)
        await region.populate(dest[0],dest[1],progress)
      }
      region.lastPlace=null
      region.locality=sub||''
      if(companion)arrive(...nearVisitor(companion))
      else if(arrival)arrive(...toVilla(...region.landing(pose,arrival)))
      else arrive(...local)
      setLocation()
      view.draw(0)
    }finally{
      last=performance.now()
      travelling=false
    }
  }
  const explorer=locator(view,()=>toRegion(p.x,p.z).slice(0,2),visit,()=>toRegion(p.x,p.z,yaw)[2])
  const navigation=minimap(region,explore)
  function explore(closeUp=false){
    if(!explorer||exporting||travelling)return
    if(guide.open)guide.close()
    if(document.pointerLockElement===canvas)document.exitPointerLock()
    reset()
    explorer(closeUp===true)
  }
  $('find').onclick=explore
  const waypoint=index=>visit({pose:locations[index]}).catch(error=>{
    console.warn('Viewpoint unavailable',error)
    notify('This viewpoint could not be opened')
  })
  function toggleHud(){
    if(exporting)return
    hidden=!hidden
    lastInput=0
    hud.classList.toggle('away',hidden)
    hud.classList.toggle('clear-view',hidden)
    $('notice').hidden=true
  }
  const velocity=V()
  const travel=travelControls(canvas,keys,notify,()=>!travelling&&!exporting&&!atlas.open&&!guide.open&&!climateUI.open)
  const canRide=()=>!travelling&&!exporting&&!atlas.open&&!guide.open&&!climateUI.open&&!travel.flying
  const refreshRide=changed=>{
    dirty=true
    view.invalidate()
    if(changed)setLocation()
    else audio.start()
  }
  const trainRide=region.trains&&new TrainRide(region,canRide,refreshRide)
  const ferryMode=new URLSearchParams(location.search).get('ferries')
  const ferryRide=region.marina.ferries&&new FerryRide(region,canRide,refreshRide,ferryMode,!smooth)
  const board=()=>ferryRide?.press()||trainRide?.press()
  const showRide=ridePrompt(touch,()=>{
    if(board())canvas.focus({preventScroll:true})
  })
  function resetRide(){
    trainRide?.reset()
    ferryRide?.reset()
    showRide(null)
  }
  // A skipped crossing can travel beyond all loaded charts. Keep the
  // current deck pose while the far shore loads, without a street snap.
  async function crossing(x,z){
    travelling=true
    showRide(null)
    reset()
    try{
      notify('Preparing the wharf…')
      await region.populate(x,z)
      region.lastPlace=null
      positionName(p.x,p.z)
      setLocation()
      clearTimeout(noticeTimer)
      $('notice').hidden=true
    }catch(error){
      console.warn('Ferry destination unavailable',error)
      notify('Could not finish loading the wharf')
    }finally{
      dirty=true
      last=performance.now()
      travelling=false
    }
  }
  const fly=$('fly')
  $('flightMode').hidden=fly.disabled=false
  let flightFloor=0
  fly.onchange=()=>{
    const on=fly.checked
    if(on){
      resetRide()
      // Start above the immediate streetscape. Once aloft the eye keeps
      // its altitude until a hill, or a climb command, raises it.
      flightFloor=grade(p.x,p.z,elevation)
      elevation=flightFloor+36
      if(pitch>-.21)pitch=-.34
      if(!guide.open)notify(touch?'Tap the arrows to change height':'E to climb   ·   Q to descend   ·   V to land')
    }else{
      if(!land()){
        notify('Move above a clear street or path to land')
        fly.checked=true
        return
      }
      pitch=Math.max(pitch,-.16)
      field=44.85
    }
    velocity.set(0,0,0)
    pace=0
    travel.flight(on)
    p.y=eye=elevation+1.67
    positionName(p.x,p.z)
    view.meter.cut()
    view.invalidate()
    view.refreshSun()
    dirty=true
  }
  // A saved eye height can lie inside a cut below a second carriageway.
  // Keep the prior deck through a fly-through and landing. From above,
  // or when the map supplies only a horizontal position, use the top.
  function flightGrade(x,z,prior){
    const base=grade(x,z)
    if(!(prior<base-1.18))return base
    const lower=grade(x,z,prior)
    return base-lower>2.36&&Math.abs(prior-lower)<3.99?lower:base
  }
  function land(){
    const safe=(x,z)=>{
      const y=flightGrade(x,z,elevation)
      if(blocked(x,z,y))return false
      p.x=x;p.z=z;elevation=y
      return true
    }
    // Search outwards from the camera's footprint. Never drop through a
    // roof, inside a parked vehicle or into the harbour between islands.
    if(safe(p.x,p.z))return true
    for(let r=.65;r<78;r*=1.262){
      const count=Math.ceil(6.283*r/Math.min(3.2,r*.628))
      for(let i=0;i<count;i++){
        const a=yaw+2*PI*i/count
        if(safe(p.x-r*Math.sin(a),p.z-r*Math.cos(a)))return true
      }
    }
    return false
  }
  let follow=false,edgeTurn=0
  const locked=()=>document.pointerLockElement===canvas||follow
  function setFollow(enabled){
    follow=enabled;edgeTurn=0
    canvas.classList.toggle('follow',enabled)
    if(enabled){activity();notify('W A S D to move   ·   Shift to boost   ·   Esc to release')}
    else{
      keys.clear()
      lastInput=0;hidden=false
      $('notice').hidden=true
      hud.classList.remove('away','clear-view')
    }
  }
  let noticeTimer
  function notify(message){
    $('notice').hidden=false
    $('notice').textContent=message
    clearTimeout(noticeTimer)
    noticeTimer=setTimeout(()=>$('notice').hidden=true,2200)
  }
  function framing(){
    camera.fov=clamp(field+Math.max(0,1.5-camera.aspect)*34,field,81)/zoom
    camera.updateProjectionMatrix()
  }
  function arrive(x,z,a,h=0,altitude,angle,deck){
    if(exporting)return
    resetRide()
    view.meter.cut()
    view.invalidate()
    const flying=Number.isFinite(altitude)&&Number.isFinite(angle)
    travel.flight(flying)
    field=flying?clamp(angle,20,80):44.85
    yaw=a;pitch=h;velocity.set(0,0,0)
    pace=0;zoom=1
    framing()
    if(flying){
      const requested=altitude-origin.alt-1.67
      flightFloor=Math.max(-origin.alt,flightGrade(x,z,requested))
      elevation=clamp(requested,flightFloor,980)
    }else{
      const prior=deck-origin.alt
      const saved=Number.isFinite(prior)?grade(x,z,prior):NaN
      elevation=Math.abs(saved-prior)<.24?saved:grade(x,z)
    }
    p.set(x,elevation+1.67,z)
    eye=p.y
    camera.rotation.set(h,a,0,'YXZ')
    dirty=true
    if(guide.open)guide.close()
    lastInput=0
    if(!locked()&&!hidden)hud.classList.remove('away')
    positionName(x,z)
    clearTimeout(noticeTimer);$('notice').hidden=true
  }
  function activity(){
    lastInput=performance.now()
    hud.classList.add('away')
  }
  function look(x,y){
    if(exporting)return
    activity()
    yaw-=x*.00215/zoom
    pitch=clamp(pitch-y*.00215/zoom,-1.49,1.49)
    dirty=true
  }
  function start(){
    if(exporting)return
    audio.start()
    canvas.focus({preventScroll:true})
    if(touch)return
    if(!canvas.requestPointerLock)return setFollow(true)
    try{
      canvas.requestPointerLock()?.catch(()=>setFollow(true))
    }catch{setFollow(true)}
  }
  const edge=[2304,3840,6000][quality]
  $('exr').hidden=!view.info.hdr
  const openGuide=guideMenu(guide,navigation)
  function help(shortcuts=false){
    if(exporting)return
    const {width,height}=outputSize(camera.aspect,edge)
    $('jpeg').textContent=(view.info.hdr?'HDR JPEG · ':'JPEG · ')+Math.max(width,height)+' px'
    if(guide.open){
      if(shortcuts==='together'&&$('guideTogether').hidden)$('tabTogether').click()
      else guide.close()
      return
    }
    if(follow)setFollow(false)
    if(locked())document.exitPointerLock()
    keys.clear()
    for(const button of guide.querySelectorAll('[data-place]')){
      if(!button.style.backgroundImage)
        button.style.backgroundImage='url("'+asset('views/'+(+button.dataset.place+1)+'.jpg')+'")'
    }
    openGuide(shortcuts===true)
    if(shortcuts==='together')$('tabTogether').click()
  }
  const climateUI=climatePanel(view,()=>{
    if(exporting||travelling||atlas.open)return false
    if(guide.open)guide.close()
    if(document.pointerLockElement===canvas)document.exitPointerLock()
    reset()
    return true
  },setLocation)
  function fullscreen(){
    if(document.fullscreenElement)document.exitFullscreen()
    else document.documentElement.requestFullscreen?.().catch(()=>notify('Fullscreen is unavailable'))
  }
  async function capture(format,options={}){
    if(exporting||view.info.photographing)return
    const task=new AbortController()
    exporting=task
    if(guide.open)guide.close()
    hud.inert=true
    document.body.classList.add('capturing')
    const hdr=format==='exr'
    const progress=fraction=>{
      notify((hdr?'Saving scene-linear EXR':'Rendering photo')+' · '+
        Math.round(fraction*100)+'%'+(touch?'':'   ·   Esc to cancel'))
      clearTimeout(noticeTimer)
    }
    progress(0)
    try{
      await new Promise(resolve=>requestAnimationFrame(resolve))
      task.signal.throwIfAborted()
      await region.horizon.ortho.flight.forCapture(task.signal)
      const file=await view.photo({progress,edge,...options,exr:hdr,signal:task.signal})
      task.signal.throwIfAborted()
      const name=$('street').textContent.replace(/[\\/:]/g,'–')
      const link=document.createElement('a')
      link.href=URL.createObjectURL(file.blob)
      link.download=name+' · '+title.textContent+'.'+format
      link.click()
      setTimeout(()=>URL.revokeObjectURL(link.href),30000)
      notify((hdr?'EXR saved':file.extended?'HDR JPEG saved':'Photo saved')+' · '+file.width+' × '+file.height)
      return file
    }catch(error){
      if(task.signal.aborted)notify('Capture cancelled')
      else{
        console.warn('Could not capture view',error)
        notify(hdr?'HDR export unavailable on this device':'Photo export unavailable on this device')
      }
    }finally{
      hud.inert=false
      document.body.classList.remove('capturing')
      if(resizePending){view.resize();resizePending=false}
      exporting=null
      last=performance.now()
      view.invalidate();dirty=true
    }
  }
  $('jpeg').onclick=()=>capture('jpg')
  $('exr').onclick=()=>capture('exr')
  $('start').onclick=start
  $('full').onclick=fullscreen
  $('full').hidden=!document.fullscreenEnabled
  $('help').onclick=help
  {
    $('roadActivity').hidden=false
    const mode=$('traffic')
    mode.value=region.traffic.mode
    mode.onchange=()=>{
      const t=region.traffic
      t.mode=mode.value;t.dirty=true
      view.invalidate();dirty=true
      const url=currentURL()
      url.searchParams.set('traffic',mode.value)
      try{history.replaceState(null,'',url)}catch{}
    }
  }
  $('quality').value=quality
  $('quality').onchange=()=>{
    const url=currentURL()
    url.searchParams.set('q',$('quality').value)
    location.assign(url)
  }
  document.querySelectorAll('[data-place]').forEach(el=>el.onclick=()=>waypoint(+el.dataset.place))
  document.addEventListener('pointerlockerror',()=>setFollow(true))
  document.addEventListener('pointerlockchange',()=>{
    if(locked()){activity();notify('W A S D to move   ·   Shift to boost   ·   Esc to release')}
    else{keys.clear();hidden=false;lastInput=0;hud.classList.remove('away','clear-view');$('notice').hidden=true}
  })
  document.addEventListener('mousemove',e=>{
    if(locked())look(e.movementX,e.movementY)
    if(follow)edgeTurn=clamp((e.clientX-innerWidth+35)/35,0,1)-clamp((35-e.clientX)/35,0,1)
  })
  canvas.addEventListener('pointerleave',()=>{edgeTurn=0})
  canvas.addEventListener('pointerdown',e=>{
    if(follow)return setFollow(false)
    if(travelling||exporting||locked()||e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    const pt={x:e.clientX,y:e.clientY,id:e.pointerId,moved:0,touch:e.pointerType==='touch'}
    if(pt.touch){
      if(!fingers.size)tapStart=e.timeStamp
      fingers.set(pt.id,[pt.x,pt.y])
      pair=fingers.size===2&&e.timeStamp-tapStart<200
    }
    if(pt.touch&&e.clientX<innerWidth*.45){
      if(stick)return
      stick=pt;joy.hidden=false
      joy.style.left=pt.x+'px';joy.style.top=pt.y+'px'
    }else if(!drag)drag=pt
    audio.start()
  })
  function checkTap(e){
    const origin=fingers.get(e.pointerId)
    if(origin&&Math.hypot(e.clientX-origin[0],e.clientY-origin[1])>10)tapStart=-Infinity
  }
  canvas.addEventListener('pointermove',e=>{
    if(locked())return
    checkTap(e)
    if(e.pointerId===drag?.id){
      const x=e.clientX-drag.x,y=e.clientY-drag.y
      drag.moved+=Math.hypot(x,y)
      const k=drag.touch?2.26:1.84
      look(x*k,y*k)
      drag.x=e.clientX;drag.y=e.clientY
    }else if(e.pointerId===stick?.id){
      const x=e.clientX-stick.x,y=e.clientY-stick.y
      const l=Math.max(46,Math.hypot(x,y))
      stickX=x/l;stickY=y/l
      joy.firstElementChild.style.transform='translate('+stickX*46+'px,'+stickY*46+'px)'
    }
  })
  function release(e){
    if(fingers.has(e.pointerId)){
      checkTap(e)
      fingers.delete(e.pointerId)
      if(e.type!=='pointerup')tapStart=-Infinity
      if(pair&&!fingers.size&&e.timeStamp-tapStart<355)toggleHud()
    }
    if(e.pointerId===drag?.id){
      if(e.type==='pointerup'&&!drag.touch&&drag.moved<4)start()
      drag=null
    }
    if(e.pointerId===stick?.id){
      stick=null;stickX=stickY=0;joy.hidden=true
      joy.firstElementChild.style.transform=''
    }
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,release)
  function reset(){
    if(follow)setFollow(false)
    fingers.clear();pair=false
    keys.clear();stick=drag=null;stickX=stickY=0;joy.hidden=true
    joy.firstElementChild.style.transform=''
    velocity.set(0,0,0);travel.reset();last=performance.now()
  }
  window.addEventListener('blur',reset)
  window.addEventListener('resize',()=>{
    if(exporting){resizePending=true;return}
    view.resize();dirty=true
  })
  window.addEventListener('keydown',e=>{
    if(travelling||atlas.open||e.metaKey||e.ctrlKey||e.altKey||/^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName))return
    const k=e.code
    if(!e.repeat&&k==='KeyT'&&!exporting){
      e.preventDefault()
      return climateUI.toggle()
    }
    if(climateUI.open)return
    if(exporting){
      if(k==='Escape')exporting.abort()
      return
    }
    if(!e.repeat){
      if(k==='KeyB'&&!guide.open&&!e.target.isContentEditable&&
         !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)&&board()){
        e.preventDefault()
        return
      }
      if(!guide.open&&travel.key(k)){e.preventDefault();return}
      if(k==='KeyU'){e.preventDefault();return help('together')}
      if(k==='KeyG'){e.preventDefault();return explore()}
      if(k==='KeyH'||k==='Slash'){e.preventDefault();return help(k==='Slash')}
      if(k==='KeyF')return fullscreen()
      if(k==='KeyM')return audio.toggle()
      if(k==='KeyP')return capture('exr')
      if(k==='KeyJ')return capture('jpg')
      if(/^Digit\d$/.test(k)&&locations[+k[5]-1])return waypoint(+k[5]-1)
      if(k==='KeyI')toggleHud()
      if(k==='KeyN'&&!guide.open)navigation.toggle()
    }
    if(guide.open)return
    if(k==='Escape')setFollow(false)
    if(/^(Key[WASDC]|Arrow.*|Shift.*)$/.test(k)||travel.flying&&/^Key[EQ]$/.test(k)){
      e.preventDefault()
      keys.add(k);audio.start();activity()
    }
  })
  window.addEventListener('keyup',e=>keys.delete(e.code))
  const pressed=k=>Number(keys.has(k))
  const blocked=(x,z,base=elevation)=>region.blocked(x,z,base)
  function advance(dx,dz){
    const x=p.x,z=p.z
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.065))
    for(let i=0;i<steps;i++){
      const X=p.x+dx/steps,Z=p.z+dz/steps
      if(!blocked(X,p.z))p.x=X
      if(!blocked(p.x,Z))p.z=Z
      elevation=grade(p.x,p.z,elevation)
    }
    return Math.hypot(p.x-x,p.z-z)
  }
  function myPosition(){
    const [x,z,a]=toRegion(p.x,p.z,yaw)
    return {x,z,alt:elevation+origin.alt,yaw:a,pitch,
      mode:travel.flying?1:trainRide?.rider||ferryRide?.aboard?2:0}
  }
  // Place the visitor within sight of their companion. Prefer the same
  // footpath and level, even at a bridge over another road.
  function nearVisitor(person){
    const [x,z,a]=toVilla(person.x,person.z,person.yaw)
    const ground=person.alt-origin.alt
    if(person.mode===1)return [x+3.6*Math.sin(a),z+3.6*Math.cos(a),a,-.12,person.alt+1.67,44.85]
    for(const radius of [3.8,2.6,1.55]){
      for(const delta of [0,.41,-.41,.91,-.91,1.57,-1.57,2.35,-2.35,PI]){
        const b=a+delta,u=Math.sin(b),v=Math.cos(b)
        let clear=true
        for(let d=radius;d>.15;d-=.44){
          const px=x+d*u,pz=z+d*v,level=grade(px,pz,ground)
          if(Math.abs(level-ground)>.4+.295*d||blocked(px,pz,level)){clear=false;break}
        }
        if(clear)return [x+radius*u,z+radius*v,b,-Math.atan2(.648+grade(x+radius*u,z+radius*v,ground)-ground,radius)]
      }
    }
    return toVilla(...region.landing([person.x,person.z,person.yaw,0],person))
  }
  const party=together({view,pose:myPosition,notify,
    open(){if(!atlas.open&&!climateUI.open)help('together')},
    redraw(){dirty=true;view.invalidate()},
    meet(visitor){
      return visit({pose:[visitor.x,visitor.z,visitor.yaw,0],companion:{...visitor.target}})
    },
    placeLink(){
      const link=new URL(location.pathname,location.origin)
      const visitor=myPosition()
      if(visitor.mode!==2){
        const values=nearVisitor(visitor)
        link.searchParams.set('here',[...toRegion(...values),...values.slice(4)].map(x=>x.toFixed(4)).join(','))
      }
      return view.climate.url(link)
    }
  })
  const drift=V()
  function update(now){
    if(!view.gpu.stats.active)return
    if(exporting||view.info.photographing||travelling||atlas.open){last=now;requestAnimationFrame(update);return}
    const dt=clamp((now-last)*.001,0,.09)
    if(view.climate.advance(clamp((now-last)*.001,0,.36)))dirty=true
    climateUI.sync()
    last=now
    const dx=pressed('KeyD')-pressed('KeyA')+stickX
    const dz=pressed('KeyS')-pressed('KeyW')+stickY
    const a=pressed('ArrowRight')-pressed('ArrowLeft')+edgeTurn
    const h=pressed('ArrowDown')-pressed('ArrowUp')
    if(a||h)look(a*dt*718,h*dt*593)
    const rate=travel.speed,air=travel.flying
    drift.set(0,0,0)
    const previous=ferryRide?.label,detail=ferryRide?.info
    const deck=ferryRide?.update(p,yaw,air||!!trainRide?.rider)
    if(ferryRide?.changed)dirty=true
    if(deck){
      const du=deck.x-p.x,dv=deck.z-p.z
      if(deck.transfer){
        pitch=deck.pitch
        velocity.set(0,0,0)
        pace=0
      }else if(dt>0){
        drift.set(du/dt,0,dv/dt).clampLength(0,39)
        velocity.applyAxisAngle(camera.up,deck.yaw-yaw)
      }
      if(Math.abs(du)+Math.abs(dv)+Math.abs(deck.yaw-yaw)+Math.abs(deck.y-eye)>.00001||deck.transfer||deck.skip){
        yaw=deck.yaw
        p.set(deck.x,deck.y,deck.z)
        eye=p.y
        elevation=eye-1.67
        positionName(p.x,p.z)
        dirty=true
        if(deck.skip||deck.transfer){
          setLocation()
          view.resetEnvironment()
        }
        if(Math.hypot(du,dv)>180){
          camera.rotation.set(pitch,yaw,0,'YXZ')
          crossing(deck.u,deck.v)
          requestAnimationFrame(update)
          return
        }
      }
    }
    if(previous!==ferryRide?.label||detail!==ferryRide?.info)positionName(p.x,p.z)
    const fast=rate>5
    const speed=rate/Math.max(1,Math.hypot(dx,dz))
    const sin=Math.sin(yaw),cos=Math.cos(yaw)
    const climb=air?travel.lift*clamp(rate*.61,6,56):0
    const targetVelocity=V((dx*cos+dz*sin)*speed,climb,(dz*cos-dx*sin)*speed)
    // Quick braking at freeway speeds prevents coasting into the next
    // intersection when a key is released. Keep full sweeps on foot.
    const decay=targetVelocity.lengthSq()<velocity.lengthSq()&&velocity.lengthSq()>27?65:fast?24:14
    velocity.lerp(targetVelocity,1-Math.exp(-dt*decay))
    const passenger=trainRide?.update(p,yaw,dx,dz,dt,air||!!ferryRide?.aboard,rate)
    if(passenger){
      const shifted=Math.abs(p.x-passenger.x)+Math.abs(p.z-passenger.z)+Math.abs(p.y-passenger.y)
      velocity.set(passenger.x-p.x,0,passenger.z-p.z).setLength(passenger.speed)
      p.set(passenger.x,passenger.y,passenger.z)
      yaw=passenger.yaw
      if(passenger.pitch!=null)pitch=passenger.pitch
      eye=p.y;elevation=eye-1.67;pace=0
      if(shifted>.00001||passenger.pitch!=null){
        positionName(p.x,p.z)
        dirty=true
      }
    }else if(velocity.lengthSq()>.0004||pace>.005){
      let d
      if(air){
        const x=p.x+velocity.x*dt,z=p.z+velocity.z*dt
        const [u,v]=toRegion(x,z)
        if(Math.abs(u)<102000&&v> -104000&&v<79000){
          p.x=x;p.z=z
        }
        flightFloor=Math.max(-55.54,flightGrade(p.x,p.z,elevation))
        elevation=clamp(elevation+velocity.y*dt,flightFloor,980)
        d=velocity.length()*dt
      }else d=advance(velocity.x*dt,velocity.z*dt)
      positionName(p.x,p.z)
      if(!air&&!fast){
        const sprint=rate>3
        const stride=sprint?1.07:.806
        walked+=Math.min(d,.48)/stride
        pace=mix(pace,clamp(d/(dt+.0001)*.6,0,1),1-Math.exp(-dt*12))
        if(walked-lastStep>1){
          audio.step(region.surfaceAt(p.x,p.z,elevation),sprint)
          lastStep=Math.floor(walked)
        }
      }else pace=0
      if(d>.0001)activity()
      dirty=true
    }
    showRide(ferryRide?.action||trainRide?.action)
    drift.add(velocity)
    region.travel=drift.length()
    region.motion(drift,air)
    if(passenger)velocity.set(0,0,0)
    if(region.tick(p))dirty=true
    audio.listen(p.x,p.z,yaw,region)
    const height=elevation+1.67
    if(Math.abs(eye-height)>.0001)dirty=true
    eye=mix(eye,height,1-Math.exp(-(fast?34:19)*dt))
    if(air)eye=Math.max(eye,flightFloor+1.67)
    p.y=eye+(smooth?Math.sin(walked*PI*2)*pace*.019:0)
    const target=pressed('KeyC')?2.47:1
    if(Math.abs(target-zoom)>.001){
      zoom=mix(zoom,target,1-Math.exp(-dt*17))
      dirty=true
    }
    framing()
    camera.rotation.set(pitch,yaw,smooth?pace*.0029*Math.cos(walked*PI):0,'YXZ')
    if(party.frame(now,dt))dirty=true
    if(!locked()&&!hidden&&(!lastInput||now-lastInput>2150))hud.classList.remove('away')
    if(dirty){navigation.update(p.x,p.z,yaw,street.textContent);dirty=false;idle=0;phase=0;view.draw(0,dt);lastWind=now}
    else if(idle<view.samples){idle++;view.draw(idle,dt);lastWind=now}
    else if(!document.hidden&&(view.climate.active&&now-lastWind>(quality?30:61)||(view.trafficActive||view.ferryActive)&&(quality||now-lastWind>31)||view.animate&&now-lastWind>31&&document.hasFocus())){
      view.draw(view.samples,(now-lastWind)*.001,null,1+phase++%32)
      lastWind=now
    }
    requestAnimationFrame(update)
  }
  displayOutput(view,quality,()=>{dirty=true;idle=phase=0})
  arrive(...initial)
  view.draw(0)
  dirty=false
  last=lastWind=performance.now()
  hud.hidden=false
  const opening=$('loading')
  $('track').firstElementChild.style.width='100%'
  $('percentage').textContent='100%'
  $('status').textContent='Ready to explore'
  if(!smooth)opening.remove()
  else{
    opening.inert=true
    opening.classList.add('ready')
    setTimeout(()=>{if(view.gpu.stats.active)opening.remove()},760)
  }
  requestAnimationFrame(update)
  return {arrive,visit,waypoint,keys,travel,capture,blocked,currentURL,advance(dx,dz,a,h){
    const d=advance(dx,dz)
    if(a!==undefined)yaw=a
    if(h!==undefined)pitch=h
    dirty=true
    positionName(p.x,p.z)
    return {d,x:p.x,y:elevation,z:p.z}
  }}
}
