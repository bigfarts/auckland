import {marineProfile} from './sky-weather-fog.js'
import * as T from '../../vendor/three/three.module.js'
import {sunDir} from '../materials.js'

const fixedAxis=sunDir.clone()
const {clamp,smoothstep:ramp}=T.MathUtils
export function celestialLighting(view,sun,skyLight){
  const w=view.weather
  const spare=new T.Vector3()
  const daylight=sun.color.clone(),hemisphere=skyLight.color.clone(),ground=skyLight.groundColor.clone()
  const sunEnergy=sun.intensity,diffuse=skyLight.intensity
  let dynamic=false,lastUpdate=-1e6
  return function update(force){
    const active=w.weatherMode.value>.5
    const changed=active!==dynamic
    dynamic=active
    const flux=w.solarFlux.value,bounce=w.diffuseFlux.value
    if(!active){
      if(!changed)return false
      sunDir.copy(fixedAxis)
      sun.color.copy(daylight)
      sun.intensity=sunEnergy
      skyLight.color.copy(hemisphere)
      skyLight.groundColor.copy(ground)
      skyLight.intensity=diffuse
      flux.setScalar(1)
      bounce.setScalar(1)
      return true
    }
    const night=w.nightLevel.value
    const s=w.sunVector.value,moon=w.moonVector.value
    const moonlit=ramp(moon.y,.012,.31)*clamp(.5-.5*s.dot(moon),0,1)
    const cloud=ramp(w.cloudCover.value,.557,.988)
    const overcast=cloud*(.92+.08*w.rainLevel.value)
    const altitude=Math.asin(clamp(s.y,-1,1))*180/Math.PI
    // Kasten–Young optical air mass, referred to the source hemisphere.
    // The shortest wavelengths lose much more energy at a low sun angle.
    const m=1/(Math.max(0,s.y)+.50572*Math.pow(6.07995+Math.max(0,altitude),-1.6364))
    const mass=Math.max(-.3,m-1.09)
    const rim=ramp(altitude,-.4,1.46)
    // Inverse-square solar irradiance. Leave the lunar term and night
    // ambient as independent sources when the sun has set.
    const irradiance=w.solarScale.value**2
    const direct=(1-.96*overcast)*rim*irradiance
    const moonbeam=(.049+.286*moonlit)*night*(1-.78*overcast)
    flux.set(
      Math.exp(-.047*mass)*direct+moonbeam*.697,
      Math.exp(-.088*mass)*direct+moonbeam*.832,
      Math.exp(-.157*mass)*direct+moonbeam
    )
    const sky=(1+overcast*.713-night*.186+.18*rim*(1-ramp(s.y,.024,.281)))*(1+(irradiance-1)*(1-night))
    bounce.set(sky*(1-.074*cloud),sky*(1-.025*cloud),sky*(1+.048*cloud))
    skyLight.color.setRGB(hemisphere.r*bounce.x,hemisphere.g*bounce.y,hemisphere.b*bounce.z)
    skyLight.groundColor.setRGB(ground.r*bounce.x,ground.g*bounce.y,ground.b*bounce.z)
    sun.color.setRGB(daylight.r*flux.x,daylight.g*flux.y,daylight.b*flux.z)
    // At civil dusk control of the directional shadow maps transfers to
    // the moon. Keep the camera above the map while neither light is up.
    if(s.y>-.018)spare.copy(s)
    else if(moon.y>.036)spare.copy(moon)
    else spare.copy(fixedAxis)
    spare.y=Math.max(spare.y,.033)
    spare.normalize()
    const now=performance.now()
    if(changed||force||now-lastUpdate>=121&&spare.distanceToSquared(sunDir)>7e-7){
      const repaint=changed||spare.distanceToSquared(sunDir)>5e-10
      if(repaint){
        lastUpdate=now
        sunDir.copy(spare)
      }
      return repaint
    }
    return false
  }
}

