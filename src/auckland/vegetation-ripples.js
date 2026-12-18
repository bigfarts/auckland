// The splash target and flight time of each tube also control the
// circular wave train below it. The origin moves with the wind exactly
// as in the ballistic jet shader. This keeps spray and water aligned.
import {home,toVilla} from './archive.js'
import {albert,winter} from './vegetation-courts.js'
import {wetGeometry,rainSites} from './rain-common.js'

function local(frame){
  const [x,z]=toVilla(frame.x,frame.z)
  const a=home.angle+frame.angle,c=Math.cos(a),s=Math.sin(a)
  return {
    origin:'vec2('+x.toFixed(5)+','+z.toFixed(5)+')',
    axes:'mat2('+[c,-s,s,c].map(n=>n.toFixed(9)).join(',')+')'
  }
}
const a=local(albert),w=local(winter)
export const ripples=`
uniform float weatherTime;
uniform float wetness;
${wetGeometry}
${rainSites}
vec3 shower(vec2 p,float pixel){
  vec4 hit=rainImpact(floor(p/impactSpan),weatherTime,rainLevel);
  if(hit.w<.01||hit.z>.392)return vec3(0.);
  vec2 away=p-hit.xy;
  float d=length(away);
  float ring=d-.006-.256*hit.z;
  float window=smoothstep(-.046,-.017,ring)*(1.-smoothstep(.003,.014,ring));
  float gain=hit.w*window*(1.-smoothstep(.003,.017,pixel))*
    (1.-smoothstep(.183,.39,hit.z))*(1.-smoothstep(.095,.113,d));
  return vec3(.065*away*sin(319.*ring)/max(.001,d),.287)*gain;
}
vec3 rings(vec2 delta,float phase,float radius,float pixel){
  float d=length(delta);
  float r=abs(d-radius);
  float packet=sin(r*36.27-9.41*time+phase)
    +.446*sin(r*55.19-12.56*time+phase*2.6);
  float gain=(1.-smoothstep(.031,1.981,r))*(1.-smoothstep(.027,.121,pixel));
  float impact=1.-smoothstep(.009,.224,r);
  return vec3(delta*(.047*packet*gain/(.062+d)),impact);
}
vec2 radial(vec2 local,float r){
  vec2 axis=abs(local.x)>abs(local.y)?vec2(sign(local.x),0.):vec2(0.,sign(local.y));
  return local-r*axis;
}
vec3 fountain(vec2 p,float pixel,out vec2 basin){
  vec3 wake;
  if(matCover> -1.5){
    mat2 local=${a.axes};
    vec2 q=local*(p-${a.origin});
    vec2 drift=local*windVector*(weatherMode*.020);
    vec2 d=q-.973*.973*drift;
    wake=rings(d-1.9247447*sign(d),1.131,.0,pixel);
    wake+=rings(radial(q-1.17*1.17*drift,2.971),.037,.0,pixel);
    wake+=.732*rings(radial(q-.782*.782*drift,1.432),2.774,.0,pixel);
    wake.xy=transpose(local)*wake.xy;
    basin=q;
  }else{
    mat2 local=${w.axes};
    vec2 q=local*(p-${w.origin});
    basin=q-vec2(sign(q.x)*8.711,-.121);
    wake=rings(basin,.813,.326,pixel);
    wake.xy=transpose(local)*wake.xy;
    wake.z*=.293;
  }
  return wake;
}
// The two shallow mosaic basins are below the waterline. Most of
// the visible distortion is the refracted position of the tesserae.
vec3 mosaic(vec2 q,vec2 slope,vec3 eye,float pixel){
  q+=${w.axes}*(slope*.319-eye.xz*.061);
  float d=length(q),r=d/.068,course=floor(r);
  float count=max(1.,floor(course*6.283+.5));
  float a=(atan(q.y,q.x+.000001)*.159154943+.5)*count+course*.411;
  vec2 tile=vec2(floor(a),course);
  float seam=min(abs(fract(a+.5)-.5),abs(fract(r+.5)-.5));
  float fade=smoothstep(.007,.063,pixel);
  float line=mix(smoothstep(.031,.072,seam),.912,fade);
  vec3 c=vec3(.064,.163,.184);
  if(course==3.||course==10.||course==15.)c=vec3(.017,.027,.039);
  if(course==4.||course==9.||course==16.)c=vec3(.358,.317,.208);
  return c*mix(.398,1.,line)*mix(.691+.607*hash(tile),1.,fade);
}
`
