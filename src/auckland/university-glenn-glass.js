// Two optical layers are visible on the office wings. Curved vision
// glass looks into the rooms, then laminated fins stand proud of it.
// Both project the same street probe as the surrounding city.
const declarations=`
  varying vec2 glennUV;
  float glennHash(vec2 p){
    vec3 h=fract(p.xyx*vec3(.12365,.17913,.13542));
    h+=dot(h,h.zyx+18.914);
    return fract((h.z+h.x)*h.y);
  }
  float glennBar(float d,float halfWidth,float px){
    return 1.-smoothstep(halfWidth-px,halfWidth+px,abs(d));
  }
`
const office=`
  {
    vec2 bay=vec2(glennUV.x,glennUV.y);
    vec2 px=clamp(.54*fwidth(bay),.00041,.23);
    // A room occupies a group of four panes behind the spandrel.
    float floorId=floor(bay.y);
    bool lowLevel=floorId>=110.&&floorId<112.;
    float group=glennHash(vec2(floor(bay.x*.25),floorId));
    float block=glennHash(vec2(floor(bay.x*.125),floorId+3.37));
    vec2 point=fract(bay*vec2(.25,1.))*vec2(6.06,3.87);
    vec3 N=normalize(transpose(mat3(viewMatrix))*normal);
    vec3 S=normalize(cross(vec3(.0,1.,.0),N));
    vec3 E=normalize(transpose(mat3(viewMatrix))*eye);
    vec2 slope=-vec2(dot(E,S),E.y)/max(.068,abs(dot(E,N)));
    vec2 limit=mix(vec2(.0),vec2(6.06,3.23),step(vec2(.0),slope));
    vec2 range=(limit-point)/(slope+mix(vec2(-.0001),vec2(.0001),step(vec2(.0),slope)));
    float depth=max(.0,min(6.8,min(range.x,range.y)));
    vec2 hit=point+depth*slope;
    float ceiling=step(range.y,depth)*step(.0,slope.y);
    float floorHit=step(range.y,depth)*(1.-ceiling);
    vec2 uv=vec2(hit.x,depth);
    vec2 footprint=clamp(.583*fwidth(uv),.001,.35);
    vec2 grid=mod(uv,vec2(1.212,1.147));
    float seams=max(glennBar(grid.x-.606,.012,footprint.x),glennBar(grid.y-.574,.01,footprint.y));
    float small=glennBar(mod(hit.x,3.03)-1.515,.142,footprint.x);
    float strip=glennBar(mod(depth,2.294)-1.147,.73,footprint.y);
    float lamp=ceiling*small*strip;
    float shade=(.56+.44*group)*(.43+.57*smoothstep(.42,3.76,depth));
    vec3 tint=mix(vec3(.965,.866,.693),vec3(.782,.895,1.),.35+.65*group);
    float panels=mix(.24,.82,step(.28,block));
    vec3 walls=mix(vec3(.092,.119,.133),vec3(.265,.259,.229),panels);
    float glassDoor=step(.19,abs(hit.x-3.03))*step(hit.y,2.22);
    walls*=mix(1.,.27,glassDoor*step(6.76,depth));
    vec3 room=mix(walls,vec3(.342,.338,.319)*(1.-.29*seams),ceiling);
    room=mix(room,vec3(.067,.073,.071),floorHit);
    // Suspended blinds vary by office, not by the current viewpoint.
    float down=(lowLevel?.173:1.)*step(.69,group)*smoothstep(.217+.64*block,.232+.64*block,fract(bay.y));
    float slat=glennBar(fract(bay.y*36.)-.5,.146,clamp(px.y*36.,.02,.41));
    room=mix(room,vec3(.277,.27,.258)*(1.-.137*slat),down)*shade;
    lamp*=1.-down;
    float hour=mod(localHours+22.,24.)+2.;
    float used=smoothstep(6.38,8.7,hour)*(1.-smoothstep(20.07,23.53,hour));
    float on=mix(.021+.182*step(.89,group),.072+1.089*step(.257,group),used);
    if(lowLevel)on=max(on,.056+1.304*used);
    vec3 lum=tint*on*(room*.742+lamp*1.362);
    vec3 inside=.41*room+.227*lum+luminous(lum);
    vec3 flatGlass=vec3(.827,.948,1.)*capture*(.183+.43*angle);
    float rail=glennBar(fract(bay.y)-.895,.098,px.y);
    vec3 spandrel=outgoingLight*.116+capture*vec3(.138,.179,.187);
    float vertical=glennBar(min(fract(bay.x),1.-fract(bay.x)),.008,px.x);
    float gasket=glennBar(fract(bay.y)-.79,.009,px.y);
    vec3 glazed=.051*outgoingLight+flatGlass+(lowLevel?1.201:.702)*inside*(1.-angle);
    outgoingLight=mix(glazed,spandrel,rail);
    outgoingLight=mix(outgoingLight,.117*outgoingLight+.083*capture,max(vertical,gasket));
    diffuseColor.a=1.;
  }
  #include <opaque_fragment>
`
const screen=`
  {
    vec2 px=clamp(fwidth(glennUV)*.54,.00067,.32);
    vec2 p=fract(glennUV);
    float clampRail=glennBar(min(p.x,1.-p.x),.012,px.x);
    float lip=glennBar(min(p.y,1.-p.y),.024,px.y);
    // Fine metallic interlayer with a silver enamel edge. Average
    // the perforations where the pixel covers several bands.
    float foil=.56+.44*cos(p.y*546.637)*(1.-smoothstep(.0004,.0058,px.y));
    float frame=max(clampRail,lip);
    bool metalBand=glennUV.y>=4.;
    bool clearFin=glennUV.y>=2.&&!metalBand;
    vec3 tint=vec3(.811,.942,.994);
    vec3 reflectance=capture*tint*(.498+.481*angle);
    vec3 scatter=.33*outgoingLight+reflectance+.076*foil*tint;
    if(metalBand)scatter+=.126*outgoingLight+vec3(.051,.054,.057)*foil;
    outgoingLight=mix(scatter,.43*outgoingLight+.146*capture,frame);
    float pigment=metalBand?.572:clearFin?.105:.288;
    diffuseColor.a=clamp(pigment+.136*foil+.282*angle+.451*frame,.141,.981);
  }
  #include <opaque_fragment>
`
export function glennMaterials(mat){
  const base=mat.balustrade,prepare=base.onBeforeCompile
  function glazing(id,code,clear){
    const pane=mat[id]=base.clone()
    pane.transparent=clear
    pane.opacity=1
    pane.depthWrite=!clear
    pane.userData.casts=!clear
    pane.customProgramCacheKey=()=>id
    pane.onBeforeCompile=(s,r)=>{
      prepare.call(base,s,r)
      Object.assign(s.uniforms,mat.weather)
      s.vertexShader='varying vec2 glennUV;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        glennUV=uv;
      `)
      s.fragmentShader=declarations+s.fragmentShader.replace('#include <opaque_fragment>',code)
    }
  }
  glazing('glennPane',office,false)
  glazing('glennScreen',screen,true)
}
