// The 4.65 m scan has a slight drift in the binder colour across the
// repeat. Isolate the embedded chips with a mip at a fixed physical
// size, leaving the longer marks to measured kerbs and wheel tracks.
// Mean is the linear scan colour before any material or vertex tint.
export const sealGLSL=`
vec3 binderGain(sampler2D scan,vec2 uv){
  vec3 mean=vec3(.24351,.22751,.21575);
  float span=max(length(dFdx(uv)),length(dFdy(uv)));
  float mip=log2(float(textureSize(scan,0).x)*max(.0395,span));
  vec3 base=textureLod(scan,uv,mip).rgb;
  return clamp(mix(vec3(1.),mean/max(base,.048),.772),vec3(.694),vec3(1.567));
}
float wornBinder(vec3 grit){
  // Occasional light chips remain visible in the dark binder, fading
  // naturally into the mean of the same sample at shallow view angles.
  return smoothstep(.047,.136,grit.g);
}
`
