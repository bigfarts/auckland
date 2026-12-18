// Calibrate low-angle scattering, thin cirrus and low stratus from CC0
// HDR panoramas. Greg Zaal, Sergej Majboroda, Jarod Guest, Poly Haven.
//   https://polyhaven.com/a/qwantani_sunrise_puresky
//   https://polyhaven.com/a/rocky_ridge_puresky
//   https://polyhaven.com/a/overcast_soil_puresky
// Run from the project root with ImageMagick and the downloaded .hdr files
//   node scripts/survey/sky-weather.mjs /path/to/hdrs
import {execFileSync} from 'node:child_process'
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'
const source=process.argv[2]||'scripts/data'
const target=process.argv[3]||'public/assets/atmosphere'
mkdirSync(target,{recursive:true})
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
function smooth(a,b,x){
  const t=clamp((x-a)/(b-a),0,1)
  return t*t*(3-2*t)
}
function hemisphere(name,n){
  const w=4096,h=w/4
  const args=[join(source,name+'.hdr'),'-gravity','North','-crop',n+'x'+n/4+'+0+0','+repage',
    '-filter','Box','-resize',w+'x'+h+'!','-define','quantum:format=floating-point','-depth','32','-endian','LSB','rgb:-']
  const bytes=execFileSync('magick',args,{maxBuffer:w*h*13})
  const pixels=new Float32Array(bytes.buffer,bytes.byteOffset,w*h*3)
  let sun=0
  for(let key=3;key<pixels.length;key+=3)if(pixels[key]>pixels[sun])sun=key
  const azimuth=(sun/3%w+.5)/w,elevation=(h-.5-Math.floor(sun/(3*w)))*360/w
  console.log(name,'solar origin',azimuth,elevation)
  return {pixels,azimuth,elevation,w,h}
}
function save(name,b,w,h,mode,extra=[]){
  execFileSync('magick',['-size',w+'x'+h,'-depth','8',mode+':-','-strip',...extra,join(target,name)],{input:b})
}
function clearDawn(){
  const {pixels,azimuth,w,h}=hemisphere('qwantani_sunrise_puresky_4k',4096)
  const width=160,height=96
  const values=Buffer.alloc(width*height*3)
  // Exploit left/right symmetry about the solar vertical. Squared angles
  // put more samples near the horizon and glare. Average both sides of
  // that vertical, discarding the photosphere itself.
  function sample(a,e,c){
    const i=Math.round((azimuth+a/360)*w-.5+w)%w
    const j=clamp(Math.round(h-.5-e*w/360),0,h-1)
    const start=3*(j*w+i)
    return pixels[start]>140?0:pixels[start+c]
  }
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const a=180*((i+.5)/width)**2
    const e=90*((j+.5)/height)**2
    for(let k=0;k<3;k++){
      let sum=0,count=0
      for(let x=-3;x<=3;x++)for(let y=-3;y<=3;y++){
        const da=x*(.068+.0056*a),de=y*(.071+.009*e)
        for(const side of [-1,1]){
          const v=sample(side*(a+da),e+de,k)
          if(v>0){sum+=Math.log2(v);count++}
        }
      }
      const log=count?sum/count:[5.82,3.4,.5][k]
      values[3*(j*width+i)+k]=Math.round(clamp((log+2)*255/9,0,255))
    }
  }
  save('sunrise.png',values,width,height,'rgb')
}
// Repeated box filters approximate a Gaussian without reducing the
// fidelity of fine structure. Wrap at north, reflect at poles/horizon.
function blur(a,w,h,radius){
  const b=new Float32Array(a.length)
  const span=2*radius+1
  const row=y=>w*(y<0?-1-y:y>=h?2*h-y-1:y)
  for(let pass=0;pass<3;pass++){
    for(let j=0;j<h;j++){
      const first=j*w
      let sum=0
      for(let i=-radius;i<=radius;i++)sum+=a[first+(w+i)%w]
      for(let i=0;i<w;i++){
        b[first+i]=sum/span
        sum+=a[first+(i+radius+1)%w]-a[first+(w+i-radius)%w]
      }
    }
    for(let i=0;i<w;i++){
      let sum=0
      for(let j=-radius;j<=radius;j++)sum+=b[i+row(j)]
      for(let j=0;j<h;j++){
        a[i+j*w]=sum/span
        sum+=b[i+row(j+radius+1)]-b[i+row(j-radius)]
      }
    }
  }
  return a
}
function ice(){
  const {pixels,azimuth,elevation,w,h}=hemisphere('rocky_ridge_puresky_8k',8192)
  const log=new Float32Array(w*h),out=Buffer.alloc(w*h)
  for(let i=0;i<log.length;i++)log[i]=Math.log2(.001+.73*pixels[3*i]+.27*pixels[3*i+2])
  const broad=blur(log.slice(),w,h,46)
  const fine=blur(log.slice(),w,h,8)
  for(let i=0;i<log.length;i++){
    const a=360*((i%w+.5)/w-azimuth),e=(h-.5-Math.floor(i/w))*360/w
    const sun=smooth(2,12,Math.hypot(a,e-elevation))
    const rim=smooth(1.5,8.5,e)*(1-smooth(77,90,e))
    const residual=.74*(log[i]-broad[i])+.4*(log[i]-fine[i])
    out[i]=Math.round(128+127*clamp(2.57*residual,-1,1)*rim*sun)
  }
  save('cirrus.webp',out,w,h,'gray',['-quality','77'])
}
// Deproject a textured overcast onto a horizontal, periodic cloud
// sheet. Subtract broad illumination before projecting to preserve the
// spatial detail of transmissivity without baking in a solar direction.
function stratus(){
  const {pixels,w,h}=hemisphere('overcast_soil_puresky_4k',4096)
  const luma=new Float32Array(w*h)
  for(let i=0;i<luma.length;i++){
    const k=i*3
    luma[i]=Math.log2(.00001+.2126*pixels[k]+.7152*pixels[k+1]+.0722*pixels[k+2])
  }
  const broad=blur(luma.slice(),w,h,119)
  const middle=blur(luma.slice(),w,h,39)
  const small=blur(luma.slice(),w,h,9)
  for(let i=0;i<luma.length;i++){
    const l=luma[i]
    luma[i]=.43*(l-broad[i])+.45*(l-middle[i])+.57*(l-small[i])
  }
  const mix=(a,b,k)=>a+(b-a)*k
  function sample(x,z){
    const phi=Math.atan2(z,x),alt=Math.atan2(1,5.81*Math.hypot(x,z))
    const u=(.5+phi/(2*Math.PI))*w-.5
    const v=clamp(h-alt*w/(2*Math.PI)-.5,0,h-1.001)
    const i=Math.floor(u),j=Math.floor(v),t=u-i
    const k=j*w+(i+w)%w,p=j*w+(i+1)%w
    return mix(mix(luma[k],luma[p],t),mix(luma[k+w],luma[p+w],t),v-j)
  }
  // Overlap adjacent projections at their grazing edges. The result
  // is periodic in both wind directions with no jump in gradient.
  const size=1536,field=new Float32Array(size*size)
  let sum=0,sq=0
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size
    const s=smooth(.327,.673,u),t=smooth(.327,.673,v)
    const value=mix(mix(sample(u,v),sample(u-1,v),s),mix(sample(u,v-1),sample(u-1,v-1),s),t)
    field[x+size*y]=value
    sum+=value
    sq+=value*value
  }
  const mean=sum/field.length,sd=Math.sqrt(sq/field.length-mean*mean)
  const out=Buffer.alloc(field.length)
  for(let i=0;i<out.length;i++)out[i]=Math.round(128+115*Math.tanh(.41*(field[i]-mean)/sd))
  save('stratus.webp',out,size,size,'gray',['-quality','82'])
}
clearDawn()
ice()
stratus()
