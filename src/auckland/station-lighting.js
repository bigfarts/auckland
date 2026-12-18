import {toVilla,home} from './archive.js'
import {stations,section} from './station-index.js'

// Convert camera-relative shader positions back to each platform frame.
// The constants come from the same local survey axes that place the
// meshes. There is no station texture lookup in an ordinary street.
function stationTransform(name,i=0){
  const s=stations.get(name)[i]
  const [x,z,yaw]=toVilla(s.x,s.z,s.yaw)
  const centre=section(s,0),a=section(s,s.left),b=section(s,s.right)
  const h=(centre.ay+centre.by)*.5-home.alt
  const grade=(b.ay+b.by-a.ay-a.by)*.5/(s.right-s.left)
  const f=v=>Number(v).toFixed(7)
  return `
    stationOrigin=vec3(${f(x)},${f(h)},${f(z)});
    travelAxis=vec2(${f(Math.cos(yaw))},${f(-Math.sin(yaw))});
    pitch=${f(grade)};
  `
}

// Area-light approximation for a continuous luminous tube and for the
// wide dishes at Britomart. Vary diffuse, reflected and spill light
// independently of the sky. Small highlights shift with the eye.
export const stationIllumination=`
uniform vec3 sceneGrade;
vec3 localAxes(vec3 v,vec2 t){
  return vec3(dot(v.xz,t),v.y,dot(v.xz,vec2(-t.y,t.x)));
}
vec3 stationLuminaire(vec3 L,vec3 N,vec3 E,vec3 colour,float size,float gloss){
  float r2=max(dot(L,L),.008);
  vec3 dir=L*inversesqrt(r2);
  float front=max(dot(N,dir),0.);
  float halfAngle=max(dot(N,normalize(dir+E+vec3(.0001))),0.);
  float mirror=pow(halfAngle,gloss)*(.083+.023*gloss);
  return colour*(.047+front+mirror*.31)/(size+r2);
}
vec3 suspendedLight(vec3 p,vec3 n,vec3 eye,float z,float y,float spacing,vec3 radiance){
  float x=(fract(p.x/spacing+.5)-.5)*spacing;
  vec3 offset=vec3(-x,y-p.y,z-p.z);
  return stationLuminaire(offset,n,eye,radiance,4.65,25.);
}
vec3 stationShade(vec3 P,vec3 N,vec3 E,vec3 albedo){
  vec3 stationOrigin=vec3(0.);
  vec2 travelAxis=vec2(1.,0.);
  float pitch=0.;
  int hall=0;
  if(abs(P.x-4372.27)<180.&&abs(P.z-18638.36)<95.){
    ${stationTransform('Manukau')}
    hall=5;
  }else if(abs(P.x-3069.)<56.&&abs(P.z-441.)<44.){
    ${stationTransform('The Strand')}
    hall=6;
  }else if(P.x>1950.&&P.x<2545.&&P.z< -219.&&P.z> -574.&&P.y< -27.){
    ${stationTransform('Waitemata')}
    hall=1;
  }else if(P.x>1395.&&P.x<1710.&&P.z> -254.&&P.z<16.&&P.y< -30.){
    ${stationTransform('Te Waihorotiu')}
    hall=2;
  }else if(P.x>721.&&P.x<954.&&P.z>430.&&P.z<726.&&P.y< -7.){
    ${stationTransform('Karanga-a-Hape')}
    hall=3;
    if(localAxes(P-stationOrigin,travelAxis).z< -18.5){
      ${stationTransform('Karanga-a-Hape',1)}
      hall=4;
    }
  }
  vec3 p=localAxes(P-stationOrigin,travelAxis);
  p.y-=pitch*p.x;
  vec3 n=localAxes(N,travelAxis);
  vec3 eye=localAxes(E,travelAxis);
  vec3 lux=vec3(.058,.066,.073)+vec3(.067,.061,.054)*max(n.y,0.);
  if(hall==1&&p.x< -99.1){
    float under=p.x< -132.?18.544:14.17;
    vec3 skylight=vec3(0.,under-p.y,9.824-p.z);
    lux+=vec3(.193,.178,.151);
    lux+=stationLuminaire(skylight,n,eye,vec3(19.43,22.27,25.16),7.774,22.);
    lux+=suspendedLight(p,n,eye,1.659,under,8.65,vec3(12.231,11.386,10.17));
    lux+=suspendedLight(p,n,eye,18.43,under,8.65,vec3(12.231,11.386,10.17));
    if(p.y<8.)lux+=vec3(.126,.124,.107);
  }else if(hall==1){
    float x=p.x+98.066;
    p.x=x;
    vec3 warm=vec3(7.33,6.36,5.073);
    vec3 cool=vec3(5.81,6.56,7.06);
    lux+=vec3(.063,.049,.041);
    lux+=suspendedLight(p,n,eye,6.938,4.17,5.276,warm);
    lux+=suspendedLight(p,n,eye,18.07,4.17,5.276,warm);
    lux+=suspendedLight(p,n,eye,12.875,5.702,10.552,vec3(8.96,7.87,6.23));
    lux+=suspendedLight(p,n,eye,p.z<10.?-7.16:28.1,3.6,2.638,cool*.482);
    float rel=(fract(x/15.828+.5)-.5)*15.828;
    vec3 blue=vec3(.083,.79,4.118);
    lux+=stationLuminaire(vec3(-rel,3.73-p.y,12.88-p.z),n,eye,blue,3.97,41.);
    float border=min(p.z+8.31,29.22-p.z);
    lux*=1.-.71*smoothstep(199.,259.,x);
    lux*=mix(.44,1.,smoothstep(-.066,1.71,border));
  }else if(hall==2){
    float along=p.x+94.55;
    p.x=along;
    lux+=vec3(.119,.107,.098);
    lux+=suspendedLight(p,n,eye,0.,6.39,5.7,vec3(5.72,5.85,5.738));
    for(float side=-1.;side<1.1;side+=2.){
      vec3 gap=vec3(0.,5.13-p.y,2.24*side-p.z);
      lux+=stationLuminaire(gap,n,eye,vec3(5.17,4.94,4.33),3.187,28.);
    }
    lux*=mix(1.,.309,smoothstep(172.,208.,along));
  }else if(hall==6){
    vec3 lounge=vec3(p.x-141.38,p.y+1.192+pitch*p.x,p.z-26.94);
    lux+=vec3(.203,.166,.129);
    lux+=suspendedLight(lounge,n,eye,-4.63,2.928,3.431,vec3(6.7,5.81,4.91));
    lux+=suspendedLight(lounge,n,eye,4.42,3.14,3.175,vec3(9.26,7.81,5.87));
  }else if(hall==5){
    // Warm timber lobby lighting above the cool concrete trench. Blend
    // at the escalator opening where both systems light the same stone.
    float floorY=p.y+pitch*p.x-1.017;
    float inLobby=smoothstep(3.06,6.094,floorY);
    lux+=vec3(.158,.155,.156);
    if(p.x<89.){
      lux+=suspendedLight(p,n,eye,p.z<6.1?.724:11.559,3.324,3.934,vec3(6.9,6.84,6.54));
      float head=smoothstep(82.,89.,p.x);
      lux+=vec3(.112,.132,.155)*(1.-smoothstep(43.,63.,p.x));
      lux+=head*vec3(.084,.081,.069);
    }else{
      vec3 local=vec3(p.x-99.016,floorY,p.z-4.164);
      float z=(floor(local.z/3.351+.5))*3.351;
      lux+=suspendedLight(local,n,eye,z,4.929,2.571,vec3(7.66,6.49,5.28))*(1.-inLobby);
      lux+=suspendedLight(local,n,eye,z,10.51,2.733,vec3(5.611,4.252,3.299))*inLobby;
      lux+=vec3(.158,.139,.113)*inLobby;
    }
  }else if(hall>=3){
    float z=p.z-(hall==3?1.72:-3.37)+p.x*(hall==3?.0078:.014);
    lux+=vec3(.103,.082,.071);
    for(float side=-1.;side<1.1;side+=2.){
      vec3 gap=vec3(0.,5.179-p.y,side*2.636-z);
      lux+=stationLuminaire(gap,n,eye,vec3(7.04,6.41,5.59),4.817,35.);
    }
    vec3 rim=vec3(0.,3.18-p.y,(hall==3?-4.06:4.06)-z);
    lux+=stationLuminaire(rim,n,eye,vec3(2.624,2.42,2.134),2.664,22.);
    lux*=1.-.64*smoothstep(83.,111.,abs(p.x));
  }else{
    // Small periodic pools from the service lights in a running tunnel.
    lux*=.753+.322*sin(P.x*.75+P.z*.672);
  }
  if(hall>0){
    float plinth=smoothstep(-.163,.77,p.y);
    lux*=mix(.615+.325*max(n.y,0.),1.,plinth);
    lux*=mix(.523,1.,smoothstep(-.793,.09,p.y));
    float soffit=smoothstep(5.24,6.825,p.y)*max(-n.y,0.);
    lux+=soffit*vec3(.14,.11,.095);
  }
  vec3 sky=vec3(.029,.031,.037);
  float fresnel=pow(1.-clamp(dot(n,eye),0.,1.),3.);
  return albedo*lux+sky*fresnel*.224;
}
`
