// Estimate *relative* urban emission from NASA's 2016 Black Marble
// composite (Suomi NPP VIIRS, Miguel Román, NASA/GSFC, Joshua Stevens).
// https://science.nasa.gov/svs/black-marble-2016/
// The source display composite supplies relative brightness only.
//   node scripts/survey/sky-weather-urban.mjs /path/to/auckland-2016.png
import {execFileSync} from 'node:child_process'
import {writeFileSync,mkdirSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {join} from 'node:path'
import {toRegion} from '../../src/auckland/archive.js'
import {latLon} from '../../src/auckland/coordinates.js'

const url='https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=VIIRS_Black_Marble&STYLES=&CRS=EPSG:4326&BBOX=-38.4,172.8,-35.2,176.8&WIDTH=960&HEIGHT=768&FORMAT=image/png&TIME=2016-01-01'
if(!process.argv[2]){
  console.log('Download this WMS image',url)
  process.exit(0)
}
const size=256
const width=960,height=768
const rgb=execFileSync('magick',[process.argv[2],'-depth','8','rgb:-'],{maxBuffer:3*width*height+1024})
if(rgb.length!==3*width*height)throw Error('Expected the 960 by 768 WMS crop from '+url)
const grid=Buffer.alloc(size*size)
for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const [lat,lon]=latLon(...toRegion((x+.5-size/2)*1000,(y+.5-size/2)*1000))
  const u=(lon-172.8)*width/4-.5,v=(-35.2-lat)*height/3.2-.5
  let light=0,total=0
  for(let j=Math.floor(v)-3;j<=v+4;j++)for(let i=Math.floor(u)-3;i<=u+4;i++){
    if(i<0||i>=width||j<0||j>=height)continue
    const distance=((i-u)*.371)**2+((j-v)*.463)**2
    const weight=Math.exp(-distance/.71)
    const index=3*(j*width+i)
    // Exclude the dim base cartography and water, then integrate the
    // brighter yellow/white response over each local square kilometre.
    const value=.59*rgb[index]+.41*rgb[index+1]
    const emission=Math.max(0,(value-26)/229)
    light+=weight*emission**1.45
    total+=weight
  }
  grid[x+y*size]=Math.round(255*light/Math.max(1,total))
}
const target=process.argv[3]||'public/assets/atmosphere'
mkdirSync(target,{recursive:true})
const bytes=gzipSync(grid,{level:9})
writeFileSync(join(target,'urban.bin'),bytes)
console.log('Urban night emission',bytes.length,'compressed bytes')

