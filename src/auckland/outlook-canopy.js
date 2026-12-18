import {groveData} from './outlook-vegetation-data.js'
import * as T from '../../vendor/three/three.module.js'
import {broadDaylight} from './outlook-sun.js'
import {lowSun} from './vegetation-horizon-light.js'
import {occupation} from './outlook-town.js'
import {canopyGLSL} from './canopy-calendar.js'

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
varying vec3 right;
varying vec3 lean;
varying vec4 form;
varying vec4 crown;
varying float apron;
varying float shrubVisibility;
varying vec4 cycle;
varying float treeSeed;
`
const vertexShader=common+occupation+canopyGLSL+`
attribute vec4 stem;
attribute vec4 spread;
attribute vec4 kind;
attribute float groundDrop;
void main(){
  float h=stem.w;
  float k=kind.x;
  float salt=kind.w/255.;
  float wet=mod(floor(kind.y/32.),2.);
  float grove=mod(floor(kind.y/16.),2.);
  float match=wet>.5?310.:h<1.5?47.:h<5.?77.:310.;
  float angle=kind.z*.02454369;
  right=mat3(modelMatrix)*vec3(cos(angle),0.,-sin(angle));
  vec3 root=(modelMatrix*vec4(stem.xyz,1.)).xyz;
  root.y+=.055;
  // The packed form codes in scripts/auckland/outlook.mjs come from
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
  #ifndef CASTER
    root.y-=min(18.,gap*gap*.000000059);
  #endif
  // Match vegetation-materials.js for the short-plant transition:
  // canonical height in the local model is 97% of the survey height.
  float range=distance(cameraPosition,root+vec3(0.,h*.3492,0.));
  shrubVisibility=1.;
  apron=.293+groundDrop*.25+.77*(1.-smoothstep(310.,961.,gap));
  float radius=clamp(.7*h+.3*max(spread.x,spread.y)*.1,1.,28.);
  float outer=groveLimit*mix(.724,1.,smoothstep(2.,7.,h));
  float keep=1.;
  #ifndef CASTER
    // Continue to draw the measured silhouette while a district streams
    // in. Suppressing it before its walking mesh arrives leaves an empty
    // circle around a newly selected viewpoint.
    if(range<match+radius&&!resident(floor(stem.xz/60.)))match=-1.;
    if(match>0.&&match<80.)shrubVisibility=smoothstep(match-14.,match,range);
    // Stagger the overlap with the 12 m stand layer in world space.
    // A screen-space threshold over a skyline reads as a mesh pattern
    // when a long lens resolves individual trees on the boundary.
    float fade=1.-smoothstep(outer*.832,outer,gap);
    float rank=fract(salt*5.487+.147)*.589;
    keep=sqrt(smoothstep(rank,rank+.411,fade));
    if(keep<.078||range+radius<match-(match>80.?37.:14.)){
      gl_Position=vec4(2.,2.,2.,1.);
      return;
    }
  #endif
  h*=sqrt(keep);
  bool palm=k==7.||k==8.;
  bool tall=k==5.||k==4.||k==6.;
  float high=fract(4.473*salt)-.5;
  float center=palm?.814:k==3.?.757:k==1.?.646:tall?.559:
    k==10.||k==11.?.493:k==9.?.538:.591;
  center+=high*(palm?.067:k==2.?.218:k==9.?.127:tall?.139:.111);
  vec2 axes=max(vec2(.29),spread.xy*.1)*keep;
  extent=vec3(axes.x,h,axes.y);
  lean=mat3(modelMatrix)*vec3((spread.z-128.)/12.,0.,(spread.w-128.)/12.)*keep;
  middle=root+vec3(0.,h*.5,0.)+lean*.639;
  #ifdef CASTER
    vec3 front=sunlight;
  #else
    vec3 front=normalize(cameraPosition-middle);
  #endif
  vec3 across=normalize(vec3(front.z+.00001,0.,-front.x));
  vec3 vertical=cross(front,across);
  vec2 planar=vec2(dot(across,right),dot(across,vec3(-right.z,0.,right.x)));
  float widthM=length(axes*planar)*1.313+.163+abs(dot(lean,across))*.652;
  float heightM=length(axes*planar.yx)*1.313+.163+abs(dot(lean,front))*.65;
  float ry=h*.586*vertical.y+heightM*abs(front.y);
  vec3 centre=root+vec3(0.,h*.509,0.)+lean*.61;
  point=centre+across*(position.x*widthM)+vertical*(position.y*(ry+.274));
  form=vec4(k,mod(kind.y,16.)/15.,salt,grove);
  crown=vec4(h,center,match,keep);
  gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
}
`
const fragmentShader=common+`
uniform mat4 projectionMatrix;
uniform highp sampler3D stands;
uniform sampler2D branches;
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
  vec2 w=smoothstep(vec2(.12),vec2(.88),fract(index));
  vec2 ij=floor(index);
  float resolution=pixel*9.842*min(3.861/min(extent.x,extent.z),14.3/extent.y);
  float lod=clamp(log2(max(.5,resolution))-.719,.0,3.);
  vec2 m=mix(mix(woody(ij,uv,lod),woody(ij+vec2(1.,0.),uv,lod),w.x),
             mix(woody(ij+vec2(0.,1.),uv,lod),woody(ij+vec2(1.),uv,lod),w.x),w.y);
  float rank=fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))+.442);
  if(m.x>.002&&m.x*(2.18-1.13*m.x)>rank)
    depth=(dot(base,eye)-12.8*(m.y/m.x-.5))/lengthM;
}

