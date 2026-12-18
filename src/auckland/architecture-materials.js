import * as T from '../../vendor/three/three.module.js'
import {probeOrigin} from '../reflections.js'
import {reflectedStreet} from '../materials.js'
import {paneMaterials,glint} from './architecture-panes.js'
import {domesticReflection} from './architecture-pane-optics.js'
import {finishes} from './architecture-finishes.js'
import {occupied,lampExposure,fixtureMaterials} from './architecture-light.js'
import {roofMaterials} from './architecture-roof-shader.js'
import {stadiumMaterials} from './architecture-membrane.js'
import {greenhouseMaterial} from './architecture-service-glazing.js'
import {sacredMaterials} from './architecture-sacred-material.js'
import {parkingMaterial} from './architecture-park-material.js'
import {inventories} from './architecture-interiors.js'
import {stockCoordinates} from './architecture-stock-layout.js'
import {printMaterial} from './architecture-print.js'
import {universityMaterials} from './university.js'
import {roomRay,retailCeiling,retailFloor} from './architecture-shop-light.js'
import {displayCabinets} from './architecture-displays.js'
import {campbellMaterial} from './architecture-campbell-finish.js'
import {melvilleMaterial} from './architecture-melville-finish.js'
import {fitoutShader} from './architecture-showroom-material.js'
import {ferryDial} from './quay-dial.js'
import {flagMaterial} from './harbour.js'

