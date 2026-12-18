import * as T from '../../vendor/three/three.module.js'
import {reflectedStreet} from '../materials.js'

// Leaded panes with tinted transmission are distinct from parallax rooms.
// Use metric coordinates for the lead cames and cut-glass imperfections.
const vertex='varying vec2 metric;\n'
const entry='#include <begin_vertex>'
const colour='#include <color_fragment>'
const output='#include <opaque_fragment>'
const glass=`
  vec3 N=normalize(transpose(mat3(viewMatrix))*vNormal);
  vec3 eye=normalize(transpose(mat3(viewMatrix))*vViewPosition);
  vec3 R=reflect(-eye,N);
  float angle=pow(1.-max(.018,abs(dot(N,eye))),4.25);
  bool lead=metric.x<128.;
  vec2 p=vec2(lead?metric.x:metric.x-256.,metric.y);
  vec2 q=lead?vec2(p.x*6.13+p.y*3.96,p.x*6.13-p.y*3.96):p*vec2(.662,.293);
  vec2 tile=floor(q);
  float tone=fract((tile.x*.113+tile.y*.731)*(21.571+tile.x*11.247+tile.y*9.621));
  vec2 warp=.0064*(fract(sin(tile+vec2(3.73,28.813))*271.47)-.5);
  R.xz+=warp;
  R.y+=.002*sin((p.x+p.y)*2.53)+.017*(tone-.5);
  vec3 sky=textureCube(reflectedStreet,R).rgb;
  sky=max(sky,vec3(.19,.39,.674)*smoothstep(.06,.8,R.y));
  vec3 reflection=sky*(lead?vec3(.123,.131,.137):vec3(.124,.209,.279));
  vec3 radiance=outgoingLight*(lead?.486:.257)+reflection*(.812+1.714*angle);
  vec2 aa=clamp(fwidth(q)*.58,vec2(.001),vec2(.317));
  vec2 edge=abs(fract(q+.5)-.5);
  vec2 rail=smoothstep(.026-aa,.026+aa,edge);
  if(lead){
    float seed=fract(floor(p.y*.895)*.487);
    float red=step(.794,tone)*step(.43,seed);
    float blue=step(tone,.173);
    vec3 transmission=mix(vec3(.027,.026,.019),vec3(.129,.032,.025),red);
    transmission=mix(transmission,vec3(.014,.041,.092),blue);
    radiance+=transmission*(.441+.427*tone);
    radiance=mix(vec3(.008,.009,.011),radiance,rail.x*rail.y);
  }else{
    radiance+=vColor.rgb*(.142+.1*tone);
    radiance*=.814+.234*tone;
  }
  outgoingLight=radiance;
  #include <opaque_fragment>
`
const slate=`
  #include <color_fragment>
  vec2 p=metric*.615;
  bool banded=p.x>128.;
  if(banded)p.x-=256.;
  float row=floor(p.y/.289);
  vec2 uv=vec2(p.x/.216+mod(row,2.)*.5,p.y/.289);
  vec2 key=floor(uv);
  float grain=fract((key.x*.413+key.y*.751)*(21.236+key.x*8.314+key.y*6.377));
  vec2 aa=max(vec2(.001),fwidth(p)*vec2(2.42,1.83));
  vec2 edge=abs(fract(uv+.5)-.5);
  vec2 paint=smoothstep(.029-aa,.029+aa,edge);
  vec3 tone=diffuseColor.rgb*(.851+.261*grain);
  if(banded){
    vec2 motif=abs(mod(key+vec2(3.,2.),vec2(7.,6.))-vec2(3.,2.));
    float light=1.-step(1.36,motif.x+motif.y);
    tone=mix(tone,vec3(.437,.408,.328),light);
  }
  float line=smoothstep(.061-aa.y,.061+aa.y,fract(uv.y));
  diffuseColor.rgb=tone*(.693+.307*paint.x*paint.y)*(.786+.214*line);
`
export function sacredMaterials(mat){
  for(const [id,tag,body] of [['cathedralGlass',output,glass],['archSlate',colour,slate]]){
    const m=mat[id]=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
    m.customProgramCacheKey=()=>id+' Auckland'
    m.onBeforeCompile=s=>{
      s.vertexShader=vertex+s.vertexShader.replace(entry,entry+'\nmetric=uv;')
      let prefix=vertex
      if(id==='cathedralGlass'){
        s.uniforms.reflectedStreet=reflectedStreet
        prefix+='uniform samplerCube reflectedStreet;\n'
      }
      s.fragmentShader=prefix+s.fragmentShader.replace(tag,body)
    }
  }
}
