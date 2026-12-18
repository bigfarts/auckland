import * as T from '../../vendor/three/three.module.js'

// Original procedural colours and stars for the waterfront sports surface.
// Silo Park, Te Ara Tukutuku, opened March 2024. The court layout,
// lettering, 150+ whetū and land/sea palette are recorded in the project
// notes from Eke Panuku and Parklife. No reference imagery is embedded.
// https://parklife.co.nz/projects/silo-park-basketball-courts
function courtInk(){
  const canvas=document.createElement('canvas')
  canvas.width=2048
  canvas.height=1280
  const g=canvas.getContext('2d',{alpha:false})
  g.scale(canvas.width/53,canvas.height/32)
  g.fillStyle='#274e70'
  g.fillRect(0,0,53,32)
  function band(y,phase,fill){
    g.beginPath()
    g.moveTo(-1,34)
    for(let i=-2;i<=110;i++){
      const x=i*.5
      const swell=2.06*Math.sin(.17*x+phase)+.94*Math.sin(.362*x+1.07*phase)
      g.lineTo(x,y-.173*x+swell)
    }
    g.lineTo(56,34)
    g.fillStyle=fill
    g.fill()
  }
  band(10.2,-.74,'#356f90')
  band(14.7,-1.49,'#519eb2')
  band(17.94,-1.12,'#90bcc6')
  band(20.1,-1.66,'#c7d9d8')
  band(22.03,.03,'#e7e9d3')
  band(24.6,1.1,'#c2d676')
  band(26.8,.96,'#7db559')
  band(29.02,1.78,'#548f5c')
  band(31.46,.35,'#337158')
  const marking='#efede2'
  g.lineWidth=.076
  g.strokeStyle=marking
  g.fillStyle=marking
  function line(x,y,u,v){
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
  }
  function arc(x,y,r,a=0,b=Math.PI*2){
    g.beginPath();g.arc(x,y,r,a,b);g.stroke()
  }
  for(let k=0;k<3;k++){
    const x=9.5+k*17
    g.strokeRect(x-7.5,2,15,28)
    line(x-7.5,16,x+7.5,16)
    arc(x,16,k?1.8:3)
    for(const sign of [-1,1]){
      g.save()
      g.translate(x,16-14*sign)
      g.scale(1,sign)
      if(!k)arc(0,0,6,0,Math.PI)
      else{
        g.strokeRect(-2.45,0,4.9,5.8)
        const z=1.575+Math.sqrt(6.75**2-6.6**2),a=Math.acos(6.6/6.75)
        line(-6.6,0,-6.6,z);line(6.6,0,6.6,z)
        arc(0,1.575,6.75,a,Math.PI-a)
        arc(0,1.575,1.25,0,Math.PI)
        line(-1.25,.183,-1.25,1.575)
        line(1.25,.183,1.25,1.575)
      }
      g.restore()
    }
  }
  g.textAlign='center'
  g.textBaseline='middle'
  for(const [x,s] of [[18,'TE ARA TUKUTUKU'],[35,'BINDING LAND AND SEA']]){
    g.save()
    g.translate(x,16);g.rotate(-Math.PI/2)
    g.scale(.01,.01)
    g.font='900 123px Arial, sans-serif'
    g.fillText(s,0,0,1734)
    g.restore()
  }
  // Small groups of stars rather than one repeating tile.
  let seed=340221
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  for(const [x,y] of [[12,9],[15.1,11],[21.6,6.4],[21.2,11],[24.2,12.5],
    [27.2,13.4],[20.4,16.3],[21.2,23.7],[24,24.6],[32.6,25.3],[35.8,26.6],
    [37.5,4.4],[40.1,5.8],[39.2,9.7],[41.5,11.9],[46.4,14.1],[48.8,16.9],
    [49.1,19.6],[39.1,23.8],[40.1,26.2],[45.2,26.6],[46.8,28.3],[5,20.9]]){
    for(let i=0;i<7;i++){
      const t=6.28*i/6.478,d=i?.48+.498*rnd():0
      const h=i?.137+.071*rnd():.218,u=x+d*Math.cos(t),v=y+d*Math.sin(t)
      g.beginPath()
      for(let k=0;k<8;k++){
        const r=k&1?.27*h:h
        g.lineTo(u+Math.cos(.25*Math.PI*k)*r,v+Math.sin(.25*Math.PI*k)*r)
      }
      g.fill()
    }
  }
  const ink=new T.CanvasTexture(canvas)
  ink.colorSpace=T.SRGBColorSpace
  ink.anisotropy=8
  return ink
}

// The atlas is allocated only on first draw near the park. Reuse the
// existing fine-grain road normal, at a much smaller relief for acrylic.
export function courtMaterial(mat){
  const m=new T.MeshStandardMaterial({map:mat.road.map,normalMap:mat.road.normalMap,
    normalScale:new T.Vector2(.167,.167),roughness:.838,vertexColors:true,side:T.DoubleSide})
  let ink
  m.customProgramCacheKey=()=> 'Silo Park court'
  m.onBeforeCompile=s=>{
    s.uniforms.courtInk={value:ink??=courtInk()}
    s.vertexShader='varying vec2 courtUV;\n'+s.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      courtUV=uv;
      vMapUv=uv*vec2(15.81,9.55);
      #ifdef USE_NORMALMAP
        vNormalMapUv=vMapUv;
      #endif
    `)
    s.fragmentShader='varying vec2 courtUV;\nuniform sampler2D courtInk;\n'+
      s.fragmentShader.replace('#include <map_fragment>',`
        vec2 tiledUV=clamp(courtUV,0.,1.);
        vec3 pattern=texture2D(courtInk,tiledUV).rgb;
        float fleck=texture2D(map,vMapUv).r;
        if(courtUV.x>2.){
          // Perforated powder-coated sheet, fading into a solid colour
          // below the scale at which the holes are individually visible.
          vec2 z=(courtUV-vec2(3.,0.))*78.;
          float detail=1.-smoothstep(.16,.7,length(fwidth(z)));
          float d=length(fract(z)-.5);
          if(detail>.62&&d<.282)discard;
          diffuseColor.rgb*=.69+.2*detail;
        }else{
          if(any(notEqual(courtUV,tiledUV)))discard;
          diffuseColor.rgb*=pattern*(.731+.58*fleck);
        }
      `)
  }
  return m
}
