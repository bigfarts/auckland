import {home} from './archive.js'

// The shoreline polygons describe the substrate, not its colour. In the
// west the sand changes from shell and quartz to iron-rich volcanic sand.
// This is the approximate ridge dividing the open Tasman shore from the
// sheltered arms of the Kaipara and Manukau, in local NZTM metres.
export const coastScan=`
float shoreWeight=0.;
vec3 shoreAlbedo=vec3(0.);
vec3 rockSlope=vec3(0.);
float tasmanSand(vec2 p){
  float west=-51900.+.44615*(p.y+48000.);
  if(p.y>-35000.)west=-46100.+.535*(p.y+35000.);
  if(p.y> -3000.)west=-28980.+.2623*(p.y+3000.);
  if(p.y>  9200.)west=-25780.+.15555*(p.y-9200.);
  if(p.y> 20000.)west=-24100.+2.35*(p.y-20000.);
  if(p.y> 22000.)west=-19400.+.3955*(p.y-22000.);
  return 1.-smoothstep(1450.,2950.,p.x-west);
}
// Trace a short ray in the measured scan in the near field. Each packed
// displacement plane has a separate range, normal and grain scale.
vec3 scanGrain(vec2 uv,vec2 ray,float layer,vec3 plane){
  vec2 dx=dFdx(uv),dy=dFdy(uv);
  #ifdef RELIEF_STEPS
    if(dot(ray,ray)>1.e-9){
      float h=.5,last=1.;
      const float stepH=1./float(RELIEF_STEPS);
      for(int i=0;i<RELIEF_STEPS;i++){
        h-=stepH;
        vec3 v=textureGrad(normalLayers,vec3(uv+ray*h,15.),dx,dy).rgb;
        float delta=h+.5-dot(plane,v);
        if(delta<=0.){
          h+=stepH*clamp(-delta/max(.0001,last-delta),0.,1.);
          break;
        }
        last=delta;
      }
      uv+=ray*h;
    }
  #endif
  return textureGrad(normalLayers,vec3(uv,layer),dx,dy).rgb;
}
float saltLight(float value){
  return clamp(.2+3.14*value*value,.105,2.79);
}
// Small shell fragments left in the last swash. Each cell has one
// possible chip. Blur the rim over the pixel footprint, replacing it
// with the local mean where a 6.25 cm cell subtends under two pixels.
void shellGrit(vec2 p,float cover,float iron,float wet,float px,
               inout vec3 sand,inout vec3 relief){
  float detail=1.-smoothstep(.183,.573,px);
  if(detail<.003)return;
  vec2 grid=p*16.;
  vec2 cell=floor(grid);
  float key=fleckHash(cell+.71);
  float density=(.053+.864*cover)*(1.-.716*iron);
  if(key>density)return;
  float a=fleckHash(cell-6.48);
  float b=fleckHash(cell.yx+2.86);
  float w=fleckHash(cell.yx-13.57);
  vec2 shift=fract(grid)-.5-.541*(vec2(a,b)-.5);
  vec2 rot=normalize(vec2(b-.493,w-.492));
  mat2 axis=mat2(rot,vec2(-rot.y,rot.x));
  vec2 delta=transpose(axis)*shift;
  delta.y*=1.+.917*a;
  float width=.027+.151*b*b*b+.022*w;
  float angular=max(abs(delta.x)*.713+delta.y*1.027,-delta.x*1.65-delta.y*.437);
  float radius=max(length(delta)-.009,angular);
  float feather=.009+.34*px;
  float high=1.-smoothstep(width-feather,width+feather,radius);
  float rim=1.-smoothstep(.9*width-feather,width*1.382+feather,length(delta+vec2(.014,.021)));
  float visible=detail*(1.-.735*iron)*(1.-.497*wet);
  float edge=1.-smoothstep(.0,.084,abs(radius-width));
  vec3 shell=mix(vec3(.239,.091,.046),vec3(.618,.545,.421),smoothstep(.17,.49,w));
  vec3 grain=mix(vec3(.027,.02,.016),vec3(.196,.144,.093),b);
  vec3 pigment=w>.263?shell:grain;
  pigment*=.927-.417*wet-.141*edge;
  sand*=1.-.588*visible*rim;
  sand=mix(sand,pigment,high*visible);
  relief.xz+=axis*delta*visible*(2.476*high-1.42*rim*edge);
}
bool shoreFinish(vec2 p,float label,float beach,vec3 tint,vec3 grass,out vec3 col){
  col=grass;
  vec3 n=normalize(terrainFrame.xyz);
  float y=terrainFrame.w;
  float inBeach=dot(beachSection,vec3(1.));
  float low=1.-smoothstep(14.,55.,y);
  float bank=1.-smoothstep(.411+.117*low,.591+.175*low,n.y);
  if(inBeach<.018&&bank<.002&&label<.41)return false;
  float iron=tasmanSand(p);
  // Steep faces on the west coast break into outcrops. Voids and
  // joints cut through the larger volcanic masses at several scales.
  float volcanic=iron*smoothstep(-19600.,-14350.,p.y)*(1.-smoothstep(22000.,27000.,p.y));
  float shadow=clamp((dot(tint,vec3(.23,.69,.08))-.089)*.76,-.061,.21);
  vec2 rot=mat2(.807,-.59,.59,.807)*p;
  float fold=flecks(p*.087);
  float ripple=flecks(rot*vec2(.146,.913));
  float shelf=flecks(p*.363)+.281*flecks(rot*1.354)+.137*flecks(p*5.2);
  float grain=flecks(rot*2.41)+.57*flecks(p*13.12);
  float edge=.216*(grain-.746)+.461*(shelf-.721)+.148*(ripple-.513);
  float mapped=smoothstep(.231,.712,inBeach+.72*edge)*smoothstep(.017,.21,inBeach);
  float ledge=clamp(inBeach-1.,0.,1.);
  vec3 mixId=beachSection/max(.018,min(1.,inBeach));
  float stone=smoothstep(.336,.846,mixId.r+edge)*mapped;
  float silt=clamp(max(0.,mixId.g-ledge)+edge*.464,0.,1.)*mapped;
  float pebbles=smoothstep(.033,.205,mixId.r)*(1.-stone)*mapped;
  float dune=smoothstep(.107,.186,beach)*(1.-smoothstep(.216,.314,beach))*mapped;
  float strand=y-.271+.117*(grain-.73)+.254*(shelf-.732);
  float intertidal=1.-smoothstep(.021,.647,strand);
  float wet=1.-smoothstep(.107,1.578+.46*ripple,strand+.091*grain);
  float steep=bank*.904+.37*fold+.43*shelf+.114*grain-.601;
  float rock=max(stone,smoothstep(.193,.698,steep)*smoothstep(.016,.39,bank));
  rock=max(rock,mapped*smoothstep(.067,.384,1.-n.y)*smoothstep(1.04,4.28,y));
  if(volcanic>.02&&n.y<.97){
    float face=1.-smoothstep(.697,.951,n.y+.169*fold-.139*shelf);
    float grassPatch=smoothstep(.013,.062,tint.g-tint.r)*smoothstep(.343,.854,n.y);
    rock=max(rock,face*volcanic*(1.-.873*grassPatch));
  }
  shoreWeight=max(mapped,rock);
  if(shoreWeight<.007)return label>=.41;
  vec3 viewer=transpose(mat3(viewMatrix))*vViewPosition;
  vec3 eye=vec3(viewer.x*${Math.cos(home.angle)}+viewer.z*${Math.sin(home.angle)},viewer.y,
                viewer.z*${Math.cos(home.angle)}-viewer.x*${Math.sin(home.angle)});
  float dist=length(viewer);
  float close=1.-smoothstep(7.,15.2,dist);
  vec3 albedo=vec3(.111);
  vec3 micro=vec3(0.);
  float gloss=.92;
  if(rock<.997){
    // Grey-brown mud, dark magnetic sand, shell grit and the pale dunes
    // have different grain sizes. Streaking runs along the exposed beach.
    float spill=clamp(.173+.247*shelf+.661*pebbles-.214*silt,.0,.956);
    vec2 drift=rot/2.363;
    vec2 ray=mat2(.807,-.59,.59,.807)*eye.xz*close*.0056/max(.69,eye.y);
    vec3 fine=scanGrain(drift,ray,13.,vec3(0.,0.,1.));
    vec3 rough=texture(normalLayers,vec3(p/1.492,14.)).rgb;
    float field=flecks(rot*.039)+.392*fold+.193*ripple;
    float wash=smoothstep(.32,1.122,field+.223*shelf-.141*grain);
    vec3 quartz=mix(vec3(.157,.115,.071),vec3(.339,.261,.167),wash);
    // Buff-brown, with brighter patches of imported sand and shell.
    float pale=smoothstep(.247,.731,tint.r);
    quartz*=mix(vec3(.796,.761,.709),vec3(1.141,1.17,1.219),pale);
    // The iron-rich fraction collects along the last high-water
    // contour. With each successive tide the streaks widen and the
    // pale, windblown dry sand above them covers the finer grains.
    float bands=iron>.001?flecks(vec2(1.562*y+.328*fold,p.y*.018)):.5;
    float dry=smoothstep(.06,2.476,strand+.194*fold-.319*ripple);
    float tail=smoothstep(.022,.751,dry+.153*bands);
    vec3 magnetite=mix(vec3(.021,.019,.018),vec3(.076,.062,.042),.232*wash+.321*bands+.447*tail);
    vec3 mud=mix(vec3(.095,.078,.063),vec3(.154,.144,.121),wash);
    albedo=mix(quartz,magnetite,iron);
    albedo=mix(albedo,mud,silt);
    albedo=mix(albedo,vec3(.185,.176,.153),pebbles*.823);
    albedo*=1.+.16*dune+.174*(grain-.757)+shadow;
    albedo*=mix(saltLight(fine.b),saltLight(rough.b),spill);
    float pool=intertidal*(1.-smoothstep(.241,.546,shelf));
    float receding=1.-smoothstep(.062,.453+.168*iron,strand);
    albedo*=1.-.676*wet-.062*pool-.146*receding-.057*intertidal;
    gloss=.913-.459*wet-.181*intertidal-.177*receding-.057*pool;
    float sheen=receding*smoothstep(.824,.973,n.y);
    float grazing=1.-clamp(abs(eye.y)/max(1.,dist),0.,1.);
    albedo+=vec3(.023,.039,.067)*sheen*pow(grazing,3.58-.463*iron);
    vec2 fineN=mat2(.807,.59,-.59,.807)*(fine.rg*2.-1.);
    micro.xz=mix(fineN,(rough.rg*2.-1.)*1.23,spill)*(.808-.315*wet-.095*pool-.327*receding);
    float mark=1.438+.511*iron+.061*sin(.171*p.x-.118*p.y)+.044*sin(.307*p.x+.491*p.y);
    float curl=abs(y-mark+.053*(grain-.714)+.044*(shelf-.706));
    float line=1.-smoothstep(.029,.171,curl);
    float chips=smoothstep(.011,.694,shelf+.388*grain+.214*fold-.732);
    float density=(.151+.742*line+.048*intertidal)*(.052+.982*chips*chips);
    albedo*=1.-(.224+.202*iron)*line*(.146+.856*chips);
    if(close>.002){
      float fineSand=flecks(p*116.24)+.53*flecks(rot*47.46)-.765;
      float local=1.-smoothstep(.649,2.163,length(fwidth(p))*113.);
      albedo*=1.+.425*local*fineSand;
      micro+=vec3(-.135,.0,.089)*fineSand*local;
    }
    if(close>.01&&mixId.b>.227&&silt<.467)
      shellGrit(p,density,iron,wet,length(fwidth(p))*16.,albedo,micro);
  }
  if(rock>.003){
    // Two horizontal sets of joints run through the Waitematā sandstone.
    // Use the same bedding height on both vertical projections, with a
    // gentle dip in the beds, so the strata meet on the corners.
    float h=y+.022*p.x-.051*p.y+.27*fold+.042*shelf;
    // The wave-cut benches and cliffs at Maungauika expose the flanks
    // of the tuff cone. Follow the outward dip of its beds around the
    // headland instead of continuing the nearly level sandstone bands.
    vec2 cone=p-vec2(5605.,-3114.);
    float radius=length(cone);
    float tuff=(1.-smoothstep(296.,327.,radius))*smoothstep(5503.,5587.,p.x);
    if(tuff>.01){
      float dip=radius*.207+.36*fold+.096*shelf+.025*grain;
      h=mix(h,y+dip,tuff);
    }
    float fissure=0.,basin=0.;
    if(volcanic>.014){
      vec2 r=vec2(.719*p.x+.829*p.y,y);
      vec2 f=r*vec2(.187,.098);
      float u=flecks(f+fold);
      float v=flecks(f*.461+u*.197);
      float t=flecks(vec2(r.x*.624,r.y*.348+v));
      basin=.556*v+.316*u+.128*t;
      h+=volcanic*(basin*5.6+fold*.668+.117*shelf+grain*.13+r.x*.079);
      float fluting=flecks(vec2(f.x*1.91+v*.626,f.y*.51+u*.29));
      fissure=1.-smoothstep(.0,.233,.18*fluting+.82*abs(fluting-.463));
    }
    vec2 ux=vec2(p.y+fold*.452,h)*vec2(.115,.216);
    vec2 uz=vec2(p.x+fold*.412,h)*vec2(.115,.216);
    ux=mix(ux,vec2(ux.x*1.372+basin*.36,ux.y*.506),volcanic);
    uz=mix(uz,vec2(uz.x*1.479+basin*.39,uz.y*.479),volcanic);
    vec2 uy=rot*.367;
    vec3 weights=n*n;weights*=weights;
    weights/=max(.01,weights.x+weights.y+weights.z);
    vec3 shift=eye*close*.076/max(.78,dot(eye,n));
    vec3 wallX=scanGrain(ux,shift.zy*vec2(.115,.216),11.,vec3(1.,0.,0.));
    vec3 wallZ=scanGrain(uz,shift.xy*vec2(.115,.216),11.,vec3(1.,0.,0.));
    vec3 top=scanGrain(uy,mat2(.807,-.59,.59,.807)*shift.xz*.284,12.,vec3(0.,1.,0.));
    vec3 grit=texture(normalLayers,vec3(vec2(p.x+p.y*.529,h+rot.x*.434)*.683,12.)).rgb;
    vec3 dx=vec3(0.,wallX.g,wallX.r)*2.-vec3(0.,1.,1.);
    vec3 dz=vec3(wallZ.rg*2.-1.,0.);
    vec2 dy=mat2(.807,.59,-.59,.807)*(top.rg*2.-1.);
    vec3 ridges=weights.x*dx+weights.z*dz+weights.y*vec3(dy.x,0.,dy.y);
    ridges+=.371*vec3(grit.r*2.-1.,grit.g*2.-1.,grit.r*2.-1.);
    ridges-=n*dot(n,ridges);
    float layer=dot(weights,vec3(wallX.b,top.b,wallZ.b));
    float width=.165+.172*fold;
    float pocket=flecks(vec2(rot.x*.82,h*.93))+.392*flecks(vec2(rot.y*.923,h*4.13));
    float reliefBand=smoothstep(.34,.42+width,pocket+.275*layer+.168*shelf);
    float undercut=1.-smoothstep(.218,.417,pocket+.23*layer);
    layer*=.813+.214*reliefBand-.113*undercut;
    float lines=flecks(vec2(rot.x*.051,h*1.746))+.23*flecks(vec2(p.y*.043,h*4.173));
    float pale=smoothstep(.136,.997,lines*.616+fold*.292+.24*shelf);
    vec3 sandstone=mix(vec3(.067,.048,.034),vec3(.261,.197,.144),pale);
    vec3 basalt=mix(vec3(.03,.028,.025),vec3(.117,.102,.089),pale);
    vec3 pigment=mix(sandstone,basalt,iron);
    float igneous=smoothstep(.148,.873,basin*.79+layer*.271+.123*(fold-.441));
    vec3 neck=mix(vec3(.031,.027,.023),vec3(.212,.166,.107),igneous);
    // Dark branching cracks and pale seams break across the larger
    // joint sets on volcanic faces, from boulder scale to grit.
    if(volcanic>.014){
      vec2 vent=vec2(.819*p.x-.621*p.y,.732*y+.149*fold);
      float cut=flecks(vent*vec2(.673,.536)+vec2(.28*shelf,.563*basin));
      float vein=abs(cut+.102*grain-.595);
      float narrow=1.-smoothstep(.001,.033+.009*fold,vein);
      float lichen=smoothstep(.697,.967,cut+.18*grain)*smoothstep(.193,.487,n.y);
      neck*=.703+.32*cut+.233*shelf+.141*grain;
      neck*=1.-narrow*.429;
      neck+=vec3(.056,.051,.017)*lichen;
      neck+=vec3(.041,.026,.008)*smoothstep(.537,.806,cut+.092*shelf)*(.317+.747*basin);
      neck*=vec3(1.,.957,.891);
    }
    neck*=1.-fissure*.522;
    neck*=vec3(.821,.814,.828);
    pigment=mix(pigment,neck,volcanic);
    if(tuff>.01){
      float stains=smoothstep(.327,.921,grit.b*.36+shelf*.46+fold*.24);
      vec3 ash=mix(vec3(.027,.022,.021),vec3(.139,.109,.083),pale);
      ash*=mix(vec3(.775,.887,.986),vec3(1.251,1.018,.863),stains);
      float bed=fract(h*1.927+.098*layer+.037*grain)-.5;
      float rib=1.-smoothstep(.011,.147,abs(bed));
      float grained=smoothstep(.214,.816,.57*layer+.294*grain+.419*grit.b);
      ash*=.793+.321*grained-.237*rib;
      ash*=1.+wet*.352;
      pigment=mix(pigment,ash,tuff);
      vec3 edgeNormal=vec3(.211*cone.x/max(1.,radius),1.,.211*cone.y/max(1.,radius));
      ridges+=.294*tuff*sign(bed)*rib*(edgeNormal-n*dot(n,edgeNormal));
    }
    // On the eastern shore of Lake Pupuke the mapped rock is dark
    // vesicular lava, including the detached lobes and tree moulds.
    vec2 local=p-vec2(2558.,-8237.);
    vec2 a=abs(local)*vec2(.00697,.00241);
    float pupuke=stone*(1.-smoothstep(.818,1.,max(a.x,a.y)));
    if(pupuke>.008){
      vec3 flow=mix(vec3(.014,.014,.015),vec3(.051,.053,.063),
                    smoothstep(.181,1.22,pale*.561+fold*.42+grit.b*.391));
      float curl=flecks(local*1.3)+.53*flecks(local*2.274);
      float rope=fract(local.x*2.3+local.y*5.04+y*4.62+2.28*curl)-.43;
      float foldEdge=smoothstep(.792,1.15,curl)*close*smoothstep(.384,.789,strand);
      float ridge=1.-smoothstep(.003,.141,abs(rope));
      flow*=1.-.438*foldEdge*ridge;
      float holes=1.-smoothstep(.273,.546,.53*grit.b+.271*layer+.199*grain);
      float rust=smoothstep(.59,.994,shelf+.27*fold);
      flow*=mix(vec3(1.),vec3(1.323,1.046,.852),rust);
      flow*=.964-.516*holes;
      ridges+=vec3(.243,.174,.336)*ridge*sign(rope)*foldEdge;
      pigment=mix(pigment,flow,pupuke);
    }
    layer=mix(layer,.37*layer+.296*grit.b+.24*basin+.135*fold,volcanic);
    pigment*=mix(1.,.696,weights.y);
    pigment*=saltLight(layer)*(.693+.296*saltLight(grit.b));
    pigment*=.583+.36*shelf+.104*grain;
    pigment*=.917+.153*flecks(vec2(h*.11+rot.y*.13,p.x*.414-p.y*.268));
    float algae=smoothstep(.456,.882,shelf+.19*fold)*(1.-smoothstep(.24,2.319,strand));
    pigment*=mix(vec3(1.),vec3(.541,.701,.518),algae);
    pigment*=1.-.652*wet-.091*intertidal;
    pigment*=mix(vec3(1.),vec3(.523,.572,.469),silt*.341);
    if(pupuke>.008){
      // Clusters of pale shells collect above the waterline. At a
      // distance the area coverage replaces individual raised rims.
      float band=smoothstep(.023,.267,strand)*(1.-smoothstep(.987,1.826,strand));
      float dry=1.-smoothstep(1.245,4.526,strand);
      float density=.017+.136*dry+.626*band;
      float patchy=clamp(2.673*shelf+.573*grain+.352*grit.b-1.973,.017,.989);
      float cover=density*patchy;
      float unresolved=cover*.069;
      float closeShell=1.-smoothstep(4.5,17.,dist);
      float living=unresolved;
      if(closeShell>.002){
        const mat3 skew=mat3(.36,.80,-.48,-.48,.60,.64,.80,.0,.60);
        vec3 uv=skew*vec3(local.x,y,local.y)*29.816+.314*grit.xyz;
        vec3 cell=floor(uv);
        vec2 seed=cell.xz+cell.y*vec2(.719,.277);
        float r0=fleckHash(seed),r1=fleckHash(seed+6.027),r2=fleckHash(seed-3.372);
        vec3 delta=fract(uv)-.5-.423*(vec3(r0,r1,r2)-.5);
        float d=length(delta)+.175*(grit.r-.5);
        float w=.163+.209*r0;
        float shell=smoothstep(.009,.126,d)*(1.-smoothstep(w-.096,w,d));
        float high=shell*smoothstep(-.073,.049,cover-fleckHash(seed+2.27));
        living=mix(living,high*(.28+.62*r1),closeShell);
        ridges+=transpose(skew)*delta*high*closeShell;
      }
      pigment=mix(pigment,vec3(.295,.277,.216),living*pupuke);
      pigment*=1.+.34*wet*pupuke;
    }
    // The laser-scale mesh supplies the platform's own bedding.
    // Cool salt-bleached tops and darker joints follow local contrast.
    if(ledge>.002){
      float support=smoothstep(.03,.96,ledge);
      float brightness=smoothstep(.18,.811,beachSection.g);
      float seam=1.-smoothstep(.127,.413,beachSection.g);
      vec3 waterline=mix(vec3(.624,.694,.747),vec3(1.095,1.269,1.447),1.-wet);
      pigment*=mix(vec3(1.),(.409+1.108*brightness)*waterline,support);
      pigment*=1.-.357*support*seam;
      // Water finds cracks between the exposed rock layers. Trace
      // the narrow joints from roughened strata with a second set of
      // shorter tension fractures. Let the scan supply the major breaks.
      float show=support*(1.-smoothstep(21.,63.,dist));
      if(show>.005){
        vec2 st=mat2(.676,-.737,.737,.676)*p;
        float warp=.19*flecks(st*.494)+.056*flecks(st*1.166)+.029*grain;
        float bed=.342*y+.114*st.y+warp+.021*grit.b;
        float line=fract(bed+.147)-.5;
        float fault=flecks(st*vec2(.692,.186)+warp)+.044*grain-.511;
        float weather=1.-smoothstep(.539,1.0,shelf-.11*layer);
        float reach=1.-smoothstep(.427,.974,abs(line)*4.019);
        float lip=1.-smoothstep(.002,.021,abs(line));
        float split=(1.-smoothstep(.011,.054,abs(fault)))*weather;
        float narrow=(1.-smoothstep(.006,.031,abs(fault)))*reach;
        float fractures=max(lip,split*.91+narrow*.094);
        float bandLip=1.-smoothstep(.002,.061,abs(line));
        pigment*=1.-show*(.49*fractures+.18*bandLip);
        pigment*=1.+show*(.28*(layer-.39)+.145*(grain-.74));
        vec3 ridge=vec3(.254,-.1,-.248)*sign(line)*bandLip+
                   vec3(.151,.173,.197)*sign(fault)*split;
        ridges+=show*(ridge-n*dot(n,ridge));
      }
    }
    micro=mix(micro,ridges*.912,rock);
    albedo=mix(albedo,pigment,rock);
    gloss=mix(gloss,.836-.267*wet-.19*intertidal+.128*pupuke*wet,rock);
  }
  // Avoid projecting the orthophoto's water or shadows onto a near
  // rock wall, but converge back to the surveyed colour at the far edge.
  float coverage=shoreWeight;
  shoreAlbedo=albedo;
  landSlope*=1.-coverage;
  rockSlope=micro*coverage;
  landRoughness=mix(landRoughness,max(.167,gloss),coverage);
  col=mix(grass,albedo,coverage);
  return true;
}
`
