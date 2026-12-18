// One moving gust field for trunks, shoot tips, fronds and the sward.
// Root and branch coordinates are in world metres, so changing between
// instanced branch and individual leaf geometry does not restart a sway.
import * as T from '../../vendor/three/three.module.js'

const zero={value:0}
const still={value:new T.Vector2()}
const control=`
uniform float groveWeather;
uniform float groveClock;
uniform vec2 groveWind;
uniform vec2 groveFetch;
float gustPressure(vec2 p){
  // A trailing eddy is narrower and crosses the long gust obliquely.
  vec2 front=p-groveFetch;
  float longWave=sin(dot(front,vec2(.113,.058))+.192*groveClock);
  float sideWave=sin(dot(front,vec2(-.245,.301))-.206*groveClock);
  float burst=.528+.298*longWave+.174*sideWave;
  return .346+.804*burst*burst;
}
`
const shaft=`
vec3 bentShoot(vec3 root,float lengthM,vec3 point,float freeEnd){
  vec2 wind=groveWind;
  float speed2=dot(wind,wind);
  float activeRange=1.-smoothstep(107.,248.,distance(plantEye,root));
  float height=max(0.,point.y-root.y);
  if(activeRange<.0001||height<.002||speed2<.0001)return vec3(.0);
  vec2 axis=wind*inversesqrt(speed2);
  vec2 side=vec2(-axis.y,axis.x);
  float pressure=gustPressure(root.xz);
  float compliance=speed2/(231.+speed2);
  float herb=1.-smoothstep(.74,3.27,lengthM);
  float level=min(1.08,height/max(.061,lengthM));
  // Deflection of a cantilever under a tip load. Both offset and
  // derivative vanish at the collar, even when the trunk leans.
  float top=.5*height*level*(3.-level)*(.093+.123*herb)*compliance;
  vec2 branch=point.xz-root.xz;
  float reach=length(branch);
  float sway=sin(dot(root.xz,vec2(.517,-.872))+(1.433+herb*2.12)*groveClock-1.734*level);
  float across=.221*sway+.142*sin(.592*groveClock+root.z*.816);
  float flex=min(1.,height)*min(5.,reach)*.026*compliance;
  float flutter=0.;
  if(freeEnd>.0&&height>.011){
    float fine=1.-smoothstep(21.,79.,distance(plantEye,point));
    float phase=dot(point,vec3(1.976,1.27,.852));
    float ripple=sin(3.881*groveClock+phase+.512*pressure);
    float tip=sin(8.626*groveClock+dot(point,vec3(4.14,-5.56,9.65)));
    float light=speed2/(28.+speed2);
    flutter=freeEnd*min(height,.757)*(.031+.052*herb)*light*(ripple+.714*tip*fine);
  }
  float drift=pressure*(top+flex)+top*.143*sway+flutter;
  vec2 shift=(drift*axis+(across*top+.43*flutter)*side)*activeRange;
  float drop=dot(shift,shift)/max(.036,1.852*height);
  return vec3(shift.x,.47*flutter*activeRange-drop,shift.y);
}
`
const blade=`
vec3 grassWind(vec3 root,float height,float tip){
  if(groveWeather<.5)return vec3(.0);
  float speed2=dot(groveWind,groveWind);
  if(speed2<.0001)return vec3(.0);
  vec2 dir=groveWind*inversesqrt(speed2);
  float rush=gustPressure(root.xz);
  float tumble=sin(5.13*groveClock+dot(root.xz,vec2(3.685,1.773)));
  float lean=min(.741,(.718*rush+.136*tumble)*speed2/(51.+speed2))*tip;
  return max(.0,height)*vec3(dir.x*lean,-.451*lean*lean,dir.y*lean);
}
`
const project=T.ShaderChunk.project_vertex
const finish='mvPosition = modelViewMatrix * mvPosition;'
const world=T.ShaderChunk.worldpos_vertex.replace('worldPosition = modelMatrix * worldPosition;',
  'worldPosition = modelMatrix * worldPosition; worldPosition.xyz += windShift;')

