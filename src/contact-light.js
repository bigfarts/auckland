// Screen-space correction below the resolution of the district light
// grids. Work in linear radiance, before haze, exposure or the film curve.
// View points here look towards +Z; the shadow matrix expects -Z.
export const contactLight=`
vec3 contactNormal(vec3 p){
  vec3 a=positionAt(uv0+vec2(pixel.x,0.))-p,b=p-positionAt(uv0-vec2(pixel.x,0.));
  vec3 c=positionAt(uv0+vec2(0.,pixel.y))-p,d=p-positionAt(uv0-vec2(0.,pixel.y));
  // Clamped screen-edge depth belongs to this pixel, not its neighbour.
  vec3 dx=uv0.x<pixel.x||(uv0.x<1.-pixel.x&&abs(a.z)<abs(b.z))?a:b;
  vec3 dy=uv0.y<pixel.y||(uv0.y<1.-pixel.y&&abs(c.z)<abs(d.z))?c:d;
  vec3 n=cross(dy,dx);
  return n*inversesqrt(max(1.e-28,dot(n,n)));
}
float directShare(vec3 p,vec3 normal){
  float cosine=max(dot(normal,light),0.);
  float beam=cosine*clamp(dot(solarFlux,vec3(.213,.715,.072)),0.,1.);
  if(beam<=.005||dot(p,p)>=576.)return 0.;
  vec3 receiver=p+normal*.0145;
  vec3 test=(viewToSun*vec4(receiver.xy,-receiver.z,1.)).xyz;
  test.z-=.000046;
  float sun=texture(canopy,test);
  return (beam/(beam+.37))*sun*(1.-smoothstep(17.,24.,length(p)));
}
// Trace just above the receiver. Use the same pixel centres as the
// resolved depth. Reject silhouettes past the blocker thickness and
// hits that lie on or behind the receiving plane.
float probeContact(vec3 p,vec3 normal,vec2 axis,float edge,float t){
  vec2 uv=uv0+round(axis*(t/(p.z+light.z*t)))*pixel;
  vec3 delta=positionAt(uv)-p;
  float hit=smoothstep(.55,1.18,dot(delta,normal)*edge);
  float diff=light.z*t-delta.z;
  hit*=smoothstep(.26,1.34,diff*edge);
  hit*=1.-smoothstep(.015+.297*t,.041+.712*t,diff);
  return max(abs(uv.x-.5),abs(uv.y-.5))<.5?hit:0.;
}
float contactShadow(vec3 p,vec3 normal,float phase){
  vec2 pixelSpan=pixel*span*region.zw;
  vec2 axis=(light.xy-light.z*p.xy/p.z)/pixelSpan;
  float range=min(.141,min(.117,113.*inversesqrt(1.+dot(axis,axis)))*p.z);
  float edge=1./(pixelSpan.y*p.z*.81+.00034);
  float a=probeContact(p,normal,axis,edge,range*(.052+.176*phase));
  float b=probeContact(p,normal,axis,edge,range*(.321+.424*phase));
  float c=probeContact(p,normal,axis,edge,range*(.188+.168*phase));
  float d=probeContact(p,normal,axis,edge,range*(.513+.478*phase));
  float level=max(max(a,b),max(c,.827*d));
  return level*(1.-smoothstep(6.,16.,p.z));
}
vec3 contactGain(vec3 p,float angle){
  vec3 normal=contactNormal(p);
  vec2 radius=1./(span*region.zw)*min(.19,.86/p.z);
  if(linearOutput&&region.z<1.)radius*=min(1.,134./max(.01,radius.x/pixel.x));
  if(linearOutput&&region.w<1.)radius*=min(1.,134./max(.01,radius.y/pixel.y));
  vec2 v=vec2(cos(angle),sin(angle));
  int taps=travelFrame?max(4,SAMPLES/2):SAMPLES;
  float occ=0.;
  vec3 fill=vec3(0.);
  for(int i=0;i<taps;i++){
    float r=(float(i)+.5)/float(taps);
    // Nearest depth belongs to the pixel centre. At grazing angles a
    // fraction of a pixel would make a flat road occlude itself.
    vec2 uv=uv0+round((v*radius/pixel)*(.019+.981*r*r))*pixel;
    v=mat2(-.73737,.67549,-.67549,-.73737)*v;
    if(any(greaterThanEqual(abs(uv-.5),vec2(.5))))continue;
    vec3 delta=positionAt(uv)-p;
    float len=length(delta);
    float weight=max(dot(normal,delta)/(len+.0001)-.083,0.)*(1.-smoothstep(.04,1.03,len));
    occ+=weight;
    #if SAMPLES > 6
      if(weight>.002){
        // Only the surfaces blocking this part of the hemisphere can
        // return light to it. Limit glints, lamps and white paint so a
        // single neighbour cannot relight the scene or produce fireflies.
        vec3 bounce=clamp(textureLod(frame,uv,0.).rgb,vec3(0.),vec3(2.));
        fill+=weight*(bounce/(bounce+.46));
      }
    #endif
  }
  float loss=min(3.16*occ/float(taps),.755);
  float direct=directShare(p,normal);
  float micro=0.;
  #if SAMPLES > 6
    if(direct>.005&&p.z<16.)micro=contactShadow(p,normal,angle*.159155);
  #endif
  vec3 blocked=1.-.473*fill/max(.0001,occ);
  return 1.-loss*(1.-direct)*blocked-.883*direct*micro;
}
`
