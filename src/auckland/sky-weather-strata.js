// Inverse response of the rendered columns, measured by
// scripts/survey/sky-weather-cover.mjs. A modelled areal fraction is
// different from the threshold that shapes the liquid water content.
// The daytime boundary layer supports taller cumulus, so its response
// changes with solar elevation. The two upper profiles are independent.
export const areaKnots=[0,.01,.04,.1,.2,.3,.45,.6,.75,.9,.97,1]
export const solarKnots=[1,9,16,26,68]
const levels=solarKnots.map(a=>Math.sin(a*Math.PI/180))
const boundary=[
  [0,.269,.378,.474,.537,.573,.617,.657,.7,.773,.842,1],
  [0,.205,.302,.397,.487,.538,.593,.645,.699,.773,.842,1],
  [0,.175,.242,.322,.423,.5,.578,.641,.698,.773,.842,1],
  [0,.165,.212,.272,.364,.457,.563,.639,.699,.774,.842,1],
  [0,.16,.198,.231,.284,.361,.528,.63,.7,.774,.842,1]
]
const middle=[0,.019,.083,.198,.306,.384,.484,.583,.694,.844,.962,1]
const ice=[0,.056,.084,.153,.233,.295,.376,.456,.55,.686,.817,1]

function setting(curve,coverage){
  let hi=1
  while(hi<areaKnots.length-1&&areaKnots[hi]<coverage)hi++
  const lo=hi-1
  const t=(coverage-areaKnots[lo])/(areaKnots[hi]-areaKnots[lo])
  return curve[lo]+(curve[hi]-curve[lo])*t
}
export function projectLayers(layers,sunHeight,out){
  if(layers.w<=0)return out.set(0,0,0,0)
  let hi=1
  while(hi<levels.length-1&&levels[hi]<sunHeight)hi++
  const lo=hi-1
  const t=Math.max(0,Math.min(1,(sunHeight-levels[lo])/(levels[hi]-levels[lo])))
  const a=setting(boundary[lo],layers.x),b=setting(boundary[hi],layers.x)
  return out.set(a+(b-a)*t,setting(middle,layers.y),setting(ice,layers.z),layers.w)
}

// Slow variation between weather systems in addition to the short-term
// advection by wind. Use continuous UTC days so consecutive frames stay
// continuous through midnight, DST and New Year, and a shared date opens
// on the same field. XY are a displacement in km. Z shapes the amount
// of high filaments when the weather has no separate upper-air report.
export function cloudField(epoch,out){
  const d=epoch/86400000
  return out.set(
    12.14*Math.sin(.4283*d)+5.39*Math.sin(1.2579*d),
    10.72*Math.cos(.5173*d)+4.11*Math.sin(1.0827*d),
    .52+.286*Math.cos(1.1791*d)+.194*Math.sin(2.2764*d))
}

// Independent slow changes in upper winds turn the high cloud streaks.
// This is a continuous, deterministic field, not a seasonal colour or
// cloud multiplier. Store the rotation minus identity so a zero uniform
// in the offline coverage survey preserves the calibration orientation.
export function iceTurn(epoch,out){
  const d=epoch/86400000
  const a=Math.sin(.97*d)+.58*Math.sin(.23*d)+.22*Math.cos(.373*d)
  return out.set(Math.cos(a)-1,Math.sin(a))
}

