// Konecranes Noell three- and four-high straddle carriers. The 10.3 m
// long base has 3.47 m between the sills, 3.7 m inner and 7.7 m outer
// wheelbases. The blue machines have no projecting operator cabin.
import * as T from '../../vendor/three/three.module.js'
import {District} from './batch.js'
import {carriers} from './freight-parking.js'
import {hash} from './world.js'

const iron=0x343537,black=0x222224,steel=0x636569,pale=0xabb2b0
const glass=0x294652,brake=0xa82d17,chrome=0xc6cdce
const pair=[-1,1]
const axles=[-3.85,-1.85,1.85,3.85]

// Parked stock shares the same moving LOD and shadow batches as moored
// craft, but sits on the roadway and is independent of the wave shader.
export function parkedFleet(){
  return carriers.map(({x,z,y,type,c,s,across,along,index})=>{
    const U=new T.Vector3(c,across,s).normalize()
    const Z=new T.Vector3(-s,along,c)
    const Y=Z.clone().cross(U).normalize()
    Z.crossVectors(U,Y)
    const m=new T.Matrix4().makeBasis(U,Y,Z).setPosition(x,y,z)
    return {x,z,m,type,key:hash(x,z,794),number:index+4}
  })
}

// The last four rows in the shipping stencil atlas have no owner name.
// Use their blank left panel for the little unit numbers on the sills.
export function carrierFinish(stencils){
  const mat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:23,specular:0x313334})
  mat.customProgramCacheKey=()=> 'Fergusson straddle carriers'
  mat.onBeforeCompile=s=>{
    s.uniforms.equipment={value:stencils}
    const varying='varying vec2 tractorLabel; varying vec3 machineFrame;\n'
    s.vertexShader='attribute float fleetNumber;\n'+varying+
      s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        machineFrame=position;
        tractorLabel=vec2(-1.);
        if(uv.x< -1.){
          float number=uv.x< -5.?70.:fleetNumber;
          float t=uv.x+(uv.x< -5.?8.:4.);
          tractorLabel=vec2((mod(number,10.)+t)*.0625,
            (7.+uv.y-floor(number*.1))*.03125);
        }
      `)
    s.fragmentShader='uniform sampler2D equipment;\n'+varying+s.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        if(tractorLabel.x>=0.){
          float ink=texture2D(equipment,tractorLabel).r;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.762,.751,.692),ink);
        }
        float close=1.-smoothstep(29.,91.,length(vViewPosition));
        vec3 st=machineFrame;
        vec2 p=vec2(st.x+st.z,st.y);
        if(close>.002&&tractorLabel.x<0.){
          // Road dust, handling marks at the rub rail, and narrow, dark
          // streaks underneath the top guide and hydraulic fittings.
          float grain=fract(52.982*fract(dot(floor(st*163.),vec3(.06711,.005837,.0312))));
          float chipDust=.5+.5*sin(dot(st,vec3(2.976,4.772,5.412))+1.96*sin(p.x*13.23));
          float leak=pow(.5+.5*sin(p.x*14.21+1.72*sin(p.x*18.49)),8.);
          float frame=step(9.,st.y);
          float rub=1.-smoothstep(.018,.134,abs(st.y-1.809));
          float drip=exp(-abs(st.y-2.586)*3.733)+.457*exp(-abs(st.y-10.9)*1.112);
          float scratch=step(.926,grain)*(.3+.7*chipDust);
          float dust=1.-smoothstep(.12,3.438,st.y+.477*chipDust);
          float worn=.71*leak*drip+.287*rub+.178*chipDust;
          diffuseColor.rgb*=1.-close*(worn+.212*dust+(.5-grain)*.117);
          diffuseColor.rgb+=vec3(.017,.013,.009)*dust*close;
          float spot=(rub+.072*(1.-frame))*scratch;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.064,.029,.014),spot*close);
        }
      `)
      .replace('#include <opaque_fragment>',`
        // The operator cab is sheltered by a deep sunshade. Reflect sky
        // at glancing angles while retaining the dark laminated glazing.
        if(machineFrame.y>9.&&machineFrame.z>3.&&diffuseColor.b>.044&&
          diffuseColor.r<diffuseColor.b*.51){
          vec3 eye=normalize(vViewPosition);
          float up=(transpose(mat3(viewMatrix))*reflect(-eye,normal)).y;
          float rim=1.-clamp(abs(dot(eye,normal)),0.,1.);
          outgoingLight+=vec3(.076,.132,.187)*smoothstep(-.187,.347,up)*(.278+rim*rim);
        }
        #include <opaque_fragment>
      `)
  }
  return mat
}

