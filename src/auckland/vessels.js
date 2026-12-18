// Local X runs from the transom to the bow. Nominal hull size 12 x
// 3.6 metres. Station widths, freeboard, keel and cabin shapes change
// independently before fitting the hull to its measured slip.
import * as T from '../../vendor/three/three.module.js'
import {Build,shade} from '../mesh.js'
import {hash} from './world.js'
import {regionalSun} from './daylight.js'
import {windTime} from '../materials.js'

const gel=0xe1dfd3,waterline=0x25363b,gunwale=0xb8bbaf
const teak=0x9c805f,stainless=0x9da9ae,glass=0x1d3039,rig=0x606c6d

function surface(b,col,p,q,r,s,ao){
  b.face('paint',col,p,q,r,s,null,ao)
}
function shell(b,stations,colour,sailing,level){
  const near=level===0,far=level===2
  const section=(a,j,o)=>{
    const [x,w,y]=a
    const bow=Math.max(.0,(x-3)/3),stern=Math.max(0,(-x-4)*.5)
    const p=(t,h,dx=0)=>[x+dx,y+h,o*w*t]
    const curve=bow*bow
    if(j===0)return [x-.84*curve+.14*stern,-.38,(far?.817:.534)*o*w]
    if(j===1)return [x-.539*curve+.061*stern,.068,.817*o*w]
    if(j===2)return [x-.47*curve+.034*stern,.169,.86*o*w]
    if(j===3)return [x-.164*curve,y*.643,.963*o*w]
    if(j===4)return p(1,-.082)
    if(j===5)return p(1.025,.0)
    if(j===6)return p(.893,.028,-bow*.17+stern*.14)
    return p(0,.059,-bow*.17+stern*.14)
  }
  const heights=far?[0,5]:near?[0,1,2,3,4,5,6,7]:[0,2,5,7]
  for(let i=0;i<stations.length-1;i++){
    const next=stations[i+1],prev=stations[i]
    // Keep the visible waterline and rounded shoulder when collapsing
    // the strakes. A single flat facet running down to the keel turns
    // the entire topside away from the sky. One strip spans the deck.
    if(far){
      const p=(s,o)=>section(s,5,o)
      surface(b,sailing?gel:0xdeddd3,p(prev,1),p(next,1),p(next,-1),p(prev,-1))
    }
    for(const sign of [1,-1]){
      const a=k=>section(prev,k,sign),c=k=>section(next,k,sign)
      for(let j=1;j<heights.length;j++){
        const y=heights[j-1],h=heights[j],top=h===7
        const col=top?(sailing?gel:0xd5d1c8):h<=1?waterline:h<=2?0x172d41:h===6?gunwale:h===5&&near?0x95968c:colour
        const v=top?[.917,.92,.816,.763]:h<=5?[y<3?.35:.84,y<3?.35:.84,.988,.96]:null
        if(!near&&h===5){
          // Match the reduced panels along the sheer at both ranges.
          const p=a(h),q=c(h)
          const side=new T.Vector3((p[2]-q[2])/(q[0]-p[0]),0,1).normalize()
          const low=side.clone().setY((far?-.364:-.196)*sign).normalize()
          const high=side.setY((far?.121:.188)*sign).normalize()
          b.face('paint',col,a(y),c(y),q,p,null,far?[.473,.473,1.012,1.012]:v,[low,low,high,high])
        }else surface(b,col,a(y),c(y),c(h),a(h),v)
      }
    }
  }
  for(const end of [stations[0],stations.at(-1)]){
    const p=(i,o)=>section(end,i,o)
    surface(b,colour,p(0,-1),p(0,1),p(5,1),p(5,-1),[.246,.246,.83,.83])
  }
}
function cabin(b,x0,x1,w,y,h,col,slope,level){
  const corners=(lift,end)=>{
    const a=x0+(end?.19:0),c=x1-(end?slope:0),z=w*(end?.823:1),d=y+lift
    if(level===2)return [[a,d,-z],[c,d,-z],[c,d,z],[a,d,z]]
    return [[a,d,-z*.878],[a+.22,d,-z],[c-.356,d,-z*.961],[c,d,-z*.604],
      [c,d,z*.604],[c-.356,d,z*.961],[a+.22,d,z],[a,d,z*.878]]
  }
  // Fold the bright window frames and narrow top rail into the two
  // visible bands on the reduced cabin. The roof retains its height.
  const far=level===2
  const v=corners(0,false),p=corners((far?.397:.312)*h,false),q=corners(h,true)
  for(let j=0;j<q.length;j++){
    const k=(j+1)%q.length
    surface(b,col,v[j],p[j],p[k],v[k],[.573,.86,.891,.607])
    const line=p
    surface(b,far?0x2c3f47:glass,line[j],q[j],q[k],line[k],[.711,1.437,1.47,.734])
    if(level===1)b.pipe(q[j],q[k],.059,gel,'paint',.059,4,false)
    if(level===0){
      b.pipe(line[j],q[j],.035,stainless,'paint',.03,5)
      b.pipe(q[j],q[k],.047,gel,'paint',.047,5)
      if(j===1||j===5)for(let m=1;m<3;m++){
        const t=m/3,part=a=>a[j].map((v,i)=>v+(a[k][i]-v)*t)
        b.pipe(part(line),part(q),.024,0xb8bfba,'paint',.024,5)
      }
    }
  }
  if(level===2)surface(b,col,...q)
  else for(let i=1;i<q.length-1;i++)surface(b,col,q[0],q[i],q[i+1])
}
// Long launches have horizontal, cantilevered decks. Draw the window
// bands well back under their eaves and step the sundecks aft, leaving
// the foredeck open. These dimensions are in the nominal hull space.
function superstructure(b,level){
  const near=level===0,far=level===2
  function balcony(x0,x1,w,y){
    if(far)return
    for(const o of [-1,1]){
      const n=Math.ceil((x1-x0)/.453)
      const a=o*w
      for(let j=0;j<=n;j++){
        const x=x0+j*(x1-x0)/n
        b.pipe([x,y,a],[x,y+.211,a],.009,stainless,'paint',.009,4,false)
      }
      for(const v of [.107,.212])b.pipe([x0,y+v,a],[x1,y+v,a],.012,stainless,'paint',.012,4,false)
    }
    b.pipe([x0,y+.211,w],[x0,y+.211,-w],.013,stainless,'paint',.013,5)
  }
  function storey(a,c,w,y,h,rake,overhang){
    const ring=(f,flange=0)=>{
      const x=a+.227*f-flange*overhang,u=c-rake*f+flange*.47,z=w*(1-.033*f)+flange*.25,t=y+h*f
      return [[x,t,-z*.66],[x+.267,t,-z],[u-.779,t,-z],[u-.28,t,-z*.873],[u,t,-z*.43],
        [u,t,z*.43],[u-.28,t,z*.873],[u-.779,t,z],[x+.267,t,z],[x,t,z*.66]]
    }
    const shape=[ring(0),ring(.23),ring(.834),ring(.836,1),ring(1,1)]
    for(let i=0;i<4;i++){
      const lower=shape[i],upper=shape[i+1],glassPane=i===1
      for(let j=0;j<lower.length;j++){
        const k=(j+1)%lower.length
        const paint=glassPane?glass:i===2?0x939591:gel
        surface(b,paint,lower[j],upper[j],upper[k],lower[k],glassPane?[.763,.422,.432,.77]:[.793,.975,.972,.804])
        if(glassPane&&!far){
          const n=j===1||j===7?(near?12:7):j===9?5:1
          const beam=j===0||j===1||j===8||j===9?.103:.039
          b.pipe(lower[j],upper[j],beam,gel,'paint',beam*.82,5,false)
          for(let m=1;m<n;m++){
            const at=z=>z[j].map((v,k0)=>v+(z[k][k0]-v)*m/n)
            b.pipe(at(lower),at(upper),.022,0x515b5b,'paint',.017,4,false)
          }
        }
      }
    }
    const top=shape[4]
    for(let i=1;i<top.length-1;i++)surface(b,0xc4beb1,top[0],top[i],top[i+1])
    if(!far){
      const x=top[0][0]
      balcony(x+.287,Math.min(1.286,top[2][0]),top[1][2]*-.99,y+h+.004)
      b.box(x+.522,y+h+.043,0,.896,.076,w*1.153,teak)
      b.box(x+.413,y+h+.121,0,.399,.133,w*.861,gel)
    }
  }
  storey(-4.22,3.478,1.295,1.056,.704,.504,1.085)
  storey(-3.077,2.336,1.105,1.758,.669,.324,1.376)
  storey(-1.696,1.508,.885,2.423,.632,.468,1.472)
  b.box(-5.025,1.035,0,1.671,.112,2.248,teak)
  b.box(-5.682,.968,0,.324,.127,2.589,gel)
  b.box(-.905,3.149,0,1.122,.226,1.32,gel)
  b.pipe([-.971,3.181,0],[-1.53,4.189,0],.137,gel,'paint',.069,6)
  b.box(-1.372,3.834,0,.187,.068,1.767,stainless)
  for(const o of [-1,1]){
    b.pipe([-1.335,3.852,.614*o],[-1.345,4.125,.614*o],.16,gel,'paint',.146,8)
    if(far)continue
    b.pipe([-1.323,4.108,.614*o],[-1.33,4.189,.614*o],.147,gel,'paint',.074,8)
    b.pipe([-1.338,3.83,.875*o],[-1.489,4.751,.875*o],.011,rig,'paint',.006,4)
    b.pipe([-4.964,1.04,1.19*o],[-4.287,1.688,1.216*o],.106,gel,'paint',.08,5)
    for(let i=0;i<8;i++){
      const x=-3.651+i*.782,r=1.794-.05*Math.abs(x+.96)-.098*Math.max(0,x-.49)
      b.box(x,.73,o*r,.368,.175,.094,waterline)
    }
    if(near)for(let i=0;i<7;i++)b.box(-5.91+i*.078,.419+i*.086,o*1.09,.132,.068,.396,teak)
  }
  if(!far){
    b.pipe([-1.526,4.17,0],[-1.542,4.873,0],.023,gel,'paint',.013,5)
    b.box(-1.426,4.267,0,.64,.064,.047,stainless)
    b.box(3.971,1.338,0,1.437,.176,1.566,gel)
    b.box(4.07,1.471,0,1.038,.102,1.285,0x978979)
    balcony(-5.734,-4.061,1.28,1.043)
  }
}
function railings(b,stations,yacht,large=false){
  for(const o of [-1,1]){
    let last
    for(let j=0;j<stations.length-1;j++){
      const a=stations[j],c=stations[j+1],n=Math.ceil((c[0]-a[0])/1.3)
      for(let k=0;k<=n;k++){
        if(j&&k===0)continue
        const t=k/n,x=a[0]+t*(c[0]-a[0]),y=a[2]+t*(c[2]-a[2]),z=o*.963*(a[1]+t*(c[1]-a[1]))
        const q=[x,y+(large?.236:.644),z]
        b.pipe([x,y-.024,z],q,.0155,stainless,'paint',.013,5)
        if(last)b.pipe(last,q,yacht?.011:.023,stainless,'paint',yacht?.011:.023,5)
        if(yacht&&last)b.pipe([last[0],last[1]-.283,last[2]],[x,y+.35,z],.0061,rig,'paint',.0061,4)
        last=q
      }
    }
    if(large)continue
    for(const x of [-3.26,-.87,1.946]){
      const z=o*(x===-3.26?1.755:x<0?1.931:1.809)
      b.pipe([x,1.643,z*.93],[x,.929,z],.013,rig,'paint',.013,4)
      b.pipe([x,.366,z+.081*o],[x,.944,z],.111,gel,'paint',.106,8)
      b.pipe([x,.814,z+.017*o],[x,.881,z+.010*o],.112,0x234961,'paint',.111,8)
    }
  }
}
function masthead(b,x,level,colour){
  const far=level===2
  b.pipe([x,1.447,0],[x,15.39,0],far?.118:.081,far?0xe8e9e4:0xcdceca,'paint',far?.075:.054,far?3:7,false)
  if(far){
    // Retain the furled headsail even end-on. The boom cover and
    // backstay reduce to their side profiles, spreaders to end views.
    b.pipe([x,15.09,0],[5.84,1.42,0],.056,gel,'paint',.077,3,false)
    surface(b,colour,[x,2.77,0],[x,2.48,0],[-4.029,2.334,0],[-4.029,2.588,0])
    surface(b,rig,[x-.023,15.21,0],[x+.023,15.21,0],[-5.603,.978,0],[-5.649,.978,0])
    for(const y of [6.176,10.632]){
      const r=y<7?1.12:.783
      surface(b,gel,[x,y-.061,-r],[x,y-.061,r],[x,y+.061,r],[x,y+.061,-r])
    }
    return
  }
  b.pipe([x-.003,2.627,0],[-4.029,2.461,0],.146,colour,'paint',.127,6)
  b.pipe([x,15.09,0],[5.84,1.42,0],.032,0xb8b9b1,'paint',.045,4,false)
  b.pipe([x,15.21,0],[-5.626,.978,0],.013,rig,'paint',.011,3,false)
  for(const y of [6.176,10.632]){
    const r=y<7?1.12:.783
    b.pipe([x,y,-r],[x,y,r],.046,0xc5c6be,'paint',.046,4,false)
  }
  for(const o of [-1,1]){
    b.pipe([x-.082,1.166,1.627*o],[x,6.176,1.12*o],.016,rig,'paint',.015,4,false)
    b.pipe([x,6.176,1.12*o],[x,10.632,.783*o],.015,rig,'paint',.013,4,false)
    b.pipe([x,10.632,.783*o],[x,14.79,0],.013,rig,'paint',.012,4,false)
  }
  if(level>0)return
  for(let i=0;i<4;i++){
    b.pipe([x-.114,15.11,.041*i],[-.531+i*.136,1.32,i*.237],.009,0xc2bab1,'paint',.009,4)
    b.pipe([x-.29-i*.875,2.563,0],[x-.29-i*.875,2.677,0],.151,shade(colour,.593),'paint',.145,6)
  }
  b.pipe([x,15.287,0],[x,15.734,0],.009,rig)
  b.box(x-.151,15.671,0,.33,.078,.041,0x952e24)
  b.pipe([x,1.927,0],[-.851,2.47,0],.042,stainless)
  b.pipe([-3.874,2.544,0],[-3.775,1.068,0],.013,0xb9b29f)
  b.pipe([-3.804,2.552,.008],[-3.831,1.068,0],.013,0xb9b29f)
}
function cockpit(b,y,variant){
  b.box(-4.104,y+.044,0,2.722,.089,2.47,teak)
  for(const o of [-1,1]){
    b.box(-4.024,y+.238,o*.94,2.112,.39,.619,0xc5c4b7,'paint',.784)
    b.box(-4.024,y+.436,o*.94,2.177,.089,.598,0xb9bdba)
  }
  const x=-4.677
  b.box(x,y+.454,0,.424,.798,.271,gel)
  for(let i=0;i<13;i++){
    const p=t=>[x-.173,y+.761+.347*Math.cos(t*.48332),.347*Math.sin(t*.48332)]
    b.pipe(p(i),p(i+1),.018,rig,'paint',.018,5)
    if(i%3===0)b.pipe([x-.15,y+.761,0],p(i),.011,stainless)
  }
  if(variant){
    for(const o of [-1,1])b.pipe([-4.421,y+.366,o*1.126],[-3.209,y+1.522,o*1.126],.028,stainless)
    b.box(-3.201,y+1.478,0,1.743,.128,2.376,0x283748)
  }
}
export function craft(type,level,mat){
  const group=new T.Group(),b=new Build(group,{paint:mat,compact:true})
  const sail=type<3,yacht=type===5,small=type===3
  b.trimCapSeams=level===2
  const shadeTop=[0x203146,0x425968,0xb1ac96,0x766c57,0xe4e5db,gel][type]
  const hull=[gel,0xf4efe3,0x2d4051,0xd7d9d4,gel,0xf0eee7][type]
  const f=small?.714:1
  const broad=sail?1.099:1.526
  const stations=level===2?[[-5.94,broad,f],[-2.13,1.791,f*1.04],[2.4,1.633,f*1.141],[5.98,.082,f*1.41]]:
    [[-5.98,broad*.937,.952*f],[-4.682,broad*1.106,1.017*f],[-2.13,1.791,1.04*f],[.232,1.775,1.089*f],
      [2.4,1.467,1.141*f],[4.039,.967,1.273*f],[5.992,.064,1.412*f]]
  shell(b,stations,hull,sail,level)
  if(sail){
    cabin(b,-2.887,2.928,1.191,1.053,.579,gel,.541,level)
    masthead(b,1.035,level,shadeTop)
    if(level<2){
      cabin(b,-3.62,-2.09,1.208,1.341,.778,shadeTop,.404,level)
      b.box(3.743,1.318,0,.658,.086,.688,glass)
      if(level===0)cockpit(b,1.076,type===1)
    }
  }else if(small){
    cabin(b,-2.57,1.98,1.31,.771,1.039,shadeTop,.674,level)
    if(!level){
      b.box(-5.93,.652,0,.798,.917,.83,0x282d30)
      b.box(-4.28,.865,0,.881,.344,2.59,teak)
    }
  }else if(yacht){
    superstructure(b,level)
  }else{
    cabin(b,-3.84,3.611,1.527,1.034*f,1.04*f,gel,1.146,level)
    cabin(b,-2.73,1.667,1.228,2.046*f,.72*f,shadeTop,.697,level)
    if(level===2){
      // A raked radar support and crossbar survive on the flybridge.
      surface(b,gel,[-.61,2.73,0],[-.838,2.73,0],[-1.302,3.72,0],[-1.069,3.72,0])
      surface(b,gel,[-.724,2.73,-.12],[-.724,2.73,.12],[-1.19,3.77,.12],[-1.19,3.77,-.12])
      surface(b,gel,[-1.715,3.72,0],[-.643,3.72,0],[-.643,3.824,0],[-1.715,3.824,0])
    }else{
      b.box(-5.121,1.053*f,0,1.772,.118,2.721,teak)
      b.pipe([-.724,2.73*f,0],[-1.19,3.771*f,0],.093,gel)
      b.pipe([-1.135,3.313*f,0],[-1.135,3.537*f,0],.291,gel)
      b.box(-1.179,3.772*f,0,1.073,.104,.079,gel)
      for(const o of [-1,1]){
        b.pipe([-1.106,3.066*f,.777*o],[-1.585,4.337*f,.777*o],.017,rig)
        b.box(-3.841,1.429*f,o*1.426,.091,1.018*f,.107,gel)
        if(!level)for(let i=0;i<5;i++)
          b.box(-2.641+i*1.115,.696*f,o*(1.71+.087*Math.sin(i)),.283,.161,.069,waterline)
      }
    }
  }
  if(level===0)railings(b,stations,sail,yacht)
  b.flush('Moored boat')
  return group.children[0].geometry
}
export function vesselPaint(view){
  const mat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:44,specular:0x383939})
  mat.customProgramCacheKey=()=> 'Moored yachts'
  mat.onBeforeCompile=s=>{
    s.uniforms.elapsed=windTime
    s.uniforms.moorMode=view.weather.weatherMode
    s.uniforms.moorSun=view.weather.sunVector
    s.uniforms.moorCloud=view.weather.cloudCover
    s.fragmentShader='uniform float moorMode,moorCloud; uniform vec3 moorSun;\n'+s.fragmentShader
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 viewer=normalize(vViewPosition);
      float glance=1.-clamp(abs(dot(viewer,normal)),0.,1.);
      vec3 g=transpose(mat3(viewMatrix))*reflect(-viewer,normal);
      float pane=1.-smoothstep(.052,.126,diffuseColor.g);
      float skyRay=smoothstep(-.17,.44,g.y);
      outgoingLight*=1.-pane*.573;
      if(moorMode>.5){
        vec3 vesselNormal=transpose(mat3(viewMatrix))*normal;
        float up=max(.0,vesselNormal.y);
        float lightEdge=(1.-smoothstep(.11,.352,moorSun.y))*smoothstep(-.061,.023,moorSun.y);
        float extent=smoothstep(.12,.64,diffuseColor.g)*lightEdge;
        // Exposed white decks receive a large solid angle of open
        // sky above and sea below. Keep the canvas dark in this fill.
        float bevel=smoothstep(-.266,.836,dot(vesselNormal,moorSun));
        vec3 sparkle=vec3(1.,.732,.347)*(.6*bevel+.046)*(1.-smoothstep(.357,.942,moorCloud));
        outgoingLight+=extent*(vec3(.287,.317,.372)*(.45+.76*up)+sparkle);
      }
      outgoingLight+=vec3(.067,.112,.141)*skyRay*pane*(.197+.583*glance);
      outgoingLight+=vec3(.076,.083,.087)*glance*glance*glance*skyRay;
      #include <opaque_fragment>
    `)
    s.vertexShader='uniform float elapsed;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      #ifdef USE_INSTANCING
        float seed=dot(instanceMatrix[3].xz,vec2(.142,.413));
        float rock=.0084*sin(elapsed*1.12+seed)+.0049*sin(elapsed*2.831+seed*.43);
        transformed.y+=.028*sin(seed+elapsed*1.9)-rock*position.z;
        transformed.z+=rock*position.y;
      #endif
    `)
  }
  return regionalSun(mat,view.overview)
}
export function vessel(row){
  const [u,v,l,w,yaw,mast,cabin]=row
  const key=hash(u,v)
  const type=mast?(key%8===1?2:key%3===2?1:0):l<88?3:l>207?5:4
  const x=u*.1,z=v*.1
  const m=new T.Matrix4().makeRotationY(-yaw*.001)
  // The scale is sub-linear. A 70 m hull has decks of approximately
  // the same headroom as a 25 m launch. Cap noisy mixed returns.
  const h=mast?mast/153.9:type===5?Math.pow(l/120,.711)*(.954+Math.min(.229,cabin*.00227)):
    Math.pow(l/120,.783)*(.887+Math.min(.226,cabin*.00782))
  m.scale(new T.Vector3(l/120,h,w/36))
  m.setPosition(x,.271,z)
  return {x,z,l:l*.1,type,m,key}
}
