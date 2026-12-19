import {cartography,drawMap} from './cartography.js'
import {gridConvergence} from './coordinates.js'
import {toRegion} from './archive.js'
import {visitorMap} from './visitor-map.js'

const byId=id=>document.getElementById(id)
const directions=['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW']
export function minimap(region,open){
  const canvas=byId('minimap'),panel=byId('miniFrame'),arrow=byId('bearing'),heading=byId('heading')
  const button=byId('openMini'),layer=byId('mapTransit')
  const showMap=enabled=>{
    panel.hidden=!enabled
    byId('find').hidden=enabled
  }
  showMap(false)
  let chart,previous=null,show=true,station=null,dirty=true
  // Project against the canvas position, including its sub-pixel pan threshold.
  const visitors=visitorMap(region,canvas,true,()=>show&&previous)
  let lastBoats=0
  let baseX=Infinity,baseZ=Infinity,convergence=0
  button.onclick=()=>open(true)
  const refresh=()=>{
    if(!show||!chart||!station||!canvas.clientWidth||byId('hud').classList.contains('clear-view'))return
    const {x,z,current}=station
    const groundScale=Math.min(.845,Math.max(.54,canvas.clientWidth/311))
    const level=region.airborne?Math.min(4,Math.max(0,Math.floor(Math.log2(Math.max(1,region.flyHeight/18))))):0
    const scale=groundScale/(1<<level)
    const sim=region.marina?.ferries,now=performance.now()
    if(layer.checked&&sim?.active?.length&&now-lastBoats>375){
      if(sim.active.some(t=>!t.berthed&&Math.abs(t.x-x)*scale<canvas.clientWidth*.57&&Math.abs(t.z-z)*scale<canvas.clientHeight*.57))dirty=true
      lastBoats=now
    }
    if(!dirty&&previous&&previous.scale===scale&&previous.current===current&&Math.hypot(previous.x-x,previous.z-z)*scale<.37)return
    previous={x,z,current,scale,w:canvas.clientWidth,h:canvas.clientHeight}
    const displayed=drawMap(canvas,chart,{x,z,scale,mini:true,transit:layer.checked,world:region.world,marina:region.marina,current})
    canvas.dataset.roads=displayed.join('|')
    if(region.visitors?.length)visitors.update()
    dirty=false
  }
  layer.addEventListener('change',()=>{dirty=true;refresh()})
  if(region){
    region.marina?.ferries?.ready.then(()=>{dirty=true;refresh()}).catch(()=>{})
    region.archive.index('guide').then(guide=>{
      chart=cartography(guide)
      showMap(show)
      refresh()
    }).catch(e=>console.warn('Local map unavailable',e))
    new ResizeObserver(()=>{dirty=true;refresh()}).observe(canvas)
  }else heading.hidden=true
  return {
    update(vx,vz,a,current){
      if(!region)return
      const [x,z,angle]=toRegion(vx,vz,a)
      if(Math.hypot(x-baseX,z-baseZ)>150){
        baseX=x;baseZ=z
        convergence=gridConvergence(x,z)
        byId('north').style.transform='rotate('+(-convergence)+'rad)'
      }
      const degrees=Math.round((convergence-angle)*180/Math.PI)
      const bearing=(degrees%360+360)%360
      if(!station||bearing!==station.bearing){
        const compass=directions[Math.round(bearing/22.5)%16]
        heading.textContent=compass+' '+String(bearing).padStart(3,'0')+'°'
        arrow.style.transform='rotate('+(-angle)+'rad)'
      }
      if(!station||station.current!==current){
        button.setAttribute('aria-label','Open street map near '+current)
        button.title='Map and search (G) · '+current
      }
      station={x,z,bearing,current}
      refresh()
    },
    toggle(){
      if(!chart)return
      show=!show
      showMap(show)
      dirty=true
      refresh()
    }
  }
}
