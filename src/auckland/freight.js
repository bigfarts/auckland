import {shade} from '../mesh.js'
import {hash,jitterSeed} from './world.js'
import {portal} from './gantry.js'

const palette=[0x923832,0xa04534,0x1b4057,0x26587b,0x9b3430,0x3d695f,0xc4c3ac,
  0x90312c,0x526e81,0xc2bfb3,0xac622e,0x334259,0x716158,0xa08548,0x7b3631,0x427ba5]
export const yardHeading=-.187
export function dimensions([u,v,h,b,n,col]){
  return {x:u*.1,z:v*.1,y:h*.01,angle:yardHeading+(b&1)*Math.PI*.5,full:!!(b&2),n,col}
}
// Closed steel boxes use symmetric UVs in metres, with the three panel
// types in distinct bands. Relief and door hardware disappear below a pixel.
export function freightFinish(mat){
  mat.customProgramCacheKey=()=> 'Corrugated freight'
  mat.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 panel;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      panel=uv;
    `)
    s.fragmentShader='varying vec2 panel;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float range=length(vViewPosition);
      float width=max(.0001,length(fwidth(panel)));
      float fine=1.-smoothstep(.024,.162,width);
      float board=step(10.,panel.y);
      vec2 p=vec2(panel.x,mod(panel.y+2.,10.)-2.);
      float d=abs(p.y);
      float span=step(15.,panel.y);
      vec2 bound=vec2(mix(3.029,6.096,span),1.294);
      if(board<.5)bound.x=1.218;
      vec2 rim=bound-abs(p);
      float edge=min(rim.x,rim.y);
      float lips=1.-smoothstep(.069,.087+width,edge);
      float stain=.5+.5*sin(p.x*6.64+.721*sin(p.x*26.9));
      float rib=p.x*22.152;
      float wear=clamp(sin(rib)*1.82,-1.,1.);
      float slope=cos(rib)*(1.-smoothstep(.55,1.04,abs(sin(rib)*1.821)));
      float steel=0.;
      vec3 paint=diffuseColor.rgb;
      if(board<.5){
        float split=abs(p.x);
        float hinges=abs(fract(split*1.803-.088)-.5);
        float latch=(1.-smoothstep(.022,.055+width,hinges))*(1.-lips);
        float seal=1.-smoothstep(.023,.034+width,split);
        float handle=(1.-smoothstep(.02,.041+width,abs(p.y+.44)))*step(.244,split);
        steel=max(latch,handle);
        paint*=1.-.67*seal*fine;
        rib=p.y*18.41;
        wear=clamp(sin(rib)*2.3,-1.,1.);
        slope=0.;
      }
      float raised=mix(1.+.102*wear,.731,lips);
      paint*=mix(1.,raised,fine);
      paint=mix(paint,vec3(.337,.349,.341),steel*fine);
      // Welds, corner castings and zinc streaks under the top rail.
      paint*=1.-fine*(.228*stain*exp(-max(.0,1.29-p.y)*3.878)+
        .313*(1.-smoothstep(.002,.021+width,abs(edge-.074))));
      float corner=step(rim.x,.157)*step(rim.y,.159);
      float hole=1.-smoothstep(.026,.048+width,length((rim-.079)*vec2(.7,1.12)));
      paint=mix(paint,vec3(.207,.192,.161)*(1.-hole*.932),corner*fine*.851);
      float plate=step(rim.x,.521)*step(.223,rim.x)*step(.21,rim.y)*step(rim.y,.36);
      float label=step(rim.x,.821)*step(.537,rim.x)*step(.264,rim.y)*step(rim.y,.48);
      paint=mix(paint,vec3(.624,.46,.061),plate*fine*.739);
      paint=mix(paint,vec3(.71,.67,.596),label*fine*.69*step(.32,p.y));
      diffuseColor.rgb=paint;
    `).replace('#include <normal_fragment_maps>',`
      vec3 dx=dFdx(-vViewPosition);
      vec3 dy=dFdy(-vViewPosition);
      vec3 ridge=dy*dFdx(panel.y)-dx*dFdy(panel.y);
      float energy=dot(ridge,ridge);
      normal=normalize(normal+ridge*inversesqrt(max(1.e-16,energy))*
        (.496*fine*slope*(1.-lips))*sign(dFdx(panel.x)*dFdy(panel.y)-dFdx(panel.y)*dFdy(panel.x)));
    `)
  }
  return mat
}
export function container(b,x,y,z,full,col,tint=1,base=0){
  const a=full?6.096:3.029,d=1.219
  const h=y+2.59,band=full?20:10
  const t=[-a,band-1.295,a,band-1.295,a,band+1.295,-a,band+1.295]
  const u=[-d,-1.295,d,-1.295,d,1.295,-d,1.295]
  const low=tint*(base?.39:.641),ao=[low,low,tint,tint]
  const roof=shade(col,1.072)
  for(const s of [-1,1]){
    const left=x-s*a,right=x+s*a,near=z+s*d,far=z-s*d
    b.face('freight',col,[left,y-base,near],[right,y-base,near],[right,h,near],[left,h,near],t,ao)
    b.face('freight',col,[right,y-base,near],[right,y-base,far],[right,h,far],[right,h,near],u,ao)
  }
  b.face('freight',roof,[x-a,h,z+d],[x+a,h,z+d],[x+a,h,z-d],[x-a,h,z-d],t)
}
export function stack(b,item){
  if(!b.level)return
  const {x,z,y,full,n,col,angle}=dimensions(item)
  const rng=jitterSeed(hash(x,z,415))
  b.at(x,y-.02,z,-angle,()=>{
    for(let i=0;i<n;i++){
      const colour=i===n-1?col:palette[Math.floor(rng()*palette.length)]
      container(b,0,2.604*i,0,full,colour,.589+.409*(i+1)/n,i===0?.444:0)
    }
  })
}
// Walking collision stays independent of geometry streaming. A visitor
// starting inside a mapped stack can leave in any direction.
export function cargoIndex(data){
  const cells=new Map()
  const key=(x,z)=>Math.floor(x/16)*128+Math.floor(z/16)
  function solid(x,z,a,w,d){
    const k=key(x,z)
    if(!cells.has(k))cells.set(k,[])
    cells.get(k).push({x,z,s:Math.sin(a),c:Math.cos(a),w,d})
  }
  for(const item of data.cargo??[]){
    const {x,z,angle,full}=dimensions(item)
    solid(x,z,angle,full?6.096:3.029,1.22)
  }
  for(const item of data.cranes){
    const {x,z,angle,gauge,track,north}=portal(item)
    const c=Math.cos(angle),s=Math.sin(angle)
    for(const k of [-1,1])for(const t of [-1,1]){
      solid(x+k*gauge*c-t*track*s,z+k*gauge*s+t*track*c,angle,1.369,north?4.686:3.88)
    }
  }
  for(const [x,z] of data.lights??[])solid(x,z,0,.59,.59)
  return (x,z)=>{
    if(x<2570||x>3500||z< -1860||z> -852)return false
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const near=cells.get(key(x+i*16,z+j*16))
      if(!near)continue
      for(const r of near){
        const a=x-r.x,b=z-r.z
        if(Math.abs(a*r.c+b*r.s)<r.w+.19&&Math.abs(b*r.c-a*r.s)<r.d+.19)return true
      }
    }
    return false
  }
}
export function randomBox(rng){
  return shade(palette[Math.floor(rng()*palette.length)],rng(.784,1.136))
}
