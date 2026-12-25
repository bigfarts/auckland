import * as T from '../../vendor/three/three.module.js'
import {roadType,exitNumber,bearingType,destinationLines,inscriptionWidth} from './highway-type.js'
import {regionalSun} from './daylight.js'
import {trafficFace} from './streetscape-graphics.js'
import {campusFace,campusMural} from './streetscape-campus-map.js'
import {stationFace,lightStationSigns} from './station-signs.js'
import {payFace} from './streetscape-meter-face.js'
import {maungaPanel} from './maungawhau-panel.js'
import {shopFace} from './architecture-signs.js'
import {noticeFace} from './architecture-notice-face.js'
import {illuminateLabels,signLight} from './architecture-light.js'
const hex=c=>'#'+c.toString(16).padStart(6,'0')
const round=(ctx,x,y,w,h,r,fill,stroke,line)=>{
  ctx.beginPath()
  ctx.roundRect(x,y,w,h,r)
  ctx.fillStyle=fill
  ctx.fill()
  if(!stroke)return
  ctx.strokeStyle=stroke
  ctx.lineWidth=line
  ctx.stroke()
}
function legend(ctx,colour,s,x,y,size,w,weight=600){
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  ctx.font=weight+' '+size+'px Arial, sans-serif'
  ctx.fillStyle=colour
  ctx.fillText(s,x,y+.034*size,w)
}
function shield(ctx,x,y,number,r){
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(r,r)
  ctx.fillStyle='#be212d'
  ctx.strokeStyle='#fffdf3'
  ctx.lineWidth=.074
  ctx.beginPath()
  ctx.moveTo(-.934,-.852)
  ctx.lineTo(.934,-.852)
  ctx.lineTo(.923,.013)
  ctx.bezierCurveTo(.897,.66,.435,.772,0,.999)
  ctx.bezierCurveTo(-.435,.772,-.897,.66,-.923,.013)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  roadType(ctx,'#fffdf6',number,0,-.104,1.063,1.548,number.length===3?'C':'D')
  ctx.restore()
}
function arrow(ctx,x,y,s,a,col){
  ctx.save()
  ctx.fillStyle=col
  ctx.translate(x,y)
  ctx.rotate(a)
  ctx.scale(s,s)
  ctx.beginPath()
  for(const [u,v] of [[-.112,-.48],[.112,-.48],[.112,.027],[.457,.027],[0,.534],[-.457,.027],[-.112,.027]])
    ctx.lineTo(u,v)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}
