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

// R contains the slab finish only where B is clear of private access,
// courts and wharf materials. G can vary between two paving types at
// their shared edge. Keep that transition in the same mineral palette.
export const publicPathFinish=`
  if(label>.745&&ids.b<.012&&ids.r<.188){
    float tone=ids.r*255.;
    float aged=flecks(xz*.397)+.328*flecks(xz*2.745);
    float stain=smoothstep(.713,1.19,aged+.116*soil+.13*stemShade);
    float poured=smoothstep(.08,1.51,tone);
    float cut=smoothstep(14.3,35.,tone);
    float change=clamp((9.8-tone)*.023,-.217,.181)*poured;
    vec3 paste=path*vec3(.813,.877,.963);
    vec3 stone=stoneLayer(xz*.761,7.);
    // Older pours lose the pale cement paste. Their darker, rounded
    // aggregate is strongest at the margin and in the roughest slabs.
    float washed=smoothstep(.392,1.039,.472*soil+.368*aged+.021*tone);
    float reliefWeight=1.-smoothstep(.016,.093,length(fwidth(xz)));
    vec3 aggregate=stoneLayer(xz*.83,5.);
    float mineral=smoothstep(.115,.324,aggregate.g);
    float broken=smoothstep(.068,.152,stone.r);
    float speckle=clamp(.611+1.61*mineral+.932*broken,.517,2.117);
    paste*=.742+.256*aged+.709*stone.r;
    paste*=mix(vec3(1.),vec3(.661,.712,.564),stain*.718);
    paste*=mix(1.,.568+.377*speckle,washed*reliefWeight);
    paste*=1.+change-.189*washed-.384*cut;
    paste*=1.-.162*cut*(1.-mineral);
    landSlope+=relief(xz*.83,4.)*(.128+.312*washed)*reliefWeight;
    // The chamfer and broom finish disturb reflected light even when
    // the concrete is wet. Recover a metric gradient from the mask.
    vec2 sx=dFdx(xz),sy=dFdy(xz);
    float area=sx.x*sy.y-sx.y*sy.x;
    vec2 edge=dFdx(tone)*vec2(sy.y,-sy.x)+dFdy(tone)*vec2(-sx.y,sx.x);
    edge*=.00017*sign(area)/max(.0000007,abs(area));
    landSlope+=clamp(edge,vec2(-.139),vec2(.139));
    landRoughness=clamp(.858+.056*stain+.16*cut-.067*old,.69,.99);
    return paste;
  }
`
