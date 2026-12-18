import * as T from '../../vendor/three/three.module.js'

// A 16.8 mm line on the 36 mm near shadow grid misses entire rows of
// depth samples. Conserve the projected area in each run of columns
// instead. Adjacent blockers then share the same PCF footprint.
const vertex=`
uniform vec2 wireGrid;
varying vec3 strip;
void main(){
  float radius=length(color);
  vec3 axis=color/radius;
  vec3 centre=position-radius*normalize(normal);
  vec4 p=modelViewMatrix*vec4(centre,1.);
  vec2 dir=(mat3(modelViewMatrix)*axis).xy;
  vec2 scale=wireGrid*vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
  vec2 span=abs(dir)*scale;
  float major=max(max(span.x,span.y),.00001);
  // Projected circular area per metre divided by columns per metre.
  // Expanding on the minor axis keeps the end of each panel at its pin.
  float width=2.*radius*length(dir)*scale.x*scale.y/major;
  float side=abs(uv.x-3.14159*radius)<1.7*radius?1.:-1.;
  float offset=side*(.5*ceil(width)+.02);
  p.xy+=(span.x>span.y?vec2(0.,offset):vec2(offset,0.))/scale;
  // UV.y measures metres from the start of this segment. Moving the
  // snapped light camera must never reset the coverage sequence.
  float seed=.5;
  if(width<.3){
    // On the coarse map an entire panel may occupy a fraction of a
    // cell. Carry the integral along the horizontal bearing through
    // the sag, staggering parallel lines by their sideways offset.
    vec3 anchor=centre-uv.y*axis;
    vec2 h=(mat3(modelViewMatrix)*vec3(axis.x,0.,axis.z)).xy;
    float along=dot(h,(mat3(modelViewMatrix)*anchor).xy)/max(length(h),.00001);
    float across=dot(vec2(-axis.z,axis.x),anchor.xz)/max(length(axis.xz),.00001);
    seed=2.*radius*scale.x*scale.y*along+.337*across;
  }
  strip=vec3(offset,seed+uv.y*major*width,.5*width);
  gl_Position=projectionMatrix*p;
}`
const fragment=`
varying vec3 strip;
void main(){
  // Quantise the integral, not the diameter. Cumulative error stays
  // below one cell across a run of consecutive columns.
  float halfRows=.5*(floor(strip.y+strip.z)-floor(strip.y-strip.z));
  if(strip.x< -halfRows||strip.x>=halfRows)discard;
  gl_FragColor=vec4(1.);
}`
function sizeGrid(renderer,mesh){
  const target=renderer.getRenderTarget()
  mesh.customDepthMaterial.uniforms.wireGrid.value.set(target.width*.5,target.height*.5)
}

export function conductorShadow(mesh){
  mesh.customDepthMaterial=mesh.material.wireDepth??=new T.ShaderMaterial({
    vertexColors:true,colorWrite:false,uniforms:{wireGrid:{value:new T.Vector2()}},
    vertexShader:vertex,fragmentShader:fragment
  })
  mesh.onBeforeShadow=sizeGrid
}
