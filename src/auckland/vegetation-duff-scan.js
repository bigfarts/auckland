import {jitterSeed} from './world.js'

// Low memory mode has no instanced plants at the feet and does not
// request either woodland scan. Seed the existing low resolution turf
// with a tiling scattering of dry twigs, paired leaves and darker veins.
function scatter(g,n,image){
  g.setTransform(1,0,0,-1,0,n)
  g.drawImage(image,0,0,n,n)
  const rnd=jitterSeed(89117)
  const palette=['#665439','#875931','#64563a','#657040','#897940','#ba9459']
  g.lineCap='round'
  for(let i=0;i<283;i++){
    const x=rnd(0,n),y=rnd(0,n),angle=rnd(0,6.283)
    const length=n*rnd(.026,.081),width=length*rnd(.113,.246)
    const c=palette[Math.floor(rnd(0,palette.length))]
    const cosine=Math.cos(angle),sine=Math.sin(angle)
    const repeatX=x<length?n:x>n-length?-n:0
    const repeatY=y<length?n:y>n-length?-n:0
    for(let j=0;j<=(repeatX?1:0);j++)for(let k=0;k<=(repeatY?1:0);k++){
      g.setTransform(cosine,sine,-sine,cosine,x+j*repeatX,y+k*repeatY)
      if(i%3){
        g.beginPath()
        g.moveTo(-.49*length,0)
        g.bezierCurveTo(-.16*length,1.193*width,.27*length,.917*width,.5*length,0)
        g.bezierCurveTo(.24*length,-.519*width,-.25*length,-1.361*width,-.49*length,0)
        g.fillStyle=c
        g.fill()
        g.strokeStyle='rgba(38,27,11,.364)'
        g.lineWidth=1.273
        g.stroke()
      }
      g.beginPath()
      g.moveTo(-.59*length,.47)
      g.lineTo(-.18*length,0)
      g.lineTo(.21*length,-.831)
      g.lineTo(.473*length,-.284)
      g.lineWidth=i%3?.742:1.789
      g.strokeStyle=i%3?'rgba(189,149,92,.714)':'rgba(79,62,44,.769)'
      g.stroke()
    }
  }
}

// CC0, Rob Tuytel / Poly Haven. The two 2 m scans are independent.
// One has fine needles and seed fragments, the other has moss, fallen
// twigs and larger leaf matter. The forest is not a map of species.
// Reuse unoccupied alpha bytes of three existing terrain samples so
// neither the texture size nor the number of samplers changes.
export function packDuff(pixels,g,n,mat){
  const lite=!mat.forest01||!mat.forest03
  if(lite&&!mat.lawn?.map?.image)return
  const size=n*n*4
  g.setTransform(1,0,0,-1,0,n)
  if(lite)scatter(g,n,mat.lawn.map.image)
  else g.drawImage(mat.forest01,0,0,n,n)
  let source=g.getImageData(0,0,n,n).data
  for(let j=0;j<size;j+=4){
    pixels[6*size+j+3]=source[j]
    pixels[3*size+j+3]=source[j+1]
  }
  if(!lite){
    g.drawImage(mat.forest03,0,0,n,n)
    source=g.getImageData(0,0,n,n).data
  }
  for(let j=0;j<size;j+=4)pixels[10*size+j+3]=source[j+1]
  delete mat.forest01
  delete mat.forest03
}

// The three samples are already taken at close to the physical
// frequency of the scans, in two orientations. Reconstruct the ochre
// and olive differences from the measured red / green. Use intensity
// alone for fine dry needles, and the colour in the soil beneath them.
export const deepLitter=`
  if(basalt<1.&&wetland<1.){
    vec3 dry=sRGBTransferEOTF(vec4(mossSample.aaa,1.)).rgb;
    vec3 scrub=sRGBTransferEOTF(vec4(soilSample.a,earthNormal.a,
      .391*soilSample.a+.361*earthNormal.a,1.)).rgb;
    vec3 straw=dry*vec3(.913,.681,.413);
    vec3 matter=scrub*vec3(.814,.674,.467);
    float dampness=smoothstep(.391,1.037,humus+.133*matting.g-.132*earth.g);
    float mulch=smoothstep(.271,.733,
      flecks(xz*.167+humus*.071)+.258*low-.119*matting.g);
    vec3 patchwork=mix(matter,straw,mulch);
    // Gather leaves into warm dry patches interrupted by pockets of
    // green moss and exposed loam. Suppress the bright dry fragments
    // on basalt outcrops and the damp approaches to tidal swamps.
    float raw=dot(patchwork,vec3(.26,.64,.10));
    float opening=smoothstep(.077,.239,raw+.054*leafBreaks-.117*dampness);
    float fraction=(.694+.229*opening-.311*dampness)*(1.-wetland)*(1.-basalt);
    patchwork*=mix(vec3(.993,.874,.846),vec3(.448,.612,.541),dampness);
    patchwork*=.851+.331*leafBreaks+.237*earth.g;
    organic=mix(organic,patchwork,fraction);
    // Perspective-correct relief from the scan's small highlights.
    // Use a bounded gradient in local survey coordinates so a grazing
    // angle, an LOD edge or an almost vertical bank cannot produce a
    // non-finite normal. The measured soil still carries the long relief.
    vec2 sx=dFdx(xz),sz=dFdy(xz);
    float det=sx.x*sz.y-sx.y*sz.x;
    vec2 rise=dFdx(raw)*vec2(sz.y,-sz.x)+dFdy(raw)*vec2(-sx.y,sx.x);
    vec2 reliefDelta=rise*sign(det)/max(.00000031,abs(det));
    float soften=1.-smoothstep(.007,.031,length(sx)+length(sz));
    earthSlope-=clamp(.00417*reliefDelta,-.41,.41)*fraction*soften;
  }
`
