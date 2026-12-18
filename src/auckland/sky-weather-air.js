import {skyglow} from './sky-weather-urban.js'

export const airRows=176

// Spherical atmosphere in kilometres. Optical coefficients are RGB samples
// of molecular, aerosol and ozone extinction. The atmosphere is independent
// of the weather volume. Two small tables cache sunlight reaching each
// altitude and the near-isotropic component of repeatedly scattered light.
const air=`
  const float earth=6371.;
  const float airHeight=${airRows}.;
  const float topAir=100.;
  const float pi=3.14159265359;
  const vec3 gas=vec3(.005802,.013558,.0331);
  const vec3 ozone=vec3(.00065,.001881,.000085);
  uniform float solarScale;
  const vec3 solar=vec3(10.8,11.9,12.8);
  vec3 incidentSun(){return solar*(solarScale*solarScale);}
  float sq(float a){return a*a;}
  float sat(float a){return clamp(a,0.,1.);}
  float hg(float g,float mu){
    float k=1.+g*g-2.*g*mu;
    return .07957747*(1.-g*g)/(k*sqrt(k));
  }
  float shell(float alt,float mu,float h){
    float c=(alt+earth)*mu;
    return sqrt(max(0.,c*c+(h-alt)*(2.*earth+h+alt)))-c;
  }
  float altitude(float alt,float mu,float d){
    // Subtracting the Earth radius directly loses the lowest metre.
    float r2=(d+2.*(earth+alt)*mu)*d+alt*(2.*earth+alt);
    return max(0.,r2/(sqrt(max(0.,earth*earth+r2))+earth));
  }
  vec2 skyUV(float h,float y){
    return vec2(.5+.5*sign(y)*sqrt(abs(y)),sqrt(max(0.,h)/topAir));
  }
  vec2 skyInputs(vec2 uv){
    float q=uv.x*2.-1.;
    return vec2(sq(uv.y)*topAir,q*abs(q));
  }
  // A low aerosol layer over water gives depth to blue summer skies
  // without tinting white clouds with the same amount of blue.
  void optical(float h,out vec3 molecular,out float spray,out vec3 extinct){
    molecular=gas*exp(-.125*h);
    spray=.00364*exp(-h/1.21);
    extinct=molecular+vec3(spray*1.104)+ozone*max(0.,1.-abs(h-25.)/15.);
  }
`
export const transmittance=air+`
  void main(){
    vec2 d=skyInputs(coord);
    float h=d.x,mu=d.y;
    float groundLimit=-sqrt(max(0.,h*(2.*earth+h)))/(earth+h);
    float visible=smoothstep(groundLimit-.00465,groundLimit+.00465,mu);
    if(visible==0.){gl_FragColor=vec4(0.);return;}
    float lengthKm=shell(h,mu,topAir);
    vec3 tau=vec3(0.);
    float prev=0.;
    for(int i=1;i<=64;i++){
      float u=float(i)*(1./64.);
      float d=lengthKm*mix(u*u,u,.073);
      vec3 gas,sigma;float dust;
      optical(altitude(h,mu,(d+prev)*.5),gas,dust,sigma);
      tau+=sigma*(d-prev);
      prev=d;
    }
    gl_FragColor=vec4(exp(-tau)*visible,visible);
  }
`
const beams=air+`
  uniform sampler2D pathLight;
  vec3 beam(float h,float y){
    return textureLod(pathLight,skyUV(h,y),0.).rgb;
  }
  float cosineAt(float h,float mu,float along,float lengthKm,float altitudeM){
    return ((earth+h)*mu+lengthKm*along)/(earth+altitudeM);
  }
  vec3 beer(vec3 extinction,vec3 through){
    return (1.-through)/max(extinction,vec3(.00000001));
  }
`
// Angular transport after the first bounce is close to isotropic. Integrate
// the path from each direction and sum a geometric series for higher orders.
// This table and the optical columns require no work on a moving frame.
export const multiple=beams+`
  void main(){
    vec2 inputs=skyInputs(coord);
    float h=inputs.x,mu=inputs.y;
    float tangent=sqrt(max(0.,1.-mu*mu));
    vec3 source=vec3(0.),scatter=vec3(0.);
    const int rays=24;
    for(int j=0;j<rays;j++){
      float y=2.*(float(j)+.5)/float(rays)-1.;
      float along=y*mu+cos(float(j)*2.3999632)*sqrt(1.-y*y)*tangent;
      float maximum=shell(h,y,topAir);
      bool ground=y<0.&&(earth+h)*(earth+h)*y*y>h*(2.*earth+h);
      if(ground)maximum=-(earth+h)*y-sqrt(max(0.,sq((earth+h)*y)-h*(2.*earth+h)));
      vec3 T=vec3(1.);
      float prev=0.;
      for(int i=1;i<=18;i++){
        float u=float(i)/18.;
        float at=maximum*mix(u*u,u,ground?.92:.11);
        float mid=.5*(prev+at);
        float z=altitude(h,y,mid);
        float solarY=cosineAt(h,mu,along,mid,z);
        vec3 r,sigma;float m;
        optical(z,r,m,sigma);
        vec3 ex=exp(-sigma*(at-prev));
        vec3 bounced=T*beer(sigma,ex)*(r+m);
        source+=bounced*beam(z,solarY)*.07957747;
        scatter+=bounced;
        T*=ex;
        prev=at;
      }
      if(ground){
        float sy=cosineAt(h,mu,along,maximum,0.);
        vec3 grey=T*vec3(.116,.138,.117);
        source+=grey*(max(0.,sy)/pi)*beam(0.,sy);
        scatter+=grey;
      }
    }
    gl_FragColor=vec4(source/max(vec3(.5),vec3(float(rays))-scatter),1.);
  }
`
export const clearSky=beams+`
  uniform sampler2D skyMultiple;
  vec3 diffuseLight(float h,float mu){
    return textureLod(skyMultiple,skyUV(h,mu),0.).rgb;
  }
  vec2 airMap(vec3 v){
    // Square-root elevation spends samples near the horizon. Map the
    // pole to a texel centre so every azimuth agrees at the zenith.
    float height=asin(clamp(v.y,-1.,1.))*.636619772;
    return vec2(.5+atan(v.z,v.x)*.159154943,.5+.5*((airHeight-1.)/airHeight)*sign(height)*sqrt(abs(height)));
  }
`
export const atmosphere=clearSky+`
  uniform vec3 sunVector,moonVector;
  uniform vec3 observer;
  uniform float nightLevel,cloudCover,rainLevel,cityGlow;
  ${skyglow}
  uniform sampler2D sunrise;
  uniform float solarTable;
  vec3 litMorning(vec3 d,float c,float y){
    // Angular radiance ratios measured in the clear HDR sunrise survey.
    // Remap the solar vertical independently of the visible horizon, then
    // adapt the aerial colour for grazing incidence over the Waitemata.
    float bearing=dot(d.xz,normalize(sunVector.xz))/max(.001,length(d.xz));
    float a=acos(clamp(bearing*smoothstep(.0,.121,length(d.xz)),-1.,1.));
    float e=asin(clamp(y,0.,1.));
    float s=asin(clamp(sunVector.y,-.014,.209));
    float lowSun=1.-smoothstep(.002,.051,sunVector.y);
    float horizonHeight=e*(1.+.43*lowSun*exp(-e));
    float sourceSun=.0376;
    float targetSun=s*(1.+.43*lowSun*exp(-s));
    float shift=sourceSun-targetSun;
    // A one-to-one angular warp aligns the surveyed sun with the
    // ephemeris. Compress the strip beneath it as the sun climbs.
    float t=horizonHeight-targetSun;
    float z=horizonHeight+shift*exp(-sq(t/.221));
    if(shift<0.){
      float ratio=sourceSun/targetSun;
      if(t<=0.)z=horizonHeight*ratio;
      else z=sourceSun+t*(1.-(1.-ratio)*exp(-t/.068))-shift*smoothstep(.0,.264,t);
    }
    vec2 uv=sqrt(vec2(a,2.*z)/pi);
    vec3 measured=exp2(textureLod(sunrise,uv,.0).rgb*9.-2.);
    float oblique=smoothstep(.17,1.469,a);
    float orange=exp(-11.8*horizonHeight),far=exp(-7.1*horizonHeight);
    vec3 grading=vec3(.031+.814*orange+.029*far,
                      .044+.389*orange+.039*far,
                      .061+.083*orange+.043*far);
    grading+=vec3(.022+.051*far,.069+.084*far,.136+.03*far)*oblique;
    vec3 result=measured*grading;
    float gleam=pow(max(0.,c),31.);
    float back=smoothstep(.62,1.67,a);
    float rim=exp(-e*16.);
    result*=mix(vec3(1.02,.98,.98),vec3(.869,.908,1.07),back*rim);
    result+=vec3(.048,.082,.122)*gleam;
    float height=smoothstep(.046,.296,horizonHeight);
    result*=mix(vec3(1.,1.047,1.114),vec3(.548,.832,1.037),height);
    result*=mix(vec3(1.),vec3(.718,.876,1.),height*oblique);
    float streak=exp(-sq(e/.078));
    result*=mix(vec3(1.),vec3(1.23,.922,.556),streak);
    result+=vec3(.097,.068,.063)*streak*gleam;
    result+=vec3(.007,.024,.019)*exp(-sq((e-.147)/.069));
    result*=vec3(1.017,1.07,1.068);
    // Near the rising disc, the long aerosol path shifts the scattered
    // energy into amber. This contribution travels through clouds too.
    float goldBand=exp(-sq(max(.0,e-.55*sunVector.y)/.041));
    float aureole=pow(max(.0,c),23.);
    float bloom=pow(max(.0,c),235.);
    float field=goldBand*aureole*(1.-.75*bloom);
    result*=mix(vec3(1.),vec3(1.47,.435,.054),pow(field,.84));
    result+=vec3(1.514,.291,.054)*goldBand*bloom;
    result+=vec3(.032,.018,.009)*exp(-e*5.)*(1.-back);
    float gold=smoothstep(-.044,.026,sunVector.y);
    result*=mix(vec3(.921,.715,.576),vec3(1.),gold);
    result*=.32+.68*smoothstep(-.074,.003,sunVector.y);
    return result;
  }
  void main(){
    float bearing=(coord.x-.5)*6.283185307;
    float y=(coord.y*2.-1.)*(airHeight/(airHeight-1.));
    y=sin(y*abs(y)*1.570796327);
    // At street level the sky mesh is clipped at the visible horizon.
    // Extend its lower edge for a few degrees beneath it in reflection.
    float h=max(.001,observer.y);
    float dip=sqrt(2.*h/earth);
    y=max(y,-dip*.94);
    float c=sqrt(max(0.,1.-y*y));
    vec3 d=vec3(c*cos(bearing),y,c*sin(bearing));
    float cosine=clamp(dot(d,sunVector),-1.,1.);
    float molecular=.0596831*(1.+cosine*cosine);
    float aerosol=hg(.77,cosine);
    float maximum=shell(h,y,topAir);
    vec3 total=vec3(0.),T=vec3(1.);
    float prev=0.;
    for(int i=1;i<=32;i++){
      float u=float(i)/32.;
      float at=maximum*mix(u*u,u,.039);
      float mid=.5*(prev+at);
      float z=altitude(h,y,mid);
      float solarY=cosineAt(h,sunVector.y,cosine,mid,z);
      vec3 r,sigma;float m;
      optical(z,r,m,sigma);
      vec3 ex=exp(-sigma*(at-prev));
      vec3 phase=r*molecular+m*aerosol;
      vec3 source=phase*beam(z,solarY)+diffuseLight(z,solarY)*(r+m);
      total+=T*beer(sigma,ex)*source;
      T*=ex;
      prev=at;
    }
    vec3 sky=solar*total;
    float angle=max(0.,y),day=smoothstep(.053,.52,sunVector.y);
    vec3 balance=mix(vec3(1.37,.99,1.073),vec3(.612,.779,1.046),smoothstep(.008,.391,angle));
    balance=mix(balance,vec3(.858,.873,1.074),smoothstep(.438,1.,angle));
    float tropical=smoothstep(.052,.417,angle)*(1.-smoothstep(.53,.89,angle));
    balance*=mix(vec3(1.),vec3(.763,.962,.979),tropical);
    // Midday over the Gulf has a deeper blue above the marine haze.
    // Keep the near-horizon colour shared by fog and reflections.
    float marine=smoothstep(.097,.372,angle)*(1.-.352*smoothstep(.46,.874,angle));
    balance*=mix(vec3(1.),vec3(.627,.879,.972),marine);
    balance*=mix(vec3(.852,.911,.931),vec3(1.),smoothstep(.008,.139,angle));
    float height=smoothstep(.018,.304,angle)*(1.-smoothstep(.532,1.,angle));
    balance*=mix(vec3(1.),vec3(.719,.907,1.034),height);
    // Apply the clear-day response before cloud and haze integration.
    // Clouds, bright solar aureoles, the marine horizon and twilight
    // retain their own scattering spectra.
    float clearBand=smoothstep(.014,.232,angle)*smoothstep(.122,.458,sunVector.y);
    clearBand*=1.-smoothstep(.692,.967,cosine);
    clearBand*=1.-smoothstep(.486,.827,cloudCover);
    // More aerosol path near the skyline lifts red relative to blue.
    // Reduce luminance gently across the clear band. This keeps the
    // change in chroma continuous between the marine layer and zenith.
    float upper=smoothstep(.266,.712,angle);
    vec3 daylight=mix(vec3(.778,.626,.808),vec3(.903,.862,.942),upper);
    balance*=mix(vec3(1.),daylight,clearBand);
    sky*=mix(vec3(1.),balance,day);
    // Eye adaptation at civil twilight. The aerosol path at grazing
    // incidence is much longer than the molecular scattering path.
    float late=smoothstep(-.214,-.069,sunVector.y)*(1.-smoothstep(.006,.151,sunVector.y));
    float blue=smoothstep(-.212,-.053,sunVector.y)*(1.-smoothstep(-.042,.082,sunVector.y));
    sky*=1.+vec3(1.02,1.39,1.68)*late;
    sky+=blue*vec3(.0097,.034,.111)*(.55+.72*exp(-4.*angle));
    sky+=late*vec3(.024,.042,.088)*(.37+.85*exp(-3.5*angle));
    float sunset=1.-smoothstep(.015,.245,abs(sunVector.y));
    float horizon=exp(-6.*max(0.,y));
    float above=smoothstep(-.139,.029,sunVector.y);
    float rim=max(0.,cosine);
    float glaze=sunset*above*horizon;
    float glow=pow(max(0.,rim),13.);
    sky+=glaze*(.034+.19*glow)*vec3(1.,.456,.192);
    float warm=exp(-abs(angle+sunVector.y*.96)*13.);
    sky+=late*warm*(.044+.31*pow(rim,4.))*vec3(.94,.258,.063);
    // Opposite the bright solar arc the blue Earth's shadow climbs up
    // the sky. Above the shadow is the pink antitwilight arch.
    float opposite=smoothstep(.17,.88,-cosine);
    float belt=exp(-sq((angle+sunVector.y*1.14-.077)/.074))*opposite;
    sky+=vec3(.15,.048,.048)*belt*late;
    float solarWindow=smoothstep(-.091,-.015,sunVector.y)*(1.-smoothstep(.065,.258,sunVector.y));
    solarWindow*=1.-smoothstep(.61,.936,cloudCover);
    if(solarWindow>.0001&&solarTable>.5){
      vec3 sunriseColor=litMorning(d,cosine,angle);
      sky=mix(sky,sunriseColor,.991*solarWindow);
    }
    // Scale the solar air column, including dawn. The stellar, lunar
    // and city-light terms below are kept independent.
    sky*=solarScale*solarScale;
    float phase=.5-.5*dot(moonVector,sunVector);
    float lunarAngle=max(0.,dot(d,moonVector));
    float moonlight=smoothstep(-.034,.16,moonVector.y)*phase*phase;
    float visibleNight=1.-smoothstep(-.179,-.061,sunVector.y);
    vec3 faint=vec3(.00144,.00247,.00644)+vec3(.00242,.00407,.00761)*horizon;
    faint+=vec3(.0029,.0048,.0067)*moonlight*(1.+hg(.75,lunarAngle)+2.5*pow(lunarAngle,180.));
    float halo=.0;
    if(visibleNight>.001||(nightLevel>.001&&cloudCover>.57))halo=nightGlow(d);
    if(visibleNight>.001){
      faint+=halo*vec3(.0226,.0141,.0098);
      faint+=cityGlow*vec3(.00146,.00157,.0017)*(.53+exp(-9.*angle));
    }
    sky+=visibleNight*faint;
    float film=smoothstep(.57,.977,cloudCover);
    float ridge=mix(.24,.036,rainLevel)*smoothstep(-.124,.162,sunVector.y);
    vec3 scatter=(vec3(.64,.725,.84)*(.28+ridge))*(.65+.41*sunVector.y)*(1.-.545*rainLevel);
    vec3 overcastNight=vec3(.00121,.00195,.00451);
    overcastNight+=vec3(.00221,.0028,.00346)*moonlight*(1.-.77*rainLevel);
    overcastNight+=cityGlow*vec3(.0042,.0052,.0064);
    overcastNight+=halo*vec3(.0167,.0126,.0088);
    scatter=mix(scatter*(solarScale*solarScale),overcastNight,nightLevel);
    sky=mix(sky,scatter,film*(.878+.117*film));
    gl_FragColor=vec4(sky,1.);
  }
`
