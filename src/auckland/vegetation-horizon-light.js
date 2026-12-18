// At a grazing sun angle the shaded side of a crown mostly sees the sky.
// Light arriving through gaps in the outermost tiers is strongly forward
// scattered. The direct solar term itself is already applied by each
// renderer, so only reshape the remaining skylight and add transmission.
export const lowSun=`
uniform vec3 sunVector;
uniform float weatherMode;
uniform float cloudCover;
float grazingDaylight(){
  float low=smoothstep(-.004,.011,sunVector.y)*(1.-smoothstep(.018,.204,sunVector.y));
  return weatherMode*low*(1.-smoothstep(.518,.873,cloudCover));
}
vec3 leafOvercast(vec3 colour,vec3 pigment,float wet){
  // A broad reflection of the cloud layer competes with pigment most
  // in shadow. Share the incident energy with the diffuse term, so a
  // shaded underside cannot light up. Symonds Street and Great North
  // Road references constrain the strength across the visible range.
  if(cloudCover>.61&&weatherMode>.5&&sunVector.y>.014){
    float cover=smoothstep(.61,.966,cloudCover)*smoothstep(.014,.284,sunVector.y);
    float green=smoothstep(.002,.019,pigment.g-max(pigment.r,pigment.b));
    float value=dot(colour,vec3(.2126,.7152,.0722));
    float film=.456-.369*smoothstep(.018,.112,value);
    vec3 grey=value*vec3(1.028,.988,1.039);
    colour=mix(colour,grey,film*cover*green*(1.-.61*wet));
  }
  return colour;
}
float leafForward(vec3 ray){
  float c=max(.0,dot(ray,sunVector));
  float t=c*c*c;
  return t*t;
}
// In the deep shade of another branch almost none of the open sky is
// visible. A partly exposed spray picks up additional light scattered
// through the surrounding foliage. Leave the tip's beam separate.
float grazingSky(float sky,float gap){
  float opening=.079+.957*smoothstep(.258,.507,sky+.061*gap);
  float wrap=1.92-1.147*smoothstep(.288,.773,sky);
  return sky*sky*opening*wrap;
}
vec3 skyWindow(float forward){
  // Most of the canopy receives light from the blue upper sky. Keep
  // the warm contribution around the sun-facing gaps between sprays.
  return mix(vec3(6.44,6.11,5.93),vec3(15.31,9.39,3.42),forward);
}
vec3 transmittedLeaf(float forward){
  return vec3(.629,.489,.063)*(.047+2.187*forward);
}
`

// The walking meshes resolve complete petioles and individual leaves.
// Use their actual positions and face normals, with the same forward
// scattering lobe and sun-angle response as the distant volume.
export const canopyDawn=`
  float amber=grazingDaylight();
  if(amber>.001){
    vec3 ray=-transpose(mat3(viewMatrix))*normalize(vViewPosition);
    vec3 face=transpose(mat3(viewMatrix))*normal;
    float height=max(.15,leafLayer.w);
    vec3 offset=leafLayer.xyz/height;
    vec3 branch=offset-vec3(0.,.618,0.);
    branch*=inversesqrt(max(.017,dot(branch,branch)));
    float gap=.18;
    #ifdef CROWN_SCATTER
      // Slightly lift the receiver in the sun's direction to estimate
      // light from the outside of this whorl. Keep the horizon masked
      // by taller neighbours and nearby buildings.
      vec3 probe=districtPosition()+sunVector*min(4.25,height*.339);
      probe.y+=min(3.126,height*.271);
      vec3 test=(sunClip*vec4(probe,1.)).xyz;
      vec3 bound=abs(test-.5);
      if(max(max(bound.x,bound.y),bound.z)<.5){
        test.z-=.000124;
        float beam=texture(worldSun,test);
        gap=mix(beam,gap,smoothstep(.468,.5,max(max(bound.x,bound.y),bound.z)));
      }
    #endif
    float forward=leafForward(ray);
    float align=dot(branch,sunVector);
    float upper=smoothstep(.147,1.097,offset.y);
    float clear=smoothstep(1.623,8.91,height);
    float gloss=.53+.47*dot(face,sunVector);
    float bright=clamp(dot(diffuseColor.rgb,vec3(1.17,5.21,.71)),.163,1.26);
    float sky=clamp(.23+.293*upper+.146*branch.y+.081*face.y+.128*bright+.087*align,.18,.841);
    float vitality=.516+.361*sky+.153*bright;
    float exposure=.672+.328*max(clear,gap);
    float rim=smoothstep(.481,1.014,.476*upper+.297*(.5+.5*align)+.213*gloss+.081*bright);
    vec3 indirect=outgoingLight-reflectedLight.directDiffuse;
    float access=mix(sky*sky,grazingSky(sky,gap),.76*clear);
    vec3 warm=indirect*skyWindow(forward)*(access*vitality);
    float thin=(.056+.944*gap)*rim*(.123+.877*gloss)*bright;
    warm+=transmittedLeaf(forward)*thin;
    outgoingLight+=amber*(exposure*warm-indirect);
  }
`