uniform highp sampler3D tufts;
#ifndef CASTER
  uniform float wetness;
  ${broadDaylight}
  ${lowSun}
#endif
// Sample the individual cell in a 3 by 2 by 2 texture. The extra air
// between crowns leaves a guard band for both mip levels in use.
const vec3 atlasScale=vec3(.33333333,.5,.5);
const vec3 toGrid=vec3(.3360215,.8196721,.3360215);
const vec3 gridCentre=vec3(.5,.489836,.5);
void main(){
  vec3 back=vec3(-right.z,0.,right.x);
  mat3 toStand=transpose(mat3(right,vec3(0.,1.,0.),back));
  #ifdef CASTER
    const float pixel=1.05;
    vec3 ray=-sunlight;
  #else
    vec3 ray=normalize(point-cameraPosition);
    if(shrubVisibility<1.){
      // Match the same projected jitter and dither as the near tree.
      vec3 dither=fract(floor(gl_FragCoord.xyx)*.1031);
      dither+=dot(dither,dither.yzx+33.33);
      float phase=fract(dot(projectionMatrix[2].xy,vec2(847.293,1324.71)));
      if(fract((dither.x+dither.y)*dither.z+phase)>=shrubVisibility)discard;
    }
    float range=distance(point,cameraPosition);
    if(crown.z>80.&&range<273.-max(extent.x,extent.z)*1.54)discard;
    float pixel=length(fwidth(point))*.548;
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
  vec3 cell=vec3(mod(k,3.),mod(floor(k/3.),2.),floor(k/6.));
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
    float diff=rr*rr-dot(axis.xz,axis.xz);
    if(k<10.&&diff>0.&&axis.y<(deciduous?-.477:mid-.584)&&axis.y>-.5-apron/h){
      contact=tt-sqrt(diff/max(.000001,dot(v.xz,v.xz)));
      gradient=vec3(p.xz+contact*v.xz,.003).xzy/extent;
      wood=1.;
    }
  #endif
  float leafPower=palm?(k==8.?4.537:2.6):pine?1.743:1.;
  vec4 hit=vec4(0.);
  vec3 salt=vec3(seed,seed*1.347,.23);
  if(cycle.x>.002){
    #ifdef CASTER
      const int count=7;
      float phase=.5;
      float threshold=.898;
      float lod=1.02;
      float timber=.6;
      vec3 bend=vec3(0.);
    #else
      const int count=9;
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
        *vec3(1.,.404,1.)*(palm?.673:1.)*mix(.131,1.,cycle.x);
    #endif
    // Displace the ray before intersecting the cell. Offsetting just
    // the samples could draw shoots from the next species in the atlas.
    vec3 head=p+bend;
    vec3 inv=1./(v+mix(vec3(-1e-7),vec3(1e-7),step(vec3(0.),v)));
    float low=k==1.?-.212:k==6.?-.349:-.534;
    vec3 a=(vec3(-1.284,low,-1.284)-head)*inv;
    vec3 b=(vec3(1.284,.565,1.284)-head)*inv;
    vec3 lo=min(a,b),hi=max(a,b);
    float t0=max(lo.x,max(lo.y,lo.z)),t1=min(hi.x,min(hi.y,hi.z));
    if(t1>t0&&t0<contact){
      float dt=(t1-t0)/float(count);
      vec3 step3=v*dt;
      float gain=length(step3*toGrid)*48.;
      vec3 pos=head+v*(t0+phase*dt);
      float depth=0.;
      for(int j=0;j<count;j++){
        vec4 sample0=textureLod(stands,block+rate*pos,lod);
        float foliage=leafPower*cycle.x*sample0.r;
        float bark=deciduous?0.:sample0.g*timber;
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
  if(deciduous&&contact>1e4){
    scaffold(p,v,k==6.,pixel,contact);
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
    float stitch=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
    if(crown.z>80.&&stitch>=smoothstep(273.,310.,distance(surface,cameraPosition)))discard;
    vec3 q=p+v*contact;
    float top=clamp(.5+q.y,.0,1.);
    vec3 spot=q*vec3(.144,.293,.144)+salt.zxy;
    vec4 spray=textureLod(tufts,spot,.0);
    vec4 leaflets=textureLod(tufts,spot*2.417+salt,.53*(1.-detail));
    vec4 fine=textureLod(tufts,spot*7.48+salt.yzx,1.02*(1.-resolved));
    float scatterMask=fine.r;
    float leaf=leaflets.r;
    float fleck=spray.r*.556+leaflets.r*.444;
    gradient.y-=dot(shear,gradient);
    vec3 macro=normalize(gradient);
    vec3 tuft=(spray.gba-.5)*1.442+(leaflets.gba-.5)*(1.06+.57*detail);
    tuft+=(fine.gba-.5)*(1.087*resolved);
    vec3 n=wood<.5?normalize(macro*(.741+.278*spray.r)-tuft*1.18):macro;
    vec3 normal=transpose(toStand)*n;
    float direct=dot(normal,sunlight);
    float edge=clamp(hit.r*.77,.0,1.);
    float beam=longShadow(surface,normal);
    float lit=beam*max(0.,direct+.077)+(1.-beam)*.021;
    vec3 colour;
    if(wood>.5){
      float fraction=clamp((o.y+contact*d.y)/h+mid,0.,1.);
      float grain=.737+.299*leaflets.r+.237*fine.r;
      if(palm)grain*=.861+.113*cos(42.*(o.y+contact*d.y));
      vec3 bark=palm?vec3(.187,.16,.116):k==9.?vec3(.081,.067,.055):
        mix(vec3(.069,.063,.051),vec3(.173,.147,.119),seed);
      float canopyShadow=1.-smoothstep(.2,mid+.153,fraction)*(.106+.336*cycle.x);
      colour=bark*canopyShadow*grain*(vec3(.199,.239,.299)*diffuseFlux+vec3(.66,.627,.548)*lit*solarFlux);
    }else{
      vec3 green=mix(vec3(.035,.081,.034),vec3(.148,.221,.052),.731*seed+.112);
      if(k==2.||k==3.)green=mix(green,vec3(.036,.086,.043),.499);
      if(k==9.)green=mix(green,vec3(.042,.077,.049),.594);
      if(pine)green=mix(vec3(.036,.074,.036),vec3(.077,.137,.061),seed);
      if(k==10.)green=vec3(.079,.134,.052);
      if(palm)green*=vec3(1.123,1.123,.763);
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
      green*=mix(.653,1.174,form.y)*(1.-.108*form.w);
      vec3 toward=toStand*sunlight;
      float occlusion=textureLod(tufts,spot+toward*.024,.0).r;
      float coverShade=clamp(.792+.716*(spray.r-occlusion),.42,1.163);
      float tissue=palm?.857:clamp(.547+.766*hit.b/max(.003,hit.r),.61,1.41);
      float flow=tissue*(.237+.954*fleck+.351*scatterMask)*(1.+resolved*.886*(fine.r-.5));
      float forward=pow(max(dot(ray,sunlight),0.),4.2);
      vec3 diffuse=vec3(.237,.321,.432)*(.646+.598*top);
      vec3 beamTint=vec3(1.776,1.694,1.372)*(lit*(.27+.944*top)*coverShade);
      vec3 scatter=vec3(.369,.436,.148)*forward*(.25+beam)*(.41+.82*top);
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
        float alignment=dot(macro,toward);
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
    if(data.length!==144*96*96*4)throw Error('Invalid Auckland crown volume')
    const t=stands.value=new T.Data3DTexture(data,144,96,96)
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
export function crowns(section,material){
  const {i,j,trees}=section
  const g=new T.InstancedBufferGeometry()
  g.setIndex([0,1,2,0,2,3])
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  for(const [name,values] of Object.entries(trees))g.setAttribute(name,new T.InstancedBufferAttribute(values,4))
  g.instanceCount=trees.stem.length/4
  g.setAttribute('groundDrop',new T.InstancedBufferAttribute(new Uint8Array(g.instanceCount).fill(4),1))
  let low=1e4,top=-1e4
  for(let k=1;k<trees.stem.length;k+=4){
    low=Math.min(low,trees.stem[k]);top=Math.max(top,trees.stem[k]+trees.stem[k+2])
  }
  g.boundingSphere=new T.Sphere(new T.Vector3(i*1200+600,(low+top)*.5,j*1200+600),Math.hypot(884,(top-low)*.5))
  const mesh=new T.Mesh(g,material)
  mesh.name='Auckland canopy'
  return mesh
}
