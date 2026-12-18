import * as T from '../../vendor/three/three.module.js'
import {broadDaylight} from './outlook-sun.js'
import {lowSun} from './vegetation-horizon-light.js'
import {occupation} from './outlook-town.js'

// The quad bounds an intersection problem, it has no visible surface of
// its own. Trace the eye (or solar) ray through a group of displaced
// ellipsoids. Store the intersection depth so nearby trees interleave and
// flyovers see the tops of the crowns. A thin second volume is the shaft.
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
`
const vertexShader=common+occupation+`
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
  float match=wet>.5?310.:h<1.5?48.:h<5.?78.:310.;
  float angle=kind.z*.02454369;
  right=mat3(modelMatrix)*vec3(cos(angle),0.,-sin(angle));
  vec3 root=(modelMatrix*vec4(stem.xyz,1.)).xyz;
  root.y+=.056;
  float gap=distance(root.xz,cameraPosition.xz);
  #ifndef CASTER
    root.y-=min(18.,gap*gap*.000000059);
  #endif
  float range=distance(cameraPosition,root+vec3(0.,h*.5,0.));
  apron=.293+groundDrop*.25+.77*(1.-smoothstep(310.,961.,gap));
  float radius=clamp(.7*h+.3*max(spread.x,spread.y)*.1,1.,28.);
  float outer=groveLimit*mix(.724,1.,smoothstep(2.,7.,h));
  float keep=1.;
  #ifndef CASTER
    // Continue to draw the measured silhouette while a district streams
    // in. Suppressing it before its walking mesh arrives leaves an empty
    // circle around a newly selected viewpoint.
    if(range<match+radius&&!resident(floor(stem.xz/60.)))match=-1.;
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
  float width=palm?1.016:tall?.905:k==11.?.889:k==10.?.872:k==9.?1.117:1.024;
  float height=1.-center;
  vec2 axes=max(vec2(.29),spread.xy*.1*width)*keep;
  extent=vec3(axes.x,h*height,axes.y);
  lean=mat3(modelMatrix)*vec3((spread.z-128.)/12.,0.,(spread.w-128.)/12.)*keep;
  float axial=center*1.14;
  middle=root+vec3(0.,h*center,0.)+lean*axial;
  float widthM=max(axes.x,axes.y)*1.333+.176+length(lean)*.657;
  #ifdef CASTER
    vec3 front=sunlight;
  #else
    vec3 front=normalize(cameraPosition-middle);
  #endif
  vec3 across=normalize(vec3(front.z+.00001,0.,-front.x));
  vec3 vertical=cross(front,across);
  float ry=h*.594*vertical.y+widthM*abs(front.y);
  vec3 centre=root+vec3(0.,h*.509,0.)+lean*.61;
  point=centre+across*(position.x*widthM)+vertical*(position.y*(ry+.274));
  form=vec4(k,mod(kind.y,16.)/15.,salt,grove);
  crown=vec4(h,center,match,keep);
  gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
}
`
const fragmentShader=common+`
uniform mat4 projectionMatrix;
#ifndef CASTER
  uniform highp sampler3D tufts;
  ${broadDaylight}
  ${lowSun}
