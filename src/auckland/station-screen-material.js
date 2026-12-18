// Bridge screens above the electrified corridor. The Homai mesh has
// closely spaced horizontal wires and a coarser upright pitch. Share its
// alpha texture with the shadow pass so the top half admits daylight.
import * as T from '../../vendor/three/three.module.js'

export function wovenPanel(){
  const w=96,h=16,data=new Uint8Array(w*h*4)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4
    const flat=y<4,wire=x<4
    const light=flat?y===1?255:y===3?87:187:x===1?205:124
    data[i]=data[i+1]=data[i+2]=light
    data[i+3]=flat||wire?255:0
  }
  const grid=new T.DataTexture(data,w,h)
  grid.wrapS=grid.wrapT=T.RepeatWrapping
  grid.minFilter=T.LinearMipmapLinearFilter
  grid.magFilter=T.LinearFilter
  grid.generateMipmaps=true
  grid.anisotropy=8
  grid.needsUpdate=true
  const m=new T.MeshPhongMaterial({map:grid,vertexColors:true,specular:0x66717a,shininess:48,
    side:T.DoubleSide,transparent:true,alphaTest:.135,depthWrite:false})
  m.forceSinglePass=true
  return m
}

const frame='varying vec2 panelDistance;\n'
const pattern=`
  // Original approximation of the blue interrupted vertical bands
  // and fine outlined triangular frit visible on the station approach.
  vec2 pane=panelDistance;
  float outline=step(0.,-pane.y);
  pane.y=abs(pane.y);
  float col=floor(pane.x/.152);
  float phase=fract(sin((col+1.82)*4.081)*748.07);
  vec2 tile=pane/vec2(.152,.223);
  float aa=clamp(length(fwidth(tile))*.364,.007,.397);
  float v=fract(tile.y+phase)-.5;
  float x=fract(tile.x);
  x=mix(x,1.-x,mod(col,2.));
  float side=abs(v)*2.-x;
  float triangle=max(side,x-.954);
  float enamel=1.-smoothstep(-aa,aa,triangle);
  float accent=(1.-smoothstep(.018-aa,.046+aa,abs(triangle)));
  float column=(1.-smoothstep(.438-aa,.495+aa,abs(x-.5)));
  float mass=mix(enamel,column,step(.462,phase));
  float high=.594+phase*1.477;
  float top=1.-smoothstep(high-.006,high+.006,pane.y+.134*x);
  float strong=mass*top*step(.167,phase);
  float printFilm=mix(max(strong,accent*.597),accent*.896,outline);
  printFilm*=1.-smoothstep(.134,.625,aa);
  vec3 blue=mix(vec3(.014,.062,.172),vec3(.016,.203,.47),phase);
  diffuseColor.rgb=mix(diffuseColor.rgb,blue,printFilm);
  float glint=pow(1.-clamp(abs(dot(normalize(vNormal),normalize(vViewPosition))),0.,1.),3.);
  diffuseColor.a=mix(.13+.417*glint,.913,printFilm);
`
export function blueGlass(){
  const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,
    transparent:true,depthWrite:false,roughness:.137,metalness:.184,envMapIntensity:.976})
  m.forceSinglePass=true
  m.customProgramCacheKey=()=> 'Mount Albert bridge glass'
  m.onBeforeCompile=s=>{
    s.vertexShader=frame+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\npanelDistance=uv;')
    s.fragmentShader=frame+s.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\n'+pattern)
  }
  return m
}
