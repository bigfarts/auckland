// Complementary tests on walking meshes and distant optical volumes.
export const canopyTransition=`
uniform vec3 canopySample;
float canopyRank(){
  // One random phase per 4 × 4 cell. Rotate the strata and perturb
  // their spacing to break up the repeating four-sample pattern.
  uvec2 p=uvec2(gl_FragCoord.xy);
  uint h=(p.x>>2u)+((p.y>>2u)<<16u);
  h=(h^(h>>16u))*0x7feb352du;
  h=(h^(h>>15u))*0x846ca68bu;
  h^=h>>16u;
  vec2 pair=vec2(p&uvec2(1u));
  if((h&1u)==1u)pair=pair.yx;
  vec2 group=vec2((p>>1u)&uvec2(1u));
  if((h&2u)==2u)group=group.yx;
  vec2 delta=vec2(float((h>>1u)&255u),float((h>>9u)&255u))*(.066/255.)-.033;
  float rank=float(h>>17u)*(1./32768.)+dot(pair,vec2(.5,.25)+delta)+dot(group,vec2(.125,.0625));
  // The existing shadow angle already advances with the camera sample
  // and uses a separate sequence for film, motion and a still frame.
  return fract(rank+canopySample.z*.15915494309);
}
`
