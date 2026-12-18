// LeafUV.y encodes the narrow lancewood rib in [-2,-1] and the
// silvery underside of an Astelia blade in [-4,-3]. Kawakawa uses a
// separate range below -6 in the same material.
const pigment=`
  if(leafUV.y<-.91&&leafUV.y> -4.11){
    float u=abs(leafUV.x-.5);
    float aa=fwidth(leafUV.x)+.031*fwidth(leafUV.y);
    if(leafUV.y> -2.5){
      float t=2.+leafUV.y;
      float w=.048-.027*t;
      float strand=1.-smoothstep(.26*w,w+aa,u);
      float line=mix(strand,.973*w,smoothstep(.024,.368,aa));
      float shade=clamp(dot(diffuseColor.rgb,vec3(.497,3.19,.519)),.063,.371);
      vec3 stripe=vec3(1.413,1.182,.462)*shade;
      diffuseColor.rgb=mix(diffuseColor.rgb,stripe,line);
    }else{
      float t=leafUV.y+4.;
      float detail=1.-smoothstep(.027,.161,aa);
      float fibre=85.6*u+.516*sin(12.*u+t*3.19);
      float veins=cos(fibre)+.68*cos(2.17*fibre);
      float crease=1.-smoothstep(.011,.047+aa,u);
      vec3 scale=mix(diffuseColor.rgb,vec3(.141,.151,.13),.794);
      float underside=gl_FrontFacing?.08:.497;
      diffuseColor.rgb=mix(diffuseColor.rgb,scale,underside+.263*(1.-smoothstep(.029,.566,t)));
      diffuseColor.rgb*=1.+detail*(.043*veins-.136*crease);
    }
  }
`

export function underleafLight(s){
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',
    '#include <color_fragment>\n'+pigment)
}
