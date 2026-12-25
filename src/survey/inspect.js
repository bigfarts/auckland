import {siteInterval} from '../auckland/architecture-interval.js'
import {recordedWalls} from './evidence.js'
import {coordinateText} from '../auckland/coordinates.js'
import {interior,nearby} from './geometry.js'
import {layers,style} from './layers.js'
import {pavilionPages} from '../auckland/architecture-pavilion-data.js'
import {podiumAdditions} from '../auckland/architecture-podium-additions.js'

const el=id=>document.getElementById(id)
const icon=i=>'<svg aria-hidden="true"><use href="#i-'+i+'"/></svg>'
const metric=(label,n,unit)=>'<div><dt>'+label+'</dt><dd>'+n+' <span>'+unit+'</span></dd></div>'
const number=n=>n.toLocaleString('en-NZ')
const row=(name,value)=>'<div><dt>'+name+'</dt><dd>'+value+'</dd></div>'
const source={osm:'OpenStreetMap',linz:'LINZ',inferred:'Inferred plan'}
const pavilions=new Map()
for(const page of Object.values(pavilionPages))for(const site of page.sites)pavilions.set(site.r[0],site)

export function approach(x,z,building,road){
  const url=new URL('./',document.baseURI)
  url.searchParams.set('here',[x.toFixed(3),z.toFixed(3),0,0].join(','))
  url.searchParams.set('snap',building?'address':'walk')
  if(road)url.searchParams.set('road',road)
  return url.href
}

function section(title,[label,,colour],children){
  return '<section class="source"><div class="head"><h3>'+title+'</h3>'+
    '<span class="badge"><i class="dot" style="--color:'+colour+'"></i>'+label+'</span></div>'+children+'</section>'
}

function facade(f,layer){
  const e=f.evidence,finish=e.finish
  const count=(n,label)=>number(n)+' '+label+(n===1?'':'s')
  let info=''
  if(e.open){
    const canopy=recordedWalls(f)?.canopy
    if(canopy)return section('Shelter',style(layers.street,e),'<dl class="rows">'+
      row('In photos',count(e.open,'open side'))+'</dl>'+streetPhotos(f,layer)+'<p>'+canopy.note+'</p>')
  }
  if(e.walls){
    info+=row('In photos',count(e.walls,'wall')+(e.windows?' · '+count(e.windows,'window'):''))
  }
  if(finish){
    if(finish.material)info+=row('Cladding',finish.material)
    if(finish.tone!=null){
      const hex='#'+finish.tone.toString(16).padStart(6,'0')
      const name=finish.colour==='lightgrey'?'light grey':finish.colour||hex
      info+=row('Colour','<i class="swatch" style="--color:'+hex+'"></i>'+name[0].toUpperCase()+name.slice(1))
    }
    info+=row('OpenStreetMap',finish.ways.map(way=>'<a target="_blank" rel="noopener noreferrer" href="'+
      'https://www.openstreetmap.org/way/'+way+'">'+way+'</a>').join(' · '))
  }
  const notes=[]
  if(finish)notes.push('The mapped finish describes the whole building. Individual walls may vary.')
  if(e.windows){
    if(!recordedWalls(f)?.pages&&!recordedWalls(f)?.credit)notes.push('Other window positions are estimates.')
  }else if(e.walls)notes.push('The photos document the wall finish. Window positions are estimates.')
  else notes.push(finish?'No window positions are linked to photos.':
    'No photos or mapped finishes are linked to this outline. Treat façade details as estimates.')
  return section('Façade',style(layers.street,e),(info?'<dl class="rows">'+info+'</dl>':'')+
    streetPhotos(f,layer)+(notes.length?'<p>'+notes.join(' ')+'</p>':''))
}

