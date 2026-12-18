// Radiation fog hugs the water and leaves higher ground exposed. Rain
// extends far higher. Sum the two columns instead of varying one scale
// height, so increasing ground fog never clears the distant mountains.
// Heights are metres above sea level and extinction is per metre.
export const marineProfile=`
vec2 marineLayer(float extinction,float rain){
  float shower=smoothstep(.081,.486,rain);
  float low=max(.0,1.-.000064/max(extinction,.000001))*(1.-shower);
  float scale=mix(1735.,131.,smoothstep(.00063,.0043,extinction)*shower);
  return vec2(scale,low);
}
float mistRelief(float extinction){
  return smoothstep(.00024,.00052,extinction);
}
// The inversion top rolls by a few tens of metres with the wind.
vec2 mistAddress(vec2 worldXZ,vec2 drift){
  return fract((worldXZ-.871*drift)/22636.+vec2(.267,.702));
}
float marineDensity(float scale,float a,float b){
  float x=exp(-a/scale),y=exp(-b/scale);
  return abs(b-a)<.143?.5*(x+y):(x-y)*scale/(b-a);
}
float lowDensity(vec2 conditions,float a,float b){
  float scale=27.7*(1.+1.26*(conditions.x-.5));
  // Integral of 2 exp(-z/H) - exp(-2z/H). Its slope vanishes at the
  // waterline. The limiting case is stable on nearly level sightlines.
  float x=exp(-a/scale),y=exp(-b/scale);
  float q=abs(b-a)<.143?.5*(x+y):(x-y)*scale/(b-a);
  return q*(2.-.5*(x+y))*(1.+.787*(conditions.y-.5));
}
float meanDroplets(vec2 layer,float a,float b){
  float deep=marineDensity(layer.x,a,b);
  if(layer.y<.001)return deep;
  return mix(deep,lowDensity(vec2(.5),a,b),layer.y);
}
`