export const climateLight=marineProfile+`
uniform vec3 solarFlux;
uniform vec3 diffuseFlux;
vec3 localCloudShade(vec3 pos,float reach,float diffuse){
  vec2 uv=(pos.xz-cloudShadowBox.xy-(pos.y-cloudShadowBox.w)*sunVector.xz/max(.035,sunVector.y))*cloudShadowBox.z;
  float margin=max(abs(uv.x),abs(uv.y));
  if(cloudShadowBox.z<=0.||margin>.5||sunVector.y<=0.)return vec3(1.);
  float cover=textureLod(cloudShadow,uv+.5,smoothstep(1500.,10400.,reach)*2.41).r;
  float shelter=mix(.365,1.,smoothstep(.027,.28,diffuse));
  float beam=clamp(dot(solarFlux,vec3(.211,.687,.102)),0.,1.);
  float shade=cover*beam*shelter*(1.-smoothstep(.442,.5,margin));
  return 1.-vec3(.702,.66,.587)*shade;
}
vec3 skyRay(vec3 d,float lod){
  vec2 uv=vec2(.5+atan(d.z,d.x)*.159154943,.5+asin(clamp(d.y,-1.,1.))*.318309886);
  return textureLod(weatherSky,uv,lod).rgb;
}
uniform vec2 windOffset;
// Fixed distance intervals keep the lower layers in place as a more
// distant building is revealed. Integrate the vertical profile exactly
// within each interval. Beyond the harbour, use the mean profile again.
vec2 mistPath(vec3 ray,float reach,float y,float endY,vec2 layer){
  vec2 halfTexel=.5/vec2(textureSize(cloudShadow,0));
  float sum=.0,light=.0,previous=.0;
  for(int i=1;i<=6;i++){
    float next=min(reach,114.*float(i*i));
    vec2 xz=eyeToWorld[3].xz+ray.xz*(.5*(previous+next));
    vec2 uv=mix(halfTexel,1.-halfTexel,mistAddress(xz,windOffset));
    vec2 field=textureLod(cloudShadow,uv,0.).gb;
    float a=max(-2.,y+ray.y*previous),b=max(-2.,y+ray.y*next);
    float path=(next-previous)*lowDensity(field,a,b);
    sum+=path;
    light+=path*(field.y-.5);
    previous=next;
    if(next>=reach)break;
  }
  if(previous<reach)sum+=(reach-previous)*lowDensity(vec2(.5),max(-2.,y+ray.y*previous),endY);
  float column=mix(reach*marineDensity(layer.x,y,endY),sum,layer.y);
  return vec2(column,1.+.129*layer.y*light/max(.001,column));
}
// Extinction is integrated over a density profile, so a high camera
// can see summits above fog that hides the shoreline.
void maritimeAir(vec3 p,float reach,float sunDot,inout float visibility,inout vec3 veil){
  vec3 d=mat3(eyeToWorld)*normalize(vec3(p.xy,-p.z));
  float y=max(-2.,eyeToWorld[3].y+55.54);
  float endY=max(-2.,y+d.y*reach);
  vec2 layer=marineLayer(mistDensity,rainLevel);
  vec2 path=layer.y<.001||mistRelief(mistDensity)<.001?
    vec2(reach*meanDroplets(layer,y,endY),1.):mistPath(d,reach,y,endY,layer);
  float optical=mistDensity*path.x;
  float marine=.000020*min(3200.,reach)+.000061*max(0.,reach-3200.);
  float air=1.-exp(-marine-optical);
  // Nearby ground seen from above receives less of the clear-air
  // horizon veil. Keep the original extinction in fog and showers.
  air*=1.-.34*smoothstep(.028,.22,-d.y)*(1.-smoothstep(.000039,.00021,mistDensity))*(1.-smoothstep(492.,1087.,reach));
  // In very thick air, use the radiance of the sky along the ray as
  // the source throughout the path. Mixing a brighter local tint into
  // two or three optical depths of rain would leave a luminous ring.
  float limit=smoothstep(1.34,3.83,optical);
  float thick=max(limit,smoothstep(.00014,.000663,mistDensity));
  vec3 ray=normalize(vec3(d.x,mix(.016,max(.00001,d.y),limit),d.z));
  vec3 horizon=skyRay(ray,mix(3.84,.84,max(.53*thick,limit)));
  float fog=smoothstep(.0001,.0028,mistDensity);
  float haze=smoothstep(.00004,.0006,mistDensity);
  vec3 sky=mix(hazeTint,min(horizon,vec3(2.26,1.95,1.67)),.41+.36*haze);
  vec3 clear=mix(sky*vec3(.33,.423,.532),sky,smoothstep(1250.,10191.,reach));
  float bright=1.-nightLevel*.874;
  vec3 diffuse=mix(vec3(.593,.664,.725)*sceneGrade,sky,.744);
  vec3 tint=mix(clear,diffuse,max(fog,haze*.755));
  float scatter=.068*pow(sunDot,4.)+.381*pow(sunDot,17.);
  visibility*=1.-air;
  veil=(tint+solarFlux*scatter*(1.-.86*haze))*air+veil*sceneGrade*bright;
  veil=mix(veil,horizon*air,thick)*path.y;
}
`
