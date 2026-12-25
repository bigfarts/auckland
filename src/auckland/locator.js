import {viewpoints,asPlace} from './viewpoints.js'
import {outlook,onewa,northcotePanorama} from './panorama.js'
import {bridgePoint,crest,onHarbour,sinA,cosA} from './crossing.js'
import {Archive,cellOf,keyOf} from './archive.js'
import {Region,clamp} from './world.js'
import {coordinateQuery,coordinateText} from './coordinates.js'
import {cartography,drawMap,nearestStreet} from './cartography.js'
import {forEachStreet} from './streetscape-road-register.js'
import {portName} from './ferry-ride.js'
import {memorialPlaces} from './memorial-places.js'
import {campusPlaces} from './campus-places.js'
import {ferryNetwork} from './ferry-map.js'
import {lineColours} from './station-signs.js'
import {railPlaces,transitHit} from './transit-map.js'
import {visitorMap,visitorTarget} from './visitor-map.js'
const el=id=>document.getElementById(id)
const glyph=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>'
const point=glyph('M19.45 10c0 5.4-7.45 11.2-7.45 11.2S4.55 15.4 4.55 10a7.45 7.45 0 1 1 14.9 0ZM14.4 10a2.4 2.4 0 1 0-4.8 0 2.4 2.4 0 1 0 4.8 0')
const campusIcon=glyph('m1.5 9 10.5-5 10.5 5L12 14Zm4 2.5V17q6.5 5 13 0v-5.5M22 9v8')
const railIcon=glyph('M6 18h12a2 2 0 0 0 2-2V6a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v10a2 2 0 0 0 2 2ZM4 11h16M4 5h16m-8 0v6m-4 3.6v.2m8-.2v.2M8 18l-3 4m11-4 3 4')
const ferryIcon=glyph('M5 10V5h14v5M9 5V2h6v3M5 19 2 12l10-4 10 4-3 7m-7-11v9M2 21l5-2 5 2 5-2 5 2')
function lineChip(line){
  const [background,color]=lineColours[line]||['#075d78','#fff']
  const chip=document.createElement('span')
  chip.className='lineChip'
  chip.style.backgroundColor=background
  chip.style.color=color
  chip.textContent=line==='HUIA'?'Te Huia':line
  return chip
}
const arrow=glyph('M4 12h15m-5-5 5 5-5 5')
const plain=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/['’]/g,'').replace(/[^a-z0-9]+/g,' ').trim()
const normalize=s=>plain(s).replace(/\b(rd|st|ave|ln|dr|pde|cres|ts|pl|tce|hwy|ct)\b/g,m=>({
  rd:'road',st:'street',ave:'avenue',ln:'lane',dr:'drive',pde:'parade',cres:'crescent',ts:'terrace',pl:'place',tce:'terrace',hwy:'highway',ct:'court'
})[m])
const [bridgeX,bridgeZ]=bridgePoint(crest-166,-4.721)
const bridgePose=[-Math.atan2(sinA,cosA),.065]
const crossing={name:'Auckland Harbour Bridge',sub:'Waitematā Harbour',x:bridgeX,z:bridgeZ,pose:bridgePose}
const landings=[
  crossing,outlook,campusPlaces[0],onewa,northcotePanorama,
  {name:'Alma Street at Queen Street',sub:'Northcote Point',x:-105.4,z:-3563.13,pose:[-1.693,.104]},
  {name:'Te Ōnewa Pā · Stokes Point',sub:'Lookout · Northcote Point',x:-113.95,z:-3269.35,pose:[2.631,.096]},
  {name:'Queens Wharf',sub:'Auckland Central',x:1607,z:-1616,pose:[-.537,.106]},
  {name:'Princes Wharf',sub:'Auckland Central',x:1359.36,z:-1650.039,pose:[-.34,.031]},
  {name:'Te Wānanga',sub:'Quay Street · Auckland Central',x:1458,z:-1529,pose:[-2.057,.091]},
  asPlace(viewpoints[6]),
  {name:'Silo Park Courts',sub:'Wynyard Quarter',x:584.35,z:-1881.52,pose:[-1.8432,.054]},
  railPlaces[0],
  asPlace(viewpoints[8]),
  {name:'Domestic Terminal',sub:'Auckland Airport',x:3389.66857,z:16636.02909,pose:[-3.15683,.102]},
  {name:'Airport panorama',sub:'Auckland Airport · Māngere',x:2521.32866,z:16107.40053,pose:[-2.73138,-.34088,197,52]},
  {name:'Onslow Avenue',sub:'Papatoetoe',x:9522.2177,z:15521.4806,pose:[.2245,-.0037]},
  {name:'Eden Park',sub:'Mount Eden',x:-498.294,z:2022.83,pose:[2.88,.128]},
  {name:'Auckland Museum',sub:'Auckland Domain · Parnell',x:2479.6,z:367.8,pose:[3.14,.146],
    aliases:'Tāmaki Paenga Hira Auckland War Memorial Museum'},
  {name:'Saint Matthew-in-the-City',sub:'Hobson Street · Auckland Central',x:1037,z:-691,
    standing:[1080.9917,-713.1296],pose:[1.8442,.4025],aliases:'St Matthew’s Anglican Church Wellesley Street West'},
  ...memorialPlaces,
  {name:'Karangahape Road',sub:'Auckland Central',x:844,z:147,pose:[-1.707,.018]},
  {name:'Te Ara I Whiti',sub:'The Lightpath · Nelson Street',x:531.4,z:85.6,pose:[-2.851,.04]},
  {name:'Spaghetti Junction',sub:'Central Motorway Junction',x:804.48,z:414.06,pose:[1.4786,.01]},
  {name:'Nelson Street exit',sub:'SH1 · Exit 427',x:651.3,z:360.94,pose:[.7902,.115]},
  {name:'Sky Tower',sub:'Auckland Central',x:1155,z:-915,pose:[2.101,.833]},
  ...railPlaces.slice(1),...campusPlaces.slice(1)
]
const favourites=[
  ...viewpoints.slice(0,3).map(asPlace),
  ...landings,
  {name:'Queen Street',sub:'Auckland Central',x:1390.37,z:-793.92,pose:[.13,.179]},
  {name:'Victoria Road',sub:'Devonport',x:4247,z:-3190,street:true},
  {name:'Tāmaki Drive',sub:'Mission Bay',x:7239,z:-795,street:true},
  {name:'Lake Road',sub:'Takapuna',x:2337,z:-7079,street:true},
  {name:'Onehunga',sub:'Central Auckland',x:3024,z:7411},
  {name:'Māngere',sub:'South Auckland',x:4184,z:12741},
  {name:'New Lynn',sub:'West Auckland',x:-5997,z:5650},
  {name:'Howick',sub:'East Auckland',x:15843,z:4637}
]

export function regionalURL(x,z,a,h,place,flight=[]){
  const url=new URL(location.href)
  for(const id of ['here','snap','locality','road','pose','at','deck'])url.searchParams.delete(id)
  url.searchParams.set('here',[x,z,a,h,...flight].map(v=>Number(v).toFixed(4)).join(','))
  if(place)url.searchParams.set('locality',place)
  return url
}
function database(names,sim){
  const all=[]
  const add=(name,sub,x,z,rank,extra={})=>{
    let key=plain(name)
    const type=extra.station?' train rail railway station':extra.pier?' ferry pier wharf':''
    const aliases=extra.aliases?' '+plain(extra.aliases):''
    all.push({name,sub,x,z,rank,key,full:key+' '+plain(sub)+type+aliases,...extra})
  }
  for(const [name,k,x,z,count] of names.areas)add(name,'Auckland',x,z,count>0?230:105,{area:true,count})
  forEachStreet(names,([name,sub,x,z,count],id)=>add(name,sub||'Auckland',x,z,count>0?141:109,{street:true,id,count}))
  const piers=ferryNetwork(sim).places
  const known=new Map([...landings,...piers].map(p=>[plain(p.name),p]))
  known.set('clock tower',campusPlaces[0])
  for(const p of memorialPlaces)for(const s of p.synonyms)known.set(plain(s),p)
  for(const [name,k,x,z] of names.landmarks){
    const exact=known.get(plain(name))
    if(exact&&Math.hypot(exact.x-x,exact.z-z)<(exact.memorial?95:350))continue
    add(name,'Landmark',x,z,103,{marker:true})
  }
  for(const p of landings)add(p.name,p.sub,p.x,p.z,p===campusPlaces[0]?528:475,{marker:true,...p})
  for(const p of piers){
    add(p.name,p.sub,p.x,p.z,450,p)
  }
  return all
}
export function findPlaces(all,search,origin){
  const input=normalize(search).replace(/\bharbor\b/g,'harbour').replace(/\bmt\b/g,'mount')
  if(!input)return favourites
  const rail=/^(?:(?:train|rail|railway) )?stations?$|^(?:trains?|rail|railway)$/.test(input)
  const sea=/^(ferry|ferries|piers?|ferry terminals?)$/.test(input)
  if(rail||sea){
    const list=all.filter(p=>rail?p.station:p.pier)
    if(list.length){
      const distance=p=>Math.hypot(p.x-origin[0],p.z-origin[1])
      return list.sort((a,b)=>origin?distance(a)-distance(b):a.name.localeCompare(b.name))
    }
  }
  const tokens=input.split(' ')
  const ranked=[]
  for(const r of all){
    if(!tokens.every(t=>r.full.includes(t)))continue
    let score=r.rank
    if(r.building&&input===r.building)score+=1100
    if(r.key===input||r.synonyms?.some(s=>plain(s)===input))score+=1500
    else if(r.key.startsWith(input)||r.full.startsWith(input))score+=820
    else if(r.key.startsWith(tokens[0]))score+=230
    else if(r.key.indexOf(tokens[0])<0)score-=120
    if(r.count)score+=Math.min(90,Math.sqrt(r.count))
    ranked.push({r,score:score-r.name.length*.63})
  }
  return ranked.sort((a,b)=>b.score-a.score).slice(0,30).map(p=>p.r)
}

const visitorText=p=>p.name+' · '+(['Walking','Flying','Riding'][p.mode]||'Visitor')

function makeMap(canvas,here,selected,changed,archive,heading,region){
  const marina=region?.marina
  // Distant map pans have their own small cache and cannot evict or start
  // generating geometry under the walker. Reuse visible survey sheets.
  const local=new Archive()
  local.known=archive.known
  const world=new Region()
  const transitHits=[]
  const layer=el('mapTransit')
  let fetching=0
  const details=(w,h)=>{
    clearTimeout(fetching)
    local.retain(x,z,1560)
    world.tiles.clear()
    if(scale<=.396)return
    const missing=[]
    const [l,t]=cellOf(x-w*.5/scale-94,z-h*.5/scale-94)
    const [r,b]=cellOf(x+w*.5/scale+94,z+h*.5/scale+94)
    for(let i=l;i<=r;i++)for(let j=t;j<=b;j++){
      const k=keyOf(i,j)
      if(!local.known.has(k))continue
      const s=archive.tiles.get(k)||local.tiles.get(k)
      if(s)world.tiles.set(k,s)
      else missing.push([i,j])
    }
    if(missing.length)fetching=setTimeout(()=>{
      if(!canvas.clientWidth)return
      Promise.all(missing.map(([i,j])=>local.load(i,j))).then(schedule).catch(e=>console.warn('Map building outlines',e))
    },138)
  }
  let x=here()[0],z=here()[1],scale=.2,chart,areas
  let frame=0,w=0,h=0
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(draw)}
  let pointer
  function hover(){
    if(!pointer)return
    const hit=visitors?.hit(...pointer)||transitHit(transitHits,...pointer)
    canvas.style.cursor=hit?'pointer':''
    canvas.title=hit?.visitor?visitorText(hit):hit?.name||''
  }
  const visitors=visitorMap(region,canvas,false,users=>{
    if(!el('atlas').open||!chart||!w||!h)return
    const pick=selected()
    if(pick?.visitor){
      const p=visitorTarget(users?.find(p=>p.id===pick.visitor))
      if(!p||p.x!==pick.x||p.z!==pick.z||p.name!==pick.name||p.mode!==pick.mode)changed(p,false)
    }
    return {x,z,w,h,scale,here:here(),yaw:heading(),pick:selected(),hits:transitHits}
  },hover)
  const pointers=new Map()
  const aim=(u,v)=>[x+(u-w*.5)/scale,z+(v-h*.5)/scale]
  function zoom(k,u=w*.5,v=h*.5){
    const [tx,tz]=aim(u,v)
    scale=clamp(scale*k,.0021,9)
    x=tx-(u-w*.5)/scale
    z=tz-(v-h*.5)/scale
    schedule()
  }
  const fit=(tx,tz,level)=>{x=tx;z=tz;scale=level;schedule()}
  const grab=e=>{
    const r=canvas.getBoundingClientRect()
    return [e.clientX-r.left,e.clientY-r.top]
  }
  const spread=()=>{const [a,b]=pointers.values();return Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1])}
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId)
    pointer=null
    const p=grab(e)
    // Hold the tapped identity while a moving visitor crosses the pointer.
    pointers.set(e.pointerId,{p,moved:0,visitor:visitors?.hit(...p)?.visitor})
    if(pointers.size>1)for(const a of pointers.values())a.moved=100
  }
  canvas.onpointermove=e=>{
    const a=pointers.get(e.pointerId)
    if(!a){
      pointer=grab(e)
      hover()
      return
    }
    const dist=pointers.size===2?spread():null
    const p=grab(e),dx=p[0]-a.p[0],dz=p[1]-a.p[1]
    a.moved+=Math.hypot(dx,dz)
    x-=dx/(scale*pointers.size);z-=dz/(scale*pointers.size)
    a.p=p
    if(dist>1)zoom(spread()/dist)
    schedule()
  }
  canvas.onpointerup=e=>{
    const a=pointers.get(e.pointerId)
    if(a?.moved<5&&a.visitor){
      const p=region.visitors?.find(p=>p.id===a.visitor)
      if(p)changed(visitorTarget(p))
    }else if(a?.moved<5){
      const [x,z]=aim(...a.p)
      const hit=transitHit(transitHits,...a.p)
      const street=nearestStreet(chart,x,z,clamp(12/scale,7,38))
      changed(hit||{name:street?.name||'Map location',sub:'Auckland',x,z,street:!!street})
      schedule()
    }
    pointers.delete(e.pointerId)
  }
  canvas.onpointercancel=e=>pointers.delete(e.pointerId)
  canvas.onpointerleave=()=>{pointer=null;canvas.style.cursor='';canvas.title=''}
  canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-clamp(e.deltaY*.003,-.55,.55)),...grab(e))}
  el('closer').onclick=()=>zoom(1.86)
  el('farther').onclick=()=>zoom(1/1.86)
  el('locate').onclick=()=>{const p=here();fit(p[0],p[1],.888)}
  el('extent').onclick=()=>fit(2120,620,.027)
  function draw(){
    frame=0
    w=canvas.clientWidth;h=canvas.clientHeight
    if(!w||!h)return
    const choice=selected(),pick=choice?.visitor?null:choice
    const current=pick?.street?pick.streetName||pick.name:pick?.name==='Auckland Harbour Bridge'?pick.name:pick?'':el('street').textContent
    details(w,h)
    transitHits.length=0
    const names=drawMap(canvas,chart,{x,z,scale,world,areas,marina,transitHits,transit:layer.checked,current,here:here(),pick,yaw:heading()})
    canvas.dataset.roads=names.join('|')
    if(region?.visitors?.length)visitors.update()
  }
  new ResizeObserver(schedule).observe(canvas)
  return {draw,schedule,fit,clearVisitors:visitors?.clear,set(guide,names){
    chart=cartography(guide)
    areas=names.areas
    schedule()
  }}
}

