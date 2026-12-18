// Running bond for ordinary clay veneer. A 230 x 76 mm stretcher and
// nominal 10 mm joints produce 48.45 bricks per square metre. Draw each
// course continuously, including the breaks for doors and windows.
import * as T from '../../vendor/three/three.module.js'

export function veneerUV(p,l,r,a,c){
  // y is the building datum, even on the short return of a reveal.
  // Reserve a 128 metre vertical range per finish so the shader can
  // distinguish different firing lots without splitting a mesh batch.
  const phase=32+128*(((p?.rowSalt??p?.salt??0)&15)+(p?.modern?16:0))
  return [l,a+phase,r,a+phase,r,c+phase,l,c+phase]
}

const tools=`
  uniform sampler2D claySample;
  vec3 clayGrain(vec2 index){
    vec3 x=fract(index.yxy*vec3(.0871,.1803,.2297));
    x+=dot(x,x.yzx+19.641);
    return fract((x.xxy+x.yzz)*x.zyx);
  }
  // Integrate the joint over a pixel. Unlike smoothing the centre
  // alone this preserves its area where a line is narrower than a pixel.
  float jointCoverage(float d,float halfJoint,float radius){
    float lengthM=min(d+radius,halfJoint)-max(d-radius,-halfJoint);
    return max(0.,lengthM)/(2.*radius);
  }
`
const finish=`
  float clayKey=floor(vMapUv.y/128.);
  vec2 q=vec2(vMapUv.x,vMapUv.y-128.*clayKey-32.);
  bool recent=clayKey>=16.;
  float batch=mod(clayKey,16.);
  vec2 cell=vec2(.240,.086);
  vec2 aa=max(vec2(.00032),.5*fwidth(q));
  float detail=1.-smoothstep(.019,.061,aa.y);
  float fine=1.-smoothstep(.003,.019,max(aa.x,aa.y));
  vec2 wash=q+vec2(.0131,.2809)*batch;
  float coat=texture2D(map,wash*vec2(.831,1.183)).r-.4086;
  float pores=texture2D(map,wash.yx*vec2(3.847,4.139)).r-.4086;
  // Bedding joints meander slightly in old work. Sample the entire
  // face before folding into stretcher coordinates, so both bricks
  // bordering a mortar line share its exact position.
  vec2 t=q+vec2(.009*coat,.007*pores+.004*coat)*(recent?.39:1.);
  float row=floor(t.y/cell.y);
  t.x+=.12*mod(row,2.)+.013*fract(row*.781);
  vec2 id=floor(t/cell);
  vec3 kiln=clayGrain(id+vec2(47.71,11.63)*batch);
  vec2 centre=(fract(t/cell)-.5)*cell;
  vec2 d=.5*cell-abs(centre);
  float joint=.00489+clamp(pores*.007+coat*.006,-.0012,.001);
  float a=jointCoverage(d.x,joint,aa.x);
  float b=jointCoverage(d.y,joint,aa.y);
  a=mix(a,.04167,smoothstep(.042,.113,aa.x));
  b=mix(b,.11628,smoothstep(.016,.041,aa.y));
  float lime=1.-(1.-a)*(1.-b);
  float arris=min(d.x,d.y);
  float reveal=smoothstep(joint-.0027,joint+.0024,arris);
  float inset=1.-smoothstep(.0027,.0078,arris);
  float falloff=.001+max(aa.x,aa.y)*.35;
  float tooled=smoothstep(.001-falloff,.005+falloff,arris);
  float spotLot=recent?0.:step(9.5,batch);
  // A few faces carry a dark firing spot or a toasted end, particularly
  // on the warm postwar work. Keep a muted range on fresh machine faces.
  // Choose the interior of one of the scanned bricks independently for
  // each face, keeping the patina without repeating entire wall panels
  // or double-painting their old mortar joints.
  vec2 grid=vec2(5.,14.);
  vec2 sampleId=floor(kiln.zy*grid);
  vec2 phase=vec2(.442+.394*mod(sampleId.y,2.),.388);
  vec2 span=vec2(.619,.563)/grid;
  vec2 chip=(sampleId+phase)/grid+centre/cell*span;
  vec3 pigment=textureGrad(claySample,chip,dFdx(q)/cell*span,dFdy(q)/cell*span).rgb;
  float soot=clamp(.20-1.5*pigment.r,-.39,.169);
  float scorch=(1.-smoothstep(.031,.098,pigment.r))*spotLot;
  float flash=step(.915,kiln.x)*(recent?.117:.284)*kiln.z;
  vec3 raw=diffuseColor.rgb;
  float brightness=dot(raw,vec3(.273,.64,.087));
  float spread=recent?.227:batch<5.5?.331:.539;
  vec3 hue=mix(vec3(1.058,.97,.91),vec3(.923,1.049,1.144),kiln.y);
  float proof=detail*(1.-smoothstep(.042,.161,aa.x));
  vec3 face=mix(vec3(1.),hue*(1.012+spread*(kiln.x-.5)-flash),proof);
  face*=1.+clamp(1.062*coat+1.223*pores,-.289,.312);
  face*=1.-proof*(.269*scorch+.107*inset+soot*(recent?.462:1.123));
  vec3 neutral=mix(vec3(1.15,1.,.872),vec3(1.014,1.,.961),fract(batch*.452));
  float tone=recent&&batch>9.5?.286:batch<3.5?.398:batch<11.5?.687:.575;
  vec3 mortar=neutral*(.16*brightness+tone*sqrt(max(brightness,.0001)));
  mortar*=(.869+.147*tooled)*(1.+1.102*pores+.592*coat);
  // The far shell stores the average tint. Pull unresolved mortar and
  // brick variations back into this value as complete courses disappear.
  diffuseColor.rgb=mix(raw*face,mortar,lime*(.265+.735*proof));
  float relief=proof*reveal*(recent?.00139:.00215)
    +fine*(.0029*pores+.00196*coat-.00103*soot);
`

const normals=`
  // Screen derivatives of the relief yield true changes with the sun
  // direction. Scale by metres per fragment for grazing and close views.
  vec2 change=vec2(dFdx(relief),dFdy(relief));
  vec2 metric=max(vec2(.00031),vec2(length(dFdx(q)),length(dFdy(q))));
  normal=perturbNormalArb(-vViewPosition,normal,
    clamp(change/metric,vec2(-.714),vec2(.714)),faceDirection);
`

export function veneerMaterial(map,clay){
  const mat=new T.MeshStandardMaterial({
    vertexColors:true,roughness:.838,map,bumpMap:map
  })
  mat.customProgramCacheKey=()=> 'Auckland clay veneer'
  mat.onBeforeCompile=s=>{
    s.uniforms.claySample={value:clay}
    s.fragmentShader=tools+s.fragmentShader
      .replace('#include <map_fragment>','')
      .replace('#include <color_fragment>','#include <color_fragment>\n'+finish)
      .replace('#include <normal_fragment_maps>',normals)
  }
  return mat
}
