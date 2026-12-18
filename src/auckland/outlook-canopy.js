import {canopyTransition} from './canopy-transition.js'
import {hash} from './world.js'
import {palmSites} from './vegetation-palm-survey.js'
import {islandPalms,raisedPalms} from './vegetation-island-palms.js'
import {whorledCrowns} from './vegetation-norfolk.js'
import {groveData} from './outlook-vegetation-data.js'
import * as T from '../../vendor/three/three.module.js'
import {broadDaylight} from './outlook-sun.js'
import {lowSun} from './vegetation-horizon-light.js'
import {occupation} from './outlook-town.js'
import {canopyGLSL} from './canopy-calendar.js'

// Mean height of shoot density in each atlas cell, calculated by
// scripts/auckland/canopy-stands.mjs and checked against stands.bin.
export const canopyCentre=[
  .624,.694,.574,.691,.547,.426,.534,.775,
  .755,.547,.617,.456,.641,.614,.682,.637,
  .841,.880,.752,.679
]

// The four boughs leaving each pōhutukawa base, in millimetres from
// the shared walking model. Every row holds the base and tip
// of one taper (x, y, z and radius). See test/vegetation-outlook.mjs.
export const coastalForks=[
  [0,-689,0,390,-4,2119,-1064,83],
  [-74,17,-82,161,-807,1862,-1151,75],
  [100,40,47,193,1261,1530,507,75],
  [-13,-24,110,165,-1,2133,1449,84],
  [0,-689,0,342,989,2695,406,73],
  [-72,60,-66,167,-1117,1946,-862,59],
  [-3,-28,97,139,108,3054,1829,68],
  [89,-22,-39,123,1625,3202,-493,55]
]
// Use literal control points so the shader need not allocate a
// dynamically indexed array for every ray through the grove.
const forkSampling=coastalForks.slice(0,4).map((row,i)=>{
  const point=(r,j)=>'vec4('+r.slice(j,j+4).map(v=>(v*.001).toFixed(3)).join(',')+')'
  const pair=j=>'rock?'+point(coastalForks[i+4],j)+':'+point(row,j)
  return '  forkHit(base,ray,'+pair(0)+','+pair(4)+','+(i?'.782':'.887')+',joint);'
}).join('\n')