// Open-Meteo cloud fractions are areas below 3 km, from 3–8 km and
// above 8 km. They can overlap. Derive a separate optical path for
// each deck so a thin cirrus veil never creates low-level cumulus.
export const strata=`
  uniform vec4 cloudLayers;
  uniform sampler2D cirrus;
  uniform vec2 iceTurn;
  uniform float fibreTable;
  float upperRange(float h,float y,float target){
    float k=max(.0,target-h)*(12742.+target+h);
    float r=(6371.+h)*y;
    return k/(sqrt(r*r+k)+r);
  }
  // A shallow, pleated field of middle-level droplets. Circulation
  // above the boundary layer is faster than at the low cloud base.
  float middleDensity(vec2 xz,float h,float cover,float lod){
    vec2 q=yaw*(xz+.62*cloudField.xy-.00147*windOffset);
    vec4 front=cells(vec3(q*vec2(.043,.066),.693),.0);
    vec2 shear=1.17*(front.ga-.5)+vec2(.081,-.176)*(h-.5);
    vec2 folded=q+shear;
    vec4 roll=cells(vec3(folded*vec2(.117,.268),.23+.113*h-.000214*weatherTime),max(.0,lod-2.11));
    float depth=.473*front.r+.128*front.g+.197*roll.r+.156*roll.a;
    float shift=h-.462+.133*(front.a-.5)+.117*(roll.r-.5);
    float amount=depth-(.671-.412*cover)-1.131*shift*shift;
    if(amount<-.169)return .0;
    float fringe=smoothstep(-.169,-.103,amount);
    // The small elements in an altocumulus layer curl around larger
    // rolls. Erode the cloudlet edges at scales resolved by this ray.
    vec2 eddy=folded+.297*(roll.rg-.5);
    vec4 tuft=cells(vec3(eddy*vec2(.429,.689),.71+.145*h),max(.0,lod-.924));
    vec4 mist=cells(vec3((eddy+.081*tuft.ag)*1.751,.13+.268*h),lod+.267);
    amount+=.119*(tuft.r-.49)+.098*(tuft.g-.5)+.061*(tuft.a-.53)+
            .065*(mist.a-.53)+.071*(mist.g-.5)+.043*(mist.b-.57);
    float profile=smoothstep(.0,.19,h)*(1.-smoothstep(.71,1.,h));
    return clamp(5.2*amount+.046,.0,1.)*profile*fringe;
  }
  vec4 middleColumn(vec3 p,vec3 d,bool detailed){
    const float base=3.92,top=4.46;
    float amount=cloudLayers.y*cloudLayers.w;
    if(amount<.001||d.y<.017||p.y>=top)return vec4(.0);
    float first=upperRange(p.y,d.y,base);
    if(first>=76.)return vec4(.0);
    float last=upperRange(p.y,d.y,top);
    int count=detailed?min(34,14+int(6.1*sqrt(last-first))):8;
    // Fine measured variation in condensate perturbs the whole column.
    // Project once at the inversion, avoiding repeated texture features
    // along nearly horizontal paths through a thin cloud.
    vec2 centre=p.xz+d.xz*(.5*(first+last))+.62*cloudField.xy-.00147*windOffset;
    float humidity=.0;
    if(stratusTable>.5){
      vec2 uv=yaw*centre*.219;
      float footprint=log2(max(1.,.36*last/max(.047,d.y)));
      float edge=textureLod(stratus,uv,footprint).r-.5;
      humidity=.093*edge;
    }
    float pattern=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    float stepKm=(last-first)/float(count);
    float lod=max(.0,log2(stepKm*37.62));
    float tau=.0,mass=.0,moment=.0;
    for(int j=0;j<34;j++){
      if(j>=count||tau>6.5)break;
      float offset=detailed?.687*(fract(pattern+.618034*float(j))-.5):.0;
      float t=first+(float(j)+.5+offset)*stepKm;
      float h=(p.y+t*(d.y+t*(1.-d.y*d.y)/12742.)-base)/(top-base);
      float path=middleDensity(p.xz+t*d.xz,h,cloudLayers.y+humidity,lod)*stepKm*(8.49+10.31*cloudLayers.y);
      float weight=path/(1.+tau*tau);
      mass+=weight;
      moment+=h*weight;
      tau+=path;
    }
    float blend=cloudLayers.w*smoothstep(.0,.079,cloudLayers.y);
    float alpha=(1.-exp(-tau))*blend*(1.-smoothstep(41.,76.,first));
    alpha*=.51+.49*smoothstep(.0,.506,tau);
    float depth=moment/max(.0001,mass);
    return vec4(alpha,tau,mix(first,last,depth),depth);
  }
  float thinField(vec2 xz,float t,float slope,bool detailed){
    // The survey is a panorama. Only its upper and middle bands have
    // useful ice detail. Sample overlapping strips in kilometres at
    // cloud height so that the texture does not stretch radially toward
    // a fixed point over the city or move with the viewer's height.
    vec2 p=yaw*xz;
    vec2 strip=vec2(.839+.0167*p.x,.32+.154*p.y);
    float row=floor(strip.y);
    float v=fract(strip.y);
    vec2 u=vec2(row,row+1.);
    vec2 lon=strip.x+.618034*u+.113*sin(2.17*u);
    float fade=smoothstep(.148,.852,v);
    // Oblique rays see a larger area of cloud per pixel.
    float footprint=max(1.,.069*t/max(.052,slope));
    float lod=max(detailed?.0:1.34,log2(footprint));
    float a=textureLod(cirrus,vec2(lon.x,.465+.386*v),lod).r;
    float b=textureLod(cirrus,vec2(lon.y,.465+.386*(v-1.)),lod).r;
    return (mix(a,b,fade)-.502)*inversesqrt(1.-2.*fade*(1.-fade));
  }
  vec2 iceColumn(vec3 p,vec3 ray,bool detailed){
    // A high-only report can have an empty lower deck. An empty
    // manual sky must also remove the photographic ice filaments.
    float manual=smoothstep(.0,.231,cloudCover)*(1.-cloudLayers.w);
    if(ray.y<=.0||p.y>=8.02||(manual<=.0&&cloudLayers.z*cloudLayers.w<=.0))return vec2(.0);
    float t=upperRange(p.y,ray.y,8.02);
    vec2 xz=p.xz+ray.xz*t-.00188*windOffset+vec2(2.37,4.01)+cloudField.xy;
    // Transform the *world* intercept of the ray. The same streak then
    // aligns in the visible dome, reflections, sun mask and shadows.
    xz+=mat2(iceTurn,vec2(-iceTurn.y,iceTurn.x))*xz;
    vec2 q=yaw*xz;
    vec4 high=cells(vec3(.033*q,.413),.0);
    vec2 swirl=vec2(high.ra-.5)*1.45;
    vec4 streak=cells(vec3((q+swirl)*vec2(.051,.267),.327),.0);
    vec4 tiny=cells(vec3((q+swirl)*vec2(.177,.819),.16),.0);
    float density=.541*high.r+.264*streak.r+.131*streak.a+.064*tiny.r;
    float veil=smoothstep(.534,.836,density)*(.011+.047*cloudCover);
    float detail=.0;
    if(fibreTable>.5){
      detail=thinField(xz+swirl*.238,t,ray.y,detailed);
      float fibre=max(.0,.015+.658*detail);
      veil+=fibre*(.265+.767*cloudCover)*(1.-.296*coupling())*(1.-.663*smoothstep(.167,.812,sunVector.y));
    }
    veil*=smoothstep(.036,.203,ray.y)*(1.-smoothstep(.79,1.,cloudCover));
    // Filaments collect in patches, with clear gaps between them.
    // Independent forecast layers replace this synthetic field below.
    // High humidity in one layer need not imply ice aloft. A dry
    // upper-air mass can leave the entire patch free of high cloud.
    float humid=cloudField.z+.168*(high.g-.5);
    float patches=smoothstep(.141,.438,humid)*smoothstep(.442,.887,density+.53*humid-.108);
    veil*=smoothstep(.0,.231,cloudCover)*patches;
    if(cloudLayers.w>.001){
      float cover=cloudLayers.z;
      float humidity=density+.39*detail;
      float line=.748-.496*cover;
      float crystal=smoothstep(line-.165,line+.233,humidity)*smoothstep(.0,.093,cover);
      float grain=clamp(.49+2.218*detail,.0,1.);
      float tau=crystal*(.061+.124*cover)*(.252+1.387*grain);
      float opacity=(1.-exp(-tau/max(.186,.083+ray.y)))*smoothstep(.018,.151,ray.y);
      veil=mix(veil,opacity,cloudLayers.w);
    }
    return vec2(veil,t);
  }
`

