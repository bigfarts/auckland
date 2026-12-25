// Equivalent to scripts/auckland/radiance.rs. The atlas is stored in
// survey x,z,y order. The fine and wide grids occupy consecutive ranges.
// Compute independent beams in parallel, with a dispatch boundary between
// directions. Every cell has one writer, so the float sums need no atomics.
export function lightShader({n,h,below,ratio,last}){
  return `
const size=vec3i(${n},${n},${h});
const anchor=vec3f(${n>>1},${n>>1},${below});
const stride=${n}u;
const plane=stride*stride;
const cells=plane*${h}u;

struct Stage {
  config: vec4u,
  axis: vec4f,
  flux: vec4f,
}
struct Field {
  raw: vec4f,
  // Unused fourth moment lane preserves the sun exposure across bounces.
  moment: vec4f,
}
@group(0) @binding(0) var<uniform> stage: Stage;
@group(0) @binding(1) var<storage,read> scene: array<u32>;
@group(0) @binding(2) var<storage,read_write> light: array<vec4f>;
@group(0) @binding(3) var<storage,read_write> field: array<Field>;
// Parent beam throughputs are dead after the last angular integration.
// Reuse this allocation for the four contiguous RGBA8 atlas layers.
@group(0) @binding(4) var<storage,read_write> carry: array<vec4u>;
@group(0) @binding(5) var<storage,read> plan: array<vec4i>;
@group(0) @binding(6) var<uniform> attenuation: array<vec4f,64>;

fn indexAt(p: vec3i) -> u32 {
  return dot(vec3u(p),vec3u(1u,stride,plane));
}
fn inside(p: vec3i) -> bool {
  return all(p>=vec3i(0)) && all(p<size);
}
fn parent(p: vec3i) -> u32 {
  let c=floor(anchor+((vec3f(p)+0.5)-anchor)/f32(${ratio}));
  return indexAt(vec3i(c));
}
fn transmitted(p: vec3i,level: u32) -> f32 {
  if(inside(p)){return light[level*cells+indexAt(p)].x;}
  if(level!=0u){return 1.;}
  return light[cells+parent(p)].x;
}
fn blend(a: f32,b: f32,t: f32) -> f32 {
  return a+t*(b-a);
}

// A whole previous plane must be visible for the four bilinear reads.
// Keep a separate dispatch per plane, wide first, then the fine interior.
@compute @workgroup_size(8,8)
fn sunlight(@builtin(global_invocation_id) invocation: vec3u){
  let level=stage.config.x;
  let major=stage.config.y;
  let a=select(0u,1u,major==0u);
  let b=select(2u,1u,major==2u);
  var p=vec3i(0);
  p[a]=i32(invocation.x);
  p[b]=i32(invocation.y);
  if(!inside(p)){return;}
  let j=i32(stage.config.z);
  p[major]=select(j,size[major]-1-j,stage.axis[major]>0.);
  let dir=select(vec3i(1),vec3i(-1),stage.axis.xyz<vec3f(0.));
  var prev=p;
  prev[major]+=dir[major];
  var da=vec3i(0);
  var db=vec3i(0);
  da[a]=dir[a];
  db[b]=dir[b];
  let u=blend(transmitted(prev,level),transmitted(prev+da,level),stage.flux.x);
  let v=blend(transmitted(prev+db,level),transmitted(prev+da+db,level),stage.flux.x);
  let irradiance=blend(u,v,stage.flux.y);
  let i=indexAt(p)+level*cells;
  let tag=scene[i]>>24u;
  field[i].moment.w=irradiance;
  light[i]=vec4f(irradiance*attenuation[tag>>2u][tag&3u]);
}

fn occupied(i: u32) -> f32 {
  return select(0.,1.,(scene[i]>>24u)>=250u);
}
fn gradient(i: u32,j: u32,len: u32,step: u32) -> f32 {
  var a=1.;
  var b=1.;
  if(j>0u){a=occupied(i-step);}
  if(j+1u<len){b=occupied(i+step);}
  return a-b;
}
fn normalAt(i: u32,ground: bool) -> vec3f {
  let local=i%cells;
  let x=local%stride;
  let z=(local/stride)%stride;
  let y=local/plane;
  let w=select(1.,.31,ground);
  var normal=vec3f(gradient(i,x,stride,1u)*w,gradient(i,z,stride,stride)*w,1.);
  if(!ground){normal.z=gradient(i,y,u32(size.z),plane);}
  return normal*(1./sqrt(max(dot(normal,normal),.1)));
}
@compute @workgroup_size(128)
fn scatter(@builtin(global_invocation_id) invocation: vec3u){
  let i=invocation.x;
  if(i>=2u*cells){return;}
  let cell=scene[i];
  let old=field[i];
  let direct=old.moment.w;
  field[i]=Field(vec4f(0.),vec4f(0.,0.,0.,direct));
  if(cell==0u){light[i]=vec4f(0.,0.,0.,1.);return;}
  let tag=cell>>24u;
  let leaf=tag<250u;
  let opacity=f32(min(tag,250u))/250.;
  var normal=vec3f(0.);
  if(!leaf){normal=normalAt(i,tag==255u);}
  let cosine=select(max(dot(normal,stage.axis.xyz),0.),.49,leaf);
  let beam=stage.flux.xyz*(direct*cosine);
  let previous=stage.config.x;
  var bounce=vec3f(0.);
  if(previous==0u){
    bounce=vec3f(1.,1.,.96)*select(.049+.078*max(normal.z,0.),.11,leaf);
  }else{
    let m=dot(normal,old.moment.xyz)/max(old.raw.y,.0001);
    let gain=select(clamp(1.+1.9*m,.14,2.9),.94,leaf);
    bounce=old.raw.xyz*((1./f32(previous))*gain);
  }
  let albedo=vec3f(vec3u(cell,cell>>8u,cell>>16u)&vec3u(255u))*(opacity/255.);
  light[i]=vec4f(albedo*(beam+bounce),1.-opacity);
}

// Rows describe disjoint entry edges of the digital ray lattice. A
// beam may start on a side face as well as on the first major plane.
// Trace one such path per invocation and retain its incoming value in
// registers. The fine first step samples the containing parent cell.
@compute @workgroup_size(64)
fn trace(@builtin(global_invocation_id) invocation: vec3u){
  let cfg=stage.config;
  let row=plan[cfg.z+invocation.y];
  let code=u32(row.w);
  if(invocation.x>=(code>>10u)){return;}
  let axis=(code>>8u)&3u;
  var k=code&255u;
  var p=row.xyz;
  p[axis]+=i32(invocation.x);
  var incoming=stage.flux;
  if(cfg.x==0u){
    incoming=bitcast<vec4f>(carry[parent(p+plan[cfg.y+k].xyz)]);
  }
  loop {
    let local=indexAt(p);
    let i=cfg.x*cells+local;
    let outgoing=light[i];
    field[i].raw+=incoming;
    field[i].moment+=stage.axis*incoming.y;
    incoming=vec4f(outgoing.xyz,0.)+incoming*outgoing.w;
    if(cfg.x!=0u){carry[local]=bitcast<vec4u>(incoming);}
    k++;
    if(k>=cfg.w){break;}
    p-=plan[cfg.y+k].xyz;
    if(!inside(p)){break;}
  }
}
fn word(channels: vec4f) -> u32 {
  let c=vec4u(clamp(channels+.5,vec4f(0.),vec4f(255.)));
  return c.x|(c.y<<8u)|(c.z<<16u)|(c.w<<24u);
}
// Average the last bounce only across open faces of the fine grid.
// Preserve the unfiltered solar exposure in moment.w. The field is
// immutable during this dispatch and needs no intermediate volume.
fn incident(i: u32, again: bool) -> Field {
  if(again){return Field(light[i],light[i+cells]);}
  return field[i];
}
fn nearby(i: u32, again: bool) -> Field {
  let centre=incident(i,again);
  let x=i%stride;
  let z=(i/stride)%stride;
  if(i<plane || i>=cells-plane || scene[i]!=0u ||
     x==0u || x+1u==stride || z==0u || z+1u==stride){return centre;}
  var rgb=centre.raw*2.;
  var moment=centre.moment.xyz*2.;
  var w=2.;
  let taps=array<u32,6>(i-1u,i+1u,i-stride,i+stride,i-plane,i+plane);
  for(var k=0u;k<6u;k++){
    let j=taps[k];
    if(scene[j]==0u){
      let q=incident(j,again);
      rgb+=q.raw;
      moment+=q.moment.xyz;
      w+=1.;
    }
  }
  return Field(rgb*(1./w),vec4f(moment*(1./w),centre.moment.w));
}
// Both outgoing-light grids are dead after tracing. Store a first
// reconstruction there and run the second only under shelter.
@compute @workgroup_size(128)
fn reconstruct(@builtin(global_invocation_id) invocation: vec3u){
  let i=invocation.x;
  if(i>=cells){return;}
  let q=nearby(i,false);
  light[i]=q.raw;
  light[i+cells]=q.moment;
}
fn filtered(i: u32) -> Field {
  if(i>=cells){return field[i];}
  let first=incident(i,true);
  let t=clamp(2.-first.raw.w*(6./${last}.),0.,1.);
  if(t==0. || scene[i]!=0u){return first;}
  let second=nearby(i,true);
  let incoming=first.raw+(second.raw-first.raw)*t;
  let moment=first.moment.xyz+(second.moment.xyz-first.moment.xyz)*t;
  return Field(incoming,vec4f(moment,first.moment.w));
}
fn encode(i: u32) -> vec2u {
  let f=filtered(i);
  let value=sqrt(f.raw.xyz*(1./(1.69*${last}.)))*255.;
  let m=f.moment.xyz*(127./max(f.raw.y,.0001))+127.;
  let direct=f.moment.w;
  return vec2u(word(vec4f(value,direct*255.)),word(vec4f(m,f.raw.w/${last}.*255.)));
}
@compute @workgroup_size(128)
fn finish(@builtin(global_invocation_id) invocation: vec3u){
  let i=invocation.x*4u;
  if(i>=2u*cells){return;}
  let a=encode(i);
  let b=encode(i+1u);
  let c=encode(i+2u);
  let d=encode(i+3u);
  let offset=(i+(i/cells)*cells)/4u;
  carry[offset]=vec4u(a.x,b.x,c.x,d.x);
  carry[offset+cells/4u]=vec4u(a.y,b.y,c.y,d.y);
}
`
}
