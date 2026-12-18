// Rates are in metres per second. Holding Shift always gives at least
// the cross-town speed. A tap on R switches between walking and the
// last fast setting without accidentally changing speed on key repeat.
const rates=[1.79,4.84,10,25,50,100]
const express=3
const byId=id=>document.getElementById(id)
const label=k=>k===0?'Walk':k===1?'Run':Math.round(rates[k]*3.6)+' km/h'
export function travelControls(canvas,keys,notify,available){
  const speed=byId('speed'),boost=byId('boost')
  const status=byId('pace'),text=byId('paceLabel')
  const air=byId('fly'),climb=byId('up'),descend=byId('down')
  let selected=0,last=express,current=-1,flight=false
  let vertical=0
  let accumulated=0,lastWheel=-1000
  const shifting=()=>keys.has('ShiftLeft')||keys.has('ShiftRight')
  const rate=()=>shifting()?Math.min(rates.length-1,Math.max(express,selected+1)):selected
  function show(){
    const i=rate()
    if(i===current)return
    current=i
    speed.value=String(selected)
    const unit=label(i)
    status.hidden=i===0&&!flight
    text.textContent=(flight?'Flight · ':'')+unit
    boost.title=selected===0?'Move at '+label(last)+' (R)':'Return to walking (R)'
    boost.ariaLabel=boost.title
    boost.setAttribute('aria-pressed',String(!!selected))
    air.checked=flight
    byId('start').querySelector('span').textContent=flight?'Click to fly':'Click to walk'
    status.classList.toggle('flying',flight)
  }
  function set(k){
    selected=Math.max(0,Math.min(rates.length-1,k))
    if(selected)last=selected
    current=-1
    show()
  }
  function toggle(){set(selected?0:last)}
  function wheel(e){
    if(!available()||e.altKey||e.ctrlKey||e.metaKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return
    e.preventDefault()
    const dt=e.timeStamp-lastWheel
    if(dt>170||Math.sign(e.deltaY)!==Math.sign(accumulated))accumulated=0
    if(dt<75)return
    accumulated+=e.deltaY*(e.deltaMode?36:1)
    if(Math.abs(accumulated)<29)return
    lastWheel=e.timeStamp
    set(selected-Math.sign(accumulated))
    accumulated=0
  }
  canvas.addEventListener('wheel',wheel,{passive:false})
  boost.onclick=()=>{
    toggle()
    canvas.focus({preventScroll:true})
  }
  speed.onchange=()=>set(Number(speed.value))
  byId('walkSpeed').onclick=()=>{if(flight)air.click();set(0)}
  for(const [button,direction] of [[climb,1],[descend,-1]]){
    button.onpointerdown=e=>{
      e.preventDefault()
      button.setPointerCapture(e.pointerId)
      vertical=direction
    }
    button.onlostpointercapture=()=>{vertical=0}
  }
  show()
  return {
    get mode(){return selected},
    get flying(){return flight},
    get speed(){show();return rates[rate()]},
    get lift(){return vertical||Number(keys.has('KeyE'))-Number(keys.has('KeyQ'))},
    reset(){vertical=0;show()},
    flight(on){
      if(flight===on)return
      flight=on
      vertical=0
      set(on?Math.max(selected,last,express):0)
    },
    key(k){
      if(k==='KeyR')toggle()
      else if(k==='Digit0'||k==='Numpad0')byId('walkSpeed').click()
      else if(k==='Equal'||k==='NumpadAdd')set(selected+1)
      else if(k==='Minus'||k==='NumpadSubtract')set(selected-1)
      else if(k==='KeyV'&&!air.disabled)air.click()
      else return false
      if(k!=='KeyV'&&!selected&&!flight)notify('Walking pace')
      return true
    }
  }
}
