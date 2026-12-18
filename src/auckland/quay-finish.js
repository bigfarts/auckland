// Weathering follows the water level in NZVD2016, independently of
// mesh breaks and changes in deck elevation. U,V run along each finger.
const fields=`
varying vec3 tideMark;
varying vec2 planks;
float dockHash(vec2 v){
  vec3 a=fract(v.xyx*vec3(.1031,.1030,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float dockNoise(vec2 p){
  vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(dockHash(a),dockHash(a+vec2(1.,0.)),f.x),
    mix(dockHash(a+vec2(0.,1.)),dockHash(a+1.),f.x),f.y);
}
float joint(float x,float radius){
  float t=max(fwidth(x),.00011);
  return (1.-smoothstep(radius*.74,radius+t*.66,abs(fract(x+.5)-.5)))*min(1.,2.*radius/t);
}
`
const timber=`
  float board=planks.x/.142;
  float cut=dockHash(vec2(floor(board),.9));
  float scarf=(planks.y+cut*4.)/3.971;
  float gap=max(joint(board,.026),joint(scarf,.00091));
  float grain=dockNoise(planks*vec2(87.,1.614))+.53*dockNoise(planks*vec2(212.,6.15));
  float end=smoothstep(.327,.5,abs(fract(scarf)-.5));
  float sunBleach=dockNoise(planks*.871);
  diffuseColor.rgb*=mix(vec3(.888,.916,.937),vec3(1.13,1.17,1.22),sunBleach);
  diffuseColor.rgb*=.621+.201*grain+.418*cut-.132*end;
  diffuseColor.rgb*=1.-.854*gap;
  float row=abs(fract(planks.y/.697+.5)-.5);
  vec2 screw=vec2(abs(fract(board)-.5)-.313,row*4.908);
  float f=1.-smoothstep(.012,.031+length(fwidth(screw))*.45,length(screw));
  diffuseColor.rgb*=1.-.447*f*(1.-smoothstep(.02,.161,fwidth(board)));
`
// The expanded steel on Maungawhau lets light and grass show through.
// Keep the diamonds open at walking distance. Below pixel scale blend
// toward their mean occlusion instead of sampling a flashing lattice.
const grating=`
  vec2 diamond=planks/vec2(.028,.058);
  vec2 axes=vec2(diamond.x+diamond.y,diamond.x-diamond.y);
  vec2 width=max(fwidth(axes),vec2(.00001));
  float footprint=max(width.x,width.y);
  vec2 local=abs(fract(axes+.5)-.5);
  float folded=min(local.x,local.y);
  float edge=1.-smoothstep(.109,.146+.34*footprint,folded);
  float detail=1.-smoothstep(.241,.889,footprint);
  float facing=smoothstep(.046,.193,local.x)*(1.-smoothstep(.117,.172,local.y));
  float fine=dockNoise(planks*41.4);
  float scale=dockNoise(planks*3.73)*.74+fine*.26;
  float mill=dockNoise(planks*vec2(2.8,18.3));
  float strap=max(joint(planks.x/1.519,.0048),joint(planks.y/1.194,.0067));
  float seat=1.-smoothstep(.046,.115+max(0.,footprint-.38),length(fract(planks*vec2(1.317,1.675)+.5)-.5));
  float cover=max(strap,.68*seat)*detail;
  diffuseColor.rgb*=mix(vec3(.52,.443,.425),vec3(1.19,1.23,1.15),scale+.148*mill);
  diffuseColor.rgb*=mix(.687,.201+.8*edge+.397*facing,detail);
  diffuseColor.rgb*=1.-.49*cover;
  if(folded>.153+smoothstep(.046,.392,footprint)*.35&&cover<.31)discard;
`
// Grooved treads, paired stainless screws and the variable silver
// weathering on the exposed tonka. Fade the grooves before the joints.
const tonka=`
  float plank=planks.x/.1417;
  float slab=floor(plank),halfBoard=fract(plank)-.5;
  float grain=dockHash(vec2(slab,3.285));
  float fibre=dockNoise(planks*vec2(117.,3.07))+.45*dockNoise(planks*vec2(229.,7.26));
  float weatherPatch=dockNoise(planks*vec2(2.1,.8));
  float seam=joint(plank,.031);
  float groove=joint(halfBoard*10.,.071);
  float saw=joint((planks.y+floor(grain*3.)*.712)/4.272,.0016);
  float pin=abs(fract(planks.y/.713+.5)-.5);
  float radius=length(vec2(abs(halfBoard)-.267,pin*5.029));
  float screw=1.-smoothstep(.026,.034+.491*fwidth(radius),radius);
  float contrast=1.-smoothstep(.049,.176,fwidth(plank));
  float washed=smoothstep(.052,.931,weatherPatch*.571+.536*grain);
  diffuseColor.rgb*=mix(vec3(.927,.842,.773),vec3(1.11,1.146,1.18),washed);
  diffuseColor.rgb*=.64+.261*fibre+.344*grain;
  diffuseColor.rgb*=1.-.804*max(seam,saw);
  diffuseColor.rgb*=1.-contrast*(.461*groove+.363*screw);
  diffuseColor.rgb+=vec3(.101,.114,.122)*screw*contrast*smoothstep(.003,.013,radius);
`
const pontoon=`
  float deck=joint(planks.x/2.462,.00182);
  float tack=dockNoise(planks*.728)+.217*dockNoise(planks*2.54);
  float grit=dockHash(floor(planks*113.1));
  diffuseColor.rgb*=.768+.278*tack+.167*grit-.615*deck;
`
const shelf=`
  // Shell and fine aggregate at the exposed perimeter of Te Wānanga.
  // The larger pours remain legible as the individual chips recede.
  vec2 grit=planks*vec2(1.043,1.068);
  float veil=dockNoise(grit*.457)+.48*dockNoise(grit*1.397);
  vec2 chip=planks*57.;
  float angle=dockHash(floor(chip));
  vec2 local=fract(chip)-.5;
  float shell=1.-smoothstep(.212,.275,length(local*vec2(1.,1.68)));
  float fleck=shell*smoothstep(.772,.839,angle)*(1.-smoothstep(.216,.876,length(fwidth(chip))));
  float saw=max(joint((planks.x+planks.y*.29)/5.138,.00043),joint(planks.y/5.924,.00046));
  diffuseColor.rgb*=vec3(1.002,1.154,1.316)*(.931+.151*veil-.441*saw);
  diffuseColor.rgb*=mix(vec3(1.),angle>.94?vec3(.48,.407,.368):vec3(1.497,1.442,1.314),fleck);
`
const exposure=`
  vec2 face=vec2(tideMark.x+tideMark.z*.716,tideMark.y);
  float stain=dockNoise(face*vec2(3.7,.86))+.56*dockNoise(face*vec2(1.714,.422));
  float spray=dockNoise(face*26.714);
  float line=face.y+stain*.215+spray*.123;
  float crust=smoothstep(.657,.865,line)*(1.-smoothstep(.957,1.204,line));
  float salt=smoothstep(1.204,1.51,line);
  vec3 wet=vec3(.342,.379,.311)+.338*smoothstep(.46,.973,line);
  diffuseColor.rgb*=mix(wet,vec3(.906,.925,.935),salt);
  diffuseColor.rgb*=.679+.279*stain+.173*spray;
  diffuseColor.rgb+=crust*smoothstep(.461,.793,spray)*vec3(.069,.065,.047);
`
const rubble=`
  // Pointed volcanic stone on the battered face at Northcote.
  vec2 cellUV=planks*vec2(1.718,2.14);
  cellUV+=vec2(.195*dockNoise(cellUV*3.553),.215*dockNoise(cellUV.yx*2.19));
  float a=9.,b=9.,key=0.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    vec2 k=floor(cellUV)+vec2(float(i),float(j));
    vec2 d=k+.136+.728*vec2(dockHash(k),dockHash(k+3.641))-cellUV;
    float q=dot(d,d);
    if(q<a){b=a;a=q;key=dockHash(k+.77);}
    else if(q<b)b=q;
  }
  float gap=sqrt(b)-sqrt(a);
  float pixel=min(.19,length(fwidth(planks)));
  float faceCoverage=smoothstep(.068-pixel,.159+pixel,gap);
  vec3 mortar=vec3(.446,.404,.322)*(.614+.317*dockNoise(cellUV*6.17));
  vec3 rock=vec3(.036,.034,.032)*(.627+key*1.241);
  float shade=.62+.424*smoothstep(.107,.327,gap);
  diffuseColor.rgb=mix(mortar,rock*shade,faceCoverage);
  diffuseColor.rgb*=.597+.652*dockNoise(cellUV*13.11);
  diffuseColor.rgb*=mix(vec3(.424,.44,.234),vec3(1.),smoothstep(.86,1.582,tideMark.y+.3*dockNoise(cellUV)));
`
const foundation=exposure+`
  vec2 surface=tideMark.xz;
  float scales=dockNoise(surface*.872)+.533*dockNoise(surface*2.521);
  float relief=dockNoise(surface*4.337+face*2.1)+.376*dockNoise(face*11.272);
  float pores=dockNoise(surface*20.611+face*16.);
  float bare=smoothstep(.677,.863,scales+.297*relief);
  diffuseColor.rgb*=mix(vec3(.518,.588,.396),vec3(1.016,.979,.92),bare);
  diffuseColor.rgb*=.368+.474*relief+.525*pores;
  diffuseColor.rgb+=vec3(.095,.084,.061)*smoothstep(.661,.888,pores)*bare;
`

export function weather(mat,mode){
  const shader=mode==='shelf'?shelf:mode==='footing'?foundation:mode==='boards'?timber:mode==='grating'?grating:mode==='tonka'?tonka:mode==='landing'?pontoon:mode==='point'?rubble:exposure
  mat.customProgramCacheKey=()=> 'Tidal '+mode
  mat.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 tideMark; varying vec2 planks;\n'+s.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        tideMark=(modelMatrix*vec4(position,1.)).xyz;
        tideMark.y=position.y;
        planks=uv;
      `)
    s.fragmentShader=fields+s.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\n'+shader)
  }
  return mat
}
