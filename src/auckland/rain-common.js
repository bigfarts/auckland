// Both the film pass and the actual lamp projectors see one pattern,
// fixed in geographic metres. Depressions fill progressively and the
// clear layer breaks up into beads on a bank. N is a world-space unit normal.
export const wetGeometry=`
float rainHash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.1173,.1077));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float rainNoise(vec2 p){
  vec2 i=floor(p),t=fract(p);
  t=t*t*(3.-2.*t);
  return mix(mix(rainHash(i),rainHash(i+vec2(1.,0.)),t.x),
             mix(rainHash(i+vec2(0.,1.)),rainHash(i+1.),t.x),t.y);
}
float wetPile(vec3 world,vec3 N){
  float slope=length(N.xz);
  float level=wetness*(1.-smoothstep(.062,.236,slope));
  if(level<.035)return 0.;
  vec2 r=mat2(.779,.627,-.627,.779)*world.xz;
  float depression=.483*rainNoise(r*vec2(.63,.84))
                  +.291*rainNoise(world.xz*1.925)
                  +.15*rainNoise(r*6.183)
                  +.076*rainNoise(world.xz*18.793);
  float height=.801-.18*level+.066*smoothstep(.019,.111,slope);
  return smoothstep(height-.066,height+.049,depression)*smoothstep(.041,.501,level);
}
`

// One deterministic event drives an impact crown, its satellite droplets
// and the corresponding rings on standing water. In metres and seconds.
export const rainSites=`
const float impactSpan=.38;
vec4 rainImpact(vec2 cell,float time,float intensity){
  vec2 a=fract(cell*vec2(.75487767,.56984029)+.742);
  float shift=rainHash(cell);
  float freq=1.381+.988*a.x;
  float clock=time*freq+shift;
  float event=floor(clock);
  float age=fract(clock)/freq;
  vec2 v=fract(a+event*vec2(.7145183,.42716)+shift*.734);
  vec2 hit=(cell+.318+.364*v)*impactSpan;
  float chance=fract(shift*9.733+a.y*2.768+event*.6123);
  float size=(.827+.31*v.y)*smoothstep(0.,.18,1.18*intensity-chance);
  return vec4(hit,age,size);
}
`