function airport(ctx,x,y,r,col){
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(r,r)
  ctx.fillStyle=col
  ctx.beginPath()
  for(const [u,v] of [[0,-.501],[.071,-.413],[.08,-.146],[.452,.031],[.457,.146],[.075,.003],[.056,.312],
       [.15,.382],[.15,.458],[0,.409],[-.15,.458],[-.15,.382],[-.056,.312],[-.075,.003],[-.457,.146],
       [-.452,.031],[-.08,-.146],[-.071,-.413]])ctx.lineTo(u,v)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function motorway(ctx,panel,w,h,col,bg){
  const r=h*.047
  round(ctx,0,0,w,h,r,bg)
  round(ctx,.019*h,.019*h,w-.038*h,h*.962,r*.82,bg,col,h*.015)
  const route=panel.number
  const header=!!route
  const one=panel.slots===1
  const exit=panel.exit&&one
  let start=.056
  if(header){
    const title=panel.bearing
    const cap=.123*h
    const nameWidth=title?Math.min(w*.86-.344*h,cap*(inscriptionWidth(title[0],'E')+
      .153+inscriptionWidth(title.slice(1),'E')*.8)):0
    const u=.5*(w-nameWidth-(title?.32*h:0))
    shield(ctx,u,.183*h,route,.137*h)
    if(title)bearingType(ctx,col,title,u+.32*h+.5*nameWidth,.183*h,cap,nameWidth)
    start=.326
  }
  const end=exit?.738:.759
  const airportMark=panel.airport&&panel.text.some(n=>/airport/i.test(n))
  const usable=w*.884-(airportMark?.199*h:0)
  const {lines,cap}=destinationLines(panel.text,usable,.132*h,(end-start)*h)
  const step=Math.min(cap*1.782,(end-start)*h/lines.length)
  for(const [i,name] of lines.entries()){
    const y=(end+start)*h*.5+(i-(lines.length-1)*.5)*step-cap*.063
    const flight=airportMark&&/airport/i.test(name)
    if(flight){
      const width=cap*inscriptionWidth(name)
      airport(ctx,w*.5-width*.5-.025*h,y,.157*h,col)
    }
    roadType(ctx,col,name,w*.5+(flight?.0995*h:0),y,cap,usable)
  }
  if(exit){
    round(ctx,w*.012,h*.761,w*.976,h*.221,h*.019,'#f9c626')
    const center=w*.5
    const offset=Math.min(.233*w,.29*h)
    roadType(ctx,'#1a1c1b','EXIT',center-offset,.871*h,h*.082,w*.294,'E')
    roadType(ctx,'#1a1c1b','ONLY',center+offset,.871*h,h*.082,w*.294,'D')
    arrow(ctx,center,h*.871,h*.183,0,'#141817')
  }else{
    const count=Math.min(panel.slots,Math.max(1,Math.round(w/h*1.014)))
    for(let i=0;i<count;i++)arrow(ctx,w*(i+.5)/count,h*.873,h*.164,0,col)
  }
}

function fork(ctx,s,w,h,ink,base){
  const r=.048*h
  round(ctx,0,0,w,h,r,base)
  round(ctx,h*.021,h*.021,w-h*.042,h*.958,r*.76,base,ink,.016*h)
  if(s==='nose'){
    roadType(ctx,ink,'EXIT',w*.5,h*.165,h*.15,w*.799,'D')
    roadType(ctx,ink,'4C',w*.5,h*.456,h*.22,w*.738,'E')
    arrow(ctx,w*.456,h*.813,h*.243,2.244,ink)
    return
  }
  const port=s==='port',nelson=s==='4B',north=s==='4A'
  if(!nelson){
    shield(ctx,w*.372,h*.188,port?'16':'1',.143*h)
    bearingType(ctx,ink,port?'EAST':north?'NORTH':'SOUTH',w*.631,h*.191,.171*h,.327*w)
  }
  if(port){
    round(ctx,w*.299,h*.391,h*.218,h*.218,.014*h,'#1348a6')
    ctx.fillStyle=ink
    ctx.fillRect(w*.299+.083*h,h*.407,.052*h,.186*h)
    ctx.fillRect(w*.299+.016*h,h*.474,.186*h,.052*h)
    roadType(ctx,ink,'Port',w*.551,h*.494,.184*h,.43*w)
    arrow(ctx,w*.5,h*.818,h*.239,0,ink)
    return
  }
  const name=nelson?'Nelson St':north?'Whangārei':'Hamilton'
  roadType(ctx,ink,name,w*(nelson?.432:.575),h*(nelson?.356:.512),h*.184,w*.694)
  arrow(ctx,w*(nelson?.878:.126),h*(nelson?.357:.436),h*.281,nelson?-2.36:2.36,ink)
  round(ctx,w*.012,h*.721,w*.976,h*.262,h*.017,'#f8b82a')
  roadType(ctx,'#262117',nelson?'EXIT  ONLY':'ONLY',w*.5,h*.853,h*.115,w*.768,'E')
}

// Approach to the AUT–Albert Park crossing. Only the fixed legends are
// painted. The roadside parking inventory isn't part of the traffic feed.
function wellesley(ctx,s,w,h){
  const white='#f6f7ed',black='#191e22',blue='#155491'
  if(s==='limit'){
    round(ctx,0,0,w,h,h*.07,'#ffbd39',black,h*.027)
    legend(ctx,black,'4.6m',w*.5,h*.337,h*.347,w*.856)
    arrow(ctx,w*.5,h*.743,h*.327,0,black)
    return
  }
  if(s==='fork'){
    round(ctx,0,0,w,h,h*.061,blue,white,h*.026)
    for(const [sign,a,b] of [[-1,'MAYORAL','DRIVE'],[1,'KITCHENER','STREET']]){
      const x=w*(.5+sign*.34)
      roadType(ctx,white,a,x,.219*h,.084*h,.285*w,'D')
      roadType(ctx,white,b,x,.356*h,.084*h,.285*w,'D')
      ctx.beginPath()
      ctx.moveTo(w*(.5+sign*.049),.939*h)
      ctx.quadraticCurveTo(w*(.5+sign*.048),h*.714,w*(.5+sign*.194),h*.588)
      ctx.lineWidth=.053*h
      ctx.strokeStyle=white
      ctx.stroke()
      arrow(ctx,w*(.5+sign*.207),h*.576,h*.234,sign*1.11+Math.PI,white)
    }
    ctx.beginPath()
    ctx.arc(w*.5,.192*h,h*.123,0,Math.PI*2)
    ctx.fillStyle='#bf3529'
    ctx.fill()
    ctx.fillStyle=white
    ctx.fillRect(w*.5-.092*h,.164*h,.184*h,.055*h)
    round(ctx,w*.41,.346*h,w*.18,h*.184,h*.012,white)
    for(const [i,l] of ['EXCEPT','BUSES'].entries())legend(ctx,black,l,w*.5,(.397+.084*i)*h,.069*h,.168*w)
    return
  }
  round(ctx,.012*w,.016*h,w*.976,h*.968,h*.059,white,black,h*.028)
  round(ctx,.065*w,h*.097,h*.283,h*.277,h*.02,blue)
  legend(ctx,white,'P',.065*w+h*.141,h*.233,h*.221,h*.236,660)
  roadType(ctx,black,'SPACES',w*.772,h*.265,h*.114,w*.345,'D')
  ctx.fillStyle='#272926'
  ctx.fillRect(w*.62,h*.41,w*.312,h*(s==='civic'?.47:.37))
  ctx.fillStyle='#93958f'
  ctx.fillRect(w*.024,h*.408,w*.90,h*.005)
  if(s==='civic'){
    for(const [i,l] of ['Civic','Downtown'].entries())roadType(ctx,black,l,w*(i?.28:.181),h*(.532+i*.226),h*.12,w*.488,'D')
  }else{
    roadType(ctx,black,'Victoria St',w*.27,h*.526,h*.117,w*.422,'D')
    arrow(ctx,w*.55,h*.525,h*.124,-Math.PI*.5,black)
  }
}

// Individually lit lettering mounted above an open counter. Mask the
// small warm lamps to the capitals, leaving the sky visible between them.
function marquee(ctx,s,w,h,colour,bg){
  ctx.font='900 '+h*1.08+'px Arial, sans-serif'
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  ctx.lineJoin='round'
  ctx.lineWidth=h*.065
  ctx.strokeStyle='#7d271c'
  ctx.strokeText(s,w*.5,h*.565,w*.98)
  ctx.lineWidth=h*.028
  ctx.strokeStyle=ctx.fillStyle=hex(bg)
  ctx.strokeText(s,w*.5,h*.537,w*.98)
  ctx.fillText(s,w*.5,h*.537,w*.98)
  ctx.globalCompositeOperation='source-atop'
  ctx.fillStyle=hex(colour)
  ctx.beginPath()
  for(let y=.19*h;y<.914*h;y+=.135*h)for(let x=.074*h;x<w;x+=.135*h){
    ctx.moveTo(x+.033*h,y)
    ctx.arc(x,y,.033*h,0,Math.PI*2)
  }
  ctx.fill()
}

function draw(ctx,s,w,h,colour,bg,mode){
  if(mode==='notice')return noticeFace(ctx,s,w,h)
  if(mode==='marquee')return marquee(ctx,s,w,h,colour,bg)
  if(mode==='maunga')return maungaPanel(ctx,s,w,h)
  if(mode==='meter')return payFace(ctx,s,w,h)
  if(mode==='mural')return campusMural(ctx,s,w,h)
  if(mode==='campus')return campusFace(ctx,s,w,h)
  if(mode==='wellesley')return wellesley(ctx,s,w,h)
  if(mode==='station')return stationFace(ctx,s,w,h)
  if(mode==='traffic')return trafficFace(ctx,s,w,h)
  if(mode==='shopfront')return shopFace(ctx,s,w,h,colour,bg)
  const col=hex(colour),base=hex(bg)
  if(mode==='arched'){
    const rise=h*.714,r=w*w*.111/rise+rise/2,arc=Math.asin(w*.471/r)
    const step=2*arc/s.length
    for(let i=0;i<s.length;i++){
      const a=-arc+step*(i+.5)
      ctx.save()
      ctx.translate(w/2,h*.135+r)
      ctx.rotate(a)
      legend(ctx,col,s[i],0,-r,h*.182,step*r*.956)
      ctx.restore()
    }
    return
  }
  if(mode==='incised'){
    // Thin spaced capitals. Offset the lower lip by less than a pixel.
    ctx.letterSpacing=(h*.062)+'px'
    legend(ctx,base,s,w*.5+.48,h*.5+.78,h*.866,w*.956,400)
    return legend(ctx,col,s,w*.5,h*.5,h*.866,w*.956,400)
  }
  if(mode==='vinyl')return legend(ctx,col,s,w*.5,h*.5,h*.762,w*.946)
  // Share the face style but retain the horizontal slab projection
  // only for stonework that actually lies flat.
  if(mode==='slab'||mode==='serif'){
    ctx.font='600 '+h*.873+'px Georgia, serif'
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.fillStyle=base
    ctx.fillText(s,w*.5+1,h*.546+1,w*.953)
    ctx.fillStyle=col
    return ctx.fillText(s,w*.5,h*.546,w*.953)
  }
  if(mode==='vertical'){
    ctx.fillStyle=col
    ctx.font='bold '+h*.938+'px Georgia, serif'
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    return ctx.fillText(s,w*.5,h*.534,w*.981)
  }
  if(mode==='railway'){
    if(s==='crossbuck'){
      ctx.save()
      ctx.translate(w*.5,h*.5)
      for(const k of [-1,1]){
        ctx.save()
        ctx.rotate(k*.439)
        const H=h*.277
        ctx.fillStyle=base
        ctx.fillRect(-.477*w,-H*.5,.954*w,H)
        if(k<0){
          legend(ctx,col,'RAIL',-.32*w,0,H*.74,w*.247,670)
          legend(ctx,col,'WAY',.312*w,0,H*.74,w*.249,670)
        }else legend(ctx,col,'CROSSING',0,0,H*.76,w*.856,670)
        ctx.restore()
      }
      ctx.restore()
    }else if(s==='stop'){
      round(ctx,.015*w,.015*h,.97*w,.97*h,.043*h,base,col,.034*h)
      for(const [i,t] of ['STOP','ON RED','SIGNAL'].entries())
        legend(ctx,col,t,w*.5,h*(.231+i*.267),h*.23,w*.858,760)
    }else{
      round(ctx,0,0,w,h,.024*h,base)
      legend(ctx,col,String(s),w*.5,h*.278,h*.536,w*.492,750)
      legend(ctx,col,'TRACKS',w*.5,h*.786,h*.347,w*.906,720)
    }
    return
  }
  if(mode==='fork')return fork(ctx,s,w,h,col,base)
  if(mode==='clinic'){
    ctx.fillStyle=base
    ctx.fillRect(0,0,w,h)
    legend(ctx,col,'TOTAL',w*.455,h*.114,h*.096,w*.49,550)
    legend(ctx,col,'THERAPY',w*.529,h*.215,h*.096,w*.661,550)
    round(ctx,.781*w,0,.219*w,.101*h,.016*h,'#337372')
    legend(ctx,base,'510',w*.889,h*.046,h*.068,w*.189,700)
    const grad=ctx.createLinearGradient(0,h*.308,0,h*.977)
    grad.addColorStop(0,'#28668a')
    grad.addColorStop(.74,'#518aa2')
    grad.addColorStop(1,base)
    ctx.fillStyle=grad
    ctx.fillRect(0,h*.308,w,h*.677)
    legend(ctx,'#fffef2','Deep Muscle Therapy',w*.5,h*.395,h*.068,w*.917,690)
    legend(ctx,'#fffef2','Body Work',w*.5,h*.48,h*.068,w*.894,690)
    legend(ctx,'#fffef2','Sports Massage',w*.5,h*.638,h*.056,w*.876,520)
    legend(ctx,'#fffef2','Lymphatic Drainage Massage',w*.5,h*.722,h*.056,w*.895,520)
    return
  }
  if(mode==='exit'){
    motorway(ctx,s,w,h,col,base)
    return
  }
  if(mode==='plate'||mode==='street'){
    const m=mode==='plate'
    round(ctx,0,0,w,h,h*.096,base)
    round(ctx,.049*h,.049*h,w-.098*h,h*.902,h*.07,base,col,h*(m?.053:.031))
    if(m)exitNumber(ctx,col,s,w*.5,h*.5,h*.532,w-.385*h)
    else legend(ctx,col,s,w*.5,h*.505,h*.562,w-.277*h)
  }else{
    ctx.fillStyle=base
    ctx.fillRect(0,0,w,h)
    legend(ctx,col,s,w*.5,h*.5,h*.762,w*.946)
  }
}

// All the painted faces in one city block use a single texture. The
// signposts, backs, frames and railings use the ordinary material batches.
// Letterbox numbers can fill the frame when the walker
// reaches a gate. Limit their total footprint per 60 m block so dense
// rows of doors do not multiply the cost of the larger traffic signs.
const smallPlate=label=>label[9]==='traffic'&&label[0]?.type==='house'
function plateDensity(labels,level,quality){
  if(level||!quality)return 0
  let area=0
  for(const row of labels)if(smallPlate(row))area+=(row[5]+.018)*(row[6]+.018)
  if(!area)return 0
  const ultra=quality===2
  return Math.min(ultra?960:632,Math.sqrt((ultra?128000:57000)/area))
}

export function lettering(group,mat,labels,level,quality=0,plate=plateDensity(labels,level,quality)){
  if(!labels.length)return
  const pad=5
  const board=[],copies=new Map()
  let area=0,largest=0
  for(const label of labels){
    const w=label[5],h=label[6]
    const traffic=label[9]==='traffic'||label[9]==='station'
    const meter=label[9]==='meter'
    const density=label[9]==='notice'?314:label[9]==='slab'||label[9]==='serif'||label[9]==='arched'?430:meter?618:label[9]==='maunga'?[396,142,71][level]:traffic?[284,132,61][level]:
      label[9]==='exit'||label[9]==='plate'||label[9]==='fork'?[114,82,41][level]:[198,134,75][level]
    const boosted=plate>density&&smallPlate(label)
    const ppm=Math.min(boosted?plate:density,(label[9]==='mural'?634:1450)/w)
    const dx=Math.ceil(ppm*w),dy=Math.ceil(ppm*h)
    const key=meter?'meter_'+dx+'_'+dy+'_'+label[0]:traffic?dx+'_'+dy+'_'+JSON.stringify(label[0]):null
    if(key&&copies.has(key)){copies.get(key).copies.push(label);continue}
    const row={label,copies:[label],dx,dy}
    if(key)copies.set(key,row)
    board.push(row)
    area+=(dx+pad*2)*(dy+pad*2)
    largest=Math.max(largest,dx+pad*2)
  }
  // Shelf pack mixed-size faces. A broad gantry or shop sign should not
  // make every small parking disc occupy a full-width row of the atlas.
  const limit=Math.min(2048,Math.max(largest,Math.ceil(Math.sqrt(area))))
  let width=0,height=0,x0=0,rowHeight=0
  for(const row of board.sort((a,b)=>b.dy-a.dy)){
    const w=row.dx+pad*2,h=row.dy+pad*2
    if(x0+w>limit){height+=rowHeight;x0=0;rowHeight=0}
    row.x=x0+pad;row.y=height+pad
    rowHeight=Math.max(rowHeight,h)
    x0+=w
    width=Math.max(width,x0)
  }
  height+=rowHeight
  if(height>3072&&labels.length>1){
    const n=Math.ceil(labels.length*.5)
    lettering(group,mat,labels.slice(0,n),level,quality,plate)
    lettering(group,mat,labels.slice(n),level,quality,plate)
    return
  }
  const source=document.createElement('canvas')
  source.width=width;source.height=height
  const ctx=source.getContext('2d')
  const v=[],n=[],uv=[],indices=[],lights=[]
  for(const {label,copies,x:ox,y:oy,dx,dy} of board){
    const [s,,,,,,,col,bg,kind]=label
    const flux=kind==='meter'&&s==='lcd'?102:kind==='backlit'||kind==='marquee'?255:kind==='station'?Array.isArray(s)&&s[3]?255:254:signLight(s,kind)
    ctx.save()
    ctx.translate(ox,oy)
    draw(ctx,s,dx,dy,col,bg,kind)
    ctx.restore()
    for(const [,x,y,z,a,w,h,,,,rise=0] of copies){
      const base=v.length/3
      const c=Math.cos(a),f=Math.sin(a)
      for(const [u,t] of [[0,0],[1,0],[1,1],[0,1]]){
        // Keep long vertical names on a horizontal atlas row. Rotate
        // the face in its own plane so its baseline reads bottom to top.
        const vertical=kind==='vertical'
        const d=vertical?(.5-t)*h:(u-.5)*w
        if(kind==='slab'){
          const q=(.5-t)*h
          v.push(x+c*d+f*q,y,z-f*d+c*q)
          n.push(0,1,0)
        }else{
          // An inclined fascia stays in the same wall plane. Preserve
          // upright glyphs while its baseline follows the measured rise.
          v.push(x+c*d,y+(vertical?(u-.5)*w:(t-.5)*h+rise*d),z-f*d)
          n.push(f,0,c)
        }
        uv.push((ox+dx*u)/width,1-(oy+dy*(1-t))/height)
        lights.push(flux)
      }
      indices.push(base,base+1,base+2,base,base+2,base+3)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(v,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  const texture=new T.CanvasTexture(source)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=8
  const face=new T.MeshStandardMaterial({map:texture,emissiveMap:texture,
    emissive:new T.Color(.076,.083,.093),alphaTest:.27,roughness:.693})
  face.userData.dynamic=true
  illuminateLabels(face,g,lights)
  lightStationSigns(face,lights)
  const mesh=new T.Mesh(g,regionalSun(face,mat.overview))
  mesh.name='Auckland lettering'
  mesh.receiveShadow=true
  group.add(mesh)
}
