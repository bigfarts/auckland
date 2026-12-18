import {lampExposure} from './architecture-light.js'

// The General Library's strip windows and Kate Edger's green curtain
// walls use the existing street probe. The extra room ray provides
// parallax over a shared reading hall behind several neighbouring panes.
// No screen readback or additional texture unit is required.
const room=`
  varying vec2 readingBay;
  float libHash(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1371,.1123,.1487));
    q+=dot(q,q.yzx+17.174);
    return fract((q.x+q.y)*q.z);
  }
  float libLine(float k,float width,float aa){
    return 1.-smoothstep(width-aa,width+aa,abs(k));
  }
`
const readingRoom=`
  {
    vec3 N=normalize(transpose(mat3(viewMatrix))*normal);
    vec3 T=normalize(cross(vec3(.00001,1.,.00002),N));
    vec3 E=normalize(transpose(mat3(viewMatrix))*eye);
    float facing=max(.045,abs(dot(N,E)));
    vec2 slope=-vec2(dot(T,E),E.y)/facing;
    float kind=floor(readingBay.x/256.);
    bool green=kind>=2.;
    bool ribbon=kind==1.;
    float H=ribbon?3.538:green?3.773:3.365;
    float floorNo=floor(readingBay.y);
    vec2 P=vec2(mod(readingBay.x,256.),fract(readingBay.y)*H);
    if(ribbon)P.y=.626+P.y*.639;
    vec2 pixel=clamp(fwidth(readingBay)*vec2(.571,1.728),vec2(.0006),vec2(.192));
    float group=libHash(vec2(floorNo,floor(P.x/8.436)+kind*74.));
    float roomWidth=green?12.516:9.193;
    float endX=roomWidth*(step(.0,slope.x)-fract((P.x+.042)/roomWidth));
    float side=abs(endX)/max(.0002,abs(slope.x));
    float depth=green?6.181:4.791;
    float endY=H*step(.0,slope.y)-P.y;
    float horizontal=abs(endY)/max(.0002,abs(slope.y));
    float distanceZ=max(.01,min(min(horizontal,depth),side));
    vec2 hit=P+distanceZ*slope;
    float ceiling=step(horizontal,min(side,depth))*step(.0,slope.y);
    float floorHit=step(horizontal,min(side,depth))*step(slope.y,.0);
    float sideHit=step(side,min(horizontal,depth));
    vec2 position=vec2(hit.x,distanceZ);
    vec2 sx=max(vec2(.0016),min(fwidth(position)*.56,vec2(.237)));
    float ceilingGrid=libLine(fract(position.x/.668)-.5,.009,sx.x)
                       +libLine(fract(position.y/1.172)-.5,.008,sx.y);
    vec2 p=mod(position,vec2(2.19,2.542))-vec2(1.095,1.271);
    float light=libLine(p.x,.065,sx.x)*libLine(p.y,.917,sx.y)*ceiling;
    float rail=libLine(p.x,.098,sx.x)*libLine(p.y,.964,sx.y);
    vec3 ceilingColour=vec3(.196,.202,.194)*(1.-.35*rail-.107*ceilingGrid);
    float cove=smoothstep(.62,3.579,distanceZ);
    ceilingColour*=.49+.58*cove;

    // Coloured book spines, shelf boards and a dark plinth on the
    // back and end walls. Blend to their mean below one pixel per book.
    vec2 plane=vec2(mix(hit.x,distanceZ,sideHit),hit.y);
    vec2 shelf=plane*vec2(19.46,2.983);
    vec2 px=clamp(fwidth(plane)*.556,.001,.361);
    float edition=libHash(floor(shelf));
    float binder=smoothstep(.031,.117,fract(shelf.x))*step(fract(shelf.y),.628+edition*.286);
    float board=libLine(fract(shelf.y)-.939,.049,px.y*2.9);
    float cover=libHash(vec2(floor(plane.x*1.083),floor(shelf.y)+floorNo));
    vec3 binding=mix(vec3(.09,.191,.211),vec3(.394,.189,.131),edition);
    vec3 titles=mix(vec3(.029,.021,.019),binding*(.4+.6*cover),binder);
    titles=mix(titles,vec3(.223,.212,.19),board);
    titles=mix(titles,vec3(.117,.103,.089),smoothstep(.012,.073,px.x));
    vec3 back=mix(titles,vec3(.163,.177,.175),smoothstep(2.66,2.72,hit.y));
    if(green)back=mix(back,vec3(.089,.14,.151),.926);
    else {
      float section=libHash(vec2(floor(plane.x*.199)+floorNo,floorNo+16.*sideHit));
      vec3 wall=vec3(.133,.157,.16)*(.387+.613*smoothstep(.36,3.62,distanceZ));
      back=mix(back,wall,.192+.714*step(.65,section));
      back*=.648+.352*smoothstep(.07,.692,abs(mod(plane.x+.11,5.024)-2.512));
    }
    vec3 interior=mix(back,ceilingColour,ceiling);
    interior=mix(interior,vec3(.044,.054,.058),floorHit);
    interior*=.42+.58*smoothstep(.62,3.25,distanceZ);

    // Occupied reading rooms, subdued overnight security lighting.
    float hour=mod(localHours+22.,24.)+2.;
    float opened=smoothstep(6.394,7.816,hour)*(1.-smoothstep(21.597,23.23,hour));
    float use=mix(.046+.271*step(.849,group),.811+.189*group,opened);
    vec3 tint=green?vec3(.604,.919,.853):vec3(.917,.96,.981);
    vec3 lamp=mix(vec3(1.,.791,.625),vec3(.818,.927,1.),group);
    vec3 emitted=lamp*use*(interior*.627+vec3(light*1.183));
    vec3 roomColour=interior*(.271+.313*group)+.412*emitted+luminous(emitted);
    if(ribbon){
      float drop=.261+.769*libHash(vec2(floor(P.x/2.086),floorNo));
      float shade=smoothstep(drop-.021,drop+.021,P.y/H)*step(.621,group);
      float fold=1.-.137*libLine(fract(P.y*19.)-.5,.154,pixel.y*16.);
      roomColour=mix(roomColour,(vec3(.102,.096,.083)+luminous(lamp*.111*use))*fold,shade);
    }
    float falloff=.61+.39*smoothstep(.052,.411,facing);
    vec3 glass=capture*(.166+.526*angle)*tint;
    outgoingLight=(.089-.027*angle)*outgoingLight+glass+roomColour*tint*falloff*(.531+.317*nightLevel)*(1.-.83*angle);
    diffuseColor.a=1.;
  }
  #include <opaque_fragment>
`