export const upperLight=`
  vec3 middleLight(vec3 ray,vec3 background,vec4 layer){
    // The wide scattering lobe lights a thin patch from behind. The
    // direct beam falls away on the underside of a thick rolling bank.
    float mu=clamp(dot(ray,sunVector),-1.,1.);
    float sy=cosineAt(observer.y,sunVector.y,mu,layer.z,4.19);
    vec3 sun=beam(4.19,sy);
    vec2 site=observer.xz+ray.xz*layer.z;
    float span=(1.-layer.w)*.54/max(.164,sy);
    float shade=.0;
    if(sy>-.063){
      // Estimate the path back to the sun through this same fold.
      float toward=.0;
      for(int i=0;i<3;i++){
        float u=(float(i)+.37)/3.;
        float h=mix(layer.w,1.,u);
        toward+=middleDensity(site+sunVector.xz*span*u,h,cloudLayers.y,1.93);
      }
      shade=exp(-.368*layer.y-4.49*span*toward);
    }
    float day=smoothstep(-.146,.123,sy);
    vec3 diffuse=diffuseLight(4.19,sy)*incidentSun()*1.98+vec3(.11,.135,.178)*day;
    float forward=hg(.716,mu);
    vec3 incident=incidentSun()*sun*(.084+.214*forward);
    vec3 lit=incident*(.141+.859*shade)+diffuse*(.584+.618*layer.w+.256*shade);
    if(nightLevel>.001){
      float power=localLight(observer.xz+ray.xz*layer.z,9.16);
      lit+=nightLevel*(vec3(.0026,.0039,.0066)+vec3(.019,.014,.011)*power);
    }
    if(stratusTable>.5){
      vec2 q=observer.xz+ray.xz*layer.z-.00147*windOffset;
      float lod=log2(max(1.,.183*layer.z/max(.038,ray.y)));
      float roughness=textureLod(stratus,yaw*q*.082,lod).r-.5;
      lit*=exp2(1.82*roughness);
    }
    float air=exp(-layer.z*(.024+.012*rainLevel));
    return mix(background,lit,layer.x*air);
  }
`