// The complete curtain wall, even on a setback tower, is one quad per side.
// UVs describe *bays*, so that mullions, floors and the recessed rooms behind
// them stay aligned when a block switches to or from the detailed mesh.
const decode=`
  vec2 tag=floor(uv/vec2(512.,128.));
  elevation=vec4(uv-tag*vec2(512.,128.),tag);
  shopEntry=vec2(0.,-1.);
  if(tag.x>=11.&&tag.x<16.){
    // Top corners carry the course count and height fraction. The
    // shopfront varying is otherwise unused on residential walls.
    float count=floor(tag.y/1024.);
    elevation.w-=1024.*count;
    shopEntry=vec2(count,1.)*step(.001,elevation.y);
  }else if(tag.x>=32.){
    float bay=floor(elevation.x/64.);
    float recess=floor(elevation.y*.5);
    // A showcase has a real front plate. A negative inset marks the
    // projected wall behind it so only one surface can catch the sky.
    bool displayCase=tag.x>=64.;
    bool showcase=displayCase&&tag.x<96.;
    elevation.xyz-=vec3(bay*64.,recess*2.,displayCase?(showcase?48.:80.):16.);
    shopEntry=vec2(recess*(showcase?-.01:.01),bay-.5+(displayCase?64.:0.));
  }
`
const windows=`
varying vec4 elevation;
varying vec2 shopEntry;
uniform samplerCube reflectedStreet;
uniform sampler2D castStone;
uniform sampler2D clay;
uniform sampler2D shopStock;
${stockCoordinates}
vec4 fittings(float index,vec2 uv){
  vec2 tile=stockOrigin(index);
  vec2 cell=stockCell;
  vec2 inset=clamp(fwidth(uv)*.67,vec2(.0039,.0078),vec2(.127));
  vec2 inside=clamp(vec2(fract(uv.x),uv.y),inset,1.-inset);
  return textureGrad(shopStock,(tile+inside)*cell,
    clamp(dFdx(uv),-.142,.142)*cell,clamp(dFdy(uv),-.142,.142)*cell);
}
${displayCabinets}
float roomKey(vec2 key){
  vec3 q=fract(key.xyx*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float band(float delta,float pixel){
  return smoothstep(-pixel,pixel,delta);
}
float reveal(vec2 p,vec2 pixel){
  vec2 m=smoothstep(-pixel,pixel,p);
  return m.x*m.y;
}
`
const exterior=`
  #include <color_fragment>
  vec2 pane=elevation.xy;
  float form=elevation.z;
  float salt=elevation.w;
  // Negative apartment tags hold an opaque finish and four cycles of
  // the 59-value tenancy key. Preserve the same rooms on the skyline.
  float suiteSkin=0.;
  if((form==5.||form==6.)&&salt<0.){
    suiteSkin=floor((-salt-1.)/236.)+1.;
    salt=mod(-salt-1.,236.);
  }
  float key=fract(salt*.618034);
  vec2 bay=floor(pane);
  vec2 point=fract(pane);
  vec2 delta=abs(point-.5);
  vec2 aa=clamp(.572*fwidth(pane),vec2(.00017),vec2(.23));
  float tenant=roomKey(vec2(floor((bay.x+mod(salt,2.))*.5),bay.y)+salt);
  float panel=roomKey(bay+salt);
  float row=roomKey(vec2(bay.y,salt));
  bool curtain=form<2.;
  bool heritage=form==4.||form==8.;
  bool retail=form>=16.;
  bool backed=shopEntry.x<0.;
  bool deck=form==9.;
  bool apartment=form==5.||form==6.;
  bool house=form>=11.&&form<16.;
  bool timber=form==11.||form==13.;
  bool metal=form==7.||form==14.||suiteSkin==2.;
  bool solid=form==10.||form==14.;
  bool brickwork=form==8.||form==15.||suiteSkin==1.;
  vec2 halfPane=vec2(.469,.31);
  float sill=.54;
  vec3 frame=vec3(.052,.056,.057);
  vec2 bar=vec2(.021,.014);
  if(curtain){
    halfPane=vec2(.487,form==0.?.367:.311);
    sill=form==0.?.578:.521;
    frame=form==0.?vec3(.19,.215,.211):vec3(.027,.029,.03);
    bar=vec2(.013,.008);
  }else if(form==2.){
    halfPane=vec2(.486,.272);
    sill=.535;
  }else if(form==3.){
    halfPane=vec2(.367,.406);
    sill=.515;
  }else if(heritage){
    halfPane=vec2(.299,.304);
    sill=.514;
    frame=key>.54?vec3(.68,.629,.53):vec3(.109,.093,.077);
  }else if(apartment){
    // Tall sliders at loggias. The secondary room has a sill and
    // transom aligned to the geometry of the outer aluminium reveal.
    halfPane=form==5.?vec2(.462,.3875):vec2(.371,.274);
    sill=form==5.?.4545:.538;
    frame=key>.71?vec3(.418,.426,.401):vec3(.031,.036,.039);
    bar=vec2(.017,.019);
  }else if(form==7.){
    halfPane=vec2(.46,.119);
    sill=.731;
  }else if(deck){
    halfPane=vec2(.464,.275);
    sill=.572;
  }else if(house){
    halfPane=timber?vec2(.216,.244):vec2(.317,.239);
    sill=timber?.472:.489;
    frame=timber||key>.69?vec3(.742,.746,.701):vec3(.038,.043,.045);
  }else if(retail){
    halfPane=vec2(.5);
    bar=vec2(.0);
    sill=.5;
  }
  vec2 axis=vec2(point.x-.5,point.y-sill);
  vec2 opening=halfPane-abs(axis);
  float glaze=solid?0.:backed?1.:reveal(opening,aa);
  float jamb=solid||retail?0.:reveal(opening+bar,aa);
  // Paired casements, sash rails and the upper fanlights.
  if(!retail&&!solid&&!deck){
    bool doubleLeaf=apartment||heritage||house&&!timber||form==7.;
    float seam=axis.x+(form==6.?.083:form==12.?.053:0.);
    float vert=doubleLeaf?band(abs(seam)-(heritage?.012:.009),aa.x):1.;
    if(apartment&&key>.573){
      float wing=form==5.?.243:.176;
      vert=band(abs(abs(axis.x)-wing)-.008,aa.x);
    }
    float rail=heritage||timber?.014:(apartment?.138:house?.112:.18);
    bool transom=heritage||house||form==6.||form==1.&&key<.24;
    float horiz=transom?band(abs(axis.y-rail)-.008,aa.y):1.;
    glaze*=vert*horiz;
  }
  vec3 Nworld=transpose(mat3(viewMatrix))*normalize(vNormal);
  vec3 Uworld=normalize(cross(vec3(.00001,1.,0.),Nworld));
  vec3 positionM=cameraPosition-transpose(mat3(viewMatrix))*vViewPosition;
  vec2 metres=vec2(dot(Uworld,positionM),positionM.y);
  vec2 finishUV=metres+salt*.376;
  vec3 tone=diffuseColor.rgb;
  float grain=texture2D(castStone,finishUV*.433).r;
  tone*=.78+.417*grain;
  if(brickwork){
    vec3 brick=texture2D(clay,finishUV/vec2(1.211,1.154)).rgb;
    if(form==15.||suiteSkin==1.){
      vec3 fired=brick*vec3(6.186,11.08,15.191);
      float silica=dot(fired,vec3(.417,.409,.174));
      tone*=clamp(.537+mix(vec3(silica),fired,.58)*.475,.53,1.94);
    }else tone*=brick*1.82;
  }
  if(metal||timber&&shopEntry.x<=0.){
    float joint=metal?metres.x*5.9:metres.y*6.21;
    float width=max(.001,fwidth(joint));
    float lip=1.-band(abs(fract(joint)-.17)-.061,width*.49);
    tone*=1.+(.069*sin(6.2832*joint)-.35*lip)*(1.-smoothstep(.09,.74,width));
  }
  if(suiteSkin==3.){
    float u=metres.y*2.833;
    float fw=max(.0001,fwidth(u));
    float lap=1.-band(abs(fract(u)-.817)-.027,fw*.57);
    tone*=1.-(.392*lap+.056*fract(u))*(1.-smoothstep(.12,1.1,fw));
  }
  vec2 border=.5-delta;
  float score=1.-reveal(border-vec2(.005,.003),aa);
  float ridge=1.-reveal(border-vec2(.026,.011),aa);
  float drip=band(opening.x+.015,aa.x)*(1.-band(abs(opening.y+.042)-.015,aa.y));
  float arris=1.-band(abs(border.x-.052)-.017,aa.x);
  if(curtain){
    vec3 spandrel=mix(vec3(.051,.073,.081),vec3(.113,.138,.136),key);
    if(form==1.)spandrel*=vec3(.52,.507,.56);
    tone=mix(spandrel*(.893+.182*row),frame,ridge);
    tone*=1.-.46*score;
  }else if(heritage){
    vec3 stone=vec3(.712,.659,.556);
    float lintel=reveal(vec2(opening.x+.075,.024-abs(opening.y+.053)),aa);
    float trims=reveal(opening+vec2(.052,.049),aa)-jamb;
    tone=mix(tone,stone*(1.-.69*score),max(lintel,trims));
    tone*=1.-.147*ridge-.18*drip;
  }else if(house&&!solid){
    float top=shopEntry.y;
    float rows=max(1.,pane.y/max(.0001,top));
    float shadow=smoothstep(.013,.231,(1.-top)*rows);
    // A contact under the actual sill and a wider falloff at the eave.
    float edge=max(-opening.x-bar.x,-opening.y-bar.y);
    float penumbra=smoothstep(-.008,.057+aa.y,edge);
    tone*=(.648+.352*shadow)*mix(axis.y<-.184?.596:.752,1.,penumbra);
    if(shopEntry.x>0.){
      float pitch=shopEntry.x;
      float width=clamp(.54*fwidth(pitch),.001,.484);
      float lip=abs(fract(pitch+.521)-.5);
      float gap=band(.044-lip,width)-band(-.044-lip,width);
      float grainM=(1.-.157*fract(pitch))*(1.-.635*gap);
      tone*=mix(.87,grainM,1.-smoothstep(.136,.415,width));
    }
  }else if(!metal){
    tone*=1.-.371*score-.142*ridge-.196*drip;
    if(form==3.)tone*=1.-.34*arris;
    if(form==2.||deck)tone*=.53+.47*smoothstep(.0,.215,abs(axis.y)-halfPane.y+.032);
    if(solid)tone*=.62+.38*smoothstep(.0,.055,border.x);
  }
  float occlusion=smoothstep(-.004,.083,min(opening.x,opening.y));
  vec3 revealTone=frame*(.67+.33*occlusion);
  tone=mix(tone,revealTone,jamb);
  diffuseColor.rgb=mix(tone,vec3(.018,.028,.031),glaze);
`
const interior=`
  if(glaze>.001||curtain){
    vec3 eyeM=normalize(transpose(mat3(viewMatrix))*vViewPosition);
    float facing=max(.053,abs(dot(Nworld,eyeM)));
    vec2 travel=-vec2(dot(eyeM,Uworld),eyeM.y)/facing;
    vec3 reflected=reflect(-eyeM,Nworld);
    vec2 ripple=vec2(panel-.52,row-.5)+axis*.37;
    reflected+=vec3(Uworld*.009*ripple.x+vec3(0.,.008*ripple.y,0.));
    if(curtain)reflected.y+=.13*smoothstep(14.,75.,positionM.y-cameraPosition.y);
    // On ordinary punched windows, use the same depth-corrected plate
    // as the adjacent house and shop. Its open-sky test uses probe depth
    // so pale walls and foliage stay intact above the horizon.
    vec3 environment=backed?vec3(0.):curtain?paneReflection(reflected,.00454,vViewPosition):
      windowView(reflected,Nworld,vViewPosition,retail?.00293+.00094*key:.00493);
    environment=min(vec3(4.6),environment);
    vec3 skyTint=vec3(.34,.504,.713)*smoothstep(.028,.817,reflected.y);
    if(weatherMode<.5)environment=max(environment,skyTint);
    float angle=pow(clamp(1.-facing,0.,1.),4.2);
    float strength=curtain?(form==1.?.193:.249)+.063*key:.134;
    vec3 tint=curtain?normalize(pow(max(vColor.rgb,vec3(.031)),vec3(.43)))*1.417:vec3(.878,.967,1.);
    float interfaces=retail?1.92+.214*key:house||heritage?2.06:2.29+.586*key;
    float layer=curtain?strength+.53*angle:paneReflectance(facing,interfaces);
    if(!curtain&&!retail){
      float veil=smoothstep(.032,.41,reflected.y)*smoothstep(.03,.38,environment.b-environment.r);
      vec3 luma=vec3(dot(environment,vec3(.221,.695,.084)));
      environment=mix(environment,luma,(.441+.127*row)*veil);
      tint=mix(vec3(.851,.944,.975),vec3(.991,.995,.94),key);
    }
    vec3 mirror=environment*tint*layer*(.797+.314*panel);
    float incidence=smoothstep(.001,.116,dot(Nworld,sunVector));
    float sunlitBay=smoothstep(.0002,.0077,length(reflectedLight.directDiffuse));
    mirror+=sunnyPane(reflected,facing,retail?.23:.09,incidence*sunlitBay)*(curtain?1.053:.734);
    // Intersect the view ray with side walls, ceiling, floor and back of the
    // same room from each pane. Blinds sit a hand's width behind the glass.
    ${roomRay}
    float ceiling=step(reach.y,reach.x)*step(.472,wall.y);
    float floorHit=step(reach.y,reach.x)*step(wall.y,-.47);
    float illum=.322+.513*tenant+.121*row;
    vec3 amber=vec3(1.,.817,.604);
    vec3 white=vec3(.856,.959,.991);
    vec3 palette=mix(amber,white,tenant);
    vec3 roomLight=vec3(.023,.022,.021)*illum;
    roomLight*=.53+.47*smoothstep(.0,.29,halfWidth-abs(wall.x));
    roomLight*=1.-.68*floorHit;
    vec2 lightUV=abs(fract(vec2(wall.x*1.25,journey*.448)+.5)-.5);
    float lamp=reveal(vec2(.183,.072)-lightUV,aa*2.);
    float grid=1.-reveal(vec2(.49)-lightUV,aa*2.);
    float on=smoothstep(.732,.813,tenant);
    roomLight+=ceiling*palette*(.014*(1.-.36*grid)+lamp*on*(retail?.76:.241));
    vec2 blind=axis+.129*ray;
    float coverM=0.,pleatM=1.;
    if(retail){
      ${retailCeiling}
      // A shelf against a side wall is seen edge-on. The rear wall stops
      // at both corners instead of sliding through neighbouring tenancies.
      float widthM=frontage/pitch.x;
      float segments=max(1.,floor(widthM/5.814+.5));
      float aisle=segments/frontage;
      if(form==24.)aisle=1./max(4.96,frontage);
      float flank=step(reach.x,min(stop,reach.y));
      float backU=mix(wall.x,sign(wall.x)*(halfWidth+depth-journey),flank);
      float offset=.5+.28*(key-.5);
      // The back-wall cabinets end at y=207 on the 256-unit artwork.
      // Map their plinth to the ray's actual back wall / floor junction.
      float rearV=form>=24.&&form<26.?wall.y+.5:.191+.793*(wall.y+.478);
      vec2 backUV=vec2(backU*aisle+offset,rearV);
      float nearZ=1.031+.723*key;
      float toShelf=nearZ-inset;
      float showcase=entrance<0.?offset:.5-(entrance-halfWidth)*aisle;
      vec2 frontUV=vec2((room.x+ray.x*toShelf)*aisle+showcase,room.y+.5+ray.y*toShelf);
      float section=floor(backUV.x);
      float parts=roomKey(vec2(section,salt+23.));
      float index=form-16.;
      if(index==6.&&abs(section)>.4&&parts>.29)index=0.;
      if((index==7.||index==1.)&&abs(section)>.4&&parts>.714)index=5.;
      float aisleNumber=floor(frontUV.x);
      float frontPart=roomKey(vec2(aisleNumber,salt+23.));
      if(frontPart>.56)frontUV.x=-frontUV.x;
      float layers=16.+(form-24.)*2.;
      float stock=form>=24.?layers:index;
      bool wing=flank>.5||abs(section)>.4;
      // A reception desk belongs to the entrance, not every five
      // metres of side wall. Alternate workrooms and mail alcoves.
      if(form==16.){
        if(wing)stock=parts>.47?32.:34.;
        else if(key>.357)stock=key>.627?32.:34.;
      }
      if((form==32.||form==33.)&&wing)stock=parts>.64?0.:32.;
      if(form==17.&&wing&&parts>.649)stock=parts>.794?26.:48.;
      if(form==20.&&wing&&parts>.614)stock=parts>.751?44.:46.;
      if(form==23.&&wing&&parts>.389)stock=5.;
      if(form==30.&&wing)stock=2.;
      if(form==36.&&wing)stock=32.;
      if(form==38.&&wing)stock=4.;
      // The service wall occurs once, with seating and side aisles in
      // adjacent sections, even on wide or deeply recessed premises.
      if(form>=41.)stock=wing?(form==41.||form==44.?2.:3.):50.+form-41.;
      if(form==24.&&(flank>.5||key<.134))stock=key>.546?1.:0.;
      // Lettered cabinets must stay legible. Rotate those runs by two
      // bays in the wrapping atlas instead of reversing their lettering.
      if(parts>.56){
        if(stock==1.||stock==7.||stock==20.)backUV.x+=.4;
        else if(stock==26.)backUV.x+=2./7.;
        else backUV.x=-backUV.x;
      }
      vec4 rear=fittings(stock,backUV);
      float frontTile=form>=24.?layers+1.:form-8.;
      if(form>=41.)frontTile=11.;
      if(form==16.)frontTile=key>.357?(key>.627?33.:35.):8.;
      if((form==16.||form==32.||form==33.)&&abs(aisleNumber)>.4)
        frontTile=frontPart>.344?35.:33.;
      if(form==17.&&frontPart>.841)frontTile=27.;
      if(form==20.&&frontPart>.738)frontTile=45.;
      // A wide dining room has a single service counter. A food case
      // in every window bay makes the building look like a shop strip.
      if(form==18.&&frontage>5.5&&abs(aisleNumber)>.5)frontTile=11.;
      vec4 display=fittings(frontTile,frontUV);
      if(display.a<.85&&nearZ<journey&&max(aa.x,aa.y)<.043){
        vec2 slope=ray*vec2(frontPart>.56?-aisle:aisle,1.);
        float kind=frontTile==11.?3.:form-16.;
        vec4 silhouette=cabinetEnd(frontUV,slope,journey-nearZ,kind,frontTile,max(aa.x,aa.y));
        display=mix(display,silhouette,silhouette.a*(1.-display.a));
      }
      float cover=step(0.,frontUV.y)*step(frontUV.y,1.)*step(nearZ,journey);
      float show=display.a*cover*(frontPart>.816&&form<26.?.0:1.);
      // Furniture at the first half metre takes the place of the
      // matching billboard. Retain tables, chairs and hanging lamps.
      if(realFront&&form<41.&&form!=18.&&form!=19.&&form!=27.)show=0.;
      if(realFront&&form>=41.&&frontUV.y>.648)show=0.;
      if(realFront&&form==18.&&fract(frontUV.x)<.49&&frontUV.y<.61)show=0.;
      if(entrance>=0.&&frontUV.y<.743){
        // Test the ray at showcase depth, not the position of the
        // front glass. A side view can still reveal stock past a jamb.
        float lateral=abs((room.x+ray.x*toShelf+halfWidth-entrance)/pitch.x);
        float margin=clamp(.467/pitch.x,.465,.745);
        show*=smoothstep(margin-.019-aaM,margin+.019+aaM,lateral);
      }
      float ambient=(.152+.139*key)*(.649+.482*parts)*(1.-.492*flank);
      float shelf=(1.-ceiling)*(1.-floorHit);
      ${retailFloor}
      vec3 fitted=mix(roomLight,rear.rgb*ambient,shelf);
      float plinth=.539+.461*smoothstep(.017,.194,frontUV.y);
      fitted=mix(fitted,display.rgb*(.286+.105*key)*plinth,show);
      if(form>=26.)fitted*=mix(vec3(.91,.931,1.064),vec3(1.131,.966,.862),key);
      // Some offices have a part-drawn fabric roller blind.
      if((form==16.||form==21.||form==24.)&&tenant<.386){
        float roll=band(point.y-(.761+.463*tenant),aa.y);
        float rib=.975+.025*sin(pane.y*222.);
        fitted=mix(fitted,palette*(.028+key*.063)*rib,roll*.836);
      }
      if(form==24.)fitted*=.584+.217*key;
      if(form==25.){
        float frosted=.93+.07*sin(pane.x*125.)*(1.-smoothstep(.003,.031,aa.x));
        fitted=mix(fitted,vec3(.079,.104,.107),.41)*frosted;
      }
      roomLight=fitted*(.477+.523*smoothstep(.054,.659,facing));
    }else if(house||apartment){
      // A tenancy can share a blind height across a pair of windows.
      // Its fabric and left/right draw belong to the individual bay.
      float treatment=fract(panel+.392*row+.148*key);
      float draw=fract(tenant+.327*row);
      float fine=1.-smoothstep(.004,.019,aa.x);
      if(treatment<.419){
        // Blackout roller or a bank of narrow tilted aluminium slats.
        float edge=blind.y+halfPane.y*(2.216*draw-1.115);
        coverM=band(edge,aa.y);
        float hem=1.-smoothstep(.002,.006+aa.y,abs(edge-.004));
        pleatM=.81-.31*hem;
        if(treatment<.186){
          float line=sin(edge*371.);
          float slat=1.-smoothstep(.001,.01,aa.y);
          pleatM=.69-.29*hem+slat*(.127*line-.046*line*line);
          coverM*=.713+.265*row;
        }
      }else{
        // Standing folds. One stack can be tied back to either side.
        // The opening changes width slightly towards the floor.
        float gap=clamp((draw-.186)*1.392,.0,.948);
        float offset=(treatment-.711)*1.908*min(gap,1.-gap);
        float arc=blind.y*.005+.008*blind.y*blind.y;
        float seam=abs(blind.x-halfPane.x*offset+arc);
        float fold=seam*(163.+93.*row)-blind.y*.487;
        pleatM=.716+fine*(.121*sin(fold)+.054*sin(1.722*fold));
        coverM=band(seam-halfPane.x*gap,aa.x);
      }
      float shade=.748+.252*smoothstep(-.021,.087,halfPane.y-blind.y);
      vec3 fabric=mix(vec3(.056,.052,.046),vec3(.199,.201,.186),.334*row+.666*panel);
      roomLight=mix(roomLight,fabric*(pleatM*shade),coverM);
    }else{
      float roll=mix(.31*panel+.54*tenant,.1+.86*row,.46)*smoothstep(.29,.619,tenant);
      float cloth=band(blind.y-(.468-roll*.84),aa.y);
      float stripe=.89+.11*sin(blind.y*405.)*(1.-smoothstep(.001,.014,aa.y));
      roomLight=mix(roomLight,palette*(.028+.068*row)*stripe,cloth*(curtain?.747:.863));
    }
    vec3 paneColour=.34*outgoingLight+mirror+roomLight*(1.-angle);
    if(backed)paneColour=roomLight*1.174;
    if(curtain)paneColour+=vColor.rgb*vec3(.064,.089,.124);
    paneColour*=.55+.45*occlusion;
    if(deck)paneColour=roomLight*.82+vec3(.007,.009,.01)+.027*mirror;
    if(nightLevel>.002){
      vec3 source=tenancy(min(form,31.),mod(salt,59.),pane,max(aa.x,aa.y));
      float direct=ceiling*lamp*(retail?1.719:4.34);
      vec3 reflectance=vec3(.651,.641,.628)*(.482+.321*tenant+.184*row);
      reflectance*=1.-.793*floorHit;
      reflectance*=.73+.27*smoothstep(.02,.265,halfWidth-abs(wall.x));
      if(retail){
        reflectance=vec3(.0063)+min(vec3(1.389),roomLight*2.629);
      }else if(house||apartment){
        reflectance=mix(reflectance,vec3(.477*pleatM),coverM);
        direct*=.847-.691*coverM;
      }else{
        float shade=smoothstep(.353,.864,tenant)*smoothstep(-.09,.476,blind.y);
        reflectance=mix(reflectance,vec3(.594),shade);
        direct*=1.-.907*shade;
      }
      float cover=1.-.683*angle;
      paneColour+=source*(reflectance+(retail?.017:.292)*ceiling+direct)*cover*(.516+.484*occlusion);
    }
    if(curtain)outgoingLight+=mirror*.239*(1.-jamb);
    outgoingLight=mix(outgoingLight,paneColour,glaze);
    if(backed)glaze=0.;
  }
  #include <opaque_fragment>
`

