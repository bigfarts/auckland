import * as T from '../../vendor/three/three.module.js'
import {toVilla,home} from './archive.js'
import {displayedStations} from './station-lynn.js'
import {entranceScreens} from './station-entry-displays.js'
import {layout} from './station-layout.js'
import {boardSize} from './station-furniture.js'
import {lineColours} from './station-signs.js'
import {diagrams,stops} from './station-diagrams.js'

// One texture per boarding face, shared by all the back-to-back screens
// on that platform. Upload a texture only when the displayed text changes.
const width=864,height=290,gateHeight=486
const white='#f3f7fa',navy='#102344'
const digits=x=>String(x).padStart(2,'0')
const clock=t=>digits(Math.floor(t/3600)%24)+':'+digits(Math.floor(t/60)%60)
const due=r=>r.departure<50?'Due':r.departure>42*60?r.scheduled:Math.ceil(r.departure/60)+' min'

function paint(c,title,platform,rows,now,active){
  const text=(s,x,y,size,w,col=white,align='left')=>{
    c.fillStyle=col;c.font='600 '+size+'px Arial, sans-serif'
    c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y,w)
  }
  const fill=(col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
  if(platform===null){
    fill(navy,0,0,width,gateHeight)
    fill('#1f4884',0,0,width,86)
    text('Train departures',20,45,39,461)
    text('Plat',614,44,31,78,white,'center')
    text(clock(now),844,45,45,155,white,'right')
    if(!rows.length){
      text(title,29,171,53,813)
      text(active?'No further departures':'Train services',29,259,40,809)
    }
    for(let i=0;i<rows.length;i++){
      const r=rows[i],y=92+i*130,[bg,fg]=lineColours[r.line]||['#375171',white]
      fill(i%2?'#1b3760':'#152b51',0,y,width,124)
      fill(bg,15,y+25,127,74)
      text(r.line,78,y+63,41,116,fg,'center')
      text(r.destination,163,y+65,42,399)
      text(r.platform,614,y+65,56,74,'#ffd631','center')
      text(due(r),844,y+65,44,178,white,'right')
    }
    return
  }
  fill(navy,0,0,width,height)
  fill('#1f4884',0,0,width,52)
  text('Departures',19,27,33,278)
  text('Platform '+platform,529,27,31,198)
  text(clock(now),846,27,38,126,white,'right')
  if(!rows.length){
    text(title,30,123,52,817)
    const line=diagrams[title+' '+platform]
    if(!active&&line){
      const [name,route]=line,[bg,fg]=lineColours[name]
      fill(bg,31,181,147,66)
      text(name,104,215,43,136,fg,'center')
      text(stops[route.at(-1)],205,215,41,592)
    }else text(active?'No further departures':'Train services',30,212,41,805)
  }else for(let i=0;i<rows.length;i++){
    const r=rows[i],y=58+76*i,[bg,fg]=lineColours[r.line]||['#375171',white]
    fill(i%2?'#1b3760':'#152b51',0,y,width,72)
    fill(bg,5,y+1,143,69)
    text(r.line,77,y+38,45,137,fg,'center')
    text(r.destination,166,y+39,45,462)
    text(due(r),842,y+39,41,187,white,'right')
  }
}

function batch(view,s,platform,boards){
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=platform===null?gateHeight:height
  const c=canvas.getContext('2d'),map=new T.CanvasTexture(canvas)
  map.anisotropy=8;map.colorSpace=T.SRGBColorSpace
  const material=new T.MeshBasicMaterial({map})
  material.customProgramCacheKey=()=> 'Arrival time display'
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,view.weather)
    shader.fragmentShader='uniform vec3 sceneGrade;\n'+shader.fragmentShader
      .replace('#include <opaque_fragment>',`
        outgoingLight*=vec3(1.431,1.476,1.609)/max(sceneGrade,vec3(.012));
        #include <opaque_fragment>
        gl_FragColor.a=.625;
      `)
  }
  const v=[],uv=[],indices=[]
  const [x,z]=toVilla(s.x,s.z)
  const {width:w,height:h,depth,offset}=boardSize
  for(const p of boards)for(const d of platform===null?[0]:[-1,1]){
    const first=v.length/3
    for(const [a,t] of [[0,0],[1,0],[1,1],[0,1]]){
      if(!d)v.push(p.u+p.c*(a-.5)*p.w,p.y+(t-.5)*p.h,p.v-p.r*(a-.5)*p.w)
      else v.push(p.u+d*(depth+.004),p.y+p.height-offset+(t-.5)*h,p.v-d*(a-.5)*w)
      uv.push(a,t)
    }
    indices.push(first,first+1,first+2,first,first+2,first+3)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(v,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(indices)
  const mesh=new T.Mesh(geometry,material)
  mesh.position.set(x,-home.alt,z)
  mesh.rotation.y=s.yaw-home.angle
  mesh.name='Departures · '+s.title+' '+(platform??'entrance')
  view.scene.add(mesh)
  return {mesh,c,map,platform,s,dispose(){
    mesh.removeFromParent()
    material.dispose();map.dispose();geometry.dispose()
  }}
}

export class StationDisplays{
  constructor(stream){
    this.stream=stream
    this.active=new Map()
    this.x=this.z=Infinity
  }
  update(x,z,seconds){
    const {stream,active}=this
    const source=stream.trains
    const now=Number.isFinite(seconds)?seconds:(stream.view.weather?.localHours?.value??13)*3600
    const tick=Math.floor(now/5)
    if(Math.abs(x-this.x)+Math.abs(z-this.z)>8){
      this.x=x;this.z=z
      const keep=new Set()
      for(const s of displayedStations(x,z)){
        let list=s.boards||layout(s).boards
        if(!s.order&&(s.name==='Drury'||s.name==='Paerata'))list=list.concat(entranceScreens(s))
        for(const p of list){
          if((p.x-x)**2+(p.z-z)**2>147**2)continue
          const key=s.name+'/'+s.order+'/'+p.platform
          if(!active.has(key))active.set(key,batch(stream.view,s,p.platform,
            list.filter(q=>q.platform===p.platform)))
          keep.add(key)
        }
      }
      for(const [key,v] of active)if(!keep.has(key)){
        active.delete(key);v.dispose()
      }
      this.tick=null
    }
    if(!active.size||this.tick===tick&&this.source===source)return
    this.tick=tick;this.source=source
    for(const q of active.values()){
      const {s,platform}=q
      const rows=source?.departures?.(s.name,platform,3)||[]
      const key=clock(now)+' '+(!!source)+' '+rows.map(r=>[r.line,r.destination,r.platform,due(r)].join('/')).join(' ')
      if(q.key===key)continue
      q.key=key
      paint(q.c,s.title,platform,rows,now,!!source)
      q.map.needsUpdate=true
    }
  }
}
