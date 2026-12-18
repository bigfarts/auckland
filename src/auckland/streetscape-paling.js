// Exposed rough-sawn radiata pine. Coordinates follow each plank rather
// than its compass bearing. The integer part of U chooses the grain, and
// the high bits of V carry the finished height above grade for nail rows.
import * as T from '../../vendor/three/three.module.js'

const timber=`
varying vec2 pineUV;
uniform sampler2D fibre;
float sawnHash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.zyx+33.33);
  return fract((q.x+q.y)*q.z);
}
float sawnNoise(vec2 t){
  vec2 p=floor(t),f=fract(t);
  f=f*f*(3.-2.*f);
  return mix(mix(sawnHash(p),sawnHash(p+vec2(1.,0.)),f.x),
    mix(sawnHash(p+vec2(0.,1.)),sawnHash(p+1.),f.x),f.y);
}
vec3 timberFinish(vec2 p){
  float board=floor(abs(p.x));
  float w=fract(abs(p.x));
  bool picket=p.y>=1536.;
  bool front=p.y>=1152.;
  bool support=p.y>=768.&&!front;
  float h=support?2.54:floor(mod(p.y,384.)*.25)/(picket?48.:front?20.:40.);
  float y=fract(p.y*.25)*4.-.25;
  float scale=picket?.07:.149;
  vec2 uv=vec2(w*scale,y);
  float pixel=max(.00001,length(fwidth(uv)));
  float fine=1.-smoothstep(.002,.016,pixel);
  vec2 pos=uv+vec2(board*.2819,fract(board*.368));
  float bend=sawnNoise(pos*vec2(4.,1.914));
  float bark=sawnNoise(pos*vec2(14.21,1.84));
  float tide=sawnNoise(pos*vec2(63.97,4.46));
  float local=sawnHash(vec2(board,1.8));
  float age=sawnHash(vec2(board,6.4));
  // A pin knot distorts the summerwood rings around its shoulder.
  vec2 node=vec2(.011+.128*age,.051+(h-.102)*sawnHash(vec2(board,4.2)));
  vec2 off=(uv-node)*vec2(1.,.717);
  float r=.005+.025*sawnHash(vec2(board,.81));
  float span=length(off)/r+(tide-.5)*.213;
  float knot=step(.295,local)*(1.-smoothstep(.56,1.14,span));
  float warp=sign(off.x)*r*.277*smoothstep(.1,.89,span)*(1.-smoothstep(.8,2.91,span));
  float a=pos.x-.014*bend+.0033*bark+.00081*tide-warp;
  float sap=sawnNoise(vec2(a*137.,pos.y*1.467));
  float strand=sawnNoise(vec2(a*582.,pos.y*7.532));
  float ring=sin((a+.00051*strand)*1378.);
  float wet=sawnNoise(pos*vec2(2.756,7.317));
  // Use the high frequencies in the existing bark scan. Its long
  // grooves provide the rough check marks of the sawn side.
  vec2 wood=texture2D(fibre,vec2(a*2.146,pos.y*.413)).rg;
  float split=clamp(wood.r*3.36-.71,-.399,.659);
  float fur=sawnNoise(vec2(a*83.,pos.y*452.));
  float broad=.613+.173*bend+.129*tide+.377*sap;
  float detail=.114*ring+.36*(strand-.47)+split*.77+.162*(fur-.46);
  float edge=smoothstep(.002,.007,min(w,1.-w)*scale+pixel*.343);
  float shade=(broad+fine*detail)*(.767+.233*edge)*(1.-.568*knot);
  // Lichen and soil collect near the weathered foot of a paling.
  float toe=support&&p.y>=772.?0.:1.-smoothstep(.023,.243,y-.108*tide-.072*wet);
  vec3 moss=mix(vec3(1.),vec3(.482,.558,.348),toe);
  vec3 silver=mix(vec3(1.021,.958,.869),vec3(.81,.97,1.146),clamp(age*.733+wet*.377,0.,1.));
  vec3 albedo=silver*moss*shade;
  float line=min(abs(y/h-.164),min(abs(y/h-.518),abs(y/h-.877)));
  if(p.y>=384.)line=min(abs(y/h-.217),abs(y/h-.815));
  if(front)line=min(abs(y-.195),abs(y-h+.182))/h;
  float dx=(abs(w-.5)-.247)*.149+.006*(age-.5);
  if(picket){
    // The sealed face keeps traces of the grain and blotchy darkening
    // at the foot. The two nails follow the rail centres, independent
    // of the rounded or dipped top of a paling.
    albedo=mix(vec3(.981),albedo,.179+.083*toe+.049*knot);
    line=min(abs(y-.173),abs(y-h+.223))/h;
    dx=(w-.5)*.07+.006*(age-.5);
  }
  vec2 nail=vec2(dx,line*h);
  float d=length(nail);
  float head=(1.-smoothstep(.0029,.00435+pixel*.31,d))*fine;
  float rust=(1.-smoothstep(.0038,.0094+pixel*.5,d))*(.46+.54*wet)*fine;
  if(!support&&p.x>0.){
    albedo*=mix(vec3(1.),vec3(.588,.364,.171),rust*(picket?.346:1.));
    albedo=mix(albedo,vec3(.231,.235,.224)*(.77+strand),head*(picket?.693:1.));
  }
  return support?mix(vec3(.964),albedo,p.y>=776.?.373:.716):albedo;
}
`

export function palingMaterial(mat){
  const m=new T.MeshLambertMaterial({vertexColors:true})
  m.customProgramCacheKey=()=> 'Weathered garden paling'
  m.onBeforeCompile=s=>{
    s.uniforms.fibre={value:mat.bark.map}
    s.vertexShader='varying vec2 pineUV;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\npineUV=uv;')
    s.fragmentShader=timber+s.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\ndiffuseColor.rgb*=timberFinish(pineUV);')
  }
  return m
}
