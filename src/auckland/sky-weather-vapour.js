import {strata,upperLight} from './sky-weather-strata.js'
import {marineProfile} from './sky-weather-fog.js'
import {clearSky} from './sky-weather-air.js'
import {uplight} from './sky-weather-urban.js'

// All world-space samples here are kilometres in the local tangent frame.
// Lower clouds, lighting and shadows use the same moving density function.
const volume=`
  uniform highp sampler3D weatherVolume;
  uniform sampler2D stratus;
  uniform float stratusTable;
  uniform vec2 windOffset;
  uniform float weatherTime,cloudBase,cloudCover,rainLevel,mistDensity;
  uniform vec3 sunVector;
  uniform vec3 cloudField;
  vec2 climateOrigin(){return vec2(13.236,-15.428)+.284*cloudField.xy;}
  const mat2 yaw=mat2(.82913,-.55906,.55906,.82913);
  vec2 deckUV(vec2 ground){return yaw*ground*.1876+vec2(.172,.389);}
  float baseHeight(){return max(.087,.001*cloudBase);}
  float broken(){return 1.-smoothstep(.465,.814,cloudCover);}
  float coupling(){
    return (1.-smoothstep(.042,.323,sunVector.y))*(1.-smoothstep(.45,.77,cloudCover));
  }
  float depthKm(){return .751+1.035*cloudCover+.468*rainLevel-.491*coupling();}
  vec4 cells(vec3 p,float lod){return textureLod(weatherVolume,p,lod);}
  // The red shadow channel belongs to direct sun. Store the inversion
  // and its local opacity in the spare green and blue channels. Both are
  // periodic under translation and independent of the moving shadow box.
  vec2 mistField(vec2 q){
    vec4 rolls=cells(vec3(q*vec2(4.,6.),.264),.0);
    vec2 shifted=q+.0124*(rolls.ga-.5);
    vec4 mass=cells(vec3(shifted*vec2(6.,12.),.653),.0);
    vec4 curls=cells(vec3(shifted*vec2(17.,22.)+.133*(mass.gr-.5),.723),.0);
    float height=.344*rolls.b+.347*mass.r+.139*mass.g+.17*curls.r;
    float opacity=.218*rolls.r+.352*mass.a+.257*curls.g+.173*curls.a;
    return clamp(.5+vec2(1.78,1.531)*(vec2(height,opacity)-.492),.0,1.);
  }
  float vapour(vec3 p,float lod,bool detailed){
    float h=(p.y-baseHeight())/depthKm();
    if(h<=-.096||h>=1.105)return 0.;
    vec2 ground=p.xz-.001*windOffset+climateOrigin();
    vec4 shear=cells(vec3(ground/16.84,.451),.0);
    vec4 weather=cells(vec3(ground/39.8,.574),.0);
    float overcast=smoothstep(.551,.972,cloudCover);
    h+=(.104+.268*overcast)*(weather.g-.492);
    vec2 curl=ground+.373*(weather.ga-.5)+.585*(shear.ra-.5);
    curl+=vec2( .257,-.124)*(h-.33);
    vec3 q=vec3(curl.x*.69,p.y*1.039,curl.y);
    float evolution=weatherTime*.00027;
    // The ray footprint grows quickly near the horizon. Keep the
    // large cells and band-limit droplets smaller than a march step.
    float broadLod=detailed?max(.0,lod-3.16):lod;
    float lift=smoothstep(.066,.822,sunVector.y)*broken();
    vec3 rolls=q;
    rolls.xz*=1.-vec2(.216,.165)*lift;
    vec4 billow=cells(rolls*.137+vec3(.446,.126-evolution-.168*lift,.671),broadLod);
    float cool=max(coupling(),.491*broken());
    float layer=(.541-.25*cool-.073*lift)*(weather.r-.5)+.144*(weather.a-.54)+.136*(shear.g-.512);
    layer+=(.319-.041*cool)*(billow.r-.5)+(.278-.035*cool+.038*lift)*(billow.g-.512)+.118*(billow.a-.512);
    float cover=cloudCover;
    float connected=broken()*smoothstep(.143,.37,cover);
    // The diurnal mixed layer supports more liquid water than a cool
    // stable morning. The response is fitted to angular cloud cover.
    float mixing=(.273-.469*cover)*lift*smoothstep(.115,.302,cover);
    layer+=(cover+mixing-.5)*.661-.013-.112*cool;
    layer+=.078*smoothstep(.62,.977,cover)-.31*(1.-smoothstep(.0,.22,cover));
    float condensation=h;
    h+=(overcast*.184+.158*lift)*(billow.r-.5);
    // Weak low-sun convection leaves shallower, separated cells. Dry
    // channels through the cloud column keep a long slant path from
    // merging every distant tuft into a single broad, flat sheet.
    if(cool>.001){
      vec2 drift=(yaw*ground)*vec2(.281,.068);
      vec4 pockets=cells(vec3(drift,.68-.69*evolution),broadLod);
      layer+=cool*(.289*(pockets.r-.519)+.287*(pockets.a-.526)+.087*(billow.a-.518));
      // Humidity varies across several kilometres. Broad lifts support
      // vigorous towers. Downdrafts sweep out the space between them.
      float humidity=.511*shear.b+.159*pockets.b+.33*weather.g;
      float plume=smoothstep(.317,.697,humidity);
      float converging=connected*(plume-.504);
      layer+=converging*(.174+.098*lift)-.029*connected*cool;
      h-=converging*(.073+.138*lift);
      h+=cool*(.248*(billow.a-.5)+.235*(shear.g-.5)+.073*(pockets.r-.5)+.211*(pockets.a-.5));
    }
    if(overcast>.01&&stratusTable>.5){
      // Bright gaps in a measured stratus sheet correspond to a thinner,
      // higher cloud base. Receivers use the same moving density field.
      float gap=textureLod(stratus,deckUV(ground),2.736).r-.502;
      h-=.116*gap*overcast;
      layer-=.088*gap*overcast;
    }
    h=mix(h,condensation,connected*(.721-.552*smoothstep(.118,.447,condensation)));
    float bank=(.329+.048*cool-.148*lift)*pow(max(0.,(h-.19)*1.242),1.87);
    float foot=.54*(1.-smoothstep(-.01+.024*cool+.04*connected,.143+.044*cool-.021*connected,h));
    float structure=layer-bank-foot;
    if(structure<-.108)return 0.;
    float erosion=0.,optics=1.;
    float cumulus=connected*(1.-coupling());
    if(detailed){
      cool=max(cool,.754*broken());
      vec3 fine=vec3(yaw*q.xz,q.y);
      fine+=cool*vec3(.124,.088,.082)*(billow.gra-.5);
      fine.z*=1.+.437*cool;
      vec4 tufts=cells(fine*.614+vec3(.172,.684,.717-evolution*2.71),lod-1.501);
      vec4 wisps=cells((fine.yzx+.096*cool*(tufts.arg-.5))*2.72+vec3(.47-evolution*1.46,.563,.71),lod-.216);
      erosion=(.153+.044*cool)*(tufts.r-.49)+(.129+.035*cool)*(tufts.g-.53)+.092*(tufts.a-.53);
      erosion+=(.078+.038*cool)*(wisps.r-.57)+.062*(wisps.g-.58)+.044*(wisps.a-.552);
      // Condensate is continuous inside a plume. Near a sunlit
      // boundary turbulent air cuts small lobes out of the updraft.
      float height=smoothstep(.018,.199,h);
      float fringe=1.-smoothstep(.046,.192,abs(structure));
      float shell=.098*(tufts.g-.522)+.059*(wisps.a-.535);
      erosion+=shell*fringe*cumulus;
      erosion*=mix(.63,.889,cool)+mix(.37,.111,cool)*height;
      erosion*=1.-connected*(.266-.182*height);
      if(cool>.01){
        // Intermittent condensation inside the bank. Large thermal rolls
        // entrain dry air, tearing small holes through lower droplets.
        float humidity=.72*tufts.g+.53*tufts.a+.42*wisps.g+.24*wisps.r;
        float damp=smoothstep(.715,1.178,humidity);
        optics=mix(1.,.141+1.527*damp*damp,cool);
        erosion+=cool*(.068*(damp-.655)-.036*(1.-height));
        // At short range the sky resolves small strands of condensate
        // along the updraft. Fade them out as the integration step grows.
        float wispy=cool*(1.-smoothstep(.672,2.139,lod));
        if(wispy>.104){
          vec3 thread=fine+vec3(.026,.032,.019)*(wisps.agr-.5);
          vec4 droplets=cells(thread*vec3(11.214,11.214,3.01)+vec3(.361,.719,.27-evolution),lod-.734);
          float liquid=dot(droplets.rga,vec3(.462,.263,.275));
          float curls=smoothstep(.296,.752,liquid)-.5;
          erosion+=(.124+.038*cumulus*fringe)*curls*wispy;
          optics*=1.+1.121*curls*wispy;
        }
      }
    }
    float density=clamp((structure+erosion)*(5.81+1.94*connected)+.029,0.,1.);
    density*=mix(1.,.748*optics*pow(density,.385),cool);
    density*=smoothstep(-.108,-.053,structure);
    density*=1.+cumulus*(smoothstep(.0,.358,density)*.443-.157);
    density*=smoothstep(-.044,.042,h)*(1.-smoothstep(.896,1.012,h));
    return density;
  }
  float opticalScale(){return 17.9+8.*rainLevel+6.48*broken()*(1.-coupling());}
`
// Survey the vertical area with exactly the same optical columns as
// the oblique sun. Earth curvature matters most at low solar angles.
export const columnShader=volume+strata+`
  float obscuredSky(vec2 xz,vec3 direction){
    if(direction.y<.003)return .0;
    vec3 p=vec3(xz.x,.0,xz.y);
    // Presets can have thin ice above a gap in the low deck. Integrate
    // the same optical column as the visible sun even without a report.
    float above=1.-iceColumn(p,direction,false).x;
    if(cloudLayers.w>.001)above*=1.-middleColumn(p,direction,false).x;
    float floorKm=baseHeight();
    float distance=upperRange(.0,direction.y,floorKm);
    if(cloudCover<=.066||distance>44.)return 1.-above;
    float tau=0.;
    float dy=depthKm()/float(SHADOW_STEPS);
    float stepKm=(upperRange(.0,direction.y,floorKm+depthKm())-distance)/float(SHADOW_STEPS);
    for(int i=0;i<SHADOW_STEPS;i++){
      float f=float(i)+.5;
      float y=floorKm+f*dy;
      vec3 samplePos=vec3(xz.x,y,xz.y);
      samplePos.xz+=direction.xz*(distance+f*stepKm);
      tau+=vapour(samplePos,1.196,true)*stepKm*opticalScale();
      if(tau>6.)break;
    }
    float shade=1.-exp(-tau);
    shade*=1.-smoothstep(27.,44.,distance);
    return 1.-above*(1.-shade);
  }
`
export const cloudShade=columnShader+marineProfile+`
  uniform vec4 cloudShadowBox;
  void main(){
    vec2 mist=vec2(.5);
    float relief=mistRelief(mistDensity);
    if(relief>.001&&rainLevel<.486){
      vec2 stepUV=vec2(dFdx(coord.x),dFdy(coord.y));
      mist=mix(mist,mistField((coord-.5*stepUV)/(1.-stepUV)),relief);
    }
    vec2 xz=(cloudShadowBox.xy+(coord-.5)/cloudShadowBox.z)*.001;
    gl_FragColor=vec4(obscuredSky(xz,sunVector),mist,1.);
  }
`
export const cloudySky=volume+strata+clearSky+uplight+marineProfile+`
  uniform vec3 observer,moonVector;
  uniform float nightLevel,cityGlow;
  uniform sampler2D skyBlue;
  uniform mat3 directionGrid;
  uniform bool detailedView;
  uniform sampler2D galaxy;
  uniform float galaxyTable;
  uniform mat3 pole;
  ${upperLight}
  vec3 milkyWay(vec3 ray){
    if(galaxyTable<.5||sunVector.y>-.109||ray.y<=.0)return vec3(0.);
    vec3 equator=ray*pole;
    vec2 uv=vec2(.5-atan(equator.y,equator.x)*.15915494,
                 .5-asin(clamp(equator.z,-1.,1.))*.31830989);
    float lowLight=textureLod(galaxy,uv,detailedView?.0:.51).r;
    float dark=1.-smoothstep(-.249,-.109,sunVector.y);
    float lunar=.5-.5*dot(moonVector,sunVector);
    float contrast=1.-.847*smoothstep(.0,.25,moonVector.y)*lunar*lunar;
    float power=sq(lowLight)*dark*contrast*sq(1.-cityGlow);
    return power*vec3(.041,.048,.059)*smoothstep(.0,.243,ray.y);
  }
  vec2 firstBeam(vec3 p,vec3 toward,float density){
    // Near samples retain the same frayed boundary seen by the eye.
    // Far samples use wider footprints to integrate a soft penumbra.
    bool fine=detailedView&&broken()>.217;
    float direct=.014*density+
      .043*vapour(p+toward*.032,.16,true)+
      .087*vapour(p+toward*.088,1.58,fine)+
      .196*vapour(p+toward*.227,2.18,fine)+
      .394*vapour(p+toward*.518,1.16,false)+
      .524*vapour(p+toward*1.063,1.63,false)+
      .612*vapour(p+toward*2.182,2.17,false);
    // At a low sun angle the ray can remain inside the cloud layer for
    // many kilometres. Other cells shade the apparent sunward face.
    float shallow=coupling()*(1.-smoothstep(.069,.19,toward.y))*(1.-smoothstep(.353,.51,direct));
    if(shallow>.005){
      direct+=shallow*(.641*vapour(p+toward*3.614,1.3,false)+
                          .726*vapour(p+toward*6.189,1.41,false));
    }
    float upper=exp(-1.72*density);
    if(fine){
      float depth=.023*density+
        .097*vapour(p+vec3(.021,.063,-.014),2.157,true)+
        .196*vapour(p+vec3(-.028,.183,.055),.836,false);
      upper=exp(-depth*12.46);
    }
    return vec2(direct*opticalScale(),upper);
  }
  vec3 layerLight(float h,float a,vec3 d,vec3 sunlight,float density,vec2 visibility){
    float tau=visibility.x;
    // The peaks of the phase function taper with each scattering order.
    // Integrate three orders plus the diffuse dome and upwelling light.
    float mu=clamp(dot(sunVector,d),-1.,1.);
    float forward=.62*hg(.786,mu)+.38*hg(-.321,mu);
    vec3 attenuation=exp(-tau*vec3(.878,.268,.082));
    vec3 weight=vec3(forward*1.48,.668*hg(.292,mu),.389*.07957747);
    float direct=dot(attenuation,weight);
    float bounce=dot(sunlight,vec3(.221,.69,.089));
    vec3 floorLight=vec3(.134,.126,.128)*bounce;
    vec3 dome=diffuseLight(h,sunVector.y)*incidentSun()*2.25;
    float elevation=smoothstep(.061,.745,a);
    vec3 ambient=mix(floorLight+.64*dome,1.68*dome,elevation);
    float gradient=.77+.23*smoothstep(.024,.681,a+.25*(1.-density));
    ambient+=vec3(.101,.13,.151)*smoothstep(-.083,.132,sunVector.y);
    ambient*=gradient*mix(.885,.626,rainLevel);
    float phase=.5-.5*dot(sunVector,moonVector);
    float moonlight=phase*phase*smoothstep(.0,.21,moonVector.y);
    float facing=max(0.,dot(moonVector,d));
    vec3 night=vec3(.00232,.00352,.00616)+
               vec3(.004,.006,.009)*moonlight*(.56+.88*facing+pow(facing,87.))+
               cityGlow*vec3(.0014,.0015,.00172);
    float low=smoothstep(-.166,-.047,sunVector.y)*(1.-smoothstep(-.001,.069,sunVector.y));
    vec3 twilight=(.436+.538*elevation)*vec3(.033,.039,.069);
    twilight+=vec3(.102,.052,.031)*smoothstep(-.15,.94,mu);
    float reflected=1.-smoothstep(.496,.984,cloudCover);
    float glare=1.-smoothstep(.556,.988,cloudCover);
    float morning=coupling();
    float close=smoothstep(.22,.77,mu);
    vec3 dawnSun=vec3(sunlight.r,.817*sunlight.g+.174*sunlight.r,.45*sunlight.b+.046*sunlight.g);
    float shaft=dot(exp(-tau*vec3(1.14,.468,.172)),
                    vec3(forward*1.127,.411*hg(.389,mu),.139*.07957747));
    vec3 litEdge=incidentSun()*dawnSun*shaft;
    float penumbra=exp(-tau*.127)*(.37+.63*elevation);
    litEdge+=vec3(.837,.316,.062)*penumbra*sunlight.r*close;
    float glitter=exp(-.317*tau)*(.18+.82*elevation)*(.39+.61*(1.-density));
    litEdge+=vec3(1.213,.463,.147)*sunlight.r*glitter;
    float broad=exp(-tau*.254)*(.31+.69*visibility.y)*smoothstep(.0,.84,mu);
    litEdge+=vec3(1.426,.436,.061)*sunlight.r*broad;
    litEdge*=.346+.363*elevation+.271*visibility.y+.255*smoothstep(.941,.991,mu);
    vec3 hemisphere=vec3(.051,.071,.106)*(.61+.74*elevation);
    hemisphere+=dome*vec3(.234,.216,.356);
    vec3 wrap=vec3(.083,.054,.026)*close*(.27+.67*elevation);
    vec3 dawnSky=(hemisphere+wrap)*smoothstep(-.134,.026,sunVector.y);
    float upper=visibility.y;
    dawnSky*=.318+.641*upper+.398*exp(-tau*.565);
    dawnSky+=vec3(.038,.053,.085)*upper*elevation*smoothstep(-.12,.052,sunVector.y);
    vec3 highlight=sunlight*incidentSun()*direct*mix(.065,1.,glare);
    float facingSun=exp(-tau*.657);
    float marbling=.796+.108*elevation+.271*upper;
    vec3 diffuse=ambient*(.51+.18*elevation+.134*facingSun)*marbling;
    float top=smoothstep(.019,.851,a);
    vec3 day=highlight*(.588+.315*top+.142*upper)+diffuse*(.891+.162*top)+twilight*low;
    day*=mix(vec3(1.066,1.015,.988),vec3(1.119,1.047,.947),facingSun);
    day=mix(day,highlight+ambient+twilight*low,1.-glare);
    // Inside a cumulus bank the lower surfaces see less of the
    // bright sky. Top-lit facets still receive the full direct beam.
    float thick=(1.-upper)*(1.-exp(-.494*tau));
    float shade=thick*broken()*smoothstep(.133,.51,sunVector.y);
    day*=1.-shade*vec3(.214,.178,.111);
    vec3 light=mix(day,litEdge+dawnSky,morning)+night*nightLevel;
    return light*mix(vec3(1.),vec3(1.126,1.015,.941),reflected);
  }
  vec4 bank(vec3 direction,vec3 background,float through){
    float y=direction.y;
    float base=baseHeight();
    float start=observer.y>=base?0.:shell(observer.y,y,base);
    float end=shell(observer.y,y,base+depthKm());
    end=min(end,46.);
    if(y<-.009||start>=end||cloudCover<=.066)return vec4(background,1.);
    float km=end-start;
    int count=detailedView?min(TRACE_STEPS,int(29.+22.*sqrt(km)+km*4.5+18.*smoothstep(.277,.837,y))):
      min(ENV_STEPS,int(14.+10.*sqrt(km)+km*2.4));
    count=max(12,int(float(count)*mix(.347,1.,smoothstep(.018,.721,through))));
    float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
    float stepKm=km/float(count);
    float viewer=1.;
    vec3 scatter=vec3(0.);
    float lod=max(.0,log2(max(.0001,stepKm)*88.71));
    float first=0.;
    float cool=coupling();
    float direct=-1.;
    for(int i=0;i<TRACE_STEPS;i++){
      if(i>=count||viewer<.008)break;
      float t=start+stepKm*(float(i)+.5+dither*.619);
      vec3 p=observer+direction*t;
      p.y=altitude(observer.y,y,t);
      float density=vapour(p,lod,true);
      if(density<.008)continue;
      float solarY=cosineAt(observer.y,sunVector.y,dot(direction,sunVector),t,p.y);
      vec3 sun=beam(p.y,solarY);
      // Trace the sun through the same upper cloud seen from the
      // street. Reuse its transmission over this lower cloud column.
      if(direct<.0){
        direct=(1.-iceColumn(p,sunVector,false).x)*(1.-.448*cloudLayers.w*cloudLayers.y);
      }
      sun*=direct;
      float h=(p.y-base)/depthKm();
      vec2 tau=vec2(0.,1.);
      if(sun.g+sun.r>.009){
        // A contiguous, optically thick deck has no small clear
        // channels towards the sun. Integrate its slant column directly.
        if(cloudCover>.881){
          float thickness=max(.0,1.-h)*depthKm();
          tau=vec2(thickness*opticalScale()*.52/max(.146,solarY),exp(-5.*thickness));
          if(cloudCover<.926){
            tau=mix(firstBeam(p,sunVector,density),tau,smoothstep(.881,.926,cloudCover));
          }
        }else tau=firstBeam(p,sunVector,density);
      }
      vec3 light=layerLight(p.y,h,direction,sun,density,tau);
      float energy=viewer*(1.-exp(-density*stepKm*opticalScale()));
      scatter+=energy*light;
      first+=energy*t;
      viewer-=energy;
    }
    if(viewer==1.)return vec4(background,1.);
    float depth=first/max(.000001,1.-viewer);
    float haze=.011*broken()*(1.-cool);
    float fog=1.-exp(-depth*(.018+haze+.011*cloudCover+.036*rainLevel));
    float horizon=1.-smoothstep(.004,.044,y);
    float distant=mix(.83*smoothstep(17.,38.,depth)*broken(),
                      smoothstep(11.,26.,depth),cool);
    float veil=mix(fog,1.,max(horizon,max(distant,smoothstep(27.,44.,depth))));
    if(nightLevel>.001){
      vec3 cloud=observer+direction*depth;
      float lights=localLight(cloud.xz,1.71+3.13*cloud.y);
      float halo=localLight(cloud.xz,8.3+3.39*cloud.y);
      float bounce=(.737*lights+.43*halo)*exp(-.156*max(.0,cloud.y));
      vec4 tufts=cells(cloud*.584+vec3(.762,.317,.517),.0);
      float underside=1.+.311*(tufts.g-.5)+.216*(tufts.r-.5);
      scatter+=vec3(.0214,.0158,.0128)*bounce*underside*nightLevel*(1.-viewer);
    }
    float sheet=smoothstep(.637,.955,cloudCover);
    if(sheet>.002){
      // A cloud deck is optically thick. The diffuse illumination from
      // above still varies with its local thickness, slope and rain load.
      float deckHeight=base+.089*depthKm();
      float deckDistance=max(0.,shell(observer.y,y,deckHeight));
      vec2 field=observer.xz+direction.xz*deckDistance-.001*windOffset+climateOrigin();
      vec3 q=vec3(field.x,deckHeight,field.y);
      vec4 shape=cells(.078*q,.0);
      vec3 shift=vec3(.353,.082,.32)*(shape.gra-.5);
      vec4 mass=cells(.283*(q+shift),.0);
      vec4 lobes=cells(.826*(q+shift)+mass.agr*.067,.0);
      vec4 fur=cells(2.12*(q+.226*shift)+lobes.arg*.115,.0);
      float local=dot(shape.rga,vec3(.263,.139,.126));
      local+=dot(mass.rga,vec3(.149,.092,.081));
      local+=dot(lobes.rga,vec3(.082,.043,.027));
      local+=dot(fur.rg,vec2(.032,.02));
      local=smoothstep(.202,.791,local);
      float openness=.39*shape.b+.32*mass.b+.186*lobes.b+.104*fur.b;
      float occlusion=mix(.388,1.387,local);
      occlusion*=mix(.5,1.27,smoothstep(.112,.865,openness));
      if(stratusTable>.5){
        // De-lit HDR texture at two wind speeds. The projected footprint
        // grows toward the horizon, especially on the low rain ceiling.
        float footprint=.00121*deckDistance/max(.027,y);
        float lod=log2(max(1.,footprint*.1876*1536.));
        vec2 uv=deckUV(field)+.071*(shape.ra-.5);
        vec2 turbulence=yaw*deckUV(field-.000126*windOffset)*3.827+.142*(mass.ga-.5)+.061*(lobes.ra-.5);
        float thick=textureLod(stratus,uv,lod).r-.502;
        float scud=textureLod(stratus,turbulence,lod+1.917).r-.502;
        float direct=smoothstep(-.47,.916,dot(sunVector,direction));
        float light=exp2((2.18+.238*rainLevel)*thick+.874*scud);
        float storm=.91+.092*(1.-rainLevel);
        occlusion=mix(1.,occlusion,.416)*light*storm*(.787+.327*direct);
      }
      occlusion*=mix(1.,.525,rainLevel);
      vec3 transmission=vec3(.741,.699,.655)*occlusion;
      scatter*=mix(vec3(1.),transmission,sheet);
    }
    vec3 airTone=background*(1.-.089*broken()*(1.-cool)*(1.-horizon));
    airTone*=1.-.314*cool*(1.-nightLevel)*(1.-horizon)*(1.-smoothstep(17.,35.,depth));
    vec3 sky=background*viewer+mix(scatter,(1.-viewer)*airTone,veil);
    // A ray which reached the opacity cutoff cannot carry a sharp
    // solar or lunar disc, even if a few per mille of energy remain.
    float alpha=viewer*smoothstep(.008,.023,viewer);
    return vec4(sky,mix(alpha,1.,smoothstep(27.,44.,depth)));
  }
  vec3 ice(vec3 ray,vec3 background,out float transmission){
    vec2 layer=iceColumn(observer,ray,detailedView);
    float veil=layer.x,t=layer.y;
    transmission=1.;
    if(veil<.00001)return background;
    float cosine=dot(ray,sunVector);
    vec3 sun=beam(8.,cosineAt(observer.y,sunVector.y,cosine,t,8.));
    float phase=hg(.79,cosine);
    vec3 frost=incidentSun()*sun*(.129+phase*.204)+background*.51;
    vec3 crystal=incidentSun()*sun*(.072+.146*phase)+background*.746;
    frost=mix(frost,crystal,cloudLayers.w);
    transmission=1.-veil;
    return mix(background,frost,veil);
  }
  void main(){
    vec3 ray;
    if(detailedView)ray=normalize(directionGrid*vec3(coord,1.));
    else{
      vec2 angle=(coord-.5)*vec2(6.283185307,3.141592654);
      float h=cos(angle.y);
      ray=vec3(h*cos(angle.x),sin(angle.y),h*sin(angle.x));
    }
    // Share the coastal visibility profile with the landscape. A low
    // fog bank can hide the ceiling from a walker while a camera
    // above the fog still sees cloud detail.
    float moisture=max(.0,mistDensity*1000.-.034);
    float through=1.;
    vec3 haze=vec3(0.);
    if(moisture>.001){
      vec2 mist=marineLayer(mistDensity,rainLevel);
      float scud=baseHeight()*(1.-.354*rainLevel)+(.122-.086*rainLevel)*depthKm();
      float ceiling=max(.025,scud-observer.y);
      float roof=smoothstep(.553,.939,cloudCover);
      roof=max(roof,mist.y*smoothstep(.492,.723,cloudCover));
      float height=mix(.005*mist.x,ceiling,roof);
      float eye=max(.0,observer.y*1000.);
      vec2 conditions=vec2(.5);
      float relief=mistRelief(mistDensity);
      if(mist.y>.001&&relief>.001){
        float extent=79.;
        vec2 p=1000.*observer.xz+ray.xz*extent/max(.077,ray.y);
        conditions=mix(conditions,mistField(mistAddress(p,windOffset)),relief);
      }
      float upper=eye+1000.*height;
      float drops=marineDensity(mist.x,eye,upper);
      float shallow=.0;
      if(mist.y>.001)shallow=mist.y*lowDensity(conditions,eye,upper);
      drops=drops*(1.-mist.y)+shallow;
      float column=height*drops;
      through=exp(-moisture*column/max(mix(.038,.003,mist.y),ray.y));
      vec3 edge=normalize(vec3(ray.x,.016,ray.z));
      haze=min(vec3(1.46,1.33,1.26),textureLod(skyBlue,airMap(edge),.0).rgb);
      haze*=1.+.129*shallow*(conditions.y-.5)/max(.00001,drops);
      if(through<.004){gl_FragColor=vec4(haze,0.);return;}
    }
    vec3 colour=textureLod(skyBlue,airMap(ray),0.).rgb+milkyWay(ray);
    float high;
    colour=ice(ray,colour,high);
    vec4 middle=middleColumn(observer,ray,detailedView);
    if(middle.x>.0001)colour=middleLight(ray,colour,middle);
    vec4 lit=bank(ray,colour,through);
    float deck=smoothstep(.774,.929,cloudCover)*(1.-smoothstep(.051,.137,ray.y));
    lit.a*=high*(1.-middle.x)*(1.-deck)*through;
    lit.rgb=mix(haze,lit.rgb,through);
    gl_FragColor=lit;
  }
`
