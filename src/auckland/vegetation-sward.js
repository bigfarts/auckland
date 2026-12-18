// The grass scan is stored in spare bytes of the terrain array, next
// to the existing forest samples on layers 3, 6 and 10. RGB continues
// to hold the original material. No extra samplers or array layers.
export function packSward(pixels,g,n,mat){
  const source=mat.shortGrass
  if(!source)return
  const flipped=typeof ImageBitmap!=='undefined'&&source instanceof ImageBitmap
  g.setTransform(1,0,0,flipped?1:-1,0,flipped?0:n)
  g.drawImage(source,0,0,n,n)
  const scan=g.getImageData(0,0,n,n).data
  const size=n*n*4
  for(let j=0;j<size;j+=4){
    pixels[size+j+3]=scan[j+1]
    pixels[2*size+j+3]=scan[j]
    pixels[4*size+j+3]=scan[j+2]
  }
  delete mat.shortGrass
}

// Common pigment for the cut crowns and the turf scan under them.
// The scan contains tawny dead grass as well as fresh leaves. Its
// linear mean is close to (.33,.245,.112). A live shoot has a cooler
// return than the straw, including at the peak of summer curing.
export const cutPigmentGLSL=`
vec3 cutPigment(float heat,float green,float cured){
  vec3 leaf=mix(vec3(.154,.262,.076),vec3(.086,.322,.101),green);
  leaf*=mix(vec3(1.,1.019,1.037),vec3(1.043,.973,.987),heat);
  return leaf*mix(vec3(1.),vec3(1.389,1.035,1.026),cured);
}
`

// Intersect the short canopy between geometric leaves. The sward
// height comes from the spare channel in the same lookup as the lawn
// normal. Resolve a normal from that height on the two ground axes,
// including the oblique pixel footprints seen along a flat berm.
export const swardGLSL=`
${cutPigmentGLSL}
float cutHeight(vec2 uv,float lod){
  return clamp((textureLod(normalLayers,vec3(uv,1.),lod).a-.073)*2.41,0.,1.);
}
vec3 shortLeaves(vec2 st,vec2 eye,float scale,float height,vec2 dx,vec2 dy,float close){
  vec2 px=dFdx(st),py=dFdy(st);
  vec2 dh=vec2(dFdx(height),dFdy(height));
  float det=dx.x*dy.y-dx.y*dy.x;
  vec2 rise=vec2(dy.y*dh.x-dx.y*dh.y,dx.x*dh.y-dy.x*dh.x);
  rise*=.027*sign(det)/max(.0000003,abs(det));
  // Smoothly bound slopes at individual bright leaf tips.
  landSlope-=close*rise*inversesqrt(1.+3.7*dot(rise,rise));
  float nearGrass=1.-smoothstep(.005,.023,scale);
  if(nearGrass>.001){
    float density=float(textureSize(normalLayers,0).x);
    float footprint=sqrt(abs(px.x*py.y-px.y*py.x));
    float lod=max(0.,log2(max(.001,density*footprint))-.31);
    // Trace 14 mm of short leaves. Limit the sideways projection in
    // grazing views and cross-fade back to the same world-space sample.
    vec2 ray=eye*(.014/2.1)*nearGrass*inversesqrt(1.+.014*dot(eye,eye));
    vec2 base=st-.41*ray;
    float top=1.,gap=1.-cutHeight(base+ray,lod);
    for(int j=1;j<=4;j++){
      float h=1.-.25*float(j);
      float delta=h-cutHeight(base+ray*h,lod);
      if(delta<=0.){
        top=h-.25*delta/max(.00001,gap-delta);
        break;
      }
      gap=delta;
    }
    st=base+ray*top;
  }
  float ambient=textureGrad(normalLayers,vec3(st,2.),px,py).a;
  float chlorophyll=textureGrad(normalLayers,vec3(st,4.),px,py).a;
  float fibre=clamp(1.+2.23*(ambient-.611)+1.83*(chlorophyll-.517),.281,1.727);
  // Root shelter persists even where separate free-standing blades
  // no longer cover a pixel. It fades to the mean in the same mip.
  fibre*=clamp(1.+(height-.258)*1.14,.731,1.226);
  float crest=smoothstep(.63,.927,ambient);
  return fibre*mix(vec3(.939,.962,1.008),vec3(1.128,1.089,.972),crest);
}

// The fine mask interpolates IDs. Between grass and concrete those
// values would otherwise pass through sand and bare earth. Look for
// both real endpoints before tracing the lip of a cut berm. Retain the
// original masks for all footfalls, roads, sports markings and beaches.
float lipShade=0.;
void cutEdge(inout vec3 ids,vec2 p,vec2 st,vec2 eye,float range){
  if(ids.g<.119||ids.r>.182||ids.b>.014||range>14.)return;
  float pitch=focusPatch.z*float(textureSize(finePaint,0).x);
  vec3 avg=textureLod(finePaint,st,log2(max(1.,.093*pitch))).rgb;
  if(avg.g<.139||avg.g>.842||avg.b>.024||avg.r>.137)return;
  vec2 stepM=vec2(.075*focusPatch.z,0.);
  vec4 around=vec4(textureLod(finePaint,st-stepM,0.).g,
                   textureLod(finePaint,st+stepM,0.).g,
                   textureLod(finePaint,st-stepM.yx,0.).g,
                   textureLod(finePaint,st+stepM.yx,0.).g);
  vec2 low=min(around.xz,around.yw),high=max(around.xz,around.yw);
  float soil=min(low.x,low.y),walk=max(high.x,high.y);
  if(soil<.117||soil>.145||walk<.818)return;
  float close=1.-smoothstep(7.5,14.,range);
  float clump=flecks(p*14.811);
  float whiskers=flecks(p*78.9)-.5;
  float tufts=clamp(.12+clump*.742+whiskers*.82,.06,1.);
  vec2 dir=normalize(around.yw-around.xz+vec2(.000001));
  float lifted=(.016+.028*tufts)*close;
  vec2 sampleAt=st+(eye*lifted+dir*(.016-.038*tufts))*focusPatch.z;
  float lip=textureLod(finePaint,sampleAt,0.).g;
  float edge=(.43-.274*tufts);
  float live=min(ids.g,lip+edge*.346);
  float contact=smoothstep(.179,.48,avg.g)*(1.-smoothstep(.565,.839,avg.g));
  lipShade=close*contact*(.193+.313*(1.-tufts));
  if(live<mix(.165,.473,close)){
    ids=vec3(0.,.12549,0.);
  }else if(ids.g<.753&&close>.002){
    ids.g=mix(ids.g,walk,close);
  }
}`
