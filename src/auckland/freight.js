import {shade} from '../mesh.js'
import {hash,jitterSeed} from './world-math.js'
import {stamp} from './freight-stamps.js'
import {portal} from './gantry.js'

const palette=[0x923832,0xa04534,0x1b4057,0x26587b,0x9b3430,0x3d695f,0xc4c3ac,
  0x90312c,0x526e81,0xc2bfb3,0xac622e,0x334259,0x716158,0xa08548,0x7b3631,0x427ba5]
export const yardHeading=-.187
export function dimensions([u,v,h,b,n,col,theta]){
  const angle=theta==null?yardHeading+(b&1)*Math.PI*.5:theta*.0001
  return {x:u*.1,z:v*.1,y:h*.01,angle,full:!!(b&2),cold:!!(b&4),high:!!(b&8),n,col}
}
// UV coordinates are metric about a panel centre. The integer part of
// the row also identifies the door, cooling plant, roof, side panels,
// shell height and stencil. Derivatives filter the fine work at distance.
export function freightFinish(mat,lettering=null){
  mat.customProgramCacheKey=()=>lettering?'ISO freight with stencils':'ISO freight'
  mat.onBeforeCompile=s=>{
    if(lettering)s.uniforms.freightCodes={value:lettering}
    const vary='varying vec2 panel;\n'
    s.vertexShader=vary+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      panel=uv;
    `)
    const codes=lettering?'#define FREIGHT_STAMPS\nuniform sampler2D freightCodes;\n':''
    s.fragmentShader=codes+vary+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float width=max(.0001,length(fwidth(panel)));
      float fine=1.-smoothstep(.024,.162,width);
      float encoded=floor(panel.y*.1+.5);
      float tag=floor(encoded*.0625);
      float face=encoded-16.*tag;
      float labelVariant=floor(tag*.0625);
      float row=tag-16.*labelVariant;
      float high=step(8.,face);
      face-=8.*high;
      bool roof=face>=6.;
      bool cold=face>2.5&&face<5.5;
      bool condenser=face==5.;
      bool end=face==0.||condenser;
      bool wide=face==2.||face==4.||face==7.;
      vec2 bound=vec2(end?1.219:wide?6.096:3.029,roof?1.219:1.295+.153*high);
      vec2 p=vec2(panel.x,panel.y-10.*encoded);
      vec2 rim=bound-abs(p);
      float edge=min(rim.x,rim.y);
      float lips=1.-smoothstep(.069,.087+width,edge);
      float stain=.5+.5*sin(p.x*6.64+.721*sin(p.x*26.9)+tag*17.91);
      float rib=p.x*(cold?12.387:22.152);
      float wear=clamp(sin(rib)*1.82,-1.,1.);
      float slope=cos(rib)*(1.-smoothstep(.55,1.04,abs(sin(rib)*1.821)));
      float steel=0.;
      vec3 paint=diffuseColor.rgb;
      if(end){
        float split=abs(p.x);
        float hinges=abs(fract(split*1.803-.088)-.5);
        float latch=(1.-smoothstep(.022,.055+width,hinges))*(1.-lips);
        float seal=1.-smoothstep(.023,.034+width,split);
        float handle=(1.-smoothstep(.02,.041+width,abs(p.y+.44)))*step(.244,split);
        steel=condenser?0.:max(latch,handle);
        paint*=1.-.67*seal*fine;
        rib=p.y*18.41;
        wear=clamp(sin(rib)*2.3,-1.,1.);
        slope=0.;
      }else if(cold){
        float joint=1.-smoothstep(.021,.034+width,abs(sin(rib*.5)));
        paint*=1.-.254*fine*joint;
        wear*=.42;
        slope*=.246;
      }
      // The aluminium cooling unit faces the sockets on the access rack.
      if(condenser){
        float grille=smoothstep(.0,.018+width,min(.942-abs(p.x),.368-abs(p.y-.735)));
        float fin=.104+.019*cos(p.x*176.)+.058*clamp(.5+1.29*sin(p.y*132.),0.,1.);
        vec3 coil=vec3(.764,.831,.846)*fin;
        float hatch=smoothstep(.0,.021+width,min(.926-abs(p.x),.557-abs(p.y+.394)));
        vec3 inset=vec3(.083,.103,.104);
        float fan=length(p-vec2(.353,-.373));
        float ring=smoothstep(.429,.45+width,fan);
        float radial=.031+.016*cos(fan*119.);
        inset=mix(vec3(.182,.192,.203),inset,ring);
        inset=mix(inset,vec3(radial),1.-smoothstep(.343,.368+width,fan));
        float wiring=smoothstep(.0,.023+width,min(.188-abs(p.x+.612),.316-abs(p.y+.325)));
        inset=mix(inset,vec3(.235,.246,.256),wiring);
        paint=mix(paint,coil,grille);
        paint=mix(paint,inset,hatch);
        wear*=.146;
      }
      float raised=mix(1.+.104*wear,.731,lips);
      paint*=mix(1.,raised,fine);
      paint=mix(paint,vec3(.337,.349,.341),steel*fine);
      // Oxide bleeds from the seam and socket. Make a long streak
      // beneath a chipped top rail and a shorter patch at the shoe.
      float bleed=stain*exp(-max(.0,bound.y-p.y)*(2.662+2.77*stain));
      float flake=.5+.5*sin((tag+p.x)*28.073+3.186*sin(p.x*11.8));
      float rust=smoothstep(.296,.857,(.173+.827*flake)*(lips*.712+bleed));
      paint=mix(paint,vec3(.149,.067,.022),rust*fine*(cold?.254:.681));
      paint*=1.-fine*(.228*bleed+.313*(1.-smoothstep(.002,.021+width,abs(edge-.074))));
      float corner=step(rim.x,.157)*step(rim.y,.159);
      float hole=1.-smoothstep(.026,.048+width,length((rim-.079)*vec2(.7,1.12)));
      paint=mix(paint,vec3(.207,.192,.161)*(1.-hole*.932),corner*fine*.851);
      if(!roof){
        float plate=step(rim.x,.521)*step(.223,rim.x)*step(.21,rim.y)*step(rim.y,.36);
        float label=step(rim.x,.821)*step(.537,rim.x)*step(.264,rim.y)*step(rim.y,.48);
        paint=mix(paint,vec3(.624,.46,.061),plate*fine*.739);
        paint=mix(paint,vec3(.71,.67,.596),label*fine*.69*step(.32,p.y));
        #ifdef FREIGHT_STAMPS
          // Textured lettering takes the same light and corrugation as
          // the panel underneath. Aisle-facing doors carry a small code.
          vec3 marking=vec3(.734,.699,.633);
          float bright=dot(paint,vec3(.223,.684,.093));
          if(bright>.258||cold)marking=vec3(.048,.061,.069);
          if(row==5.||row==0.)marking=vec3(.027,.037,.048);
          if(row==7.||row==10.)marking=vec3(.489,.036,.025);
          if(!end){
            bool shortName=row==3.||row==4.;
            bool leased=row>=8.;
            float mass=mix(.865,1.,labelVariant*.3333)*(cold?.824:1.);
            vec2 size=vec2(wide?6.674:3.78,wide?1.289:1.03)*mass;
            if(shortName)size.x*=.474;
            vec2 centre=vec2(.0,.043);
            if(leased){
              size=vec2(row==8.?2.646:1.857,.817)*mass;
              centre=vec2(-bound.x+.568+size.x*.5,.552);
            }
            vec2 t=(p-centre)/size+.5;
            vec2 q=clamp(t,0.,1.);
            float ink=texture2D(freightCodes,vec2(q.x*.624,1.-(row+1.-q.y)*.0625)).r;
            float margin=min(min(t.x,t.y),min(1.-t.x,1.-t.y));
            ink*=smoothstep(.0,.052,margin)*(1.-smoothstep(.121,.534,width));
            paint=mix(paint,marking*(.741+.178*wear),ink*.923);
          }
          vec2 loc=end?vec2(.49,.669):vec2(bound.x-1.374,.936);
          vec2 uv=(p-loc)/(end?vec2(.866,.208):vec2(1.211,.25))+.5;
          vec2 q=clamp(uv,0.,1.);
          vec2 serial=vec2(.625+(q.x+mod(labelVariant,2.))*.1875,
            1.-(row*2.+floor(labelVariant*.5)+1.-q.y)*.03125);
          float word=texture2D(freightCodes,serial).r;
          float inside=min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y));
          if(!condenser)paint=mix(paint,marking,word*fine*step(.012,inside)*(1.-steel));
        #endif
      }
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
export function container(b,x,y,z,full,col,tint=1,base=0,kind=0,salt=0){
  const cold=!!(kind&4),high=!!(kind&8)
  const a=full?6.096:3.029,d=1.219
  const height=high?2.896:2.59,h=y+height
  const colour=typeof col==='number'?col:col.getHex()
  const key=hash(Math.round(x*53)+salt,Math.round((y+z)*79),colour)
  const code=stamp(colour,key,cold)+16*((key>>7)&3)
  const uv=(face,w,r,depth=0)=>{
    const band=10*(face+(high?8:0)+16*code)
    return [-w,band-r-depth,w,band-r-depth,w,band+r,-w,band+r]
  }
  const side=uv((cold?3:1)+Number(full),a,height*.5,base)
  const door=uv(0,d,height*.5,base)
  const low=tint*(base?.39:.641),ao=[low,low,tint,tint]
  const roof=shade(col,1.072)
  for(const s of [-1,1]){
    const left=x-s*a,right=x+s*a,near=z+s*d,far=z-s*d
    const end=cold&&s>0?uv(5,d,height*.5,base):door
    b.face('freight',col,[left,y-base,near],[right,y-base,near],[right,h,near],[left,h,near],side,ao)
    b.face('freight',col,[right,y-base,near],[right,y-base,far],[right,h,far],[right,h,near],end,ao)
  }
  b.face('freight',roof,[x-a,h,z+d],[x+a,h,z+d],[x+a,h,z-d],[x-a,h,z-d],uv(full?7:6,a,d))
}

function coolingUnit(b,x,y,high,lead){
  const top=high?2.896:2.59
  const centre=y+top*.5
  for(const s of [-1,1]){
    b.box(x+.048,centre,s*1.029,.123,top-.242,.106,0xb7b8b4)
    b.box(x+.047,centre+.338*s+.747,0,.107,.066,1.983,0x979997)
  }
  b.box(x+.073,centre-.313,-.617,.149,.771,.434,0x565b59)
  b.box(x+.15,centre-.416,-.617,.022,.481,.354,0x383f42)
  b.box(x+.157,centre-.304,-.617,.022,.076,.277,0x689783)
  b.box(x+.087,centre-.835,.307,.146,.091,1.214,0x818989)
  if(!lead)return
  // Plug lead hangs between the panel and the power rack. Leave loose
  // non-racked boxes disconnected, with the cable in its stowage tray.
  const q=[x+lead,y+.398,-.69]
  const a=[x+.125,centre-.69,-.681],d=[x+.146,y+.196,-.665]
  b.pipe(a,d,.023,0x252f31,'paint',.023,5,false)
  b.pipe(d,q,.023,0x252f31,'paint',.023,5,false)
  b.box(q[0],q[1],q[2],.124,.187,.154,0x8f642e)
}
export function stack(b,item){
  const {x,z,y,full,n,col,angle,cold,high}=dimensions(item)
  const salt=hash(x,z,415),rng=jitterSeed(salt)
  if(!b.level&&!cold)return
  b.at(x,y+.11,z,-angle,()=>{
    for(let i=0;i<n;i++){
      const h=(high?2.91:2.604)*i
      if(!b.level){
        coolingUnit(b,full?6.096:3.029,h,high,item[7]*.01||0)
        continue
      }
      const shadeBelow=cold?shade(col,.894+.143*rng()):palette[Math.floor(rng()*palette.length)]
      const colour=i===n-1?col:shadeBelow
      container(b,0,h,0,full,colour,.589+.409*(i+1)/n,i===0?.444:0,item[3],salt)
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
