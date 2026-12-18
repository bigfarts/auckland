// Downsample measured surface brightness for sky rendering. Derived from
// NASA's Scientific Visualization Studio data by Ernie Wright (NASA/GSFC).
// https://science.nasa.gov/svs/deep-star-maps-2020/
// https://science.nasa.gov/svs/cgi-moon-kit/
// Use celestial, J2000, Milky Way 4K EXR and the 2K colour JPG
//   node scripts/survey/sky-weather-heavens.mjs /path/to/maps
import {join} from 'node:path'
import {readFileSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {EXRLoader} from 'three/addons/loaders/EXRLoader.js'
import {FloatType} from 'three'

const source=process.argv[2]||'scripts/data'
const target=process.argv[3]||'public/assets/atmosphere'
mkdirSync(target,{recursive:true})
const buffer=readFileSync(join(source,'milkyway_2020_4k.exr'))
const linear=new EXRLoader().setDataType(FloatType).parse(
  buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.byteLength))
const {width:w,height:h,data}=linear
if(w!==4096||h!==2048||data.length!==4*w*h)throw Error('Expected a celestial 4K EXR')
const output=Buffer.alloc(w*h)
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  // EXRLoader returns the south pole first. Store the north pole first
  // to share orientation and the one-channel GPU format with the Moon.
  const i=4*((h-1-y)*w+x)
  const diffuse=.25*data[i]+.63*data[i+1]+.12*data[i+2]
  output[y*w+x]=Math.round(255*Math.sqrt(Math.min(1,diffuse*1.56)))
}
execFileSync('magick',['-size',w+'x'+h,'-depth','8','gray:-','-resize','1536x768!',
  '-strip','-quality','77',join(target,'galaxy.webp')],{input:output})
execFileSync('magick',[join(source,'lroc_color_2k.jpg'),'-resize','512x256!','-colorspace','Gray',
  '-depth','8','-strip','-quality','90',join(target,'lunar.webp')])

