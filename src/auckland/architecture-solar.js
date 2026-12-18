// A full-sphere sky lookup carries the cloud colour but cannot contain
// the solar disc after it has been filtered down to a few texels. Recover
// the unresolved light analytically, with the same sun as the shadow maps.
// All inputs, including N, V and the reflected ray, are in renderer space.
export const solarLobes=`
uniform vec3 sunVector;
uniform vec3 solarFlux;
uniform float wetness;
uniform float twilightResponse;
uniform float sunOcclusion;
float fresnelPower(float c){
  float m=1.-clamp(c,0.,1.);
  float n=m*m;
  return n*n*m;
}
vec3 discEnergy(){
  return solarFlux*(1.-.847*sunOcclusion)*smoothstep(-.009,.012,sunVector.y);
}
vec3 sunnyPane(vec3 ray,float cosine,float distortion,float clear){
  if(weatherMode<.5||clear<.002)return vec3(0.);
  float d=clamp(dot(normalize(ray),sunVector),0.,1.);
  if(d<.718)return vec3(0.);
  // The pane bow, joints and pixel filter spread a small amount of the
  // high-energy narrow lobe. Each lobe conserves energy as it broadens.
  float rough=clamp(distortion,0.,1.);
  float power=mix(3807.,594.,rough);
  float core=.0138*power*exp2((d-1.)*1.443*power);
  float glow=(1.53+2.27*twilightResponse)*exp2((d-1.)*129.);
  float haze=1.936*twilightResponse*exp2((d-1.)*14.3);
  float glass=.167+.837*fresnelPower(cosine);
  return discEnergy()*glass*(core+glow+haze)*clear;
}
`

// A standing seam is a small curved reflector. Treat the folded metal
// separately from the broader distribution of weathered sheet normals.
export const steelLobes=`
float metalLobe(float nh,float nl,float nv,float slope){
  float aa=slope*slope;
  float q=nh*nh*(aa-1.)+1.;
  float ggx=.31831*aa/(q*q);
  float light=nv*sqrt(nl*nl*(1.-aa)+aa);
  float viewer=nl*sqrt(nv*nv*(1.-aa)+aa);
  return min(17.,ggx*.5*nl/max(.0003,light+viewer));
}
vec3 enamelGlint(vec3 n,vec3 eye,vec3 tint,vec2 q,float seam,float sheen,float visibility,float skyAmount){
  if(weatherMode<.5||nightLevel>.968)return vec3(0.);
  float nv=max(.016,dot(eye,n));
  float nl=max(0.,dot(n,sunVector));
  vec3 h=normalize(eye+sunVector+vec3(.00001));
  float nh=max(0.,dot(n,h));
  float hv=max(0.,dot(eye,h));
  float bright=dot(tint,roofWeights);
  float lightMetal=smoothstep(.052,.47,bright);
  float age=sheetNoise(q*vec2(.093,.171)+bright*24.1);
  float wet=clamp(wetness,0.,1.);
  float iron=sheen*(.639+.37*lightMetal);
  float edge=min(.931,seam*(1.183+.77*age));
  float slope=mix(.371,.174,iron)+.092*(age-.5);
  slope*=1.-.354*wet;
  float broad=metalLobe(nh,nl,nv,slope);
  float satin=metalLobe(nh,nl,nv,max(.066,slope*.359));
  float reflected=.06+.049*lightMetal+.804*fresnelPower(hv);
  float hot=reflected*mix(broad,satin,.181+edge*.641);
  vec3 sun=discEnergy()*visibility*hot*mix(2.46,4.8,twilightResponse);
  // Weld lines and the curved crowns of long-run roofing present a range
  // of incident angles to a low sun, even on a shallow north-facing plane.
  vec3 ray=reflect(-eye,n);
  float nearSun=max(0.,dot(ray,sunVector));
  float low=twilightResponse*smoothstep(.234,.879,n.y);
  float grazing=fresnelPower(nv);
  float curl=exp2((nearSun-1.)*6.3);
  float face=smoothstep(-.157,.097,dot(n,sunVector));
  float fold=(.137+edge*.873+.293*age)*(.877+.287*lightMetal);
  sun+=discEnergy()*visibility*curl*low*fold*(.557+2.19*face+1.69*grazing);
  // A curved ridge and its cap can still see the bright horizon when the
  // plane between the folds mirrors only the ground. Integrate that thin
  // strip of sky as the ribs shrink below a pixel.
  float hem=low*clamp(.447+.81*fold+.453*grazing,0.,1.);
  float coast=smoothstep(-.214,.204,ray.y);
  vec3 source=ray;
  source.y+=hem*max(0.,.096-ray.y);
  vec3 sky=min(vec3(4.92),exteriorSky(source,mix(3.31,5.13,slope)));
  float reflection=(.039+.231*grazing+.106*edge)*mix(.431,1.,coast);
  reflection+=hem*(.041+.152*grazing+.161*edge+.083*lightMetal);
  reflection*=.473+.612*age+.287*wet;
  sky*=reflection*skyAmount*(.426+.987*twilightResponse);
  return (sun+sky)*mix(.241,1.,iron);
}
`