#endif
// Ray parameter is distance away from the bounding plane in metres.
float contact=1e5;
vec3 gradient=vec3(0.,1.,0.);
float edge=0.;
float cover=0.;
float wood=0.;
void hit(vec3 o,vec3 d,vec3 size,vec3 axis,float trunk){
  vec3 origin=o/size,ray=d/size;
  float ax=dot(ray,ray);
  float t=-dot(origin,ray)/ax;
  vec3 near=origin+ray*t;
  float rr=1.-dot(near,near);
  if(rr<=0.)return;
  cover=max(cover,rr);
  float front=t-sqrt(rr/ax);
  if(front<contact){
    contact=front;
    gradient=(origin+ray*front)/size/axis;
    edge=rr;
    wood=trunk;
  }
}
// An oblong lobe for each swept frond. Transform both the ray and its
// normal into the radial frame so that the drooping tips read from below
// and from above without any view-aligned planes showing through.
void frond(vec3 o,vec3 v,vec2 dir,float height,float droop,float width){
  vec2 across=vec2(-dir.y,dir.x);
  vec3 a=vec3(dot(o.xz,dir)-.526,o.y-height,dot(o.xz,across));
  vec3 d=vec3(dot(v.xz,dir),v.y,dot(v.xz,across));
  a.y+=a.x*droop;
  d.y+=d.x*droop;
  float old=contact;
  hit(a,d,vec3(.578,.317,width),vec3(1.),0.);
  if(contact<old){
    vec2 radial=dir*(gradient.x+droop*gradient.y)+across*gradient.z;
    gradient=vec3(radial.x,gradient.y,radial.y)/extent;
  }
}
#ifndef CASTER
// Intersect a tapered limb in the same sheared metre frame as the stem.
// Its lower cap is buried or joined inside a parent branch. The upper
// cap is hidden inside the next fork or a tuft of foliage.
void limb(vec3 o,vec3 d,vec3 a,vec3 b,float ra,float rb){
  vec3 n=b-a;
  float inverse=inversesqrt(max(.0001,dot(n,n)));
  n*=inverse;
  vec3 start=o-a;
  float h=dot(start,n),rise=dot(d,n);
  vec3 radial=start-h*n,slope=d-rise*n;
  float taper=(rb-ra)*inverse;
  float radius=ra+h*taper,change=rise*taper;
  float aa=dot(slope,slope)-change*change;
  float bb=dot(radial,slope)-radius*change;
  float cc=dot(radial,radial)-radius*radius;
  float discriminant=bb*bb-aa*cc;
  if(discriminant<=0.||aa<=.000001)return;
  float t=(-bb-sqrt(discriminant))/aa;
  if(t>=contact)return;
  float longitudinal=(h+t*rise)*inverse;
  if(longitudinal<0.||longitudinal>1.)return;
  contact=t;
  gradient=radial+t*slope-n*(taper*(radius+change*t));
  wood=1.;
}
#endif
void main(){
  vec3 back=vec3(-right.z,0.,right.x);
  mat3 toStand=transpose(mat3(right,vec3(0.,1.,0.),back));
  #ifdef CASTER
    vec3 ray=-sunlight;
  #else
    vec3 ray=normalize(point-cameraPosition);
  #endif
  vec3 o=toStand*(point-middle);
  vec3 d=toStand*ray;
  float k=form.x;
  float seed=form.z;
  float h=crown.x;
  float mid=crown.y;
  bool palm=k==7.||k==8.;
  bool pine=k==4.||k==5.;
  vec3 w=toStand*lean*1.14/h;
  vec3 p=(o-w*o.y)/extent;
  vec3 v=(d-w*d.y)/extent;
  float amount=1.;
  #ifndef CASTER
    float range=distance(point,cameraPosition);
    float footprint=clamp(length(fwidth(point))*.484/max(.317,min(extent.y,extent.x)),.001,1.);
    float stitch=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
    if(crown.z>0.&&range<crown.z-38.)discard;

    // Deform a section perpendicular to the eye ray, centred on the
    // trunk's own axes. Preserve the lower frequency forks of a tree even
    // when its individual leaves fall below the sampling footprint.
    float detail=1.-smoothstep(.036,.332,footprint);
    vec3 salt=vec3(seed,seed*1.347,.23);
    vec3 slice=(p-v*dot(p,v)/dot(v,v));
    float leaf=textureLod(tufts,slice*.142+salt,.268*(1.-detail)).r;
    float branch=textureLod(tufts,slice*.056+salt.zxy,.0).r;
    float tip=textureLod(tufts,slice*.314+salt.yzx,.334*(1.-detail)).r;
    float spark=textureLod(tufts,slice*.916+salt,.741*(1.-detail)).r;
    float breadth=(branch-.5)*.239+(leaf-.5)*.287+(tip-.5)*.178*detail+(spark-.5)*.121*detail;
    amount=clamp(.976+breadth*(.643+.44*detail),.738,1.153);
  #endif
  vec3 cluster=p/amount;
  vec3 axis=v/amount;
  float phi=seed*6.283;
  vec2 ring=vec2(cos(phi),sin(phi));
  if(pine){
    float sparse=k==5.?1.:0.;
    hit(cluster,axis,vec3(.312-.157*sparse,.99,.312-.157*sparse),extent,0.);
    for(int j=0;j<6;j++){
      float a=float(j);
      float r=(.982-.156*a)*(.818+.228*fract(a*.73+seed*17.19));
      float y=-.71+.309*a+.085*(fract(a*.396+seed*3.15)-.5);
      vec3 delta=vec3(ring.x*.156*r,y,ring.y*.156*r);
      hit(cluster-delta,axis,vec3(r,.213-.077*sparse,r*.923),extent,0.);
      ring=mat2(-.73737,.67549,-.67549,-.73737)*ring;
    }
  }else if(palm){
    float upright=k==8.?1.:0.;
    hit(cluster-vec3(0.,.162,0.),axis,vec3(.42,.77,.434),extent,0.);
    for(int j=0;j<7;j++){
      float a=float(j);
      float level=fract(.718*a+seed);
      float height=(level-.5)*.852+.061;
      frond(cluster,axis,ring,height,.983-1.617*level+.184*upright,.19+.056*level);
      ring=mat2(.62349,.781831,-.781831,.62349)*ring;
    }
  }else{
    float beach=k==9.?1.:0.;
    float stout=k==3.?1.:0.;
    // Break up the repeated dome along coastal belts. Model the higher
    // leader separately from the broader lateral branches, preserving
    // the surveyed peak. The sun sees the same lobes as the camera.
    float fork=fract(7.631*seed+.317);
    float spread=fract(3.546*seed+.07);
    float width=.613+.114*fork;
    hit(cluster,axis,vec3(width,.711+.133*spread,1.318-width),extent,0.);
    for(int j=0;j<5;j++){
      float index=float(j);
      float level=fract(index*.591+seed);
      float r=.342+.235*fract(seed*3.74+index*.734);
      float dy=(level-.5)*1.113-.037*beach;
      float outwards=.617-.154*abs(dy)-.075*stout+.063*beach;
      vec3 delta=vec3(ring.x*outwards,dy,ring.y*outwards);
      float longAxis=r+.015*beach-.088*(spread-.5);
      float rise=min(.943-dy,r+.028+.178*beach);
      hit(cluster-delta,axis,vec3(longAxis,rise,r+.082*(spread-.5)),extent,0.);
      ring=mat2(-.73737,.67549,-.67549,-.73737)*ring;
    }
    // Broader lateral sprays hang lower on coastal trees. The leader and
    // outermost lobes still meet at the measured height of the crown.
    float leader=.537+.126*fork-.104*beach;
    float radius=.342+.196*spread-.061*beach;
    float offset=.194+.253*(1.-fork);
    vec3 tipBranch=vec3(ring.x*offset,leader,ring.y*offset);
    hit(cluster-tipBranch,axis,vec3(radius,.989-leader,radius*.943),extent,0.);
  }
  #ifndef CASTER
    vec3 origin=o-w*o.y,velocity=d-w*d.y;
    float rootY=-mid*h;
    vec3 start=vec3(0.,rootY-apron,0.)+w*apron;
    float stem=max(.046*crown.w,min(extent.x,extent.z)*(palm?.057:.046));
    stem+=min(.098,.016+range*.000038)*crown.w;
    vec3 tipStem=vec3(0.,h*.093,0.);
    if(palm||pine||footprint>.246||h<2.43){
      limb(origin,velocity,start,tipStem,stem*1.121,stem*(palm?.848:.59));
    }else{
      // A kauri branches high on a clean trunk. A pōhutukawa sends
      // heavy limbs out over the rocks, often below half its height.
      float split=k==3.?.221:k==9.?.634:.372+.173*seed;
      vec3 knot=vec3(ring.x*extent.x*.088,rootY*split,ring.y*extent.z*.088);
      limb(origin,velocity,start,knot+vec3(0.,stem*.77,0.),stem*1.187,stem*.807);
      limb(origin,velocity,knot-vec3(0.,stem*.67,0.),tipStem,stem*.832,stem*.331);
      float reach=k==9.?.724:.634;
      for(int j=0;j<3;j++){
        float noise=fract(seed*4.478+float(j)*.719);
        vec3 end=extent*vec3(ring.x*reach,.083-.428*noise,ring.y*reach);
        limb(origin,velocity,knot,end,stem*(.511+.216*noise),stem*.186);
        ring=mat2(-.589,.808,-.808,-.589)*ring;
      }
    }
  #endif
  if(contact>1e4)discard;
  vec3 surface=point+ray*contact;
  vec4 clip=projectionMatrix*viewMatrix*vec4(surface,1.);
  gl_FragDepth=.5+.5*(clip.z/clip.w);
  #ifdef CASTER
    gl_FragColor=vec4(1.);
  #else
    if(crown.z>0.&&stitch>=smoothstep(crown.z-(crown.z>80.?37.:14.),crown.z,
      distance(surface,cameraPosition)))discard;
    vec3 q=cluster+axis*contact;
    // Normal of the sheared ellipsoid, followed by the local relief
    // of the tufts. GBA hold the central differences of the R channel.
    gradient.y-=dot(w,gradient);
    vec3 macro=normalize(gradient);
    float top=clamp(.53+.52*q.y,.0,1.);
    vec3 spot=q*.123+salt.zxy;
    vec4 spray=textureLod(tufts,spot,.0);
    vec4 leaflets=textureLod(tufts,spot*2.417+salt,.564*(1.-detail));
    float scatterMask=textureLod(tufts,spot*5.163+salt.zxy,.868*(1.-detail)).r;
    float resolved=1.-smoothstep(.028,.163,footprint);
    vec4 fine=textureLod(tufts,q*1.269+salt,.507*(1.-resolved));
    float fleck=spray.r*.556+leaflets.r*.444;
    vec3 tuft=(spray.gba-.5)*1.743+(leaflets.gba-.5)*(1.06+.71*detail);
    tuft+=(fine.gba-.5)*(1.387*resolved);
    vec3 n=wood<.5?normalize(macro*(.721+.348*spray.r)-tuft):macro;
    vec3 normal=transpose(toStand)*n;
    float direct=dot(normal,sunlight);
    if(wood<.5){
      float space=(leaf*.199+tip*.148+leaflets.r*.356+scatterMask*.297);
      space=mix(space,.351*fine.r+.275*spark+.374*space,resolved);
      float rim=edge*.714+cover*.286;
      if(pine)rim*=.782;
      if((space-.47)*(.524+.681*detail)< -rim*.376)discard;
    }
    float beam=longShadow(surface,normal);
    float lit=beam*max(0.,direct+.077)+(1.-beam)*.021;
    vec3 colour;
    if(wood>.5){
      float fraction=clamp((o.y+contact*d.y)/h+mid,0.,1.);
      float grain=.737+.299*leaflets.r+.237*fine.r;
      if(palm)grain*=.861+.113*cos(42.*(o.y+contact*d.y));
      vec3 bark=palm?vec3(.187,.16,.116):k==9.?vec3(.081,.067,.055):
        mix(vec3(.069,.063,.051),vec3(.173,.147,.119),seed);
      float canopyShadow=1.-smoothstep(.2,mid+.153,fraction)*.442;
      colour=bark*canopyShadow*grain*(vec3(.199,.239,.299)*diffuseFlux+vec3(.66,.627,.548)*lit*solarFlux);
    }else{
      vec3 green=mix(vec3(.035,.081,.034),vec3(.148,.221,.052),.731*seed+.112);
      if(k==2.||k==3.)green=mix(green,vec3(.036,.086,.043),.499);
      if(k==9.)green=mix(green,vec3(.042,.077,.049),.594);
      if(pine)green=mix(vec3(.036,.074,.036),vec3(.077,.137,.061),seed);
      if(k==10.)green=vec3(.079,.134,.052);
      if(palm)green*=vec3(1.123,1.123,.763);
      green*=mix(.653,1.174,form.y)*(1.-.108*form.w);
      vec3 toward=toStand*sunlight;
      float occlusion=textureLod(tufts,spot+toward*.024,.0).r;
      float coverShade=clamp(.792+.716*(spray.r-occlusion),.42,1.163);
      float flow=(.287+.89*fleck+.329*scatterMask)*(1.+resolved*.661*(fine.r-.5));
      float forward=pow(max(dot(ray,sunlight),0.),4.2);
      vec3 diffuse=vec3(.237,.321,.432)*(.646+.598*top);
      vec3 beamTint=vec3(1.776,1.694,1.372)*(lit*(.27+.944*top)*coverShade);
      vec3 scatter=vec3(.369,.436,.148)*forward*(.25+beam)*(.41+.82*top);
      vec3 halfway=sunlight-ray;
      float sheen=pow(max(0.,dot(normal,halfway)*inversesqrt(max(.001,dot(halfway,halfway)))),17.);
      vec3 glint=vec3(.018,.023,.019)*sheen*beam*leaflets.r;
      colour=(green*(diffuse*diffuseFlux+(beamTint+scatter)*solarFlux)+glint*solarFlux)*flow*(.751+.311*leaf+.136*spray.r);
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
  t.minFilter=T.LinearMipmapLinearFilter
  t.magFilter=T.LinearFilter
  t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping
  t.needsUpdate=true
  return t
}
export function groveMaterials(uniforms,range){
  const render=new T.ShaderMaterial({uniforms:{...uniforms,tufts:{value:field()},groveLimit:{value:range}},vertexShader,fragmentShader})
  const cast=new T.ShaderMaterial({uniforms:{sunlight:uniforms.sunlight},defines:{CASTER:1},vertexShader,fragmentShader,colorWrite:false})
  return {render,cast}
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
