import * as T from '../../vendor/three/three.module.js'
import {occupied} from './architecture-light.js'
import {glint} from './architecture-panes.js'
import {reflectedStreet} from '../materials.js'
import {probeOrigin} from '../reflections.js'
import {cap,pale,dress,reveal,iron} from './university-clock-plan.js'

export function glassMaterial(mat){
  const pane=mat.oldArtsPane=new T.MeshLambertMaterial({vertexColors:true})
  pane.customProgramCacheKey=()=> 'Old Arts casements'
  pane.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{reflectedStreet,probeOrigin})
    const vary='varying vec2 opening;\n'
    s.vertexShader=vary+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nopening=uv;')
    s.fragmentShader=vary+'uniform samplerCube reflectedStreet;\n'+occupied+glint+
      s.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 eye=normalize(vViewPosition);
        float facing=clamp(abs(dot(eye,normal)),0.,1.);
        vec3 ray=transpose(mat3(viewMatrix))*reflect(-eye,normal);
        float key=floor(opening.x*.5);
        float screenBay=step(3.76,opening.y);
        float fanlight=step(1.17,opening.y)*(1.-screenBay);
        vec2 pane=vec2(opening.x-key*2.,opening.y-fanlight*2.-screenBay*4.);
        vec3 incident=outgoingLight;
        float seed=tenantRandom(vec2(key,96.57));
        vec2 bar=abs(pane-.5);
        float rim=pow(1.-facing,4.271);
        ray.y+=.014*(pane.y-.5)+.008*(seed-.5);
        vec3 env=min(vec3(2.672),paneReflection(ray,.007,vViewPosition));
        float width=clamp(length(fwidth(pane)),.001,.26);
        float edge=smoothstep(.0,.128,min(.5-bar.x,.5-bar.y));
        float height=seed<.259?.062+seed*1.147:.56+.573*seed;
        float blind=smoothstep(height-width,height+width,pane.y);
        float cord=1.-smoothstep(.003,.008+width,abs(bar.x-.321));
        float cloth=.373+.167*sin(pane.y*227.)*(1.-smoothstep(.003,.033,width));
        float shade=mix(.013+.011*seed,cloth*(.124+.263*(1.-seed))*(1.-.491*cord),blind);
        vec3 transmitted=vec3(.751,.889,.996)*shade;
        vec3 amber=vec3(.998,.866,.677);
        transmitted+=tenancy(4.,key,vec2(0.),width)*amber*(.181+.146*seed);
        vec3 daylight=env*(.146+.474*rim)*vec3(.916,.952,.997);
        float scratch=sin(40.13*pane.x)*sin(24.12*pane.y);
        daylight*=1.+scratch*.044*(1.-smoothstep(.009,.029,width));
        outgoingLight=daylight+transmitted*(1.-.76*rim)+outgoingLight*.196;
        outgoingLight*=.494+.506*edge;
        if(fanlight>.5){
          vec2 lines=abs(fract((pane.x+vec2(-pane.y,pane.y)*.59)*8.)-.5);
          float leading=1.-smoothstep(.021,.039+width*3.,min(lines.x,lines.y));
          outgoingLight*=1.-.68*leading*(1.-smoothstep(.007,.046,width));
        }
        if(screenBay>.5){
          // Tensioned metal mesh over the student centre's curved bays.
          // Resolve its wires close up and filter to average transmission
          // when the grid becomes smaller than the pixel footprint.
          vec2 wire=pane*vec2(110.,80.);
          vec2 extent=max(vec2(.001),fwidth(wire));
          vec2 fine=1.-smoothstep(vec2(.23),vec2(.69),extent);
          vec2 strand=1.-smoothstep(vec2(.041),vec2(.123)+extent*.29,abs(fract(wire)-.5));
          strand=mix(vec2(.151,.092),strand,fine);
          float band=1.-smoothstep(.164,.189,pane.y);
          float vertical=1.-smoothstep(.013,.037+width,abs(fract(pane.x*5.)-.5));
          float transmittance=(1.-strand.x)*(1.-strand.y)*(1.-.56*vertical);
          vec3 aluminium=incident*.691+env*.067;
          vec3 room=outgoingLight*.494+incident*.171;
          room=mix(room,incident*1.957+env*.104,band);
          outgoingLight=mix(aluminium,room,transmittance)*(.716+.284*edge);
          float neutral=dot(outgoingLight,vec3(.213,.715,.072));
          outgoingLight=mix(outgoingLight,vec3(neutral),.51);
        }
        #include <opaque_fragment>
      `)
  }
}

function key(f,x,y){
  return Math.abs(Math.round(f.u*19+f.v*74+x*7+y*21))%53
}

export function pane(f,x,width,y,head,d,seed,upper=false){
  const l=x-.5*width,r=x+.5*width
  if(f.far){
    f.insert(x,(y+head)*.5,width,head-y,d,0x465052)
    return
  }
  const u=2*seed,v=upper?2:0
  f.b.face('oldArtsPane',0x2d3439,f.xyz(l,y,d),f.xyz(r,y,d),f.xyz(r,head,d),f.xyz(l,head,d),
    [u,v,u+1,v,u+1,v+1,u,v+1])
}

// Curved hood mould. Assemble a pair of tangent arcs around a raised
// crown. The shadowed inner return and top lip are separate stone faces.
export function arch(f,x,spring,w,rise,d,thick,col=cap,fill=null){
  const n=f.far?1:f.coarse?2:f.detail?(w>.8?5:3):2
  const half=w*.5
  const point=(q,r,z)=>{
    const t=Math.abs(q)
    const curve=1.-Math.pow(t,1.343)
    const side=Math.sign(q)
    const span=t*(.92+.08*t)
    return [x+(half+r)*span*side,spring+curve*(rise+r),z]
  }
  let a=point(-1,0,d),b=point(-1,thick,d)
  for(let j=1;j<=n*2;j++){
    const q=j/n-1
    const c=point(q,0,d),h=point(q,thick,d)
    f.face(col,a,c,h,b)
    if(!f.coarse&&(f.detail||w>1.838)){
      f.face(reveal,[a[0],a[1],d-.107],[c[0],c[1],d-.107],c,a)
      if(f.detail)f.face(pale,b,h,[h[0],h[1],d-.091],[b[0],b[1],d-.091])
    }
    if(fill!=null){
      const A=[a[0],spring,d-.028],B=[c[0],spring,d-.028]
      const C=[c[0],c[1],d-.028],D=[a[0],a[1],d-.028]
      if(j===1)f.face(fill,A,B,C)
      else if(j===2*n)f.face(fill,A,B,D)
      else f.face(fill,A,B,C,D)
    }
    a=c;b=h
  }
}

export function lancet(f,x,w,y,h,depth,options={}){
  if(w<.211||h-y<.43)return
  const {fan=true,sides=true,split=true,open=false,frame=true,scroll=false,trim=pale}=options
  const half=w*.5,l=x-half,r=x+half
  const rise=fan?Math.min(w*.186,.401):0
  const top=h-rise
  const seed=key(f,x,y)
  if(!open)pane(f,x,w,y,top,depth,seed)
  else f.insert(x,(y+top)*.5,w,top-y,depth,0x342921)
  if(fan)arch(f,x,top,w,rise,depth+.087,.108,trim,iron)
  if(f.far)return
  if(frame){
    f.post(l-.033,y,top+.018,.094,depth+.096,trim,depth-.012)
    f.post(r+.033,y,top+.018,.094,depth+.096,trim,depth-.012)
    f.string(l-.098,r+.098,y-.087,y,depth+.119,trim,depth-.02,true)
  }
  const high=top-(top-y)*.257
  const width=sides?w*.248:0
  const mid=half-width
  const metal=0x605f54
  const thick=w>1.4?.086:.057
  if(sides)for(const s of [-1,1]){
    f.post(x+s*mid,y,top+.032,thick,depth+.098,trim,depth-.018)
    if(fan&&!f.coarse){
      arch(f,x+s*(half-width*.5),top-.151,width-.055,.195,depth+.097,.048)
      f.post(x+s*mid,top-.163,top+.159,thick,depth+.138,trim)
    }
  }
  if(split){
    f.string(l,r,high-.042,high+.034,depth+.076,trim,depth+.019)
    if(!f.coarse){
      f.string(l,r,high-.069,high-.042,depth+.044,metal,depth)
      if(!open)pane(f,x,mid*2-.086,high+.044,top-.023,depth+.012,seed,true)
    }
  }
  if(!f.coarse){
    for(const s of [-1,1])f.post(x+s*(mid-.083),y+.047,high-.047,.031,depth+.034,metal,depth)
    f.string(x-mid,x+mid,y+.021,y+.051,depth+.061,metal,depth)
    if(f.detail)f.insert(x,y+.089,.119,.026,depth+.073,0xaaa28e)
    if(fan&&sides){
      arch(f,x,top-.106,mid*2-.051,rise+.094,depth+.115,.054)
      if(scroll)for(const s of [-1,1]){
        const v=x+s*(mid-.01)
        for(const j of [0,1]){
          const yy=high-.034+j*.274
          f.rod([[x,yy+.326],[x+s*mid*.438,yy+.142],[v,yy+.028]],.072,depth+.121,cap)
        }
        f.post(x,high+.011,top+rise-.013,.069,depth+.151,trim)
      }
    }
  }
}

export function tracery(f,x,width,foot,top,d,deep=false){
  const left=x-width*.5,right=x+width*.5
  const split=top-(top-foot)*.56
  f.plane(dress,left,right,foot-.13,top+.121,d)
  lancet(f,x,width-.21,foot,split-.054,d+.021,{fan:false})
  lancet(f,x,width-.21,split+.758,top,d+.028,{scroll:deep})
  if(f.far)return
  for(const s of [-1,1]){
    f.post(x+s*(width*.5-.024),foot-.039,top-.256,.13,d+.146,cap)
    f.post(x+s*(width*.248),split-.071,split+.891,.086,d+.096,pale)
  }
}
