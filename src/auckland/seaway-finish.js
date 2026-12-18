import * as T from '../../vendor/three/three.module.js'
import {probeOrigin} from '../reflections.js'
import {reflectedStreet} from '../materials.js'
import {seaway} from './ferry-seaway.js'

// Rolled plate, salt streaking around the boot top and broad reflected
// light on the enamel. Use the vessel coordinates throughout a crossing.
export function linkPaint(view){
  const mat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,
    shininess:69,specular:0x3c393a})
  mat.customProgramCacheKey=()=> 'Island ferry enamel'
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,view.weather,{reflectedStreet,probeOrigin})
    s.uniforms.seaDatum={value:seaway.y}
  }
  return mat
}

const ink=[
  ['SEALINK'],['SEAWAY II'],['AUCKLAND'],['TOP DECK','#043852'],
  ['PASSENGER LOUNGE','#133D56'],['VEHICLE DECK','#123b53'],
  ['CAFÉ   •   BAR','#941a26'],['KEEP CLEAR','#f6cf57']
]
export function linkSigns(){
  const sheet=document.createElement('canvas')
  const w=sheet.width=1024,h=128
  sheet.height=h*ink.length
  const ctx=sheet.getContext('2d')
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  for(const [i,[label,bg]] of ink.entries()){
    const y=i*h
    if(bg){
      ctx.fillStyle=bg;ctx.fillRect(0,y+4,w,h-8)
      ctx.strokeStyle=i===7?'#3d3632':'#e5ebe8'
      ctx.lineWidth=2.8;ctx.strokeRect(8,y+11,w-16,h-22)
    }
    ctx.font=(i===0?'italic 1000 132px ':i===1?'600 119px ':'700 89px ')+'Arial, sans-serif'
    ctx.fillStyle=i===7?'#252829':'#fffefa'
    ctx.save()
    ctx.translate(w*.5,y+h*.55)
    ctx.scale((i>=3?861:976)/ctx.measureText(label).width,1)
    ctx.fillText(label,0,0)
    ctx.restore()
  }
  const map=new T.CanvasTexture(sheet)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  const material=new T.MeshLambertMaterial({map,side:T.FrontSide,alphaTest:.394})
  material.userData.casts=false
  return material
}
export function sign(b,row,x,d,u,v,y,h){
  const a=1-(row+.981)/ink.length,z=1-(row+.019)/ink.length
  b.face('linkSigns',0xffffff,[x,y,-d],[u,y,-v],[u,y+h,-v],[x,y+h,-d],
    [.003,a,.997,a,.997,z,.003,z])
}
