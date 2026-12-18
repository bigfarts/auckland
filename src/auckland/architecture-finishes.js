import * as T from '../../vendor/three/three.module.js'
import {veneerMaterial} from './architecture-veneer.js'
import {joineryMaterial} from './architecture-joinery-finish.js'

// Interlocking concrete roof tiles, and narrow vertical battens on newer
// homes. Generate the relief and the colour together so the overlap shadow
// lands under each lip. UVs are physical metres on the finished surface.
function finish(tile){
  const n=512
  const colour=new Uint8Array(n*n*4),normal=new Uint8Array(n*n*4)
  let state=45277
  const grain=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  const cells=Float32Array.from({length:128},()=>grain()-.5)
  const u=tile?8:16,v=tile?8:1
  const dx=n/u,dy=n/v
  const section=[],lap=[]
  for(let j=0;j<dx;j++){
    const t=(j+.5)/dx
    const angle=2*Math.PI*t
    const lip=tile?Math.cos(angle)*.083-.047*Math.cos(2*angle):Math.min(t,1-t)<.043?-.479:0
    const slope=tile?.438*Math.sin(angle)-.287*Math.sin(2*angle):t<.065?-.736:t>.935?.736:0
    section.push({lip,slope,weather:grain()-.5})
  }
  for(let j=0;j<dy;j++){
    const t=(j+.5)/dy
    const shade=tile?.106*(1-t)-.413*Math.max(0,(t-.87)/.13):0
    const slope=tile?t<.057?-.689:t>.979?.38:.093:0
    lap.push({shade,slope})
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=4*(y*n+x)
    const s=section[x%dx],r=lap[y%dy]
    const key=cells[Math.floor(y/dy)*u+Math.floor(x/dx)]
    const grit=grain()-.5
    const patina=tile?key*.171+grit*.216+s.weather*.075:key*.292+grit*.084+s.weather*.159
    const pigment=Math.max(.059,Math.min(1,.821+patina+s.lip+r.shade))
    const gx=s.slope+grit*.079,gy=r.slope+(grain()-.5)*.077
    const a=127/Math.hypot(gx,gy,1)
    normal[i]=128+a*gx;normal[i+1]=128+a*gy;normal[i+2]=128+a
    colour[i]=colour[i+1]=colour[i+2]=Math.round(pigment*255)
    normal[i+3]=colour[i+3]=255
  }
  const texture=data=>{
    const t=new T.DataTexture(data,n,n,T.RGBAFormat)
    t.wrapS=t.wrapT=T.RepeatWrapping
    t.repeat.set(1/(u*(tile?.273:.135)),1/(v*(tile?.326:3.17)))
    t.generateMipmaps=true
    t.minFilter=T.LinearMipmapLinearFilter
    t.magFilter=T.LinearFilter
    t.anisotropy=4
    t.needsUpdate=true
    return t
  }
  return new T.MeshStandardMaterial({map:texture(colour),normalMap:texture(normal),
    side:tile?T.DoubleSide:T.FrontSide,roughness:tile?.749:.715,vertexColors:true})
}
// The wall scan contains five stretchers across and fourteen courses up.
// This material measures UV in metres. It also lets the selected local clay
// colour vary independently of the scan, including buff and limewashed work.
function bond(map){
  const mat=new T.MeshStandardMaterial({
    map,bumpMap:map,bumpScale:.006,roughness:.846,side:T.DoubleSide,vertexColors:true
  })
  mat.customProgramCacheKey=()=> 'Auckland metric brick bond'
  mat.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vMapUv=uv/vec2(1.211,1.154);
      vBumpMapUv=vMapUv;
    `)
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
      vec3 fired=texture2D(map,vMapUv).rgb;
      vec3 clayTone=fired*vec3(6.186,11.08,15.191);
      float silica=dot(clayTone,vec3(.417,.409,.174));
      diffuseColor.rgb*=clamp(.537+mix(vec3(silica),clayTone,.58)*.475,.53,1.94);
    `)
  }
  return mat
}
// A 400 × 200 mm stretcher bond on the retaining portions of a foundation.
// Use a filtered mortar mask, so distant roughcast plinths remain stable.
function blocks(map){
  const mat=new T.MeshStandardMaterial({
    map,bumpMap:map,bumpScale:.0052,roughness:.894,vertexColors:true
  })
  mat.customProgramCacheKey=()=> 'Auckland concrete masonry'
  mat.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
      vec2 metres=vMapUv;
      vec2 raw=metres*vec2(2.5,5.);
      vec2 pixel=clamp(.545*fwidth(raw),vec2(.0001),vec2(.71));
      raw.x+=.5*mod(floor(raw.y),2.);
      vec2 brickId=floor(raw);
      float grit=fract(dot(fract(brickId*vec2(.15661,.29621)),vec2(19.817,38.931)));
      vec2 margin=.5-abs(fract(raw)-.5);
      vec2 joint=smoothstep(vec2(.0125,.025)-pixel,vec2(.0125,.025)+pixel,margin);
      float mask=mix(joint.x*joint.y,1.,smoothstep(.076,.282,max(pixel.x,pixel.y)));
      float lip=1.-smoothstep(.023-pixel.y,.039+pixel.y,abs(fract(raw.y)-.028));
      float pores=texture2D(map,metres*.662).r;
      vec3 blockColour=vec3(.643+.593*pores+.173*grit);
      blockColour*=1.-.181*lip*(1.-smoothstep(.013,.141,pixel.y));
      diffuseColor.rgb*=mix(vec3(.532,.524,.513),blockColour,mask);
    `)
  }
  return mat
}
// Folds on the Hamer Street terminal use real apertures. Repeat a small
// cut sheet with narrow slots, round pinholes and alternating solid ribs.
// The screen is thin enough for the window reveal behind it to stay visible.
function screen(){
  const canvas=document.createElement('canvas')
  canvas.width=128
  canvas.height=768
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#f9f9f9'
  ctx.fillRect(0,0,128,768)
  ctx.fillStyle='#dedede'
  for(let col=0;col<128;col+=16)ctx.fillRect(col,0,1,768)
  ctx.globalCompositeOperation='destination-out'
  for(let j=0;j<48;j++){
    const x=13+7*(j&1),y=8+16*j
    for(let i=0;i<7;i++){
      const u=x+i*15
      if(u>115)continue
      const pitch=(j+Math.abs(i-3))%18
      const r=pitch<3||pitch===16?2.48:5.89
      ctx.beginPath()
      ctx.arc(u,y,r,0,Math.PI*2)
      ctx.fill()
    }
  }
  for(let j=0;j<3;j++){
    ctx.beginPath()
    ctx.roundRect(36,j*256+58,56,132,26)
    ctx.fill()
  }
  const map=new T.CanvasTexture(canvas)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.repeat.set(1/.331,1/1.986)
  map.anisotropy=4
  return new T.MeshStandardMaterial({map,roughness:.485,metalness:.528,vertexColors:true,
    side:T.DoubleSide,alphaTest:.404})
}
// The ASB western block shades its glazing with small folded pieces of
// bronze and aluminium suspended on diagonal wires. Draw one repeatable
// portion in physical scale. Transparent gaps reveal the actual windows.
function veil(){
  const canvas=document.createElement('canvas')
  canvas.width=768
  canvas.height=384
  const c=canvas.getContext('2d')
  c.strokeStyle='#777e7d'
  c.lineWidth=1.36
  for(let i=-9;i<36;i++)for(let d of [-1,1]){
    const x=i*32
    c.beginPath()
    c.moveTo(x,0);c.lineTo(x+192*d,384);c.stroke()
  }
  const colors=[
    ['#6f797a','#28373a'],['#aea499','#534b44'],['#8c8c84','#373d3c'],
    ['#d1cbb7','#746756'],['#968676','#494641'],['#687477','#242f31']
  ]
  for(let i=0;i<=16;i++)for(let j=0;j<12;j++){
    const key=((i%16)+j*19)*17
    const x=(.5+(i%2)*.5+j)*64-16,y=i*24
    const col=colors[Math.floor(3+2.97*Math.sin(key*.766))]
    const tilt=3.57*Math.sin(8.31*key)
    for(let d of [-1,1]){
      c.fillStyle=col[d<0?0:1]
      c.beginPath();c.moveTo(x-26,y)
      c.lineTo(x+4,y+tilt+d*(d<0?11:7.4))
      c.lineTo(x+27,y-tilt);c.lineTo(x+7,y+tilt)
      c.fill()
    }
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.repeat.set(1/7.454,1/3.727)
  map.anisotropy=4
  return new T.MeshStandardMaterial({map,metalness:.296,roughness:.56,
    side:T.DoubleSide,alphaTest:.365})
}
export function finishes(mat){
  // The scanned plaster carries the limewash. The finer mineral normal
  // supplies the broken highlight and grazing relief of a roughcast finish.
  const grit=mat.aggregate?.normalMap?.clone()
  if(grit){
    grit.repeat.set(1.786,1.786)
    mat.roughcast=new T.MeshStandardMaterial({map:mat.plaster.map,normalMap:grit,
      color:mat.plaster.color,roughness:.917,normalScale:new T.Vector2(.86,.86),vertexColors:true})
  }else mat.roughcast=mat.plaster
  mat.joinery=joineryMaterial()
  mat.asbVeil=veil()
  mat.archScreen=screen()
  mat.archBlock=blocks(mat.plaster.map)
  mat.archBrick=bond(mat.brick.map)
  mat.homeBrick=veneerMaterial(mat.plaster.map,mat.brick.map)
  mat.panTiles=finish(true)
  mat.batten=finish(false)
}