// The recess and stair behind the entrance receive little skylight. Keep
// their diffuse return separate from reflected sunlight and retain a
// low safety light after the public areas close for the night.
function interiorMaterial(mat){
  const m=mat.libraryAisle=mat.archSign.clone()
  m.customProgramCacheKey=()=> 'University foyer'
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,mat.weather)
    s.vertexShader='varying vec2 aisleUV;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\naisleUV=uv;')
    s.fragmentShader='varying vec2 aisleUV;\n'+lampExposure+s.fragmentShader.replace('#include <opaque_fragment>',`
      float up=(transpose(mat3(viewMatrix))*normal).y;
      float h=mod(localHours+22.,24.)+2.;
      float open=smoothstep(6.35,7.82,h)*(1.-smoothstep(22.4,23.55,h));
      vec3 bounce=diffuseColor.rgb*vec3(.182,.19,.196)*(.931+.137*up);
      outgoingLight=.641*outgoingLight+bounce+luminous(bounce*(.22+.885*open));
      float carpet=step(384.,aisleUV.x);
      vec2 tile=aisleUV*2.;
      float k=fract(dot(floor(tile),vec2(.381,.917)));
      float seams=min(.5-abs(fract(tile.x)-.5),.5-abs(fract(tile.y)-.5));
      float scale=length(fwidth(tile));
      float edge=1.-smoothstep(.002,.004+min(.17,scale*.324),seams);
      float nap=.934+.136*fract(sin(dot(floor(aisleUV*274.),vec2(17.78,73.68)))*819.64);
      float stripe=sin((k>.61?tile.x:tile.y)*104.6)*.026*(1.-smoothstep(.007,.049,scale));
      float tint=.942+.126*k+stripe-.16*edge;
      outgoingLight*=mix(1.,tint*nap,carpet);
      #include <opaque_fragment>
    `)
  }
}

// Stainless cable cloth on Symonds Street. The outer wire and the
// interior glazing have different depths. A footprint-filtered weave
// keeps narrow threads from aliasing on the skyline and while walking.
function sunshadeMaterial(mat){
  const m=mat.libraryMesh=mat.archSign.clone()
  m.customProgramCacheKey=()=> 'Kate Edger sunshade'
  m.transparent=true
  m.opacity=1
  m.depthWrite=false
  m.forceSinglePass=true
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,mat.weather)
    s.vertexShader='varying vec2 wireUV;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nwireUV=uv;')
    s.fragmentShader='varying vec2 wireUV;\n'+lampExposure+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 pitch=wireUV*vec2(65.91,119.92);
      vec2 px=clamp(fwidth(pitch),.0001,1.);
      vec2 width=vec2(.146,.281);
      vec2 fillet=abs(fract(pitch+.5)-.5);
      vec2 strand=1.-smoothstep(width-.5*px,width+.5*px,fillet);
      strand=mix(strand,2.*width,smoothstep(vec2(.351),vec2(1.),px));
      float woven=1.-(1.-strand.x)*(1.-strand.y);
      float angle=pow(1.-abs(dot(normal,normalize(vViewPosition))),1.73);
      float dust=.043*sin(wireUV.x*11.+sin(wireUV.y*1.291))+
                 .034*sin(wireUV.x*31.46+.594*sin(wireUV.y*2.54));
      float rib=abs(fract(wireUV.x*8.91+.5)-.5);
      float cable=(1.-smoothstep(.003,.009+min(.2,fwidth(wireUV.x)*5.),rib))*
          (1.-smoothstep(.006,.068,fwidth(wireUV.x)));
      float patina=.996+dust-.083*cable;
      float sparkle=.16*angle+.053*abs(normal.y);
      outgoingLight=outgoingLight*patina+diffuseColor.rgb*(sparkle+.018);
      diffuseColor.a=clamp(.124+(.907-.351*nightLevel)*woven+
        .107*cable+.167*angle,.056,.987);
      #include <opaque_fragment>
    `)
  }
}

export function libraryMaterials(mat){
  sunshadeMaterial(mat)
  interiorMaterial(mat)
  const pane=mat.balustrade,prepare=pane.onBeforeCompile
  const m=mat.libraryPane=pane.clone()
  m.transparent=false
  m.opacity=1
  m.depthWrite=true
  m.customProgramCacheKey=()=> 'University reading rooms'
  m.onBeforeCompile=(s,r)=>{
    prepare.call(pane,s,r)
    Object.assign(s.uniforms,mat.weather)
    s.vertexShader='varying vec2 readingBay;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      readingBay=uv;
    `)
    s.fragmentShader=room+s.fragmentShader.replace('#include <opaque_fragment>',readingRoom)
  }
}
