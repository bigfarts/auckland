import {lineColours} from './station-signs.js'

// One contextual action shared by platforms, piers and vehicles.
const label=line=>line==='HUIA'?'Te Huia':line
export function ridePrompt(touch,activate){
  const button=document.createElement('button')
  button.id='ride'
  button.type='button'
  button.className='pill'
  const line=document.createElement('span')
  line.style.cssText='padding:4px 8px;border-radius:18px;white-space:nowrap;font-weight:700;font-size:12px'
  const text=document.createElement('span')
  text.style.cssText='font-variant-numeric:tabular-nums;overflow-wrap:anywhere;text-wrap:balance'
  button.append(line,text)
  if(!touch){
    const key=document.createElement('kbd')
    key.style.cssText='display:inline-block;position:static;flex:none;line-height:18px;width:21px;text-align:center;font-size:11px;'+
      'color:#e4f2df;border:1px solid #ffffff50;border-radius:5px;background:#ffffff13'
    key.textContent='B'
    button.append(key)
    button.setAttribute('aria-keyshortcuts','B')
  }
  button.hidden=true
  button.onclick=activate
  document.getElementById('navigation').append(button)
  let prev=null
  return action=>{
    if(prev?.title===action?.title&&prev?.line===action?.line&&prev?.description===action?.description)return
    prev=action
    button.hidden=!action
    if(!action)return
    const [bg,fg]=action.colours||lineColours[action.line]||['#375171','#fff']
    line.style.backgroundColor=bg
    line.style.color=fg
    line.textContent=label(action.line)
    text.textContent=action.title
    button.title=action.description||action.title
    button.setAttribute('aria-label',line.textContent+' · '+button.title)
  }
}