function streetPhotos(f,layer){
  const record=recordedWalls(f)
  if(record?.credit)return '<div class="source-photos"><span>Photo source</span><span>'+
    record.credit+'</span></div><p>'+record.note+'</p>'
  if(record?.pages){
    const refs=record.pages.map(([title,url])=>'<a href="'+url+
      '" target="_blank" rel="noopener noreferrer">'+title+'</a>')
    const heading=record.single?'Street photograph':'Angled views'
    return '<div class="source-photos"><span>'+heading+'</span>'+refs.join('')+'</div>'+
      (record.note?'<p>'+record.note+'</p>':(record.single?'<p>One photograph and laser survey points locate the visible openings. The recessed doorway is partly hidden.':
        '<p>Two photographs locate the front walls and windows.')+
      (record.opposite?' The photos come from a neighbouring listing.':'')+
      ' Rear openings and paint colours are estimates.</p>')
  }
  const source=f.evidence.open?record?.canopy:record?.photo
  if(!source)return ''
  const {sequence,date,frames}=source
  const reference='KartaView '+sequence+' · '+(frames.length===1?'frame ':'frames ')+frames.join(', ')
  const when=new Date(date+'T00:00:00Z').toLocaleDateString('en-NZ',{
    day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
  const note=layer!=='street'?'':record.canopy?'<p>Blue lines join the visible corner posts.</p>':'<p>'+(f.evidence.windows?'Green':'Blue')+' lines mark photographed walls.'+
    (f.evidence.windows?' Zoom in to see the window spans in white. Floors overlap in plan.':'')+'</p>'
  return '<div class="source-photos"><span>'+when+'</span><span>'+reference+'</span></div>'+note
}

function chronology(f){
  if(f.evidence.stamp!==f.stamp)return
  const q=siteInterval(f.owner,f.id,f.stamp,f.kind)
  if(!q)return
  if(q.year)return {
    summary:'<p>OpenStreetMap lists '+q.year+' as the start year. This can refer to the building or its use.</p>',
    details:row('Dated OSM way',q.way)
  }
  const range=q.band===2?'2016–17':'2016–18'
  return {
    summary:'<p>In the '+range+' survey this site was near ground level. A roof covered the footprint by 2024. The exact construction year is unknown.</p>',
    details:row(range+' median',q.before.toFixed(2)+' m')+row('2024 median',q.after.toFixed(1)+' m')+
      row('Interior cells checked',number(q.interior)),
    note:'<p>Both medians use heights relative to the 2024 ground surface. Earthworks and survey differences can put the earlier reading below zero.</p>'
  }
}

function observations(f,coords,layer){
  const e=f.evidence
  const outline=style(layers.outline,e),laser=style(layers.laser,e)
  const date=e.year?' · '+e.year:''
  const site=pavilions.get(f.id)
  const measured=site?.stamp===e.stamp?site:undefined
  const addition=podiumAdditions.find(q=>q.r[0]===f.id&&q.stamp===e.stamp)
  const current=addition?'Estimated podium addition · 2024':
    measured?(measured.way?'OpenStreetMap':'Aerial survey · 2024–25'):source[e.source]+date
  const density=e.state==='sparse'||!e.valid
  const readings=density?'The survey has too few readings to estimate a height.':
    number(e.high)+' of '+number(e.valid)+' readings reach at least 1.6 m above ground.'
  const height=density||e.height==null?'—':e.height.toFixed(1)+' m'
  const shift=f.offset
  const station=(v,low,high)=>v?Math.round(100*Math.abs(v))+' cm '+(v<0?low:high):''
  const moved=shift&&[station(shift.dx,'west','east'),station(shift.dz,'north','south')].filter(Boolean).join(' · ')
  const sourceNote=addition?'The 2024 laser survey, adjoining tower and mapped canopy constrain this lower wing. Its frontage and openings are estimates.':
    shift?'The shape is unchanged. The overlap compares the adjusted position with the original LINZ outline.':
    e.agreement==='close'?'The model follows the linked LINZ outline.':
    e.agreement==='different'?'The model differs from the linked LINZ outline.':
    e.agreement==='invalid'?'The model has a valid footprint. The linked LINZ outline could not be measured, so no gap or overlap is shown.':
    'No comparable LINZ outline is linked.'
  const front=facade(f,layer),dates=chronology(f)
  const reference=e.landmark?'<p>The 3D viewer adds landmark geometry to the mapped plan.</p>':''
  return (layer==='street'?front:'')+section('Laser survey · 2024',laser,'<p>'+readings+'</p>'+
    (addition&&!addition.r[10].length?'<p>The terrain model follows the upper slab here. Its height above ground understates the drop to the footway.</p>':'')+
    '<dl class="rows">'+row('Median height',height)+row('Edge drops',e.pairs?e.edges+' of '+e.pairs+' pairs':'—')+'</dl>')+
    section('Footprint',outline,'<dl class="rows">'+row('Plan source',current)+row('Roof',style(layers.roof,e)[0])+
      (measured?row('Compared with',source[e.source]+date):'')+
      (moved?row('Adjusted by',moved):'')+
      (e.difference==null?'':row('Max. sampled gap',e.difference.toFixed(2)+' m'))+'</dl>'+
      (dates?.summary||'')+
      (e.agreement==='invalid'?'<p>'+sourceNote+'</p>':'')+
      (moved?'<p>Laser roof edges and aerial photos support a shift of the whole building.'+
        (layer==='outline'?' The dashed line shows its previous position.':'')+'</p>':''))+
    reference+(layer==='street'?'':front)+
    '<details><summary>Survey record'+icon('down')+'</summary>'+
      (e.agreement==='invalid'?'':'<p>'+sourceNote+'</p>')+'<dl class="rows">'+
      row('Building ID',f.id)+(dates?.details||'')+
      (addition?row('Adjoins LINZ building',addition.host):'')+
      (measured?.way?row('OSM way','<a href="https://www.openstreetmap.org/way/'+measured.way+'">'+measured.way+'</a>'):'')+
      (f.lower!=null?row('Main outline',f.lower.toFixed(1)+' m'):'')+
      (e.modified?row('LINZ edit year',e.modified):'')+
      (e.iou==null?'':row('Area overlap',e.iou.toFixed(4)+' / 1'))+
      row('Valid grid cells',e.total?number(e.valid)+' of '+number(e.total):'—')+
      '</dl>'+(dates?.note||'')+'<p class="coordinates">'+coords+'</p></details>'
}

function summary(caption,name,location,link){
  el('caption').textContent=caption
  el('place').textContent=name
  el('location').textContent=location
  el('walk').href=link
}

export function describe(f,pages,failed,address,layer){
  const [x,z]=interior(f),coords=coordinateText(x,z)
  const {numbers,road}=nearby(f,pages)
  const first=numbers.find(n=>n.name===address)||numbers[0]
  const name=f.name||first?.name||(road?'Near '+road:'Building '+f.id)
  const subtitle=first?[f.name&&first.name,first.sub,numbers.length>1&&numbers.length+' addresses'].filter(Boolean).join(' · '):coords
  const e=f.evidence
  summary('Building '+f.id,name,subtitle,approach(x,z,true,first?.road))
  if(e){
    const verdict=document.createElement('span')
    verdict.className='outcome'
    verdict.textContent=style(layers[layer],e)[0]+' · '
    el('location').prepend(verdict)
  }
  const body=el('record')
  body.innerHTML='<dl class="metrics">'+metric('Footprint',number(Math.round(f.area)),'m²')+
    metric(f.lower!=null?'Highest tier':'Model height',f.height>0?f.height.toFixed(1):'—',f.height>0?'m':'')+'</dl>'
  if(e)body.insertAdjacentHTML('beforeend',observations(f,coords,layer))
  else{
    const text=document.createElement('p')
    text.className='intro'
    text.textContent=failed?'The evidence packet could not be loaded. Use Retry to try again.':
      f.raw?'Checking the survey record…':'No evidence record matches this version of the footprint. Only model dimensions are available.'
    body.append(text)
  }
  el('close').hidden=false
}

export function instructions(point,v,loading){
  const active=point||v
  const label=point?.name||(v.close?'Choose a building':'Zoom in to see buildings')
  const note=point?.sub||coordinateText(active.x,active.z)
  summary(point?'Map location':'Auckland',label,note,approach(active.x,active.z,false,point?.road))
  el('close').hidden=!point
  const p=document.createElement('p')
  p.className='intro'
  p.textContent=loading?'Loading building outlines…':
    point?.mismatch?'The linked footprint has changed or is unavailable. Choose a current outline to inspect it.':
    point?.type==='address'?'This address point lies outside the mapped footprints. Choose a nearby building to inspect its evidence.':
    !v.close?'Zoom in on a street, or search by address to inspect a building.':
    'Select a footprint to compare the model with the aerial image and laser survey. Use the colour key to explore roof shapes, street photos and outline differences.'
  el('record').replaceChildren(p)
}
