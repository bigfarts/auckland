import * as T from '../../vendor/three/three.module.js'

// The principal range is timber carved to imitate dressed masonry.
// The narrow horizontal laps of the side wings are a different cut.
// Keep both pitches in metres so the boards turn the corners at the
// same height. Small paint and wood-grain variation stays on the wall.
const boards=`
  varying vec2 housePlank;
  float paintKey(vec2 cell){
    vec3 p=fract(cell.xyx*vec3(.1783,.1027,.1739));
    p+=dot(p,p.yzx+11.123);
    return fract((p.x+p.y)*p.z);
  }
  float paintStain(vec2 p){
    vec2 a=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(paintKey(a),paintKey(a+vec2(1,0)),f.x),
               mix(paintKey(a+vec2(0,1)),paintKey(a+1.),f.x),f.y);
  }
`
const finish=`
  #include <color_fragment>
  vec2 wall=vec2(mod(housePlank.x,128.)-64.,housePlank.y);
  float type=floor(housePlank.x/128.);
  float lap=step(.5,type);
  float dressed=1.-step(1.5,type);
  float pitch=mix(.3981,.1724,lap);
  float side=wall.y/pitch+.027;
  float board=floor(side);
  float crossGrain=fract(side)*pitch;
  float seam=min(crossGrain,pitch-crossGrain);
  vec2 pixel=max(vec2(.0001),fwidth(wall));
  float aa=pixel.y*.63;
  float seed=paintKey(vec2(board,23.5));
  float bevel=1.-smoothstep(.002-aa,.012+aa,seam);
  float lip=1.-smoothstep(.003-aa,.011+aa,abs(crossGrain-.015));
  float low=1.-smoothstep(.038,.17,pixel.y);
  float broad=paintStain(wall*vec2(.31,.67));
  float swirls=paintStain(wall*vec2(.854,18.4));
  float pores=paintStain(wall*vec2(7.71,117.2));
  float grain=(.028*swirls+.023*pores-.026)*(1.-smoothstep(.006,.067,pixel.y));
  float cut=1.+low*dressed*(.027*(seed-.5)-bevel*.343+lip*.082);
  float grime=paintStain(wall*vec2(22.,1.811))*(1.-smoothstep(-.112,.512,wall.y));
  diffuseColor.rgb*=cut*(.967+.055*broad+grain-.077*grime);
`

export function houseMaterials(mat){
  const m=mat.governmentBoards=new T.MeshLambertMaterial({vertexColors:true})
  m.customProgramCacheKey=()=> 'Government House cut timber'
  m.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 housePlank;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nhousePlank=uv;')
    s.fragmentShader=boards+s.fragmentShader.replace('#include <color_fragment>',finish)
  }
}