// Each instance is a measured plant. A single conservative quad bounds
// the camera or solar rays through a scaled and sheared 3D field of the
// corresponding walking model. The field stores the actual shoot and
// woody branch distributions separately, so a winter tree keeps all of
// its forks while it sheds leaves and its shadow changes accordingly.
const common=`
uniform vec3 sunlight;
uniform vec3 solarFlux;
uniform vec3 diffuseFlux;
uniform float groveLimit;
varying vec3 middle;
varying vec3 point;
varying vec3 extent;
varying vec4 frame;
varying vec3 lean;
varying vec4 form;
varying vec4 crown;
varying float apron;
varying vec4 cycle;
varying float treeSeed;
#ifndef CASTER
  varying vec4 canopyPigment;
#endif
`
const vertexShader=common+occupation+canopyGLSL+`
#ifndef CASTER
  uniform vec3 plantEye;
  uniform vec3 sunVector;
  uniform float weatherMode;
#endif
attribute vec4 stem;
attribute vec4 spread;
attribute vec4 kind;
attribute float groundDrop;
attribute vec2 survey;
const float canopyCentre[20]=float[20](${canopyCentre.join(',')});
void main(){
  float h=stem.w;
  float k=kind.x;
  // Whorled trees use the fourth byte for the original planting key.
  // Derive the variation in shape from position as in outlook-build.js.
  float salt=kind.w/255.;
  if(k==5.){
    vec2 grid=mod(floor(stem.xz*vec2(9.371,7.373)),256.);
    salt=mod(dot(grid,vec2(37.,11.)),256.)/255.;
  }
  float wet=mod(floor(kind.y/32.),2.);
  float grove=mod(floor(kind.y/16.),2.);
  float match=wet>.5?310.:h<1.5?47.:h<5.?77.:310.;
  bool measured=survey.x>.5;
  float angle=measured?(survey.x-1.)*.000095876726:kind.z*.02454369;
  vec3 root=(modelMatrix*vec4(stem.xyz,1.)).xyz;
  root.y+=.055;
  // The packed form codes in scripts/auckland/canopy-records.mjs come from
  // species(). Plane, lime and verge share 1, poplar uses 6, the
  // spreading and rock-bound forms of pōhutukawa share 9.
  cycle=treeCycle(root.xz);
  treeSeed=treePhase(root.zx+vec2(.5,1.5));
  if(k!=1.&&k!=6.)cycle.xyz=vec3(1.,0.,0.);
  // Short verge ornamentals share the later spring flush of the
  // walking sprays. The survey groups these with the avenue trees.
  if(k==1.&&h<7.&&treeSeed>.62){
    float late=canopyDay+26.*(treePhase(root.xz)-.5);
    if(late>218.)cycle.x=smoothstep(269.,302.,late);
  }
  if(k!=9.)cycle.w=0.;
  float gap=distance(root.xz,cameraPosition.xz);
  float visibility=1.;
  apron=.293+groundDrop*.25+.77*(1.-smoothstep(310.,961.,gap));
  float radius=clamp(.7*h+.3*max(spread.x,spread.y)*.1,1.,28.);
  float outer=groveLimit*mix(.724,1.,smoothstep(2.,7.,h));
  float keep=1.;
  #ifndef CASTER
    // Match the walking model at 97% of survey height. Measure from
    // the actual eye even when projecting the water reflection.
    float range=distance(plantEye,root+vec3(0.,h*.3492,0.));
    root.y-=min(18.,gap*gap*.000000059);
    // Continue to draw the measured silhouette while a district streams
    // in. Suppressing it before its walking mesh arrives leaves an empty
    // circle around a newly selected viewpoint.
    if(range<match+radius&&!resident(floor(stem.xz/60.)))match=-1.;
    if(match>0.)visibility=smoothstep(match-(match>80.?37.:14.),match,range);
    // Stagger the overlap with the 12 m stand layer in world space.
    // A screen-space threshold over a skyline reads as a mesh pattern
    // when a long lens resolves individual trees on the boundary.
    float fade=1.-smoothstep(outer*.832,outer,gap);
    float rank=fract(salt*5.487+.147)*.589;
    keep=sqrt(smoothstep(rank,rank+.411,fade));
    if(keep<.078||visibility<.0001){
      gl_Position=vec4(2.,2.,2.,1.);
      return;
    }
  #endif
  h*=sqrt(keep);
  bool palm=k==7.||k==8.;
  bool tall=k==5.||k==4.||k==6.;
  float high=fract(4.473*salt)-.5;
  float center=canopyCentre[int(survey.y)];
  center+=high*(palm?.052:k==2.?.144:k==9.?.117:tall?.094:.083);
  vec2 axes=max(vec2(.29),spread.xy*.1)*keep;
  extent=vec3(axes.x,h,axes.y);
  // Segmented survey radii follow the map axes. Fitted avenue and
  // architectural crowns use local radii. Keep the order of rotation
  // and anisotropic scaling identical to treeAxes() in vegetation-packet.
  float c=cos(angle),s=sin(angle);
  mat2 map=mat2(modelMatrix[0].xz,modelMatrix[2].xz);
  vec2 ratio=measured?axes/axes.yx:vec2(1.);
  frame=vec4(map*vec2(c,-s*ratio.x),map*vec2(s*ratio.y,c));
  lean=mat3(modelMatrix)*vec3((spread.z-128.)/12.,0.,(spread.w-128.)/12.)*keep;
  middle=root+vec3(0.,h*.5,0.)+lean*.639;
  #ifdef CASTER
    vec3 front=sunlight;
  #else
    vec3 front=normalize(cameraPosition-middle);
  #endif
  vec3 across=normalize(vec3(front.z+.00001,0.,-front.x));
  vec3 vertical=cross(front,across);
  vec2 planar=measured?transpose(map)*across.xz:
    vec2(dot(across.xz,frame.xy),dot(across.xz,frame.zw));
  float widthM=length(axes*planar)*1.313+.163+abs(dot(lean,across))*.652;
  float heightM=length(axes*planar.yx)*1.313+.163+abs(dot(lean,front))*.65;
  float ry=h*.586*vertical.y+heightM*abs(front.y);
  vec3 centre=root+vec3(0.,h*.509,0.)+lean*.61;
  point=centre+across*(position.x*widthM)+vertical*(position.y*(ry+.274));
  float grade=mix(.653,1.174,mod(kind.y,16.)/15.)*(1.-.108*grove);
  #ifndef CASTER
    bool pine=k==4.||k==5.;
    bool deciduous=k==1.||k==6.;
    vec3 green=mix(vec3(.035,.081,.034),vec3(.148,.221,.052),.731*salt+.112);
    if(k==2.||k==3.)green=mix(green,vec3(.036,.086,.043),.499);
    if(k==9.)green=mix(green,vec3(.042,.077,.049),.594);
    if(pine)green=mix(vec3(.034,.068,.032),vec3(.066,.118,.052),salt);
    if(k==5.){
      // The needle pigment and measured light follow treePacket().
      // The two whorl profiles share the same optical response.
      float tint=mod(kind.w,19.)*.017-.124;
      grade=clamp(.58+.027*mod(kind.y,16.),.63,.963)*(1.-.04*grove);
      green=vec3(.069,.083,.021)*vec3(.793+tint,1.,1.013-.618*tint);
    }
    if(k==10.)green=vec3(.079,.134,.052);
    if(palm)green*=vec3(1.123,1.123,.763);
    // The walking spray atlas carries most of the colour variation.
    // Keep some tree-to-tree hue variation on top of the optical mean,
    // without tinting an entire crown yellow or nearly black.
    float daylight=mix(1.,smoothstep(.039,.492,sunVector.y),weatherMode);
    if(palm||pine||k>=10.)daylight=0.;
    float tint=(salt-.5)*.306;
    vec3 dye=deciduous?vec3(.113,.146,.028):k==9.?vec3(.107,.127,.066):
      k==0.?vec3(.101,.148,.041):vec3(.093,.121,.031);
    dye*=vec3(1.+tint,1.,1.-.618*tint);
    if(deciduous)dye*=vec3(1.+.551*cycle.y,1.+.267*cycle.y,1.+.298*cycle.y);
    green=mix(green,dye,daylight*.792);
    daylight*=deciduous?.872+.558*cycle.y:k==0.?.486:k==9.?1.357:1.247;
    canopyPigment=vec4(green,daylight);
  #endif
  form=vec4(k,grade,salt,survey.y);
  crown=vec4(h,center,kind.w,visibility);
  gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
}
`
const fragmentShader=common+`
uniform mat4 projectionMatrix;
uniform highp sampler3D stands;
uniform sampler2D branches;
#ifndef CASTER
  ${canopyTransition}
#endif
vec2 woody(vec2 index,vec2 uv,float lod){
  index.x=mod(index.x,16.);
  return textureLod(branches,(index+uv)*vec2(.0625,.08333333),lod).rg;
}
void scaffold(vec3 p,vec3 v,bool narrow,float pixel,inout float depth){
  // The branch model lives in the canonical 10.3 m frame before the
  // measured footprint, lean and trunk position are applied. Interpolate
  // between its elevation and azimuth views in that same frame.
  vec3 scale=vec3(3.861004,10.30928,3.861004);
  vec3 base=p*scale;
  vec3 direction=v*scale;
  float lengthM=length(direction);
  vec3 eye=-direction/lengthM;
  vec3 across=normalize(vec3(eye.z+.000001,0.,-eye.x));
  vec3 up=cross(eye,across);
  vec2 uv=.5+vec2(dot(base,across),dot(base,up))*.078125;
  if(max(abs(uv.x-.5),abs(uv.y-.5))>.486)return;
  vec2 index=vec2(atan(eye.x,eye.z)*2.546479,clamp(1.+asin(clamp(eye.y,-1.,1.))*2.546479,0.,4.999));
  if(narrow)index.y+=6.;
  vec2 w=smoothstep(vec2(.346),vec2(.654),fract(index));
  vec2 ij=floor(index);
  float resolution=pixel*9.842*min(3.861/min(extent.x,extent.z),14.3/extent.y);
  float lod=clamp(log2(max(.5,resolution))-.719,.0,3.);
  vec2 m=mix(mix(woody(ij,uv,lod),woody(ij+vec2(1.,0.),uv,lod),w.x),
             mix(woody(ij+vec2(0.,1.),uv,lod),woody(ij+vec2(1.),uv,lod),w.x),w.y);
  // The atlas stores coverage directly. Sharpen only when a twig
  // is magnified and keep its true mean coverage at distance.
  uvec2 tile=uvec2(gl_FragCoord.yx);
  uint bits=tile.x+tile.y*65536u;
  bits=(bits^(bits>>16u))*0x7feb352du;
  bits=(bits^(bits>>15u))*0x846ca68bu;
  bits^=bits>>16u;
  float rank=float(bits>>8u)*(1./16777216.);
  float cover=m.x;
  #ifndef CASTER
    // Keep this test independent of the crown transition.
    rank=fract(rank+canopySample.z*.4774648293);
    float crisp=smoothstep(.146,.694,m.x);
    cover=mix(crisp,m.x,smoothstep(.29,1.36,resolution));
  #endif
  if(m.x>.002&&cover>rank)
    depth=(dot(base,eye)-12.8*(m.y/m.x-.5))/lengthM;
}

#ifndef CASTER
// Find the closest point on the projected limb. A rounded cross
// section yields both the front depth and the local normal.
void forkHit(vec3 base,vec3 ray,vec4 a,vec4 b,float gauge,inout vec4 joint){
  vec3 stem=b.xyz-a.xyz;
  vec3 axis=stem-ray*dot(stem,ray);
  float along=clamp(dot(base-a.xyz,axis)/max(.00001,dot(axis,axis)),0.,1.);
  vec4 centre=mix(a,b,along);
  vec3 diff=centre.xyz-base;
  float t=dot(diff,ray);
  vec3 delta=t*ray-diff;
  float r=centre.w*gauge;
  float d=r*r-dot(delta,delta);
  float edge=sqrt(max(0.,d));
  if(d>0.&&t-edge<joint.w)joint=vec4(delta-edge*ray,t-edge);
}
// A low coastal fork spreads beyond a single tube. The joint
// positions use the same growth frame as the winter silhouette.
void lowBoughs(vec3 p,vec3 v,float slot,inout float depth,inout vec3 gradient){
  vec3 scale=vec3(3.861004,10.30928,3.861004);
  vec3 base=(p+vec3(0.,.5,0.))*scale;
  vec3 direction=v*scale;
  float invLength=inversesqrt(dot(direction,direction));
  vec3 ray=direction*invLength;
  vec4 joint=vec4(0.,0.,0.,1e4);
  bool rock=slot==15.;
${forkSampling}
  if(joint.w<1e4){
    depth=joint.w*invLength;
    gradient=joint.xyz*scale;
  }
}
#endif
uniform highp sampler3D tufts;
#ifndef CASTER
  uniform float wetness;
  ${broadDaylight}
  ${lowSun}
#endif
// Sample the individual cell in the crown atlas. The extra air
// between crowns leaves a guard band for both mip levels in use.

const vec3 toGrid=vec3(.3360215,.8196721,.3360215);
const vec3 gridCentre=vec3(.5,.489836,.5);
void main(){
  mat3 toStand=mat3(frame.x,0.,frame.z,0.,1.,0.,frame.y,0.,frame.w);
  #ifdef CASTER
    const float pixel=1.05;
    vec3 ray=-sunlight;
  #else
    vec3 ray=normalize(point-cameraPosition);
    float range=distance(point,cameraPosition);
    float pixel=length(fwidth(point))*.548;
    if(crown.w<.9999&&canopyRank()>=crown.w)discard;
  #endif
  float k=floor(form.x+.5);
  float seed=form.z;
  float h=crown.x;
  float mid=crown.y;
  bool palm=k==7.||k==8.;
  bool pine=k==4.||k==5.;
  bool deciduous=k==1.||k==6.;
  vec3 shear=toStand*lean*(1.27835/h);
  vec3 o=toStand*(point-middle);
  vec3 d=toStand*ray;
  vec3 p=(o-shear*o.y)/extent;
  vec3 v=(d-shear*d.y)/extent;
  // Keep older cached 12- and 16-form volumes usable until refreshed.
  int width=textureSize(stands,0).x;
  bool extended=width>144;
  float columns=width>192?5.:extended?4.:3.;
  float slot=form.w<4.*columns?floor(form.w+.5):k;
  bool whorls=extended&&k==5.;
  #ifdef CASTER
    const bool coastal=false;
  #else
    bool coastal=k==9.;
  #endif
  vec3 atlasScale=vec3(1./columns,.5,.5);
  vec3 cell=vec3(mod(slot,columns),mod(floor(slot/columns),2.),floor(slot/(2.*columns)));
  vec3 block=(cell+gridCentre)*atlasScale;
  vec3 rate=toGrid*atlasScale;
  // A taper from just below the terrain to the first branches keeps
  // very slim trunks continuous where they span only a few pixels.
  float contact=1e5;
  float wood=0.;
  vec3 gradient=vec3(0.,1.,0.);
  #ifndef CASTER
    float norm=max(.187,min(min(extent.x,extent.z),.45*extent.y));
    float footprint=clamp(pixel/norm,.001,1.);
    float resolved=1.-smoothstep(.028,.163,footprint);
    float detail=1.-smoothstep(.036,.332,footprint);
    float stem=clamp(.042+.014*seed+.009*float(k==9.)+.008*min(1.,footprint*19.),.03,.083);
    float tt=clamp(-dot(p.xz,v.xz)/max(.000001,dot(v.xz,v.xz)), -64.,64.);
    vec3 axis=p+tt*v;
    float rr=stem*(.92-.517*axis.y);
    float topLimit=deciduous?-.477:coastal?-.536:mid-.584;
    if(deciduous){
      // Measured taper to the first fork of the poplar and plane
      // scaffold. The lower trunk stays round at walking distances.
      bool column=k==6.;
      float along=clamp((axis.y+.5)*10.30928+.689,0.,column?2.186:2.631)/(column?2.186:2.631);
      vec2 offset=(column?vec2(.081,-.044):vec2(-.063,-.245))*(.259*along);
      tt+=dot(offset,v.xz)/max(.000001,dot(v.xz,v.xz));
      axis=p+tt*v;
      axis.xz-=offset;
      rr=(column?.256-.095*along:.368-.182*along)*.233+.004*min(1.,footprint*9.);
      topLimit=column?-.354:-.323;
    }
    if(k==0.||k==2.||k==3.){
      // Cross-sections of the walking forms beneath their first fork.
      // Keep a slight lean and the same taper under the optical crown,
      // especially the long exposed column of a mature podocarp.
      float t=clamp(axis.y+.5,0.,k==3.?.41:.17);
      vec2 drift=k==3.?vec2(-.002,.002)-vec2(.054,.052)*t:
        k==2.?vec2(.014,-.016)+vec2(.077,-.201)*t:
          vec2(-.004,-.009)-vec2(.078,.199)*t;
      tt+=dot(drift,v.xz)/max(.000001,dot(v.xz,v.xz));
      axis=p+tt*v;
      axis.xz-=drift;
      rr=k==3.?.055-.054*t:k==2.?.051-.105*t:.068-.118*t;
      rr+=.006*min(1.,footprint*11.);
      topLimit=min(topLimit,k==3.?.037:k==2.?-.271:-.232);
    }
    if(k==7.){
      // Match the shaft beneath each fan and the characteristic sweep
      // of the two feather palms, in the growth model's local axes.
      bool fan=slot==16.||slot==17.;
      float joint=fan?(slot==17.?.879:.84):slot==7.?.719:slot==18.?.529:.328;
      float u=clamp((axis.y+.5)/joint,.0,1.);
      vec2 displace=fan?vec2(.049*min(1.,u*1.47),u*(.118-.108*u)):
        (slot==7.?vec2(.0028,.0818):slot==18.?vec2(-.0198,.0502):vec2(.0001,.05394))*u*(.273+.727*u);
      tt+=dot(displace,v.xz)/max(.000001,dot(v.xz,v.xz));
      axis=p+tt*v;
      axis.xz-=displace;
      rr=(slot==7.?.089:fan?.068:slot==18.?.065:.0523)*(1.09-.117*u)+.032*(1.-smoothstep(.0,.112,u));
      topLimit=joint-.48;
    }
    float diff=rr*rr-dot(axis.xz,axis.xz);
    if(k<10.&&diff>0.&&axis.y<topLimit&&axis.y>-.5-apron/h){
      contact=tt-sqrt(diff/max(.000001,dot(v.xz,v.xz)));
      gradient=vec3(axis.xz+(contact-tt)*v.xz,.003).xzy/extent;
      wood=1.;
    }
  #endif
  float needles=extended?(k==4.?1.117:slot==13.?.964:1.272):1.743;
  float fronds=k==8.?4.537:slot>=18.?1.752:slot>=16.?1.127:width>192?1.437:2.6;
  float leafPower=palm?fronds:pine?needles:slot==14.?1.244:1.;
  vec4 hit=vec4(0.);
  vec3 salt=vec3(seed,seed*1.347,.23);
  if(cycle.x>.002){
    const int count=7;
    #ifdef CASTER
      float phase=.5;
      float threshold=.898;
      float lod=1.02;
      float timber=.6;
      vec3 bend=vec3(0.);
    #else
      vec3 centre=p-v*(dot(p,v)/dot(v,v));
      vec3 local=centre*vec3(1.,2.42,1.);
      vec4 spread=textureLod(tufts,local*.139+salt,.0);
      vec4 twig=textureLod(tufts,local*.526+salt.zxy,.3*(1.-detail));
      vec4 shoot=textureLod(tufts,local*1.77+salt.yzx,.81*(1.-resolved));
      float phase=.5+(spread.r-.5)*.48+.39*(twig.r-.5);
      float threshold=clamp(1.204+.835*(spread.r-.5)+1.484*(twig.r-.5)
        +3.224*(shoot.r-.5)*detail,.112,2.49);
      // Large texel footprints are blurred into continuous sprays.
      // Select the integrated mip per tree near its four-pixel radius.
      float lod=step(.371+.241*seed,1.-detail);
      float jitter=1.+.457*(twig.r-.5)+1.136*(shoot.r-.5);
      float timber=.652*max(.03,jitter);
      threshold*=mix(.787,1.,cycle.x);
      vec3 bend=((spread.gba-.5)*.753+(twig.gba-.5)*.287+(shoot.gba-.5)*.184*detail)
        *vec3(1.,.404,1.)*(k==7.?.254:k==8.?.673:k==4.?.584:k==5.?.443:1.)*mix(.131,1.,cycle.x);
      if(whorls)bend.y*=.17;
      if(coastal)bend*=.658;
    #endif
    // Displace the ray before intersecting the cell. Offsetting just
    // the samples could draw shoots from the next species in the atlas.
    vec3 head=p+bend;
    vec3 inv=1./(v+mix(vec3(-1e-7),vec3(1e-7),step(vec3(0.),v)));
    float low=k==11.?-.57:k==1.?-.212:k==6.?-.349:-.534;
    #ifndef CASTER
      float lowSpray=palm?-.181:k==3.?-.161:slot==12.?-.258:
        k==11.?-.57:k==4.?-.316:k==9.?-.422:-.398;
      if(k==7.)lowSpray=slot==17.?.112:slot==16.?.07:-.077;
      if(coastal)lowSpray=slot==15.?-.246:-.358;
      low=max(low,lowSpray);
    #endif
    vec3 a=(vec3(-1.284,low,-1.284)-head)*inv;
    vec3 b=(vec3(1.284,.565,1.284)-head)*inv;
    vec3 lo=min(a,b),hi=max(a,b);
    float t0=max(lo.x,max(lo.y,lo.z)),t1=min(hi.x,min(hi.y,hi.z));
    // Bound the occupied part of the atlas before marching. Keep the
    // lower shaft in the solar view. The eye has an analytic stem, so
    // its rays need only traverse the part carrying foliage.
    #ifdef CASTER
      float core=.041,vertical=2.188;
    #else
      float core=deciduous?.102:palm?.214:.027;
      float vertical=deciduous||palm?2.873:2.221;
    #endif
    if(k==11.){core=-.054;vertical=1.817;}
    float bound=k==2.?2.157:k==10.||k==6.?1.965:1.884;
    vec3 profile=vec3(1.,vertical,1.);
    vec3 origin=(head-vec3(0.,core,0.))*profile;
    vec3 direction=v*profile;
    float speed2=dot(direction,direction);
    float nearT=-dot(origin,direction)/speed2;
    vec3 nearest=origin+direction*nearT;
    float rr=bound-dot(nearest,nearest);
    float halfChord=sqrt(max(0.,rr)/speed2);
    t0=max(t0,nearT-halfChord);
    t1=min(t1,nearT+halfChord);
    if(t1>t0&&t0<contact){
      float dt=(t1-t0)/float(count);
      vec3 step3=v*dt;
      float gain=length(step3*toGrid)*48.;
      vec3 pos=head+v*(t0+phase*dt);
      float depth=0.;
      for(int j=0;j<count;j++){
        vec3 uv=block+rate*pos;
        // Resolve individual Norfolk pine shelves in the vertical
        // direction, using both halves of the current optical slab.
        float turn=.0;
        if(whorls&&lod<.5){
          float layer=uv.y*96.;
          turn=2.*fract(layer)-1.;
          uv.y=(floor(layer)+.5)/96.;
        }
        vec4 sample0=textureLod(stands,uv,lod);
        if(whorls){
          float edge=turn<.0?sample0.r:sample0.a;
          float shoot=lod<.5?mix(sample0.b,edge,abs(turn)):
            dot(sample0.rba,vec3(.25,.5,.25));
          sample0.rba=vec3(1.,slot==13.?.49:.45,.491)*shoot;
        }
        float foliage=leafPower*cycle.x*sample0.r;
        float bark=deciduous||coastal?0.:sample0.g*timber;
        float mass=gain*(foliage+bark);
        if(depth+mass>threshold){
          float t=t0+dt*(float(j)+clamp((threshold-depth)/max(mass,.001),.0,1.));
          if(t<contact){
            contact=t;
            wood=step(foliage,bark);
            hit=sample0;
            gradient=vec3(pos.x,2.7*(pos.y-mid+.5),pos.z);
          }
          break;
        }
        depth+=mass;
        pos+=step3;
      }
    }
  }
  #ifndef CASTER
    if(coastal&&contact>1e4){
      lowBoughs(p,v,slot,contact,gradient);
      wood=1.;
    }
  #endif
  if(deciduous&&contact>1e4){
    scaffold(p,v,k==6.,pixel,contact);
    #ifndef CASTER
      // Leave the base to the explicit taper, with overlap for the joint.
      if(contact<1e4&&p.y+contact*v.y<(k==6.?-.373:-.342))contact=1e5;
    #endif
    wood=1.;
    gradient=vec3(-d.x,.123,-d.z);
  }
  if(contact>1e4)discard;
  vec3 surface=point+ray*contact;
  vec4 clip=projectionMatrix*viewMatrix*vec4(surface,1.);
  if(clip.w<=.0)discard;
  gl_FragDepth=.5+.5*(clip.z/clip.w);
  #ifdef CASTER
    gl_FragColor=vec4(1.);
  #else
    vec3 q=p+v*contact;
    float top=clamp(.5+q.y,.0,1.);
    // Fine fissures follow the trunk. As the stem narrows to a
    // few pixels, converge to the average spray frequency.
    vec3 spot=q*mix(vec3(.144,.293,.144),vec3(.872,.123,.872),wood*resolved)+salt.zxy;
    vec4 spray=textureLod(tufts,spot,.0);
    vec4 leaflets=textureLod(tufts,spot*2.417+salt,.53*(1.-detail));
    vec4 fine=textureLod(tufts,spot*7.48+salt.yzx,1.02*(1.-resolved));
    float scatterMask=fine.r;
    float leaf=leaflets.r;
    float fleck=spray.r*.556+leaflets.r*.444;
    vec3 shadeHead=vec3(gradient.x,gradient.y/2.7+mid-.5,gradient.z);
    gradient.y-=dot(shear,gradient);
    vec3 macro=normalize(gradient);
    vec3 tuft=(spray.gba-.5)*1.442+(leaflets.gba-.5)*(1.06+.57*detail);
    tuft+=(fine.gba-.5)*(1.087*resolved);
    vec3 n=wood<.5?macro*(.741+.278*spray.r)-tuft*1.18:macro-(spray.gba-.5)*vec3(.461,.082,.461)*resolved;
    vec3 normal=normalize(transpose(toStand)*n);
    float direct=dot(normal,sunlight);
    float edge=clamp(hit.r*.77,.0,1.);
    float beam=longShadow(surface,normal);
    float lit=beam*max(0.,direct+.077)+(1.-beam)*.021;
    vec3 colour;
    if(wood>.5){
      float fraction=clamp((o.y+contact*d.y)/h+mid,0.,1.);
      float grain=.565+.533*leaflets.r+.344*fine.r;
      if(palm)grain*=.861+.113*cos(42.*(o.y+contact*d.y));
      vec3 bark=palm?vec3(.187,.16,.116):k==9.?vec3(.081,.067,.055):
        mix(vec3(.069,.063,.051),vec3(.173,.147,.119),seed);
      if(k==0.||k==2.||k==3.){
        bark=k==3.?vec3(.179,.092,.038):k==2.?vec3(.108,.062,.025):vec3(.151,.087,.039);
        grain*=.787+.319*seed+.162*(spray.r-.5);
      }
      if(deciduous||pine)bark*=vec3(1.582,1.205,.639);
      if(k==5.){
        float tint=mod(crown.z,19.)*.017-.124;
        bark=vec3(.161,.09,.057)*vec3(1.+tint,1.,1.-.37*tint);
        grain*=.864+mod(crown.z,8.)*.049;
      }
      if(k==9.)bark*=vec3(1.527,1.139,.832);
      float canopyShadow=1.-smoothstep(.2,mid+.153,fraction)*(.106+.336*cycle.x);
      colour=bark*canopyShadow*grain*(vec3(.199,.239,.299)*diffuseFlux+vec3(.66,.627,.548)*lit*solarFlux);
    }else{
      vec3 green=canopyPigment.rgb;
      float daylight=canopyPigment.a;
      // Yellow plane and lime foliage becomes copper toward leaf
      // fall. Coastal flowers occur in small red, sunward clusters.
      if(cycle.y>0.){
        float russet=clamp(.31+.67*treeSeed+.29*(fleck-.5)-(k==6.?.65:.0)+(h<7.?.13:.0),.0,1.);
        vec3 change=mix(vec3(3.08,1.07,.433),vec3(2.23,.395,.283),russet);
        float turn=smoothstep(.05,.95,cycle.y+.5*(fleck-.5)*cycle.y);
        green*=mix(vec3(1.),change,turn);
      }
      green*=mix(vec3(1.),vec3(1.256,1.20,.902),cycle.z);
      if(cycle.w>0.){
        float flower=clamp(.08+.17*seed,.0,1.)*smoothstep(.37,.868,top);
        float dust=.321*spray.r+.484*leaflets.r+.195*fine.r;
        float blossom=mix(flower,smoothstep(.657,.717,dust)*smoothstep(.185,.73,top),detail);
        green=mix(green,vec3(.411,.019,.018),cycle.w*blossom);
      }
      green*=form.y;
      vec3 toward=toStand*sunlight;
      // Take one footprint-averaged sample a few voxels towards the
      // sun, using the same shear and metric as the eye ray. Keep the
      // filter inside this cell when the tip projects clear of the tree.
      vec3 travel=(toward-shear*toward.y)*toGrid/extent;
      vec3 uv=gridCentre+shadeHead*toGrid+normalize(travel)*.089;
      uv=(cell+clamp(uv,vec3(.021),vec3(.979)))*atlasScale;
      float layer=textureLod(stands,uv,1.).r*cycle.x;
      float coverShade=clamp(.308+.643*exp2(-4.87*layer)+.447*(spray.r-.5),.362,1.142);
      float tissue=palm?.857:clamp(.547+.766*hit.b/max(.003,hit.r),.61,1.41);
      float flow=tissue*(.237+.954*fleck+.351*scatterMask)*(1.+resolved*.886*(fine.r-.5));
      float forward=pow(max(dot(ray,sunlight),0.),4.2);
      vec3 diffuse=vec3(.237,.321,.432)*(.646+.598*top);
      vec3 beamTint=vec3(1.776,1.694,1.372)*(lit*(.27+.944*top)*coverShade);
      vec3 scatter=vec3(.369,.436,.148)*forward*(.25+beam)*(.41+.82*top);
      // A voxel contains many leaf orientations. The exposed upper
      // surface sees the whole sky. Some light reaches the camera even
      // when the average face of a spray points away from the sun.
      float opening=smoothstep(.297,.839,top);
      diffuse*=1.+daylight*(.694*opening-.306);
      float back=max(.0,-direct);
      float leafThrough=daylight*(.204+.198*back)*(.019+.981*beam)*(.273+1.19*top);
      scatter+=vec3(.997,1.,.759)*leafThrough*(.529+.717*coverShade);
      // Average leaf orientation survives in the alpha channel.
      // Use the same wet cuticle response as the walking sprays,
      // softened across the many blades in one optical sample.
      float upper=clamp(hit.a/max(.002,hit.r),.0,1.);
      vec3 halfway=sunlight-ray;
      halfway*=inversesqrt(max(.001,dot(halfway,halfway)));
      float sheen=pow(max(0.,dot(normal,halfway)),14.+9.*wetness);
      float edgeView=1.-clamp(-dot(halfway,ray),.0,1.);
      float gloss=(.011+.016*wetness)*sheen*beam*max(0.,direct);
      gloss*=1.+3.57*edgeView*edgeView*edgeView*edgeView;
      beamTint*=1.-.119*wetness;
      vec3 glint=vec3(gloss)*(.63+.69*upper);
      colour=(green*(diffuse*diffuseFlux+(beamTint+scatter)*solarFlux)+glint*solarFlux)*flow*(.751+.311*leaf+.136*spray.r);
      if(wetness>.001){
        float sky=smoothstep(.05,.84,reflect(ray,normal).y)*(.536+.352*top+.258*upper);
        float incident=1.-clamp(-dot(normal,ray),0.,1.);
        float rim=incident*incident;
        colour+=vec3(.76,.873,1.)*diffuseFlux*(.004+.022*rim*rim)*sky*wetness;
      }
      // Sample just beyond the nearest layer of leaves, still inside the
      // shadow of neighbouring crowns. Short trees do not peek through a
      // taller canopy, even where a narrow beam hits the upper branches.
      float dawn=grazingDaylight()*(1.-smoothstep(738.,min(1627.,groveLimit*.86),range));
      if(dawn>.001){
        float alignment=dot(macro,normalize(toward));
        float shell=smoothstep(2.68,11.43,h);
        float aperture=longShadow(surface+sunlight*min(4.25,h*.339)+vec3(0.,min(3.126,h*.271),0.),vec3(0.,1.,0.));
        float porous=.337*(fleck-.5)+.449*(fine.r-.5)*resolved+.241*(scatterMask-.5);
        float sky=clamp(.332*top+.374*(.5+.5*macro.y)+.187*(.5+.5*alignment)+porous,.0,1.);
        float exposed=.441*top+.123*(1.-edge)+.463*(.5+.5*alignment)+porous;
        float gap=smoothstep(.528,.974,exposed);
        float facing=smoothstep(-.813,.627,direct);
        float halo=(.174+.826*facing)*gap*(.057+.943*aperture);
        float vitality=.396+.436*sky+.294*leaflets.r;
        float soft=.536+.464*max(shell,beam);
        float scatterAngle=leafForward(ray);
        vec3 room=green*diffuse*diffuseFlux*flow*(.751+.311*leaf+.136*spray.r);
        vec3 edgeLight=room*skyWindow(scatterAngle)*(grazingSky(sky,aperture)*vitality)+transmittedLeaf(scatterAngle)*halo;
        colour+=dawn*(soft*edgeLight-room);
      }
      if(!palm&&!pine)colour=leafOvercast(colour,green,wetness);
    }
    gl_FragColor=vec4(colour,1.);
  #endif
}`
function field(){
  const n=48,data=new Uint8Array(n**3*4)
  let state=11137
  for(let i=0;i<data.length;i+=4){
    state=Math.imul(state,1664525)+1013904223
    data[i]=state>>>24
  }
  // Keep the gradient periodic so the shading of large crowns never
  // changes at a texture boundary. A single fetch supplies both density
  // and a smooth surface normal for each level of leaf detail.
  const sample=(x,y,z)=>data[4*((x+n)%n+n*((y+n)%n+n*((z+n)%n)))]
  for(let z=0,k=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++,k+=4){
    data[k+1]=(255+sample(x+1,y,z)-sample(x-1,y,z))>>1
    data[k+2]=(255+sample(x,y+1,z)-sample(x,y-1,z))>>1
    data[k+3]=(255+sample(x,y,z+1)-sample(x,y,z-1))>>1
  }
  const t=new T.Data3DTexture(data,n,n,n)
  t.format=T.RGBAFormat
  t.generateMipmaps=true
  t.minFilter=T.LinearMipmapNearestFilter
  t.magFilter=T.LinearFilter
  t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping
  t.needsUpdate=true
  return t
}
export function groveMaterials(uniforms,range,active=true){
  const stands={value:null},branches={value:null}
  const shoots=active&&groveData('stands').then(data=>{
    const width=data.length/(96*96*4)
    if(width!==240&&width!==192&&width!==144)throw Error('Invalid Auckland crown volume')
    const t=stands.value=new T.Data3DTexture(data,width,96,96)
    t.format=T.RGBAFormat
    t.generateMipmaps=true
    t.minFilter=T.LinearMipmapNearestFilter
    t.magFilter=T.LinearFilter
    t.needsUpdate=true
  })
  const wood=active&&groveData('branches').then(data=>{
    if(data.length!==2048*1536*2)throw Error('Invalid Auckland twig samples')
    const t=branches.value=new T.DataTexture(data,2048,1536,T.RGFormat)
    t.generateMipmaps=true
    t.minFilter=T.LinearMipmapLinearFilter
    t.magFilter=T.LinearFilter
    t.needsUpdate=true
  })
  const ready=Promise.all([shoots,wood])
  const canopyDay=uniforms.canopyDay??{value:32}
  const wetness=uniforms.wetness??{value:0}
  const render=new T.ShaderMaterial({uniforms:{...uniforms,branches,stands,canopyDay,wetness,tufts:{value:field()},groveLimit:{value:range}},vertexShader,fragmentShader})
  const cast=new T.ShaderMaterial({uniforms:{sunlight:uniforms.sunlight,canopyDay,stands,branches},defines:{CASTER:1},vertexShader,fragmentShader,colorWrite:false})
  return {render,cast,ready}
}
// The compact sheet groups feather and fan palms together. A measured
// fan keeps its placement seed even when a verge moves its foot. Match
// both height and bearing near the original return, then distinguish the
// two feather-palm sizes using the survey or woodland generation key.
const palmProfiles=new Map(),norfolkProfiles=new Map()
function indexProfile(profiles,x,z,h,key,profile){
  const yaw=Math.round(key*.00421*128/Math.PI)&255
  const id=256*Math.round(h*4)+yaw
  if(!profiles.has(id))profiles.set(id,[])
  profiles.get(id).push([x,z,profile])
}
for(const [x,z,h,,,,datePalm] of palmSites){
  if(!datePalm)indexProfile(palmProfiles,x*.01,z*.01,h*.1,hash(x*.01,z*.01,1193),h>165?17:16)
}
for(const [x,z,h,,,,form] of raisedPalms)indexProfile(palmProfiles,x,z,h,hash(x,z),form==='plume'?18:16)
// A sparse arching crown projects about the same area as the mature
// feather palm. Reuse its distant stand without an extra atlas layer.
for(const [i,j,h,form] of islandPalms){
  const x=i+.5,z=j+.5
  indexProfile(palmProfiles,x,z,h*.2,hash(x,z),form==='plume'?18:form==='fan'?16:7)
}
// The laser profile can distinguish an open upper whorl from a dense
// upper tier on specimens of the same height. Preserve that assignment
// through the single form byte and small trunk clearance shifts.
for(const [i,j,h,slot] of whorledCrowns){
  const x=i+.5,z=j+.5,key=hash(x,z)
  indexProfile(norfolkProfiles,x,z,h*.2,key,{slot:slot??(h>=140?13:5),phase:key%152})
}

