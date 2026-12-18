const clamp=x=>Math.min(1,Math.max(0,x))
const ramp=x=>clamp(x)**2*(3-2*clamp(x))
const underground=view=>view?.uniforms?.stationGloss?.value&&
  view.camera.position.y+1.5<view.region?.shadowBase

// The original tūī recording retains its calibrated level in the fixed
// summer view. In a moving sky, the dawn peak follows the actual sunrise.
export function birdActivity(view){
  if(underground(view))return 0
  const w=view?.weather
  if(!w?.weatherMode.value)return 1
  const height=w.sunVector.value.y
  const day=ramp((height+.091)/.124)
  const dawn=(1-ramp((height-.038)/.271))*(w.localHours.value<12?.455:.172)
  const rain=1-.891*Math.pow(w.rainLevel.value,.736)
  const altitude=1-ramp((view.region?.flyHeight||0)/46)
  return day*(.867+dawn)*rain*altitude
}

// Short broadband impacts and a much fainter delayed resonance. A rigid
// canopy rings lower and for longer than drops on a water film. Use two
// irregular loops, decorrelated offsets and changing playback rates so
// the audio thread needn't create a new node at every impact.
function patter(context,metal){
  const rate=24000,n=Math.round(rate*(metal?8.723:11.243))
  const buffer=context.createBuffer(1,n,rate)
  const data=buffer.getChannelData(0)
  let state=metal?511713:7167293
  const random=()=>{
    state=(Math.imul(state,1664525)+1013904223)>>>0
    return state/4294967296
  }
  const interval=rate/(metal?54:164)
  for(let start=0;start<n;start+=1+Math.floor(-interval*Math.log(1-random()))){
    const size=random()**3,energy=.079+.462*size
    const hz=metal?407+random()*1372:2290+random()*4830
    const phase=hz*2*Math.PI/rate
    const lag=Math.round(rate*(.00051+random()*.00173))
    const decay=Math.exp(-1/(rate*(.0021+.0021*size)*(metal?1.83:1)))
    const tone=metal?.297+random()*.226:.048+.217*random()
    // Advance the damped sinusoid by recurrence to avoid evaluating
    // trigonometry millions of times when a shower first starts.
    const advance=2*Math.cos(phase)
    let gain=energy,band=0,index=start,before=-Math.sin(phase),wave=0
    for(let k=0;gain>.0018;k++){
      const raw=random()*2-1
      band=band*.717+raw*.283
      const pulse=metal?band:raw*.729+band*.271
      if(k>lag){
        const next=advance*wave-before
        before=wave;wave=next
      }
      data[index]+=gain*(pulse+wave*tone)*Math.min(1,k*.063)
      if(++index===n)index=0
      gain*=decay
    }
  }
  return buffer
}

// Query the same clearance map as the visible drops. Reading only the
// listener's half-metre neighbourhood, asynchronously and on movement,
// avoids scene traversal and keeps bright street rain out of deep arcades.
function listeningPoint(view){
  const state={roof:0,crown:0,storage:0}
  let lastX=Infinity,lastY=Infinity,lastZ=Infinity,revision,busy=false,next=0
  const span=9,block=new Uint8Array(4*span*span)
  return time=>{
    const map=view.uniforms.rainCapture.value?.renderTarget
    const bounds=view.uniforms.rainBox.value
    if(!map||!bounds.z){
      state.roof=state.crown=state.storage=0
      return state
    }
    if(busy||time<next)return state
    const {x,y,z}=view.camera.position
    if(revision===view.info.rainCaptures&&
      (x-lastX)**2+(z-lastZ)**2+(y-lastY)**2<.089)return state
    const i=Math.floor((.5+(x-bounds.x)*bounds.z)*map.width)-(span>>1)
    const j=Math.floor((.5-(z-bounds.y)*bounds.z)*map.height)-(span>>1)
    if(i<0||j<0||i+span>map.width||j+span>map.height)return state
    lastX=x;lastY=y;lastZ=z
    revision=view.info.rainCaptures
    busy=true
    next=time+.181
    const base=bounds.w-y
    view.renderer.readRenderTargetPixelsAsync(map,i,j,span,span,block).then(data=>{
      if(!data||view.info.rainCaptures!==revision)return
      let roof=0,crown=0,water=0
      for(let k=0;k<data.length;k+=4){
        roof+=ramp((base+data[k]+data[k+1]/255-.153)*1.83)
        crown+=ramp((data[k+2]-6)/34)
        water+=clamp(data[k+3]/127.5-1)
      }
      state.roof=roof/(span*span)
      state.crown=crown/(span*span)
      state.storage=water/(span*span)
    }).catch(()=>{revision=null}).finally(()=>{busy=false})
    return state
  }
}

export function rainSound(view,context,channel,layer){
  const read=listeningPoint(view)
  const w=view.weather
  let sounds,silent=true
  function voice(buffer,offset,rate){
    const node=context.createBufferSource()
    node.buffer=buffer
    node.loop=true
    node.playbackRate.value=rate
    const out=channel(node)
    node.start(0,offset)
    return out
  }
  function build(){
    const ground=patter(context,false),roof=patter(context,true)
    return {
      left:layer(271,3230,.844,3.19),right:layer(327,3580,.913,7.93),
      near:voice(ground,.391,.971),far:voice(ground,6.18,1.12),
      drum:voice(roof,1.472,.879),drip:voice(roof,5.73,1.563)
    }
  }
  function mix(time,yaw,gust,set){
    const rain=w.rainLevel.value
    const active=w.weatherMode.value>.5
    if(rain<.001||!active||underground(view)){
      if(!silent)for(const voice of Object.values(sounds))set(voice,0,0)
      silent=true
      return
    }
    if(!sounds)sounds=build()
    silent=false
    const {roof,crown:tree}=read(time)
    const aboard=view.region?.trains?.aboard
    const cover=view.info.rainCabin||0
    const shade=aboard?1:Math.max(roof,cover)
    const wind=w.windVector.value
    const altitude=1-ramp((view.region?.flyHeight||0)/42)
    const side=-(wind.x*Math.cos(yaw)-wind.y*Math.sin(yaw))/Math.max(3.,wind.length())
    // The saloon lining damps roof impacts. An overhead platform
    // canopy and underground portals cut off the direct sound as well.
    const wet=Math.pow(rain,.662)*(aboard?.422*(1-.943*roof):1-.526*cover)
    const gusts=(.859+.271*gust)*(.814+.25*clamp(wind.length()/11))
    const wash=wet*gusts*(1-.716*shade)*(.452+.548*altitude)
    const foreground=wet*(1-.866*shade)*(1-.432*tree)*altitude
    set(sounds.left,.0228*wash,-.678+.176*side)
    set(sounds.right,.0234*wash,.664+.176*side)
    set(sounds.near,.133*foreground*(.936+.106*side),-.452+.237*side)
    set(sounds.far,.112*foreground*(1-.085*side),.639+.162*side)
    set(sounds.drum,.169*wet*shade*altitude,.167*side)
    set(sounds.drip,.097*wet*(.672*tree+.241*shade)*altitude,-.517*side)
  }
  function damp(time){
    if(w.wetness.value<.087||!w.weatherMode.value||underground(view)||view.region?.trains?.aboard)return 0
    const site=read(time)
    const cover=Math.max(site.roof,view.info.rainCabin||0)
    return clamp(w.wetness.value*(1-.896*cover)*(.744+.781*site.storage))
  }
  return {mix,damp}
}
