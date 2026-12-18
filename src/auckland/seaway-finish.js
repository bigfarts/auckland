import * as T from '../../vendor/three/three.module.js'
import {lampExposure} from './architecture-light.js'
import {glint} from './architecture-panes.js'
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
    const varying='varying vec3 seaLocal;\n'
    s.vertexShader=varying+'uniform float seaDatum;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      seaLocal=vec3(position.x,position.y-seaDatum,-position.z);
    `)
    s.fragmentShader=varying+'uniform samplerCube reflectedStreet;\n'+lampExposure+glint+`
      float saltGrain(vec2 uv){
        vec3 t=fract(uv.xyx*vec3(.1111,.1237,.1773));
        t+=dot(t,t.yxz+28.163);
        return fract((t.x+t.y)*t.z);
      }
      float seaBand(vec2 p,float phase){
        float u=p.y+.23*sin(1.42*p.x+phase);
        float radius=length(vec2(p.x*.691,u*.951));
        float box=1.-smoothstep(1.79,1.87+fwidth(radius),radius);
        float width=.224;
        float lines=abs(fract(u/width+.5)-.5);
        float alpha=1.-smoothstep(.243,.341+fwidth(u/width),lines);
        return box*mix(alpha,.54,smoothstep(.052,.21,fwidth(u)));
      }
    `+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float u=seaLocal.x,y=seaLocal.y,d=seaLocal.z;
      vec2 st=vec2(d+u*.321,y);
      float pixel=max(.0003,length(fwidth(st)));
      float upClose=1.-smoothstep(.042,.169,pixel);
      float grain=saltGrain(floor(st*137.394));
      float weld=abs(fract(st.x/3.612+.5)-.5)*3.612;
      float roll=.5+.5*sin(st.x*4.413+.551*sin(st.y*3.371));
      float join=(1.-smoothstep(.003,.012+pixel,weld))*upClose;
      float lot=saltGrain(floor(st/vec2(3.612,1.429)));
      float curtain=pow(.5+.5*sin(d*16.364+.361*sin(d*4.764)),7.);
      float salt=(1.-smoothstep(-1.34,-.145,y))*(.141+.243*grain+.214*curtain);
      float paint=.994+.025*roll+.034*(lot-.5)-.174*join+.109*(grain-.49)*upClose;
      vec3 coats=diffuseColor.rgb;
      if(u< -6.855&&y<5.562&&d<14.521){
        // Sweeping bands continue across the lower shell and the
        // exposed window mullions. Openings are cuts in the metal.
        float bands=max(seaBand(vec2(d-5.413,y-3.964),1.171),
          max(seaBand(vec2(d-8.582,y-1.682),.217),seaBand(vec2(d-2.388,y-1.484),2.39)));
        vec3 vinyl=mix(vec3(.023,.188,.32),vec3(.882,.885,.871),smoothstep(-.46,3.4,y));
        coats=mix(coats,vinyl,.878*bands);
      }
      diffuseColor.rgb=mix(coats*paint,vec3(.301,.287,.221),salt*.42);
    `).replace('#include <opaque_fragment>',`
      vec3 viewRay=normalize(vViewPosition);
      vec3 seaReflect=transpose(mat3(viewMatrix))*reflect(-viewRay,normal);
      float gloss=pow(1.-clamp(abs(dot(normal,viewRay)),0.,1.),3.312);
      vec3 colour=min(vec3(2.82),paneReflection(seaReflect,.036,vViewPosition));
      outgoingLight+=colour*(.018+.124*gloss)*(.931+.133*roll);
      #include <opaque_fragment>
    `)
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
