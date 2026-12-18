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