function label(b,x,y,z,s,w,h,name=false){
  const u=name?-8:-4,d=w*.5*s
  b.face('paint',0x202326,[x,y-h*.5,z+d],[x,y-h*.5,z-d],
    [x,y+h*.5,z-d],[x,y+h*.5,z+d],[u,0,u+1,0,u+1,1,u,1])
}
function tyres(b,s,z,colour){
  const h=.826
  const axle=(left,right,r,tint,n=8,d=r,cap=true)=>
    b.pipe([left*s,h,z],[right*s,h,z],r,tint,'paint',d,n,cap)
  const close=!b.level
  if(close){
    // Rounded shoulders either side of the broad tread.
    axle(1.774,1.867,.745,0x272827,12,.826,false)
    axle(1.867,2.237,.826,black,12,.826,false)
    axle(2.237,2.322,.826,0x2a2926,12,.752)
  }else axle(1.774,2.322,.826,black,8)
  axle(2.323,2.374,.441,colour,close?12:6,.401)
  if(!close)return
  axle(1.764,1.775,.746,0x252423,10)
  axle(1.643,1.794,.369,iron,8)
  axle(2.375,2.395,.314,steel,10)
  axle(2.396,2.438,.217,colour,9,.185)
  for(let j=0;j<6;j++){
    const a=j*Math.PI/3
    const Y=h+.267*Math.cos(a),Z=z+.267*Math.sin(a)
    b.face('paint',pale,[2.399*s,Y-.034,Z-.033],[2.399*s,Y-.034,Z+.033],
      [2.399*s,Y+.034,Z+.033],[2.399*s,Y+.034,Z-.033])
  }
  b.box(s*2.03,1.721,z,.424,.316,.572,iron)
}
function bumper(b,s,d,colour,blue){
  const z=4.98*d,x=2.053*s
  b.box(x,1.603,z,.702,2.084,.334,colour,'paint',.657)
  if(b.level)return
  const y=.583
  // High-vis chevrons on all four faces. One slanted band spans the
  // full width of a guard without wrapping into the adjacent tyre.
  for(let i=0;i<5;i++){
    const h=y+.391*i,Z=z+.169*d
    b.face('paint',blue?0xf0bd3a:brake,[x-.349*s,h,Z],[x+.349*s,h+.29,Z],
      [x+.349*s,h+.472,Z],[x-.349*s,h+.179,Z])
  }
  b.box(x,2.674,z,.46,.093,.139,iron)
  b.box(x,2.691,z+.079*d,.364,.094,.058,d<0?0xb32316:0xe5ddc4)
  b.box(x,1.58,z-.319*d,.637,1.247,.187,steel)
}
function frame(b,c,blue){
  for(const s of pair){
    const x=s*2.046
    b.box(x,2.192,0,.622,.79,9.892,c,'paint',.625)
    if(b.level===2){
      for(const d of pair)b.box(x,.94,d*2.89,.529,1.881,3.621,iron)
      continue
    }
    for(const d of pair)bumper(b,s,d,c,blue)
    for(const z of axles)tyres(b,s,z,c)
    b.box(x,1.77,0,.572,.101,9.74,iron)
    b.box(x,2.184,0,.648,.028,9.708,c)
    b.box(x,1.246,.217,.683,.958,1.114,c,'paint',.687)
    b.box(x,1.22,.291,.727,.832,.395,iron)
    if(b.level)continue
    b.box(x,2.611,0,.686,.067,9.681,steel)
    b.box(x,1.782,0,.697,.054,9.749,pale)
    for(const z of [-3.204,3.204])label(b,s*2.362,2.165,z,s,.988,.649)
    label(b,s*2.362,2.165,1.347,s,1.396,.419,true)
    for(const z of [-4.236,-1.41,.117,4.236])
      b.box(2.363*s,2.409,z,.025,.068,.448,chrome)
  }
}
function scaffold(b,h,c,blue){
  const foot=2.611,top=h-1.367
  for(const s of pair){
    const x=2.015*s
    for(const d of pair){
      const z=d*2.956
      b.box(x,(top+foot)*.5,z,.493,top-foot+.18,.486,c,'paint',.729)
      if(b.level===2)continue
      b.box(x,foot+.156,z,.592,.534,.641,c)
      b.box(x,top-.146,z,.563,.462,.63,steel)
      if(b.level)continue
      label(b,2.264*s,foot+2.119,z,s,.466,.466)
      b.box(x+.252*s,foot+2.497,z,.025,.12,.288,chrome)
      b.box(x-.221*s,(top+foot)*.5,z-.232*d,.069,top-foot,.085,pale)
    }
    b.box(x,top+.224,0,.614,.712,6.738,c,'paint',.516)
    if(b.level===2)continue
    for(const d of pair){
      b.line(x,foot+.19,-d*2.84,x,top,d*2.84,.056,.056,iron)
    }
    b.box(x,(top+foot)*.5,0,.187,.47,.483,c)
    b.box(1.913*s,top+.69,0,.976,.164,6.978,steel)
    if(b.level)continue
    // Lashing ties from the two central bosses and a caged service
    // ladder up the driver's side of each yellow machine.
    b.box(x+.141*s,(top+foot)*.5,0,.151,.186,.188,black)
    if(s<0||blue)continue
    for(const z of [2.086,2.54])b.box(2.147,(top+foot)*.5,z,.063,top-foot,.064,pale)
    for(let y=foot+.271;y<top;y+=.368)b.pipe([2.147,y,2.086],[2.147,y,2.54],.035,steel,'paint',.035,4,false)
    for(const z of [2.096,2.534])b.box(2.361,(top+foot)*.5,z,.041,top-foot,.042,iron)
    for(let y=foot+1.294;y<top;y+=1.918)for(const z of [2.096,2.534])
      b.box(2.235,y,z,.251,.05,.051,iron)
  }
  b.box(0,top+.119,0,4.362,.46,6.053,c,'paint',.573)
  if(!b.level){
    // Transverse stiffeners and exposed winch drums, seen from below.
    for(const z of [-2.731,-1.631,0,1.631,2.731])b.box(0,top-.234,z,3.868,.272,.107,c,'paint',.586)
    for(const s of pair){
      b.box(s*1.672,top-.216,0,.241,.289,5.938,iron)
      for(const z of [-.843,.843]){
        b.pipe([s*.48,top-.194,z],[s*1.519,top-.194,z],.321,steel,'paint',.321,7,false)
        b.box(s*.399,top-.31,z,.205,.466,.699,c,'paint',.46)
      }
    }
  }
  b.box(0,top+.734,0,2.92,.843,5.047,blue?0x4e7591:c,'paint',.672)
  if(b.level===2)return
  b.box(0,top+1.139,-.113,2.518,.105,4.129,blue?0x7994a9:0xc7b787)
  b.box(-.373,top+.811,-2.542,1.659,.494,.061,iron)
  for(const s of pair){
    b.box(s*2.064,top+.948,-1.13,.531,.616,2.946,pale)
    if(b.level)continue
    for(let i=0;i<6;i++)b.box(s*2.332,top+.768+i*.073,-1.14,.023,.033,2.341,steel)
    b.box(s*2.256,top+1.291,0,.051,.044,6.232,iron)
    for(const z of [-3.071,.664,1.72,3.05])b.box(s*2.256,top+.946,z,.046,.674,.05,iron)
    b.box(s*1.667,top+.993,3.031,1.127,.24,.333,c)
  }
}
function cockpit(b,h,c,blue){
  const floor=h-2.392
  if(blue){
    if(b.level===2)return
    for(const s of pair){
      b.box(1.638*s,h-.977,3.49,.746,.78,.719,c)
      b.box(1.638*s,h-1.311,3.867,.461,.149,.054,glass)
      if(!b.level)b.box(1.638*s,h-.406,3.469,.225,.447,.225,pale)
    }
    return
  }
  const z=4.086
  b.box(0,floor,z,2.949,.178,2.097,c)
  b.box(0,floor+1.174,z,2.209,2.152,1.89,glass,'paint',.429)
  b.box(0,floor+2.24,z,2.397,.124,2.119,c)
  if(b.level===2)return
  b.box(0,floor+.267,z,2.31,.436,1.935,brake)
  for(const s of pair){
    const x=s*1.113
    for(const side of [-1,0,1])b.box(x,floor+1.281,z+side*.926,.089,1.943,.085,c)
    b.line(x,floor-.213,4.712,x,floor-.974,2.96,.113,.128,c)
    if(b.level)continue
    b.box(s*1.305,floor+.993,z,.043,.045,2.042,iron)
    b.box(s*1.305,floor+.529,z+.989,.044,.898,.043,c)
    b.box(s*1.305,floor+.529,z-.986,.044,.898,.043,c)
    b.box(s*1.305,floor+.598,z,.043,.038,2.011,iron)
    b.box(s*.86,floor+2.313,z+.624,.24,.111,.261,pale)
    b.box(s*.86,floor+2.401,z+.624,.17,.083,.177,0xc67119)
    b.box(x,floor+1.213,z+1.116,.085,.068,.441,steel)
    b.box(x,floor+1.214,z+1.359,.297,.317,.068,iron)
    b.box(x,floor+1.212,z+1.403,.252,.276,.029,pale)
  }
  b.box(0,floor+1.322,z+.967,.079,1.799,.066,c)
  b.box(0,floor+2.113,z+1.049,2.427,.124,.234,0xeeb439)
  b.box(0,floor+.528,z+.969,2.206,.084,.113,iron)
  if(!b.level)for(const x of [-.719,.719])b.line(x,floor+.633,z+.998,x+.354,floor+1.909,z+.998,.031,.029,black)
}
function spreader(b,c,h){
  const y=3.742
  b.box(0,y,0,1.428,.534,5.933,c,'paint',.633)
  if(b.level===2)return
  for(const d of pair){
    const z=d*2.78
    b.box(0,y-.15,z,2.361,.403,.593,c,'paint',.589)
    b.box(0,y+.435,z*.759,1.837,.312,.389,steel)
    for(const s of pair){
      b.box(s*1.061,y-.434,z,.186,.211,.228,iron)
      b.line(s*1.153,y+.206,.837*z,s*1.52,h-1.418,d*1.219,.048,.048,iron)
      if(b.level)continue
      b.line(s*.87,y+.343,.732*z,s*1.509,h-1.498,d*2.61,.034,.034,black)
      b.box(s*.941,y+.179,z*.837,.411,.364,.438,c)
      b.box(s*.941,y+.441,z*.837,.237,.303,.322,iron)
      b.pipe([s*.943,y+.419,z*.827],[s*1.137,y+.419,z*.827],.159,c,'paint',.155,7,false)
    }
    if(!b.level){
      b.box(0,y+.347,d*.841,1.289,.191,1.426,iron)
      b.box(.327,y+.59,d*.841,.579,.311,1.026,c)
    }
  }
}
export function carrierBody(type,level){
  const b=new District(null,0,0,11,level,1)
  const blue=type===1,h=type===0?12.794:blue?15.392:15.751
  const c=blue?0x296794:0xd49b24
  frame(b,c,blue)
  scaffold(b,h,c,blue)
  cockpit(b,h,c,blue)
  spreader(b,c,h)
  return b.finish().parts[0]
}
