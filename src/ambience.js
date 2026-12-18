import {toRegion,home} from './auckland/archive.js'
import {asset} from './materials.js'
import {rainSound,birdActivity} from './auckland/rain-sound.js'
import {trainSound} from './auckland/train-sound.js'

// The stereo tūī recording provides the natural high frequencies.
// The quieter layers below it follow the listener through the streets.
export function ambience(view){
  const birds=new Audio(asset('tui.mp3'))
  birds.loop=true
  birds.volume=.46
  const control=document.querySelector('#sound')
  const mark=document.querySelector('#volume')
  let context,noise,master,focused=true,started=false,muted=false,foot=1
  let last=-1,next=0
  let road,tyres,canopy,leaves,showers,rail
  const passing=[]
  const audible=()=>started&&!muted&&focused&&!document.hidden
  const sync=()=>{
    const on=audible()
    control.setAttribute('aria-label',started&&!muted?'Mute sound':'Turn on sound')
    control.setAttribute('aria-pressed',String(started&&!muted))
    mark.setAttribute('d',started&&!muted?'M16 9q3 3 0 6M19 6q6 6 0 12':'m16 10 5 5m0-5-5 5')
    if(on){
      birds.volume=Math.min(birds.volume,.46*birdActivity(view))
      birds.play().catch(()=>{})
      context?.resume().catch(()=>{})
      next=0
    }else{
      birds.pause()
      context?.suspend().catch(()=>{})
    }
  }

  function filter(input,type,freq,q=.71){
    const node=context.createBiquadFilter()
    node.type=type
    node.frequency.value=Math.min(freq,context.sampleRate*.43)
    node.Q.value=q
    return input.connect(node)
  }
  function channel(input){
    const gain=context.createGain(),pan=context.createStereoPanner?.()
    gain.gain.value=0
    input.connect(gain)
    if(pan)gain.connect(pan).connect(master)
    else gain.connect(master)
    return {gain:gain.gain,pan:pan?.pan}
  }
  function layer(low,high,rate,offset){
    const source=context.createBufferSource()
    source.buffer=noise
    source.loop=true
    source.playbackRate.value=rate
    const out=channel(filter(filter(source,'highpass',low),'lowpass',high))
    source.start(0,offset)
    out.rate=source.playbackRate
    return out
  }
  function start(){
    if(started)return
    started=true
    if(window.AudioContext)try{
      context=new AudioContext()
      master=context.createGain()
      master.gain.value=.92
      master.connect(context.destination)
      noise=context.createBuffer(1,Math.floor(context.sampleRate*9.9),context.sampleRate)
      const data=noise.getChannelData(0)
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
      // Each band traverses the buffer at a different rate, so the low
      // rumble and the upper rustle never repeat as one short loop.
      road=layer(36,191,.794,2.1)
      tyres=layer(168,1540,.924,4.414)
      canopy=layer(86,495,.997,.017)
      leaves=layer(982,4130,.843,7.377)
      if(view?.weather)showers=rainSound(view,context,channel,layer)
      if(view?.camera)rail=trainSound(context,channel,layer)
      for(let j=0;j<4;j++){
        const rumble=layer(46,251,.61,1.079+1.336*j)
        const tyres=layer(294,1998,.92,.573+2.11*j)
        passing.push({rumble,tyres})
      }
    }catch{
      context?.close().catch(()=>{})
      context=null
    }
    sync()
  }

  function passBy(region,x,z,yaw,time){
    const t=region?.traffic
    const near=[]
    const c=Math.cos(yaw),s=Math.sin(yaw)
    let roads=0,side=0
    if(t?.mode==='on'){
      const height=t.y
      for(let i=0;i<t.tracks;i++){
        const p=t.passing[i],u=p.x-x,v=p.z-z,h=p.y-height
        const distance=Math.sqrt(u*u+v*v+h*h*1.86+5)
        const pan=.923*(u*c-v*s)/distance
        let weight=(.35+Math.min(1,p.speed/10.44))/(1+(distance/9.61)**1.63)
        if(distance>10){
          // Suppress the pass if the car is behind a building or in a
          // motorway trench. Keep the low road wash at a distance.
          const w=region.world
          if(h< -4.64||w.blocked(x+u*.367,z+v*.367,0)||w.blocked(x+u*.706,z+v*.706,0))weight*=.139
        }
        roads+=weight
        side+=weight*pan
        if(weight>.067)near.push({p,weight,pan,doppler:343/(343+(u*p.dx+v*p.dz)/distance)})
      }
      near.sort((a,b)=>b.weight-a.weight)
    }
    const active=near.slice(0,4)
    // Keep a consistent voice as the same car travels across the listener.
    const used=new Set()
    for(const item of active){
      const same=passing.find(v=>v.id===item.p.id)
      if(same){same.next=item;used.add(item)}
    }
    for(const bin of passing){
      const source=bin.next||active.find(i=>!used.has(i))
      bin.next=null
      if(!source){
        bin.rumble.gain.setTargetAtTime(0,time,.164)
        bin.tyres.gain.setTargetAtTime(0,time,.146)
        bin.id=null
        continue
      }
      used.add(source)
      const {p,weight,pan,doppler}=source
      bin.id=p.id
      const large=p.k===1||p.k===3||p.k===6
      const throttle=Math.min(1,p.speed/13.8)
      const air=Math.min(1,p.speed/21.4)
      bin.rumble.gain.setTargetAtTime(weight*(large?.145:.106)*(.43+.63*throttle),time,.069)
      bin.tyres.gain.setTargetAtTime(weight*.037*air**.76,time,.069)
      bin.rumble.rate.setTargetAtTime((.615+.423*throttle)*doppler,time,.052)
      bin.tyres.rate.setTargetAtTime((.673+.4*air)*doppler,time,.048)
      for(const voice of [bin.rumble,bin.tyres])voice.pan?.setTargetAtTime(pan,time,.039)
    }
    return {noise:1-Math.exp(-.764*roads),side:side/Math.max(.3,roads)}
  }
  function listen(x,z,yaw,region){
    if(!audible())return
    if(!context){birds.volume=.46*birdActivity(view);return}
    if(context.currentTime<next)return
    const time=context.currentTime
    const dt=last<0?1:Math.min(.5,time-last)
    last=time;next=time+.053
    const px=Math.cos(yaw),pz=-Math.sin(yaw)
    const pan=(a,b)=>.74*(a*px+b*pz)/Math.max(2,Math.hypot(a,b))
    const set=(v,g,p)=>{
      v.gain.setTargetAtTime(g,time,.237)
      v.pan?.setTargetAtTime(p,time,.094)
    }
    // Centrelines of the busier road at the ridge and the quiet end
    // of Anglesea Street. Houses screen the signal as the listener
    // moves along a side street and the line of sight closes.
    const ridgeX=-84.3-.105*z-x
    const ridge=1/(1+(ridgeX/37)**2+(z/93)**2)
    const north=1/(1+((z+178)/31)**2+((x-13)/44)**2)
    const [u,v]=toRegion(x,z)
    const traffic=passBy(region,u,v,yaw+home.angle,time)
    rail?.(region?.trains,u,view.camera.position.y+home.alt,v,yaw+home.angle,time)
    const nearby=region?.world.zone(u,v)
    const centre=nearby===1||nearby===2?.46:.035
    const city=Math.min(1,Math.max(centre,ridge+.47*north,.938*traffic.noise))
    const rustle=.37+.63*Math.exp(-.00181*z*z)*(1.-.78*ridge)
    const gust=.5+.26*Math.sin(.49*time)+.15*Math.cos(.805*time+3.1)+.09*Math.sin(2.31*time)
    const direction=north>ridge?pan(7-x,-178-z):.61*pan(ridgeX,0)
    set(road,.027+city*.071,.49*direction+.35*traffic.side)
    const weather=view?.weather
    const wind=weather?.weatherMode.value ? .46+Math.min(1.44,weather.windVector.value.length()*.103) : 1
    set(tyres,(.002+city*.009)*(1+.629*(weather?.wetness.value||0)),.82*traffic.side)
    set(canopy,wind*(.019+.024*rustle*(.42+gust)),.224*Math.sin(.513*time+yaw))
    set(leaves,wind*(.0037+.009*rustle*gust),.367*Math.cos(.388*time-yaw))
    showers?.mix(time,yaw,gust,set)
    const level=(.467-.268*city)*birdActivity(view)*(region?.trains?.aboard?.14:1)
    birds.volume+=(level-birds.volume)*(1.-Math.exp(-dt*2.7))
  }
  function step(surface,fast){
    if(!context||!audible())return
    foot=-foot
    const grass=surface==='grass',hard=surface==='paving'
    const strength=(fast?1.167:1)*(.91+.16*Math.random())
    // Separate heel, sole and final scuff. Stagger the attacks and vary
    // the cutoffs and offsets for slightly different left and right steps.
    const strike=(delay,low,high,level,attack,length)=>{
      const time=context.currentTime+delay
      const source=context.createBufferSource()
      source.buffer=noise
      const freq=high*(.91+.19*Math.random()+.023*foot)
      const {gain,pan}=channel(filter(filter(source,'highpass',low),'lowpass',freq))
      if(pan)pan.value=foot*.116
      gain.setValueAtTime(0,time)
      gain.linearRampToValueAtTime(strength*level,time+attack)
      gain.exponentialRampToValueAtTime(.00001,time+length)
      source.start(time,Math.random()*9,length+.015)
    }
    strike(0,48,grass?124:hard?177:148,grass?.26:.344,.011,.198)
    strike(.019,123,grass?1107:hard?848:587,grass?.031:.058,.014,.159)
    strike((fast?.047:.072)+.023*Math.random(),grass?953:674,grass?4813:hard?2292:3398,
      grass?.022:hard?.01:.013,grass?.041:.016,grass?.212:.151)
    const wet=showers?.damp(context.currentTime)||0
    if(wet>.08&&!grass){
      strike(.021,930,6230,.025*wet,.006,.079)
      strike(.061,436,3420,.023*wet,.013,.157)
    }
  }
  function toggle(){
    if(!started)return start()
    muted=!muted;sync()
  }
  control.onclick=toggle
  document.addEventListener('visibilitychange',sync)
  window.addEventListener('blur',()=>{focused=false;sync()})
  window.addEventListener('focus',()=>{focused=true;sync()})
  return {start,step,listen,toggle}
}
