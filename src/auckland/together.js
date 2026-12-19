import {endpoint,invitation,localEndpoint,localServer,localViewer,newRoom,shareWalk,validName,walkConnection} from './walk-session.js'
import {walkingGroup} from './walking-group.js'

const $=id=>document.getElementById('party'+id)
const range=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const distance=d=>d>=1000?(d/1000).toFixed(1)+' km':Math.round(d)+' m'

export function together({view,pose,meet,placeLink,open,redraw,notify}){
  const {region}=view
  const pane=document.getElementById('guideTogether')
  const address=$('Address'),join=$('Join'),name=$('Name')
  let connection,group,local,share,person,lastPose,interval,checking=false
  const state=$('State'),badge=$('Badge'),feedback=$('Feedback')
  const active=()=>!pane.hidden&&pane.closest('dialog').open
  const preset=endpoint(document.querySelector('meta[name="walk-server"]')?.content)
  const available=location.protocol!=='file:'&&window.isSecureContext&&!!window.WebTransport
  function report(text){
    feedback.textContent=text
    feedback.hidden=!text
  }
  function preview(){
    const input=address.value.trim()
    const invite=invitation(input)
    const url=invite?.url||endpoint(input)
    join.textContent=invite?'Join walk':'Start a walk'
    const here=localViewer(location),loopback=localEndpoint(url)
    join.disabled=!url||!available||loopback&&!here
    $('Target').textContent=loopback&&!here?'Open a local invitation in your local viewer.':
      invite?'Invitation via '+new URL(url).host+(loopback?' · This computer only':''):
      loopback?'Local walk · This computer only':
      url?'New walk on '+new URL(url).host:
      input?'Use a full invitation link or an HTTPS server address.':
      here&&!checking?'Run npm run multiplayer to start a local server.':''
    report('')
  }
  async function discover(){
    if(!available||connection||checking||!localViewer(location))return
    checking=true
    const before=address.value
    local=await localServer()
    checking=false
    if(before!==address.value||connection)return
    if(!before&&local)address.value=local.url
    preview()
  }
  function inspectInvite(){
    if(!invitation(location.href)||connection)return
    address.value=location.href
    preview()
    open()
  }
  function clearInvite(){
    if(!invitation(location.href))return
    const url=new URL(location.href)
    url.hash=''
    try{history.replaceState(null,'',url)}catch{}
  }
  function idle(message){
    const leaving=share
    clearInterval(interval)
    group?.dispose()
    person=connection=share=group=lastPose=null
    badge.hidden=true
    state.textContent='Solo'
    state.removeAttribute('data-live')
    $('Setup').hidden=false
    $('Live').hidden=true
    $('Link').value=''
    $('Members').replaceChildren()
    if(!message){
      address.value=leaving?.url||preset||local?.url||''
      clearInvite()
    }else if(leaving)address.value=shareWalk(placeLink(),leaving)
    preview()
    report(message)
    if(message&&!active())notify('Walk disconnected. Open Together to rejoin.')
    redraw()
  }
  function sync(){
    if(!person)return
    const eye=pose()
    for(const p of group.people.values()){
      const ready=p.target&&p.mode!==2
      const text=p.target?(p.mode===2?'Riding · ':p.mode===1?'Flying · ':'')+distance(range(eye,p)):'Joining…'
      if(p.info.textContent!==text)p.info.textContent=text
      if(p.button.disabled===!!ready)p.button.disabled=!ready
    }
  }
  function member(p,self){
    const row=document.createElement('li'),dot=document.createElement('i')
    dot.style.backgroundColor='#'+p.colour.toString(16).padStart(6,'0')
    const tag=document.createElement('bdi')
    tag.textContent=p.name
    const info=document.createElement('small')
    row.append(dot,tag,info)
    if(self)info.textContent='You'
    else{
      const button=document.createElement('button')
      button.textContent='Meet'
      button.setAttribute('aria-label','Meet '+p.name)
      button.onclick=()=>meet(p).catch(()=>notify('Could not load this part of Auckland'))
      row.append(button)
      p.info=info
      p.button=button
    }
    return row
  }
  function roster(self,members){
    const before=[...group.people.values()]
    group.update(members)
    const count=members.length+1
    if(person&&!active()){
      const arrival=members.find(m=>!before.some(p=>p.id===m.id))
      const departure=before.find(p=>!group.people.has(p.id))
      if(arrival||departure)notify((arrival||departure).name+(arrival?' joined the walk':' left the walk'))
    }
    person=self
    state.textContent='Live · '+count+'/16'
    state.setAttribute('data-live','')
    badge.textContent=count
    badge.hidden=false
    $('Leave').textContent='Leave walk'
    $('Copy').hidden=false
    $('Members').replaceChildren(member(self,true),...[...group.people.values()].map(p=>member(p,false)))
    $('Note').textContent=count===1?'You’re the first here. Copy the invitation to share this spot.':
      'Choose Meet to go near a walker. Riders appear on the map. Each person controls their own weather.'
    sync()
    publish(true)
    redraw()
  }
  function publish(force,now){
    if(!person)return
    const p=pose(),old=lastPose
    if(force||!old||old.mode!==p.mode||Math.abs(old.yaw-p.yaw)+Math.abs(old.pitch-p.pitch)>.001||
        Math.abs(old.alt-p.alt)+range(p,old)>.004){
      if(connection.send(p,now))lastPose=p
    }
  }
  let nextSend=0,nextList=0
  function frame(now,dt){
    if(!person)return false
    if(now>=nextSend){publish(false,now);nextSend=now+50}
    if(active()&&now>=nextList){sync();nextList=now+240}
    return group.people.size||region.traffic.visibleVisitors?group.step(pose(),dt,now):false
  }
  function leave(){
    connection?.leave()
  }
  async function connect(e){
    e.preventDefault()
    if(!available||connection)return
    const input=address.value.trim(),invite=invitation(input)
    const url=invite?.url||endpoint(input)
    if(!url||localEndpoint(url)&&!localViewer(location))return preview()
    const nick=name.value.trim().normalize('NFC')
    if(!validName(nick))return report('Use up to 20 letters, digits, spaces, full stops, apostrophes, underscores or hyphens.')
    if(localEndpoint(url))local=await localServer()
    if(connection||address.value.trim()!==input||!active())return
    if(localEndpoint(url)&&!local)return report('Local server unavailable. Run npm run multiplayer, then try again.')
    group=walkingGroup(region)
    share=invite||{room:newRoom(),url}
    report('')
    state.textContent='Connecting…'
    $('Setup').hidden=true
    $('Live').hidden=false
    $('Link').hidden=true
    $('Note').textContent=''
    $('Server').textContent=(localEndpoint(url)?'This computer only · ':'WebTransport · ')+new URL(url).host
    $('Copy').hidden=true
    $('Leave').textContent='Cancel'
    try{
      connection=walkConnection({...share,name:nick,pin:local?.url===url?local.pin:null},
        {roster,moved:group.move,ended:idle})
      // Still walkers send a low-rate heartbeat. An inactive tab never
      // queues a backlog of intermediate positions to replay on return.
      interval=setInterval(()=>publish(true),1100)
    }catch{idle('Could not open this WebTransport connection. Check the server address.')}
  }
  $('Copy').onclick=async()=>{
    if(!person)return
    const current=share
    const url=shareWalk(placeLink(),current)
    const out=$('Link')
    try{
      await navigator.clipboard.writeText(url)
      if(current!==share)return
      out.hidden=true
      report(localEndpoint(current.url)?'Invitation copied. Open it in another tab on this computer.':'Invitation copied')
    }catch{
      if(current!==share)return
      out.value=url
      out.hidden=false
      out.select()
      report('Copy the selected invitation link.')
    }
  }
  $('Form').onsubmit=connect
  $('Leave').onclick=leave
  address.oninput=preview
  name.oninput=()=>report('')
  address.value=preset||''
  preview()
  if(!available){
    $('Intro').textContent=location.protocol==='file:'?'Open Auckland online or on localhost to walk together.':
      'This walk needs a browser with WebTransport support. You can still explore Auckland solo.'
    if(location.protocol==='file:'){
      const link=document.createElement('a')
      link.href='https://bigfarts.github.io/auckland/'
      link.target='_blank'
      link.rel='noopener noreferrer'
      link.textContent='Open Auckland online ↗'
      $('Intro').after(link)
    }
    $('Form').hidden=true
    $('Setup').querySelector('.partyNote').hidden=true
  }
  new MutationObserver(()=>{if(active())discover()}).observe(pane,{attributes:true,attributeFilter:['hidden']})
  window.addEventListener('hashchange',inspectInvite)
  window.addEventListener('pagehide',leave)
  queueMicrotask(inspectInvite)
  return {frame}
}
