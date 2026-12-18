export const accessDetail=`
vec3 accessMaterial(vec2 xz,vec3 path,vec3 mask,float crack,float weather){
  float ink=clamp(mask.r*5.796,0.,1.);
  float kind=mask.b*255.;
  float fade=1.-smoothstep(.132,.544,length(fwidth(xz)));
  float age=flecks(xz*.226)+.34*flecks(xz*1.329);
  float soot=smoothstep(.56,.852,age);
  float lichen=smoothstep(.894,1.153,age+.136*weather);
  float dark=1.-.22*soot;
  vec3 finish=path;
  if(kind>12.8){
    vec2 st=xz*.914;
    vec3 mineral=stoneLayer(st,5.);
    float seed=clamp(.354+mineral.g*1.45,0.,1.);
    if(kind<23.){
      // Exposed aggregate in a warm cement binder.
      finish=mix(path*.844,mineral*vec3(.948,1.038,1.104),.416);
      finish*=.645+.52*seed;
      landSlope+=relief(st,4.)*.415;
    }else if(kind<43.){
      vec3 oxide=kind<33.?vec3(.71,.315,.197):vec3(.452,.433,.423);
      finish=mix(path,vec3(.292),.36)*oxide*(.784+.341*seed);
      finish*=.896+.17*flecks(xz*6.4);
      landSlope+=relief(st*.44,4.)*.242;
    }else{
      finish=texture2D(roadbed,binderUV(xz)).rgb*vec3(.313,.333,.331);
      finish*=.844+.233*seed;
      landSlope=relief(xz/4.65,0.)*.446;
    }
  }else finish*=vec3(.949,.93,.877);
  finish*=dark*(1.-ink*(.512+.127*fade))*(1.-crack*.241*soot);
  finish*=mix(vec3(1.),vec3(.719,.773,.544),lichen*.782);
  landRoughness=clamp(.921-.095*age+.171*ink,.67,.986);
  return finish;
}
`

