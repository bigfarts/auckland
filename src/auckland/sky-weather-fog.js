// NIWA, The Climate and Weather of Auckland, p. 29
// https://webstatic.niwa.co.nz/static/Auckland%20ClimateWEB.pdf#page=29
// Estimate the vertical shape of an *existing* fog bank. Visibility at
// sea level remains the specified or reported value. In calm winter
// dawns radiative cooling traps fog in a shallow layer. Warm NE flow can
// instead fill a much deeper column, especially in late summer/autumn.
// Depths in metres are illustrative. No fog is inferred from the date.
const rad=Math.PI/180
const fade=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}
export function fogDepth(sun,weather){
  const cool=fade(.5+.5*Math.cos((sun.longitude-109)*rad))
  const autumn=fade(.5+.5*Math.cos((sun.longitude-6)*rad))
  const ne=fade((Math.cos((weather.direction-45)*rad)-.19)/.81)
  const moving=fade((weather.wind-1.4)/4.6)
  const early=fade((Math.sin(sun.azimuth*rad)+.127)/.84)*fade((15-sun.apparent)/16)
  const calm=1-fade((weather.wind-1)/3.31)
  const bank=early*cool*calm*(1-.63*fade((weather.cloud-.36)/.64))
  const advected=moving*ne*(.22+.78*autumn)
  return 27.7-11.4*bank+95*advected
}

// Radiation fog hugs the water and leaves higher ground exposed. Rain
// extends far higher. Sum the two columns instead of varying one scale
// height, so increasing ground fog never clears the distant mountains.
// Heights are metres above sea level and extinction is per metre.
export const marineProfile=`
uniform float fogHeight;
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
  float scale=fogHeight*(1.+1.26*(conditions.x-.5));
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
