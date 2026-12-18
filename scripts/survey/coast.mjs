// Pack each lithology into one layer in the ground texture array. No
// additional WebGL texture units are needed. See public/credits.txt.
// Inputs are the unmodified 2K JPG files from Poly Haven.
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
import {mkdir} from 'node:fs/promises'
const source=process.argv[2]
if(!source)throw Error('Supply the directory containing the four sets of coastal source scans')
const destination=process.argv[3]||'public/assets/detail'
await mkdir(destination,{recursive:true})
const n=2048**2
function read(name,kind,format='rgb'){
  const data=execFileSync('magick',[join(source,name+'_'+kind+'_2k.jpg'),'-depth','8',format+':-'],{maxBuffer:n*4})
  if(data.length!==n*(format==='rgb'?3:1))throw Error('Expected 2048px square input for '+name)
  return data
}
const height=Buffer.allocUnsafe(n*3)
function save(name,bytes){
  execFileSync('magick',['-size','2048x2048','-depth','8','rgb:-','-resize','1536x1536',
    '-sampling-factor','4:4:4','-quality','88',join(destination,name+'.jpg')],{input:bytes})
}
const byte=x=>Math.min(255,Math.max(0,Math.round(x)))
for(const [name,light,yBase,hBase,gain,axis] of [
  ['cliff_side',87,103,147,1.83,0],['seaside_rock',63,128,162,6.9,1],
  ['sand_02',85,128,132,1.96,2],['coast_sand_01',116,129,141,1.52,-1]
]){
  const colour=read(name,'diff'),normal=read(name,'nor_gl')
  const ao=read(name,'ao','gray'),depth=read(name,'disp','gray')
  for(let i=0;i<n;i++){
    const p=i*3
    const y=colour[p]*.259+colour[p+1]*.647+colour[p+2]*.094
    const grain=(depth[i]-hBase)*gain
    if(axis>=0)height[p+axis]=byte(127+grain)
    normal[p+1]=byte(normal[p+1]-yBase+128)
    // Surface rays from a continuous region of sky. A small fraction of
    // the residual encodes erosion of the high points with salt and wear.
    normal[p+2]=byte(127*y/light*(.381+.619*ao[i]/240)+grain*.121)
  }
  save(name,normal)
}
save('coast_depth',height)
