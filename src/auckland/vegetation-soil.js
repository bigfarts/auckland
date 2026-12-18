import * as T from '../../vendor/three/three.module.js'
import {jitterSeed,clamp} from './world.js'
import {vec,up,move,polar,tint,tau} from './vegetation-geometry.js'
import {vergeCoordinates} from './vegetation-lawn.js'
import {fallenLeavesVisible} from './canopy-calendar.js'
import {windTime} from '../materials.js'

// Contact details for trunks and garden beds. Use the raised pavement
// triangles so that a well on a sloped verge need not be a flat disc.
export function soilMaterials(mat){
  const bed=mat.plantBed=new T.MeshLambertMaterial({map:mat.earth.map,vertexColors:true,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
  bed.customProgramCacheKey=()=>'Auckland root wells'
  bed.onBeforeCompile=s=>{
    s.uniforms.mulch={value:mat.bark.map}
    s.uniforms.bedTurf={value:mat.lawn.map}
    s.uniforms.rootMask=mat.roadFootprint?.finePaint||{value:null}
    s.uniforms.focusPatch=mat.roadFootprint?.focusPatch||{value:new T.Vector3()}
    s.vertexShader='varying vec2 bedPosition;\n'+vergeCoordinates+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      bedPosition=surveyGrass((modelMatrix*vec4(position,1.)).xyz);
    `)
    s.fragmentShader=`
      varying vec2 bedPosition;
      uniform sampler2D mulch;
      uniform sampler2D bedTurf;
      uniform sampler2D rootMask;
      uniform vec3 focusPatch;
    `+s.fragmentShader
      .replace('#include <map_fragment>',`
        vec3 earth=texture2D(map,bedPosition*.734).rgb;
        vec3 chips=texture2D(mulch,bedPosition*1.75).rgb;
        float edge=length(vMapUv);
        vec3 fine=texture2D(mulch,vec2(bedPosition.y,-bedPosition.x)*3.13).rgb;
        float rough=clamp(earth.g*2.57+chips.g*1.16+fine.g*2.46,.11,1.);
        // The cool tint indicates a shallow flower bed. Tree flares,
        // pots and raised planters retain their warmer, deeper bark.
        float shallow=step(vColor.r,vColor.g);
        float scatter=clamp(rough*.729+fine.g*2.37,.0,1.);
        float rim=mix(.798+.216*rough,.64+.361*scatter,shallow);
        if(edge>rim)discard;
        vec3 soil=mix(chips*vec3(.817,.794,.893),earth*vec3(.737,.821,.914),smoothstep(.182,.874,edge));
        soil*=clamp(.759+1.747*fine.g,.729,1.198);
        float damp=1.-smoothstep(.036,.213,earth.g+.513*chips.g);
        soil*=mix(vec3(.994,.942,.913),vec3(.716,.749,.761),damp);
        vec3 lawn=texture2D(bedTurf,bedPosition/2.1).rgb*vec3(.139,.286,.147);
        float contact=mix(.305+.253*shallow,.982,smoothstep(.291-.137*shallow,.934-.239*shallow,edge+.054*rough));
        // Tree wells (warm white vertex tint) sit above the painted
        // ground. Carry the same root flare onto the mulch. The warmer
        // brown pots and planters keep their own raised contact.
        float rootShade=0.;
        if(focusPatch.z>0.&&shallow<.5&&vColor.g>.837*vColor.r){
          vec2 uv=(bedPosition-focusPatch.xy)*focusPatch.z;
          float reach=1.-smoothstep(10.5,18.5,length(vViewPosition));
          float fade=reach*(1.-smoothstep(.337,.466,max(abs(uv.x),abs(uv.y))));
          if(fade>.0001){
            float a=texture2D(rootMask,uv+.5).a;
            rootShade=2.*(1.-a)*smoothstep(.48,.524,a)*fade;
            contact=mix(contact,.759+.223*smoothstep(.171,.94,edge),fade);
          }
        }
        float bare=edge+.228*shallow*(.557-scatter);
        float blend=smoothstep(.586-.227*shallow,.787+.188*rough-.159*shallow,bare);
        diffuseColor.rgb*=mix(soil,lawn,blend)*contact;
      `)
      .replace('#include <opaque_fragment>',`
        outgoingLight=max(vec3(0.),outgoingLight-reflectedLight.indirectDiffuse*(.763*rootShade));
        #include <opaque_fragment>
      `)
  }
  const litter=mat.autumnLeaf=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  litter.userData.vegetation=true
  litter.visible=fallenLeavesVisible(mat.weather?.canopyDay?.value)
  litter.customProgramCacheKey=()=>mat.lamina?'Fallen leaves with veins':'Fallen leaves'
  litter.onBeforeCompile=s=>{
    s.uniforms.litterDay=mat.weather?.canopyDay||{value:46}
    const varyings='varying vec3 fallenLeaf; varying vec2 leafCell;\n'
    s.vertexShader=varyings+'uniform float litterDay;\n'+s.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec2 dates=floor(abs(uv));
        float age=litterDay-dates.x;
        if(age<0.||age>=dates.y){
          gl_Position=vec4(2.,2.,2.,1.);
          return;
        }
        fallenLeaf=vec3((fract(abs(uv))-.021)/.958,step(uv.y,0.));
        leafCell=mod(dates,2.);
        float dry=smoothstep(3.,min(34.,dates.y),age);
        vColor.rgb*=mix(vec3(1.064,1.033,.981),vec3(.527,.637,.726),dry);
      `)
    if(mat.lamina)s.uniforms.leafAtlas={value:mat.lamina}
    const lobes=mat.lamina?`
      vec4 tissue=texture2D(leafAtlas,(leafCell+.004+.992*fallenLeaf.xy)*.5,-.37);
      if(tissue.a<.48)discard;
      diffuseColor.rgb*=clamp(.512+2.94*tissue.g,.53,1.54);
    `:`
      float a=atan(x,h-.43);
      float lobes=.791+.169*cos(5.*a)+.061*cos(13.*a);
      if(x*x+4.*(h-.5)*(h-.5)>lobes)discard;
    `
    s.fragmentShader=varyings+(mat.lamina?'uniform sampler2D leafAtlas;\n':'')+s.fragmentShader
      .replace('#include <map_fragment>',`
        float x=fallenLeaf.x*2.-1.,h=fallenLeaf.y;
        if(fallenLeaf.z>.5){${lobes}}else{
          float span=3.87*h*(1.-h)*(1.23-.52*h);
          if(abs(x)>span)discard;
          float rib=abs(fract(7.*h-1.57*abs(x))-.5);
          diffuseColor.rgb*=.914+.191*(1.-smoothstep(.012,.12,rib));
        }
        diffuseColor.rgb*=1.+.327*(1.-smoothstep(.009,.049,abs(x)+.02*h));
      `)
  }
  const blades=mat.plantLitter=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  blades.userData.vegetation=true
  blades.customProgramCacheKey=()=>'Auckland litter'
  blades.onBeforeCompile=s=>{
    s.uniforms.windTime=windTime
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`
      #include <normal_fragment_begin>
      if(!gl_FrontFacing)normal*=-1.;
    `)
    s.vertexShader='uniform float windTime;\n'+s.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        transformed.x+=.008*uv.y*sin(dot(position.xz,vec2(.75,.57))+windTime*1.4)*smoothstep(0.,1.4,windTime);
      `)
  }
}
const straw=[0x747329,0x768045,0x86813e,0xa09554,0x688336,0x779040]
const dry=[0x946132,0xb68a42,0x976338,0x8d6832,0xa68543,0x727236]

function fallen(site,g,origin,dir,side,len,c,rnd){
  const b=site.block
  const width=len*rnd(.158,.291),curl=len*rnd(.047,.149),twist=rnd(-.23,.23)
  const end=origin.clone().add(dir)
  dir.y=site.elevation(end.x,end.z)-site.elevation(origin.x,origin.z)
  let previous=g.p.length/3
  b.vert(g,origin,up,c,.5,0,.698)
  for(let j=1;j<=4;j++){
    const t=j*.25,k=Math.sin(Math.PI*t),point=move(origin,dir,t)
    point.y+=curl*(.541*k+.436*t*t)
    const at=g.p.length/3
    if(j===4){
      b.vert(g,point,up,c,.5,0,1.047)
      g.i.push(previous,at,previous+1,previous+1,at,previous+2)
      break
    }
    for(let i=-1;i<=1;i++){
      const lift=i?width*(twist*t*i-.217*k):0
      const p=move(point,side,i*width*k*rnd(.837,1.036))
      p.y+=lift
      const n=move(up,side,.313*i).normalize()
      b.vert(g,p,n,c,.5+i*.5,0,(i?.872:1.17)*rnd(.898,1.118))
    }
    if(j===1)g.i.push(previous,at+1,at,previous,at+2,at+1)
    else for(let i=0;i<2;i++){
      const a=previous+i,d=at+i
      g.i.push(a,d,a+1,a+1,d,d+1)
    }
    previous=at
  }
}

function scatter(site,x,z,r,rnd,canopy){
  const b=site.block,g=b.batch('plantLitter')
  const count=Math.round((canopy?32:10)*r)
  for(let i=0;i<count;i++){
    const a=rnd(0,tau),distance=r*rnd(.63,1.63)
    const u=x+Math.cos(a)*distance,v=z+Math.sin(a)*distance
    if(!site.clearOfPaths(u,v,.077))continue
    const meadow=distance>r*.96&&rnd()<(canopy?.66:.83)
    const mulch=distance<r?.009+.058*(1-distance/r)**2:0
    const h=site.elevation(u,v)+(meadow?.129:.136+mulch)
    const p=vec(u,h,v)
    for(let j=0;j<(meadow?9:1);j++){
      const theta=rnd(0,tau),n=polar(theta+1.57,1),len=rnd(.04,.121)
      const origin=move(p,n,rnd(-.051,.049))
      const w=rnd(.0021,.0063)
      const dir=polar(theta,len*(meadow?.533:1),meadow?len:rnd(-.009,.013))
      const tip=origin.clone().add(dir)
      const c=tint((meadow?straw:dry)[Math.floor(rnd(0,6))],rnd(.61,1.16))
      const i=g.p.length/3
      if(meadow){
        const normal=polar(theta,.496,.868)
        b.vert(g,move(origin,n,-w),normal,c,0,0,.41)
        b.vert(g,move(origin,n,w),normal,c,1,0,.41)
        b.vert(g,tip,normal,c,.5,1,1.16)
        g.i.push(i,i+1,i+2)
      }else fallen(site,g,origin,dir,n,len,c,rnd)
    }
  }
}

// A clipped strip collects a few pieces of older and newly trimmed
// growth. Keep them on the soft shoulder, away from entries and gates.
function cuttings(site,x,z,along,depth,c,s,rnd){
  const b=site.block
  for(let i=0;i<4;i++){
    const u=along*rnd(-.662,.664),v=depth*rnd(.711,1.047)*(i%2?-1:1)
    const px=x+u*c+v*s,pz=z-u*s+v*c
    if(!site.clear(px,pz,.098)||site.paved(px,pz))continue
    const angle=rnd(0,tau),length=rnd(.027,.068)
    const o=vec(px,site.elevation(px,pz)+.148,pz)
    const dir=polar(angle,length),side=polar(angle+.5*Math.PI,1)
    const colour=i%3===0?0x796139:i%2?0x7f8034:0x757447
    fallen(site,b.batch('plantLitter'),o,dir,side,length,tint(colour,rnd(.57,1.27)),rnd)
  }
}

export function plantingBed(site,x,z,r,key,canopy=false,row=null){
  const b=site.block
  if(b.level)return
  // Follow the axis and width of each hedge span. Neighbouring beds
  // overlap a little, including across a 60 metre stream boundary.
  const along=row?clamp(row.rx*1.184+.053,.276,.867):r
  const depth=row?clamp(row.rz*1.197+.107,.357,.831):r
  const bound=Math.max(along,depth)
  r=bound
  r=site.bedRadius(x,z,r,1.63,.203)
  if(r<.24)return
  const y=site.elevation(x,z)
  while(site.probe(x,z,y,r)>.084+.174*r){
    r*=.52
    if(r<.24)return
  }
  const rnd=jitterSeed(key)
  const g=b.batch('plantBed'),steps=canopy?17:10
  const c=canopy?tint(0xfff4e2):tint(0xf3f9ec)
  const lift=canopy?clamp(r*.087,.036,.102):.022
  const normal=vec(site.elevation(x-.33,z)-site.elevation(x+.33,z),.66,
    site.elevation(x,z-.33)-site.elevation(x,z+.33)).normalize()
  const centre=g.p.length/3
  b.vert(g,vec(x,y+.141+lift,z),normal,c,0,0,canopy?.397:.708)
  const angle=rnd(0,tau)
  const c0=row?Math.cos(row.yaw):1,s0=row?Math.sin(row.yaw):0
  const clip=row&&!site.clear(x,z,r*1.119)
  for(let i=0;i<steps;i++){
    const a=i*tau/steps,dx=Math.cos(a),dz=Math.sin(a)
    const ex=row?(dx*along*c0+dz*depth*s0)/bound:dx
    const ez=row?(dz*depth*c0-dx*along*s0)/bound:dz
    let amount=row?r*rnd(.916,1.063):r*rnd(.789,1.139)*(1+.116*Math.cos(2*a+angle))
    if(clip){
      for(let k=0;k<6;k++){
        const u=x+ex*amount,v=z+ez*amount
        if(site.clear(u,v,.048)&&!site.paved(u,v))break
        amount*=.728
      }
    }else if(canopy){
      for(let k=0;k<4&&!site.clearOfPaths(x+dx*amount,z+dz*amount,.026);k++)amount*=.748
    }
    for(const ring of [.517,1]){
      const u=x+ring*ex*amount,v=z+ring*ez*amount
      const h=site.elevation(u,v)+.14+lift*(1-ring)**2
      const light=canopy?.54+.537*ring:.791+.209*ring
      b.vert(g,vec(u,h,v),normal,c,dx*ring,dz*ring,light)
    }
    const j=centre+1+i*2,k=centre+1+((i+1)%steps)*2
    g.i.push(centre,k,j,j,k,k+1,j,k+1,j+1)
  }
  if(b.quality&&row)cuttings(site,x,z,along*r/bound,depth*r/bound,c0,s0,rnd)
  else if(b.quality)scatter(site,x,z,r,rnd,canopy)
}

// Small upright breathing roots emerge through the mud around established
// mangrove stems. Sample each base separately on a sloping intertidal flat.
export function breathingRoots(site,x,z,r,key){
  const b=site.block
  if(b.level||!b.quality)return
  const random=jitterSeed(key^37743)
  const g=b.batch('plantLitter')
  const count=Math.floor(9+random(5,13)*r)
  for(let j=0;j<count;j++){
    const a=random(0,tau),distance=random(.514,1.361)*r
    const u=x+Math.cos(a)*distance,v=z+Math.sin(a)*distance
    if(!site.clearOfPaths(u,v,.081))continue
    const y=site.elevation(u,v)+.113
    if(y<.036||y>3.01)continue
    const height=random(.079,.271),width=random(.006,.019)
    const origin=vec(u,y,v)
    const lean=random(0,tau)
    const end=move(origin,polar(lean,height*random(.03,.273),height))
    const c=tint(j%3?0x786748:0x8f8267,random(.317,.836))
    const start=g.p.length/3
    b.vert(g,end,up,c,.5,0,1.116)
    for(let k=0;k<4;k++){
      const n=polar(a+k*tau/4,.987,.161)
      b.vert(g,move(origin,n,width),n,c,k*.25,0,.47)
      b.vert(g,move(end,n,width*.286),n,c,k*.25,0,.993)
      const l=start+1+2*k,h=start+1+2*((k+1)%4)
      g.i.push(l,l+1,h,h,l+1,h+1,l+1,start,h+1)
    }
  }
}