function deform(s,mat,helpers,delta){
  const weather=mat.weather
  s.uniforms.groveWeather=weather?.weatherMode||zero
  s.uniforms.groveClock=weather?.weatherTime||zero
  s.uniforms.groveWind=weather?.windVector||still
  s.uniforms.groveFetch=weather?.windOffset||still
  s.vertexShader=control+s.vertexShader
    .replace('void main() {',helpers+'\nvoid main() {')
    .replace('#include <project_vertex>',project.replace(finish,delta+`
      ${finish}
      mvPosition.xyz+=mat3(viewMatrix)*windShift;
    `))
    .replace('#include <worldpos_vertex>',world)
}

export function lawnWind(s,mat){
  deform(s,mat,blade,`
    vec3 windShift=grassWind(stem,transformed.y*instanceMatrix[1].y,uv.y);
  `)
}

// The pollarding height varies much less than the tip height of an
// established street tree. Compress the lower crown on tall specimens
// without pulling down the highest survey returns. The same rest shape
// applies to every shadow, twig, leaf and distance tier. Slots 13–15
// of both halves of the leaf density texture are the avenue crowns.
const oldTree=`
    if(mod(standLayer,16.)>12.5){
      vec3 delta=branchSite-treeFrame[3].xyz;
      float girth=treeFrame[1].y;
      float branchY=max(.0,delta.y/girth);
      float lower=1.-smoothstep(4.42,9.13,branchY);
      float age=max(0.,girth-1.244);
      windShift.y-=min(4.48,branchY)*lower*age*.74;
      // Vary the lean of individual boughs along the avenue, keeping
      // the lower arms on their own side of the vehicle clearances.
      vec2 tangent=normalize(treeFrame[0].xz);
      float phase=dot(treeFrame[3].xz,vec2(2.341,1.697));
      float along=dot(delta.xz,tangent);
      float bend=sin(.611*along+phase+.831*branchY);
      float shift=.404*bend*smoothstep(.476,3.163,branchY)*lower;
      windShift.xz+=shift*tangent;
      vec2 side=vec2(-tangent.y,tangent.x);
      float across=dot(delta.xz,side);
      // Pollards at a crossroads need the same lifting on side roads
      // as those facing the road. Raise long, low laterals smoothly,
      // leaving the root, original forks and survey apex unchanged.
      float span=length(delta.xz);
      float lift=.439*smoothstep(1.46,3.57,span)+.881*smoothstep(4.56,8.21,span)
                 +.61*smoothstep(2.41,4.73,span)*(1.-smoothstep(1.22,1.42,girth));
      float armY=delta.y+windShift.y;
      windShift.y+=lift*(1.-smoothstep(3.584,7.972,armY))*smoothstep(1.06,2.02,armY);
      float freeEnd=smoothstep(4.437,6.44,delta.y+windShift.y)*lower;
      float wave=sin(.463*along+phase*1.267-.389*across);
      windShift.xz+=.388*wave*freeEnd*side;
      windShift.y+=freeEnd*(.316*sin(.367*across+phase*.763)+.166*wave);
    }
`

export function treeWind(s,mat,shoot,weight,lighting=false,transport='',spreading=false){
  if(lighting)s.vertexShader='varying vec4 leafLayer;\n'+s.vertexShader
  // The actor above a close leaflet is the full tree, while the actor
  // above a coarse branch is its block. Recover the same root for both.
  const support=shoot?'modelMatrix':'modelMatrix*instanceMatrix'
  const resting=weight?`
    else{
      float gust=sin(windTime*1.4+dot(branchSite,vec3(.45,.14,.21)));
      float ripple=sin(windTime*3.3+dot(branchSite,vec3(2.61,1.7,.97)));
      float intensity=.61+.39*sin(windTime*.91+branchSite.z*.28);
      float drift=anchored*(gust*.031+ripple*.008)*intensity*smoothstep(0.,1.35,windTime);
      windShift=vec3(1.,.35,.46)*drift;
    }
  `:''
  deform(s,mat,shaft,`
    vec3 windShift=vec3(.0);
    vec3 branchSite=(modelMatrix*mvPosition).xyz;
    float anchored=${weight||'0.'};
    mat4 treeFrame=${support};
    ${lighting?'leafLayer=vec4(branchSite-treeFrame[3].xyz,treeFrame[1].y*10.);':''}
    ${transport}
    if(groveWeather>.5){
      windShift=bentShoot(treeFrame[3].xyz,treeFrame[1].y*10.,branchSite,anchored);
    }
    ${resting}
    ${spreading?oldTree:' '}
  `)
}
