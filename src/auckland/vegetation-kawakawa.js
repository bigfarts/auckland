// Piper excelsum subsp. excelsum (NZPCN). The dark, heart-shaped
// leaves often have small open areas where insects have eaten the
// lamina. Give older leaves a wider range of wear than the new buds.
// The shadow and colour passes use the same perforations and UVs.
const tissue=`
  bool pepperLeaf=leafUV.y< -6.;
  vec2 pepperPoint=vec2(leafUV.x-.5,mod(leafUV.y+.25,2.)-.25);
  float scars=1.;
  if(pepperLeaf){
    float leaflet=-4.-floor((leafUV.y+.25)*.5);
    if(leaflet>8.5){
      vec2 p=pepperPoint;
      p.x*=mod(leaflet,2.)>.5?-1.:1.;
      vec2 a=p-vec2(.116+.141*fract(leaflet*.73),.222+.378*fract(leaflet*.319));
      vec2 b=p-vec2(-.148,.552)+.062*sin(leaflet*vec2(4.15,3.6));
      float s=length(a*vec2(1.063,.811));
      scars=s-.028-.013*sin(leaflet+.4)-.005*sin(a.x*117.-a.y*61.);
      if(leaflet>11.5)scars=min(scars,length(b*vec2(.88,1.13))-.04-.009*sin(b.y*82.));
      if(leaflet>13.5)scars=min(scars,length(a+vec2(.038,.083))-.021);
      if(scars<0.)discard;
    }
  }
`

const pigmentation=`
  if(pepperLeaf){
    vec2 p=pepperPoint;
    float aa=max(.001,length(fwidth(p)));
    float radius=length(p);
    float angle=atan(abs(p.x)+.0001,p.y+.024)+.364*p.x*p.x;
    float rib=abs(p.x)+max(.0,-p.y);
    float arc=abs(sin(angle*6.3))*.142*radius;
    float veins=1.-smoothstep(.003,.009+aa,min(rib*.586,arc));
    float network=sin(radius*137.-3.262*cos(angle*12.6));
    float ridges=veins*.259+.031*network;
    ridges*=1.-smoothstep(.014,.088,aa);
    float browned=1.-smoothstep(.006,.019+aa,scars);
    diffuseColor.rgb*=mix(vec3(1.+ridges),vec3(1.394,.699,.447),.873*browned);
  }
`

export function kawakawaLight(s){
  s.fragmentShader=s.fragmentShader
    .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n'+tissue)
    .replace('#include <color_fragment>','#include <color_fragment>\n'+pigmentation)
}