export function locator(view,here,onWalk,heading){
  const dialog=el('atlas'),input=el('address'),list=el('results'),status=el('atlasStatus')
  const archive=view.region?.archive||new Archive()
  const world=new Region(archive.tiles)
  let map=null,index=null,loading=false,revision=0,selected=null
  const layer=el('mapTransit')
  const preference='auckland.transit'
  try{layer.checked=localStorage.getItem(preference)!=='off'}catch{}
  layer.onchange=()=>{
    try{localStorage.setItem(preference,layer.checked?'on':'off')}catch{}
    map?.schedule()
  }
  const key=el('lineKey')
  for(const line of [...Object.keys(lineColours),'Ferry'])key.append(lineChip(line))
  const fitPrompt=()=>{
    input.placeholder=input.clientWidth<188?'Address, place or GPS':input.clientWidth<231?'Street, suburb or GPS':'Street, suburb, address or coordinates'
  }
  new ResizeObserver(fitPrompt).observe(input)
  const setSelected=(r,redraw=true)=>{
    selected=r
    el('walkHere').hidden=!r
    el('mapChoice').textContent=r?.visitor?visitorText(r):r?.name||''
    el('mapAction').textContent=r?.visitor?'Walk nearby':r?.station?'Go to platform':r?.pose?.length===4?'Fly here':'Walk here'
    el('coordinates').firstElementChild.textContent=r?coordinateText(r.x,r.z):coordinateText(...here())
    if(redraw)map?.schedule()
  }
  async function visit(r){
    if(!r||loading)return
    const token=++revision
    loading=true
    status.textContent=r.pose?.length===4?'Preparing the view…':'Finding a place to stand…'
    setSelected(r)
    try{
      if(r.visitor){
        const p=view.region?.visitors?.find(p=>p.id===r.visitor)
        if(!p)return
        if(p.target&&p.mode!==2){
          await onWalk({pose:[p.x,p.z,p.yaw,0],companion:{...p.target}})
          if(dialog.open)dialog.close()
          return
        }
      }
      const {x,z}=r
      await archive.index('guide')
      await archive.around(x,z,498)
      const over=onHarbour(x,z)
      const pierDeck=view.region?.marina.floor?.(x,z)
      const exact=pierDeck!=null||r.coordinate&&world.terrain(x,z)>.04&&!world.blocked(x,z,.38)
      let pose=r.pose?[...(r.standing||[x,z]),...r.pose]:over?[x,z,...bridgePose]:exact?[x,z,heading(),.015]:world.spawn(x,z,!!r.number,r.street?r.streetName||r.name:'')
      if(pose.length===4&&!over&&pierDeck==null&&world.terrain(pose[0],pose[1])<-.04){
        status.textContent='Choose a point on land.'
        return
      }
      if(token!==revision||!dialog.open)return
      const sub=r.pier?world.name(x,z)||portName(r.pier):r.area?r.name:!r.coordinate&&r.sub&&r.sub!=='Landmark'&&r.sub!=='Auckland'?r.sub:
        nearby(archive,x,z)||world.name(x,z)
      const arrival=r.pose||over||exact?null:{x,z,number:!!r.number,street:r.street?r.streetName||r.name:''}
      await onWalk({pose,sub,archive,arrival})
      if(dialog.open)dialog.close()
    }catch(e){
      console.warn('Auckland map',e)
      status.textContent='This part of the map could not be opened. Please try again.'
    }finally{
      loading=false
      if(!view.region)archive.retain(...here(),1200)
    }
  }
  function nearby(a,x,z){
    let n='',d=Infinity
    const s=a.tile(x,z)
    if(!s)return n
    for(const [u,v,num,name,sub] of s.d){
      const f=(x-u-s.x)**2+(z-v-s.z)**2
      if(sub&&f<d){n=sub;d=f}
    }
    return n
  }
  function show(items){
    list.replaceChildren()
    el('resultTitle').textContent=input.value.trim()?'Search results':'Places to start'
    const origin=here()
    const destinations=items.length&&items.every(r=>r.station||r.pier)?items:items.slice(0,30)
    for(const r of destinations){
      const btn=document.createElement('button')
      btn.type='button'
      btn.innerHTML=(r.campus?campusIcon:r.station?railIcon:r.pier?ferryIcon:point)+'<span><b></b><small></small></span>'+arrow
      btn.querySelector('b').textContent=r.name
      const caption=btn.querySelector('small')
      if(r.station){
        caption.className='stationDetail'
        for(const line of r.lines)caption.append(lineChip(line))
        const distance=Math.hypot(r.x-origin[0],r.z-origin[1])
        const span=distance<32?'Here':distance<995?Math.round(distance/10)*10+' m':(distance/1000).toFixed(1)+' km'
        caption.append((r.sub&&r.name!==r.sub+' Station'?r.sub+' · ':'')+span)
      }else caption.textContent=r.area?'Locality':r.sub
      btn.onmouseenter=()=>setSelected(r)
      btn.onfocus=()=>{setSelected(r);map?.fit(r.x,r.z,r.zoom||(r.pier?1.4:r.station?.841:r.number?1.16:r.street?.513:.215))}
      btn.onclick=()=>visit(r)
      list.appendChild(btn)
    }
    list.scrollTop=0
    status.textContent=items.length?'':'No matches. Try a street or a nearby suburb.'
    setSelected(items[0]&&input.value.trim()?items[0]:null)
    if(selected&&map)map.fit(selected.x,selected.z,selected.zoom||(selected.pier?1.4:selected.station?.841:selected.number?1.16:selected.street?.513:.172))
  }
  async function search(){
    if(!index)return
    const request=++revision
    const query=input.value.trim()
    const pair=coordinateQuery(query)
    if(pair){
      if(pair.outside||!archive.known.has(keyOf(...cellOf(pair.x,pair.z)))){
        show([])
        status.textContent='These coordinates are outside the Auckland survey.'
        return
      }
      const {x,z}=pair
      const area=nearestStreet(cartography(await archive.index('guide')),x,z,38)
      if(revision!==request)return
      show([{x,z,name:area?.name||'Map location',sub:coordinateText(x,z),coordinate:true}])
      map?.fit(x,z,1.21)
      return
    }
    const match=!/\b(?:uoa|campus|university|oggb|keic)\b/i.test(query)&&/^(?:\d+[a-z]?\s*\/\s*)?(\d+[a-z]?)\s+(.+)$/i.exec(query)
    let items=findPlaces(index,match?match[2]:query,here())
    if(match){
      const sub=items.filter(p=>p.street&&p.count).slice(0,13)
      const pages=await Promise.all(sub.map(o=>archive.index('numbers/'+o.id%128)))
      if(request!==revision)return
      items=[]
      for(let j=0;j<pages.length;j++){
        const r=sub[j],list=pages[j][r.id]
        for(let i=0;i<list.length;i+=3){
          if(String(list[i]).toLowerCase()!==match[1].toLowerCase())continue
          items.push({...r,name:list[i]+' '+r.name,streetName:r.name,x:r.x+list[i+1],z:r.z+list[i+2],number:true})
          break
        }
      }
    }
    show(items)
  }
  input.oninput=search
  input.onkeydown=e=>{
    if(e.key==='Enter'){e.preventDefault();list.firstElementChild?.click()}
    if(e.key==='ArrowDown'){e.preventDefault();list.firstElementChild?.focus()}
  }
  list.onkeydown=e=>{
    if(e.key==='ArrowUp'||e.key==='ArrowDown'){
      e.preventDefault()
      const focus=e.target[e.key==='ArrowUp'?'previousElementSibling':'nextElementSibling']
      ;(focus||input).focus()
    }
  }
  let copyTimer
  el('coordinates').onclick=async()=>{
    const value=el('coordinates').firstElementChild.textContent
    try{
      await navigator.clipboard.writeText(value)
      status.textContent='Coordinates copied'
      clearTimeout(copyTimer)
      copyTimer=setTimeout(()=>{if(status.textContent==='Coordinates copied')status.textContent=''},1500)
    }catch{
      // Some local-file viewers disable direct clipboard access.
      const selection=window.getSelection()
      selection.selectAllChildren(el('coordinates').firstElementChild)
      status.textContent='Coordinates selected for copying'
    }
  }
  el('walkHere').onclick=()=>visit(selected)
  dialog.addEventListener('close',()=>{revision++;status.textContent='';map?.clearVisitors?.()})
  dialog.addEventListener('click',e=>{
    const box=dialog.getBoundingClientRect()
    if(e.target===dialog&&(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom))dialog.close()
  })
  return async function open(closeUp=false){
    if(dialog.open){dialog.close();return}
    input.value=''
    setSelected(null)
    dialog.showModal()
    fitPrompt()
    if(!matchMedia('(pointer:coarse)').matches)input.focus()
    else el('atlasTitle').focus({preventScroll:true})
    if(!map)map=makeMap(el('aucklandMap'),here,()=>selected,setSelected,archive,heading,view.region)
    map.fit(...here(),closeUp?.907:.347)
    if(index){show(favourites);return}
    status.textContent='Loading the Auckland map…'
    try{
      const names=await archive.index('names')
      const sim=view.region?.marina?.ferries
      index=database(names,sim)
      if(sim&&!sim.tracks?.length)sim.ready.then(()=>{
        if(!sim.tracks?.length)return
        index=database(names,sim)
        if(dialog.open&&!loading&&input.value.trim())search()
        map?.schedule()
      }).catch(()=>{})
      await search()
      const guide=await archive.index('guide')
      map.set(guide,names)
    }catch(e){console.warn(e);status.textContent='Map data unavailable. Please try again.'}
  }
}
