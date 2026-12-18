import {formatTime} from './celestial.js'
import {climatePresets as presets} from './climate.js'

const $=id=>document.getElementById(id)
const shape={
  clear:'M12 1v2m0 18v2M1 12h2m18 0h2M4.22 4.22l1.42 1.42m12.72 12.72 1.42 1.42m-15.56 0 1.42-1.42m12.72-12.72 1.42-1.42M17.4 12a5.4 5.4 0 1 1-10.8 0 5.4 5.4 0 1 1 10.8 0Z',
  broken:'M8.1 1v1.7M1 8.3h1.6M3.1 3.1l1.3 1.2M13.3 3l-1.1 1.3M4 13l-1 1M5.4 11A4 4 0 1 1 12 7M8.6 20.5a3.7 3.7 0 1 1 .1-7.4 5.58 5.58 0 0 1 11.02.57 3.5 3.5 0 0 1-.68 6.83Z',
  overcast:'M5.6 18.7a4.12 4.12 0 1 1 1-8.1 6.18 6.18 0 0 1 12.16.4 3.9 3.9 0 0 1-.36 7.72Z',
  rain:'M5.3 15a3.8 3.8 0 0 1 1-7.55 5.99 5.99 0 0 1 11.75.15A3.77 3.77 0 1 1 19 15M9.3 14.5l-1.7 4m6.1-4-2.9 7.1m6-4.3-1.6 3.5',
  squall:'M5.3 15a3.8 3.8 0 0 1 1-7.55 5.99 5.99 0 0 1 11.75.15A3.77 3.77 0 1 1 19 15M12.3 11.3 8 17h5l-1.5 5.2 4.9-7.1h-4Z',
  mist:'M3 8h5c3 0 4-4 7-4h6M2 12h10c3.5 0 4-3 7-3h3M3 16h6m3 0h9M4 20h11m3 0h2'
}
const svg=name=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+shape[name]+'"/></svg>'
const direction=az=>['N','NE','E','SE','S','SW','W','NW'][Math.round(az/45)&7]
const fields=[
  ['coverage','cloud',100,n=>n+'%'],['fall','rain',100,n=>n+'%'],['flow','wind',3.6,n=>n+' km/h'],
  ['windFrom','bearing',1,n=>direction(n)+' '+n+'°']
]
export function climatePanel(view,onOpen,save){
  const clock=view.climate
  const panel=$('climatePanel'),bar=$('sunTime'),date=$('sunDate')
  const season=$('season')
  const badge=$('clockBadge'),button=$('climateButton')
  const speed=Array.from(panel.querySelectorAll('[data-clock]'))
  const choices=Object.keys(shape).map(name=>{
    const b=document.createElement('button')
    b.type='button';b.dataset.weather=name
    b.innerHTML=svg(name)+'<span>'+presets[name].title+'</span>'
    b.onclick=()=>set({weather:name})
    $('conditions').appendChild(b)
    return b
  })
  let last='',recent=-1,wasActive=false,timer
  const set=input=>{
    clock.set(input)
    sync(true)
    // Publish one history entry after a scrub, rather than one per
    // intermediate minute. The clock itself remains continuous.
    clearTimeout(timer)
    timer=setTimeout(save,330)
  }
  function sync(force=false){
    const s=clock.local
    if(!force&&!panel.open&&recent===s.minutes&&wasActive===clock.active)return
    const readout=formatTime(s.minutes)
    if(recent!==s.minutes||force||wasActive!==clock.active){
      wasActive=clock.active
      badge.textContent=readout
      badge.hidden=!clock.active
      button.classList.toggle('clockActive',clock.active)
      recent=s.minutes
    }
    if(!panel.open)return
    const key=[s.date,s.minutes,s.zone,clock.syncClock,clock.liveStatus,clock.solar.sunrise,clock.solar.sunset,clock.rate,clock.name].join(',')
    if(key===last&&!force)return
    last=key
    $('localTime').value=readout
    $('clockZone').textContent=s.zone
    if(document.activeElement!==date)date.value=s.date
    const month=Number(s.date.slice(5,7))
    const label=['Summer','Autumn','Winter','Spring'][Math.floor(month%12/3)]
    if(season.options[0].textContent!==label)season.options[0].textContent=label
    season.value=''
    bar.value=s.minutes
    bar.setAttribute('aria-valuetext',readout+' '+s.zone)
    const rise=clock.solar.sunrise,fall=clock.solar.sunset
    bar.style.setProperty('--rise',rise/14.4+'%')
    bar.style.setProperty('--set',fall/14.4+'%')
    for(const [id,time] of [['sunrise',rise],['sunset',fall]]){
      const caption=formatTime(time)
      $(id).lastElementChild.textContent=caption
      $(id).setAttribute('aria-label',id+' at '+caption)
    }
    for(const b of speed)b.setAttribute('aria-pressed',+b.dataset.clock===clock.rate)
    const t=clock.target
    for(const b of choices){
      const p=presets[b.dataset.weather]
      b.setAttribute('aria-pressed',b.dataset.weather===clock.name&&['rain','wet','cloud','wind','direction','base','visibility'].every(k=>p[k]===t[k]))
    }
    for(const [id,k,unit,show] of fields){
      const el=$(id),n=Math.round((k==='bearing'?t.direction:t[k])*unit)
      el.value=n
      el.nextElementSibling.value=show(n)
      el.setAttribute('aria-valuetext',show(n))
    }
    const report=clock.report,status=clock.liveStatus
    $('windReadout').textContent=(report?Math.round(report.temperature)+'°C   ·   ':'')+
      direction(t.direction)+' '+Math.round(t.wind*3.6)+' km/h  ·  '+Math.round(t.cloud*100)+'% cloud'
    $('liveConditions').setAttribute('aria-pressed',status!=='off')
    $('liveConditions').lastElementChild.textContent=status==='updating'?'Updating…':status==='online'?'Live weather':'Live Auckland'
    $('aucklandNow').textContent=clock.syncClock?'Current time':'Use current time'
    $('climateReport').hidden=status==='off'
    $('reportText').textContent=status==='updating'?'Checking conditions…':status==='unavailable'?
      (report?'Offline · Last report kept':'Offline · Keeping the selected sky'):
      report?'Auckland model · '+new Date(report.issued).toLocaleTimeString('en-NZ',{timeZone:'Pacific/Auckland',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})+' · '+report.rate.toFixed(1)+' mm/h':''
  }
  const toggle=()=>{
    if(panel.open){panel.close();return}
    if(!onOpen())return
    panel.showModal()
    panel.scrollTop=0
    sync(true)
  }
  panel.addEventListener('click',e=>{
    const r=panel.getBoundingClientRect()
    if(e.target===panel&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))panel.close()
  })
  panel.onclose=()=>{
    clearTimeout(timer)
    save()
    $('walk').focus({preventScroll:true})
  }
  $('weatherDetails').ontoggle=()=>{
    if(panel.open&&$('weatherDetails').open)$('lightSettings').scrollIntoView({block:'nearest'})
  }
  for(const b of speed)b.onclick=()=>set({rate:+b.dataset.clock})
  for(const [id,key,unit] of fields){
    const input=$(id)
    input.oninput=()=>set({[key]:+input.value/unit})
  }
  bar.oninput=()=>set({hours:+bar.value/60})
  season.onchange=()=>{
    // Seasons are shortcuts into the single Auckland calendar. Keep the
    // selected local hour and year, including the change to NZST.
    if(season.value)set({date:clock.local.date.slice(0,5)+season.value})
  }
  date.onchange=()=>{if(date.value&&date.checkValidity())set({date:date.value})}
  date.onblur=()=>date.value=clock.date
  $('sunrise').onclick=()=>set({hours:clock.solar.sunrise/60})
  $('sunset').onclick=()=>set({hours:clock.solar.sunset/60})
  $('midnight').onclick=()=>set({hours:22.5})
  $('midday').onclick=()=>set({hours:12})
  $('aucklandNow').onclick=()=>set({now:true})
  $('liveConditions').onclick=async()=>{
    if(clock.liveStatus==='online'||clock.liveStatus==='updating'){
      clock.disconnect()
    }else{
      const task=clock.live()
      sync(true)
      await task
    }
    save()
    sync(true)
  }
  $('calibrated').onclick=()=>set({weather:'original'})
  $('climateClose').onclick=()=>panel.close()
  button.onclick=toggle
  sync(true)
  return {toggle,sync,get open(){return panel.open}}
}
