// The calendar belongs to the Auckland observer. In particular 1 January
// begins thirteen hours earlier than the UTC date embedded in a share link.
export function canopyDay(date){
  const [year,month,day]=date.split('-').map(Number)
  return (Date.UTC(year,month-1,day)-Date.UTC(year,0,0))/86400000
}

// Leaf cover, autumn colour, new leaves, and the midsummer flowering
// pulse. Shifting the observation by up to a fortnight per tree keeps
// adjacent crowns from changing in unison. Use the same response for
// real shoots, their sun silhouettes and the distant canopy.
export const canopyGLSL=`
uniform float canopyDay;
float treePhase(vec2 worldRoot){
  // Quantise after the world transform. The same tree sampled from
  // two adjacent survey tiles has one calendar.
  vec2 cell=floor(worldRoot*2.+.5);
  return fract(dot(fract(cell*vec2(.1031,.11369)),vec2(6.731,8.731)));
}
vec4 canopyCycle(float day){
  float opening=smoothstep(252.,291.,day);
  float leaf=1.-smoothstep(136.,169.,day)+opening;
  float turn=smoothstep(103.,134.,day)*(1.-smoothstep(172.,212.,day));
  float flush=opening*(1.-smoothstep(289.,330.,day));
  float midsummer=abs(mod(day+9.+182.5,365.)-182.5);
  return vec4(leaf,turn,flush,1.-smoothstep(5.,27.,midsummer));
}
vec4 treeCycle(vec2 worldRoot){
  return canopyCycle(canopyDay+26.*(treePhase(worldRoot)-.5));
}
`