function measuredProfile(profiles,x,z,h,turn){
  // A quarter-metre height and an eight-bit packed bearing.
  const sites=profiles.get(h*1024+turn)
  if(sites)for(const [u,v,profile] of sites)
    if(Math.abs(u-x)<4&&Math.abs(v-z)<4)return profile
}

function palmProfile(x,z,h,flags,turn,key){
  const slot=measuredProfile(palmProfiles,x,z,h,turn)
  if(slot)return slot
  if(!(flags&16)&&!(key&&key%3))return 7
  if(!key){
    // Woodland infills kept the hash of their original 4 m cell.
    const cell=hash(Math.floor(x/4)*4+2,Math.floor(z/4)*4+2,2431)
    if((Math.round(cell*.00421*128/Math.PI)&255)===turn)key=cell
  }
  return h<3.8||key&&key%7<4?19:18
}

export function crowns(section,material){
  const {i,j,trees}=section
  const g=new T.InstancedBufferGeometry()
  g.setIndex([0,1,2,0,2,3])
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  for(const [name,values] of Object.entries(trees))g.setAttribute(name,new T.InstancedBufferAttribute(values,4))
  g.instanceCount=trees.stem.length/4
  g.setAttribute('groundDrop',new T.InstancedBufferAttribute(new Uint8Array(g.instanceCount).fill(4),1))
  // Recover the high-precision orientation only when the original
  // half-metre survey cell and its encoded angular checksum both agree.
  // Zero denotes an explicit or relocated crown with a packed bearing.
  const survey=new Uint16Array(2*g.instanceCount)
  let low=1e4,top=-1e4
  for(let k=0,t=0;k<trees.stem.length;k+=4,t+=2){
    const x=trees.stem[k],y=trees.stem[k+1],z=trees.stem[k+2],h=trees.stem[k+3]
    const form=trees.kind[k],flags=trees.kind[k+1]
    let measuredKey=0
    if(Number.isInteger(x+.5)&&Number.isInteger(z+.5)){
      const key=hash(x,z),turn=key*(.00421/(2*Math.PI))
      const angle=turn-Math.floor(turn)
      if((Math.round(angle*256)&255)===trees.kind[k+2]){
        survey[t]=1+Math.round(angle*65534)
        measuredKey=key
      }
    }
    // Recover the walking variants that share one packed form code.
    if(form===5){
      const measured=measuredProfile(norfolkProfiles,x,z,h,trees.kind[k+2])
      survey[t+1]=measured?.slot??(h>=28?13:5)
      // Reuse this instance's salt byte. The 152 phases retain both
      // the needle hue (%19) and bark grain (%8), even on a moved stem.
      trees.kind[k+3]=measured?.phase??(measuredKey||hash(x,z))%152
    }else{
      survey[t+1]=form===4&&(flags&16)&&h>=20?12:
        form===1&&h<7?14:form===9&&((measuredKey&1)||(flags&64))?15:
        form===7?palmProfile(x,z,h,flags,trees.kind[k+2],measuredKey):form
    }
    low=Math.min(low,y);top=Math.max(top,y+h)
  }
  g.setAttribute('survey',new T.InstancedBufferAttribute(survey,2))
  g.boundingSphere=new T.Sphere(new T.Vector3(i*1200+600,(low+top)*.5,j*1200+600),Math.hypot(884,(top-low)*.5))
  const mesh=new T.Mesh(g,material)
  mesh.name='Auckland canopy'
  return mesh
}
