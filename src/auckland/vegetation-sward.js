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

// Short grass below the taller geometric blades. Trace towards the
// ground, from the sunlit tips to the darker basal leaves. The short
// step length avoids sliding the root mat sideways at grazing angles.
export const swardGLSL=`
float cutHeight(vec2 uv,float lod){
  return clamp((textureLod(normalLayers,vec3(uv,1.),lod).a-.073)*2.41,0.,1.);
}
vec3 shortLeaves(vec2 p,vec2 eye,float brush,float stand,float scale){
  vec2 st=p*.394+vec2(brush,stand)*.078;
  float density=float(textureSize(normalLayers,0).x);
  vec2 dx=dFdx(st),dy=dFdy(st);
  float footprint=sqrt(abs(dx.x*dy.y-dx.y*dy.x));
  float lod=max(0.,log2(max(.001,density*footprint))-.31);
  float nearGrass=1.-smoothstep(.006,.029,scale);
  if(nearGrass>.001){
    // Intersect 11 mm of relief. Camera distance fades parallax,
    // while the matched intensity and shelter remain through the mips.
    vec2 ray=eye*(.011*.394*nearGrass);
    vec2 base=st-.38*ray;
    float top=1.,gap=1.-cutHeight(base+ray,lod);
    for(int j=1;j<=5;j++){
      float h=1.-.2*float(j);
      float delta=h-cutHeight(base+ray*h,lod);
      if(delta<=0.){
        top=h-.2*delta/max(.00001,gap-delta);
        break;
      }
      gap=delta;
    }
    st=base+ray*top;
  }
  float ambient=textureGrad(normalLayers,vec3(st,2.),dx,dy).a;
  float chlorophyll=textureGrad(normalLayers,vec3(st,4.),dx,dy).a;
  float fibre=clamp(1.+2.2*(ambient-.611)+1.974*(chlorophyll-.517),.249,1.812);
  float crest=smoothstep(.64,.945,ambient);
  vec3 light=mix(vec3(.92,.951,1.),vec3(1.149,1.09,.974),crest);
  return fibre*light;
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