// Side walls and reduced frontages share one cladding batch with the
// physical weatherboards. Filter the recessed cove or the shadow of the
// projecting lower edge at the same pitch as the geometric version. Use
// the existing map coordinates and keep the scanned wood grain normals.
function sidingRelief(timber){
  const compile=timber.onBeforeCompile
  timber.onBeforeCompile=(shader,renderer)=>{
    compile.call(timber,shader,renderer)
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      float course=21.*(128.+vMapUv.x);
      float sampleWidth=fwidth(course);
      if(vMapUv.x< -32.){
        bool cove=vMapUv.x> -65.;
        float aa=clamp(.54*sampleWidth,.002,.489);
        float detail=1.-smoothstep(.243,.762,sampleWidth);
        float lip=cove?.059:.043;
        float joint=abs(fract(course+lip+.478)-.5);
        float recess=smoothstep(-aa,aa,lip-joint)-smoothstep(-aa,aa,-lip-joint);
        float lift=fract(course);
        float board=fract(floor(course)*.381966);
        float roll=.968+.065*board;
        float slope=cove?.035:.169;
        float pigment=roll*(1.-slope*lift)*(1.-recess*(cove?.681:.614));
        diffuseColor.rgb*=mix(cove?.904:.867,pigment,detail);
        vec3 vertical=mat3(viewMatrix)[1];
        normal=normalize(normal+vertical*detail*(cove?.326*recess:.098-.321*recess));
      }
    `)
  }
}

export function architectureMaterials(mat,quality=0,home=null){
  sidingRelief(mat.siding)
  finishes(mat)
  roofMaterials(mat)
  const shopStock={value:inventories(quality,home)}
  paneMaterials(mat,shopStock)
  parkingMaterial(mat)
  sacredMaterials(mat)
  stadiumMaterials(mat)
  greenhouseMaterial(mat)
  // Local lanterns and counter strip lights. Enclosed rooms need a
  // contribution from the fittings as well as the outside light probes.
  fixtureMaterials(mat)
  mat.archPrint=printMaterial()
  universityMaterials(mat)
  mat.ferryDial=ferryDial()
  mat.quayEnsign=flagMaterial()
  const aisle=mat.archAisle=new T.MeshLambertMaterial({vertexColors:true})
  aisle.customProgramCacheKey=()=> 'Diffused light along an indoor arcade'
  aisle.onBeforeCompile=s=>{
    s.uniforms.shopStock=shopStock
    s.vertexShader='varying vec2 hallUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nhallUV=uv;')
    s.fragmentShader='varying vec2 hallUV;\nuniform sampler2D shopStock;\n'+stockCoordinates+lampExposure+s.fragmentShader.replace('#include <opaque_fragment>',`
      if(hallUV.x<=-128.){
        ${fitoutShader}
      }else{
      // Normalized coordinates of the nearest overhead fixture. A wide
      // frosted diffuser approximates a continuous row at walking height.
      float pavement=step(64.,hallUV.x);
      vec2 tile=hallUV-vec2(128.,0.);
      vec2 mm=fract(tile*vec2(1.465,1.839));
      vec2 w=max(vec2(.002),fwidth(tile)*vec2(1.465,1.839));
      vec2 joint=smoothstep(vec2(.001),vec2(.004)+w,min(mm,1.-mm));
      float grain=fract(dot(sin(floor(tile*121.)),vec2(541.174,237.491)));
      float x=max(0.,abs(tile.x)-1.279);
      float y=3.721*(fract(tile.y/3.721+.5)-.5);
      float pool=1./(1.+.257*(x*x+y*y));
      float side=1.-smoothstep(1.194,2.18,abs(tile.x));
      float shine=(.925+.113*grain)*(.81+.19*joint.x*joint.y);
      float local=mix(.268,.037+.126*pool*side,pavement);
      vec3 fixture=vColor.rgb*vec3(1.,.895,.772)*local;
      outgoingLight+=fixture+luminous(fixture*.697);
      outgoingLight*=mix(1.,shine,pavement);
      }
      #include <opaque_fragment>
    `)
  }
  campbellMaterial(mat)
  melvilleMaterial(mat)
  const glass=mat.urbanGlass=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  glass.customProgramCacheKey=()=> 'Auckland bays and shopfronts'
  glass.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{reflectedStreet,probeOrigin,shopStock,castStone:{value:mat.plaster.map},clay:{value:mat.brick.map}})
    s.vertexShader='varying vec4 elevation; varying vec2 shopEntry;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+decode)
    s.fragmentShader=windows+occupied+glint+domesticReflection+s.fragmentShader
      .replace('#include <color_fragment>',exterior)
      .replace('#include <opaque_fragment>',interior)
  }
}
