import * as T from '../../vendor/three/three.module.js'
import {splitShore} from './shore-subdivide.js'
import {strandVertices} from './strand.js'
import {regionalSun} from './daylight.js'
import {broadDaylight} from './outlook-sun.js'
import {aerialSample,flightLight} from './orthomap.js'
import {groundFinish} from './ground-finish.js'
import {publicPathFinish} from './access-material.js'
import {pitchFinish} from './streetscape-court-finish.js'
import {campusFinish} from './streetscape-campus-finish.js'
import {civicSetts} from './architecture-public-setts.js'
import {lawnMesh} from './vegetation-lawn.js'
import {forestFloor} from './vegetation-floor.js'
import {nearAlbert} from './streetscape-albert-levels.js'
import {splitAlbert} from './streetscape-albert-cut.js'
import {splitGround} from './streetscape-cut.js'
import {boundaryVertex,edgeOffsets} from './terrain-ridge-boundary.js'

// Keep the closest kerbs, path edges, road arrows and lettering at
// centimetre scale. Only one small rolling sheet needs this resolution.
export function detailSurface(mat){
  const centre=new T.Vector3(0,0,0)
  const plate={value:null}
  mat.roadFootprint={focusPatch:{value:centre},finePaint:plate}
  return data=>{
    const {mask,width,pad,x,z,size}=data
    const tex=new T.DataTexture(mask,width,width)
    tex.generateMipmaps=true
    tex.minFilter=T.LinearMipmapLinearFilter
    tex.magFilter=T.LinearFilter
    tex.anisotropy=8
    tex.needsUpdate=true
    plate.value?.dispose()
    plate.value=tex
    centre.set(x+size*.5,z+size*.5,1/(size+pad*2))
    mat.roadFootprint.bytes=mask.length
  }
}
const common=`
varying vec2 atlasUV;
varying vec3 ortho;
varying float planeBand;
varying vec4 terrainFrame;
varying vec3 beachSection;
`
const fragment=`
${aerialSample}
${broadDaylight}
${flightLight}
uniform sampler2D finePaint;
uniform vec3 focusPatch;
uniform sampler2D roadbed;
uniform sampler2D turf;
float hardstand=0.;
float sealedTar=0.;
float constructed=0.;
float reserveWeight=0.;
float stemShade=0.;
float shelter=0.;
vec3 groundTexture(vec2 xz,vec3 tint){
  vec4 sampleLayer=texture2D(map,vMapUv);
  if(sampleLayer.a<.405)discard;
  vec3 ids=sampleLayer.rgb;
  // The worker uses the top 54 levels for the blocked part of one
  // hemisphere. Coarser terrain hands the shade to the district grid.
  float groundRange=length(vViewPosition);
  if(planeBand>.5&&sampleLayer.a>.74&&groundRange<99.){
    float cover=smoothstep(.753,.787,sampleLayer.a)*(1.-smoothstep(63.,99.,groundRange));
    shelter=clamp((1.-sampleLayer.a)*2.361,0.,.5)*cover;
  }
  vec2 fineUV=(xz-focusPatch.xy)*focusPatch.z;
  float rim=max(abs(fineUV.x),abs(fineUV.y));
  float sharp=1.-smoothstep(.337,.466,rim);
  if(sharp>.0001&&focusPatch.z>0.){
    vec4 fine=texture2D(finePaint,fineUV+.5);
    ids=mix(ids,fine.rgb,sharp);
    float reach=1.-smoothstep(10.5,18.5,groundRange);
    stemShade=2.*(1.-fine.a)*smoothstep(.48,.524,fine.a)*sharp*reach;
  }
  if(planeBand<.5&&ids.r<.195)discard;
  if(planeBand>.5&&ids.r>.536)discard;
  vec2 wide=xz/12.173;
  vec2 d=vec2(wide.y,-wide.x);
  vec3 fracture=stoneLayer(wide,8.);
  float old=clamp(fracture.r*1.7,0.,1.);
  float exposed=smoothstep(.024,.093,dot(tint,vec3(.28,.61,.11)));
  if(planeBand<.5){
    // Heat-faded chipseal, patched at different scales. Keep the dark
    // shoulders where dirt collects behind the concrete channel.
    vec2 uv=binderUV(xz);
    vec3 tar=texture2D(roadbed,uv).rgb;
    vec3 wearLayer=texture2D(roadbed,d*.758).rgb;
    vec3 textureColour=mix(tar,wearLayer,.185)*vec3(.299,.314,.307);
    float lanePaint=ids.b;
    float white=1.-smoothstep(.24,.74,ids.g/max(lanePaint,.002));
    float softness=clamp(length(fwidth(xz))*7.123,0.,1.);
    float stroke=mix(smoothstep(.158,.714,lanePaint),clamp(lanePaint*1.163,0.,1.),softness);
    float wear=smoothstep(.027,.118,tar.r)*(.583+.34*old);
    vec3 mark=mix(vec3(.678,.428,.042),vec3(.732,.725,.642),white);
    vec3 chipseal=textureColour*(.81+.225*old);
    chipseal=weatheredChip(xz,uv,chipseal,fracture,ids.r,stroke);
    // Use the broad value of the local surface to distinguish older
    // grey chipseal from fresh dark binder. The 2.5 m filter damps lane
    // paint and avoids copying a parked car or a tree shadow into the road.
    float sealTone=.776;
    if(photoArea.z>0.){
      vec2 photoUV=((xz-photoArea.xy)/1200.-.5)*photoArea.z+.5;
      float lod=log2(max(1.,(float(textureSize(aerialImage,0).x)-2.)/480.));
      vec3 road=textureLod(aerialImage,photoUV,lod).rgb;
      float level=dot(road,vec3(.229,.692,.079));
      float spread=max(abs(road.g-road.r),abs(road.g-road.b));
      float clean=smoothstep(.045,.094,level)*(1.-smoothstep(.229,.332,level));
      clean*=1.-smoothstep(.023,.067,spread);
      sealTone=mix(sealTone,mix(.568,.924,smoothstep(.088,.196,level)),clean);
    }
    // Fresh binder stays dark in the protected strip beside the
    // channel. Wheel-polished stone exposes paler facets in sunlight.
    // The survey image is deliberately low-pass here: it affects age
    // and the colour of the entire pour, never individual road users.
    float bind=clamp((.961-ids.r)*4.83,0.,1.);
    float shoulder=1.-smoothstep(.788,.936,ids.r);
    float oldSeal=smoothstep(.571,.935,sealTone);
    float sunBleach=.52*oldSeal+.48*sealAge;
    float film=smoothstep(.107,.166,fracture.g+.035*roadPits);
    float dampSilt=shoulder*(.147+.211*film+.284*roadPits);
    vec3 freshSeal=mix(vec3(.676,.782,.896),vec3(.837,.901,.964),sunBleach);
    chipseal*=freshSeal*sealTone;
    chipseal*=mix(vec3(1.),vec3(.738,.642,.511),dampSilt);
    chipseal*=1.-(.059+.196*film)*bind;
    landRoughness=clamp(landRoughness-.051*bind-.063*(1.-sunBleach)+.118*dampSilt,.631,.987);
    float busZone=smoothstep(.12,.91,ids.g-ids.b-(1.-ids.r));
    float close=1.-smoothstep(.032,.181,length(fwidth(xz)));
    if(stroke>.001||busZone>.001){
      // The paint wears away first over aggregate voids and at the
      // shoulders of a line. Keep narrow markings legible beyond the
      // distance at which their individual chips can resolve.
      float margin=1.-smoothstep(.382,.96,lanePaint);
      float chips=.657*flecks(xz*7.14)+.343*flecks(xz*34.3);
      float abrasion=chips+.318*roadPits+.354*sealAge+.222*margin;
      float bare=smoothstep(1.055,1.331,abrasion)*close;
      float speckle=(.399-roadPits)*.209*close;
      wear*=clamp(.906+speckle-.773*bare,.094,1.);
      mark*=mix(vec3(.979,.97,.978),vec3(.874,.874,.879),sealAge);
      chipseal*=mix(vec3(1.),vec3(.323,1.27,.776),busZone*(1.-.63*bare));
      landRoughness=mix(landRoughness,.773+.115*bare,stroke*wear);
    }
    return mix(chipseal,mark,wear*stroke);
  }
  if(sharp>.99&&focusPatch.z>0.)cutEdge(ids,xz,fineUV+.5,vergeEye(),length(vViewPosition));
  float label=ids.g;
  constructed=smoothstep(.72,.877,label);
  vec3 grass=label<.691?turfSurface(xz,tint,exposed,label<.141&&ids.r<.026&&ids.b<.151):vec3(0.);
  if(label<.712&&ids.r<.132){
    vec3 coast;
    if(shoreFinish(xz,label,ids.b,tint,grass,coast))return coast;
  }
  ${forestFloor}
  if(label<.143)return grass;
  vec3 grit=stoneLayer(xz/1.74,6.)*vec3(.76,.77,.69);
  vec3 sand=stoneLayer(xz/2.48,5.)*vec3(1.57,1.61,1.28);
  vec3 path=stoneLayer(xz/2.812,9.)*vec3(1.15,1.458,1.86);
  float soil=flecks(xz*.674)+.32*flecks(xz*2.716);
  float crack=1.-smoothstep(.018,.077,fracture.g);
  path*=.693+.21*old+.116*soil;
  path*=1.-.47*crack*smoothstep(.531,.933,soil);
  path*=mix(.727,1.,smoothstep(.029,.483,soil));
  if(label<.397)landSlope=mix(landSlope,relief(xz/1.74,3.)*.724,smoothstep(.145,.31,label));
  else if(label<.697)landSlope=relief(xz/2.48,4.)*.568;
  else landSlope=relief(xz/2.812,2.)*.486;
  landRoughness=.941-.064*old;
  ${pitchFinish}
  ${campusFinish}
  ${civicSetts}
  if(ids.b>.23&&label>.754){
    hardstand=smoothstep(.23,.514,ids.b);
    vec3 slab=castConcrete(xz,path,fracture);
    if(ids.b>.82){
      vec2 uv=binderUV(xz);
      vec3 chip=texture2D(roadbed,uv).rgb*vec3(.367,.378,.383);
      vec3 court=weatheredChip(xz,uv,chip,fracture,1.,0.);
      sealedTar=smoothstep(.82,.98,ids.b);
      // A narrow shared path is laid in finer, darker binder. Preserve
      // the same wet response while keeping pale concrete expansion
      // joints and truck-yard paint off this surface.
      float walk=(1.-smoothstep(.012,.049,abs(label-.84706)))*smoothstep(.94,.99,ids.b);
      court*=mix(vec3(1.),vec3(.561,.583,.608),walk);
      slab=mix(slab,court,sealedTar*mix(.883,1.,walk));
    }
    return deckPaint(xz,ids,slab,fracture);
  }
  if(label>.837&&ids.b>.012&&ids.b<.222)
    return accessMaterial(xz,path,ids,crack,soil);
  ${publicPathFinish}
  // Mottled cement, dust and old lichen vary continuously across tiles.
  float aged=flecks(xz*.397)+.328*flecks(xz*2.745);
  float mildew=smoothstep(.852,1.132,aged+.098*soil);
  path*=mix(vec3(1.),vec3(.63,.692,.517),.616*mildew);
  path*=.891+.101*aged;
  path=mix(path,sand*.692,smoothstep(.78,.88,label)*(1.-smoothstep(.9,.99,label)));
  vec3 col=mix(grass,grit,smoothstep(.145,.31,label));
  col=mix(col,sand,smoothstep(.397,.55,label));
  return mix(col,path,smoothstep(.686,.771,label));
}
`
function surface(ground,mask,mat,horizon,morph){
  const page=mat.ortho.at(ground.x+.5,ground.z+.5)
  const material=new T.MeshStandardMaterial({map:mask,roughness:.923})
  if(mat.surveyReach)material.defines={...material.defines,NEAR_COAST:1}
  if(horizon?.ridge)material.defines={...material.defines,RIDGE_EDGE:1}
  if(morph)material.defines.RIDGE_MORPH=1
  material.customProgramCacheKey=()=> 'Auckland roads'
  material.onBeforeCompile=s=>{
    s.uniforms.finePaint=mat.roadFootprint.finePaint
    if(horizon?.ridge){
      const {groundCoverage,ridgeRadius,pivot}=horizon.mat.inner.ground.uniforms
      Object.assign(s.uniforms,{groundCoverage,ridgeRadius,reliefPivot:pivot})
    }
    s.uniforms.focusPatch=mat.roadFootprint.focusPatch
    Object.assign(s.uniforms,page,mat.flightSun)
    const input={roadbed:mat.road.map,turf:mat.lawn.map}
    for(const [key,tex] of Object.entries(input))s.uniforms[key]={value:tex}
    s.vertexShader='attribute vec3 substrate; attribute vec3 groundColour;\nattribute float raised;\nattribute vec2 metric;\n'+common+boundaryVertex+s.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        #ifdef RIDGE_EDGE
          transformed.y=alignedGround(position,metric,raised);
        #endif
        planeBand=raised;atlasUV=metric;ortho=groundColour;
        terrainFrame=vec4(normal,position.y);beachSection=substrate;
      `)
    s.fragmentShader=common+s.fragmentShader
      .replace('#include <map_pars_fragment>','#include <map_pars_fragment>\n'+fragment)
      .replace('#include <map_fragment>',`
        diffuseColor.rgb=groundTexture(atlasUV,ortho);
        // The edge of a wall, board or trunk shelters damp soil.
        // The same footprint occludes the sky even in full shade.
        diffuseColor.rgb*=1.-lipShade;
        float wells=max(stemShade,.667*shelter)*planeBand*(1.-constructed);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.683,.594,.487),wells);
      `)
      .replace('#include <opaque_fragment>',`
        outgoingLight=max(vec3(0.),outgoingLight-reflectedLight.indirectDiffuse*max(.763*stemShade,.928*shelter));
        float range=length(vViewPosition);
        vec3 viewer=transpose(mat3(viewMatrix))*vViewPosition;
        float wideAngle=smoothstep(14.,109.,viewer.y);
        float blend=smoothstep(84.-32.*wideAngle,252.-31.*wideAngle,range);
        float horizontal=length(viewer.xz);
        float paint=(1.-planeBand)*(1.-smoothstep(233.,341.,horizontal));
        // Keep the actual slab surface under the boatyards. Otherwise the
        // original roofs, stored hulls and their shadows get painted back
        // onto the ground through the aerial blend.
        blend*=(1.-paint*.968)*(1.-hardstand*.979);
        blend*=1.-constructed*.924*(1.-smoothstep(187.,290.,horizontal));
        // Keep registered soil and grass wear over the volcanic cone.
        blend*=1.-reserveWeight*(1.-smoothstep(123.,182.,range));
        float shore=shoreWeight;
        #ifndef NEAR_COAST
          shore*=1.-smoothstep(133.,251.,range);
        #endif
        if(blend>.0001){
          float matchedSeal;
          vec4 sheet=flightSurface(atlasUV,horizontal,matchedSeal);
          vec3 position=cameraPosition-viewer;
          vec3 n=transpose(mat3(viewMatrix))*nonPerturbedNormal;
          vec3 aerial=surveyLight(sheet.rgb,position,n,solarAxis);
          // Merge registered asphalt with the same surveyed seal as
          // the adjoining ridge. A quay, court or roof deck without a
          // matching street mask keeps its full slab and paint.
          float pad=smoothstep(.87,.99,sealedTar)*matchedSeal;
          float alpha=sheet.a*max(blend,pad*smoothstep(166.,283.,horizontal));
          if(shore>.002){
            vec3 slope=transpose(mat3(viewMatrix))*normal;
            vec3 rock=surveyLight(shoreAlbedo,position,slope,solarAxis);
            float coastMix=smoothstep(74.,191.,range);
            aerial=mix(aerial,rock,shore);
            alpha=mix(alpha,coastMix,shore);
          }
          outgoingLight=mix(outgoingLight,aerial,alpha);
        }
        #include <opaque_fragment>
      `)
    groundFinish(s,mat)
  }
  material.userData.dynamic=true
  return regionalSun(material,mat.overview)
}

export function landMesh(packet,chunk,mat,horizon){
  const {width,mask,pad,n,heights,slopes,tint,step}=packet
  const v=n*n,s=chunk.size
  const positions=new Float32Array(v*6),uv=new Float32Array(v*4)
  const metric=new Float32Array(v*4),normals=new Int16Array(v*6)
  const raised=new Uint8Array(v*2),colour=new Uint8Array(v*6)
  const index=new Uint16Array((n-1)*(n-1)*12)
  const span=s+2*pad
  let k=0
  for(let band=0;band<2;band++)for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=i*step,z=j*step,p=j*n+i,a=p+band*v
    positions[a*3]=x
    positions[a*3+1]=heights[p]+band*.132
    positions[a*3+2]=z
    raised[a]=band
    uv[a*2]=(x+pad)/span;uv[a*2+1]=(z+pad)/span
    metric[a*2]=x+chunk.x
    metric[a*2+1]=z+chunk.z
    const dx=slopes[p*2],dz=slopes[p*2+1],unit=32767/Math.sqrt(dx*dx+dz*dz+1048576)
    normals[a*3]=Math.round(dx*unit)
    normals[a*3+1]=Math.round(1024*unit)
    normals[a*3+2]=Math.round(dz*unit)
    const w=tint[p]
    colour[a*3]=((w>>11)/31)**2.16*255
    colour[a*3+1]=((w>>5&63)/63)**2.16*255
    colour[a*3+2]=((w&31)/31)**2.16*255
    if(i<n-1&&j<n-1){
      index[k++]=a;index[k++]=a+n;index[k++]=a+1
      index[k++]=a+n;index[k++]=a+n+1;index[k++]=a+1
    }
  }
  let arrays={positions,uv,metric,raised,colour,normals,index}
  if(packet.retention)arrays=splitGround(arrays,packet.retention)
  if(packet.ledges)arrays=splitShore(arrays,packet,chunk)
  const data=nearAlbert(chunk.x+s*.5,chunk.z+s*.5,s*.5)?splitAlbert(arrays,step):arrays
  const geo=new T.BufferGeometry()
  const offset=edgeOffsets(horizon,chunk,data)
  if(offset)geo.setAttribute('coarseOffset',new T.BufferAttribute(offset,1))
  geo.setIndex(new T.BufferAttribute(data.index,1))
  geo.setAttribute('position',new T.BufferAttribute(data.positions,3))
  geo.setAttribute('substrate',new T.BufferAttribute(strandVertices(packet.strand,s,data.positions,data.rockTone),3,true))
  geo.setAttribute('uv',new T.BufferAttribute(data.uv,2))
  geo.setAttribute('metric',new T.BufferAttribute(data.metric,2))
  geo.setAttribute('raised',new T.BufferAttribute(data.raised,1))
  geo.setAttribute('groundColour',new T.BufferAttribute(data.colour,3,true))
  geo.setAttribute('normal',new T.BufferAttribute(data.normals,3,true))
  const map=new T.DataTexture(mask,width,width)
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  // A view along a street has a much shorter footprint across the
  // carriageway than along it. Preserve the narrow long edges.
  map.anisotropy=mat.plantQuality===2?16:chunk.level===0||mat.plantQuality?8:4
  map.needsUpdate=true
  const mesh=new T.Mesh(geo,surface(chunk,map,mat,horizon,offset))
  mesh.receiveShadow=true
  mesh.name='Auckland parcel ground'
  if(chunk.level===0&&mat.plantQuality)lawnMesh(mesh,packet,chunk,mat)
  return mesh
}
