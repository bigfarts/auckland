// Package the lidar survey separately so the site viewer only decodes
// roofs with a verified stamp. Inputs and outputs are ordinary JSON/ESM.
import {readFileSync,writeFileSync} from 'node:fs'
const [packet,stamps,output]=process.argv.slice(2)
const read=name=>JSON.parse(readFileSync(name,'utf8'))
const data=read(packet),keys=read(stamps)
let rows="// Derived from LINZ Auckland 2024 LiDAR, CC BY 4.0. Metres in the viewer grid.\n"
rows+="export const cupolas={\n"
for(const [id,profiles] of Object.entries(data)){
  if(!Number.isInteger(keys[id])||!profiles.length)throw Error('Incomplete survey '+id)
  rows+='  '+JSON.stringify(id)+':['+keys[id]+',\n'
  for(const p of profiles){
    const [x,z,angle,w,d,ledge,rim,tip,profile,mast,bands]=p
    if(!(ledge<rim&&rim<tip&&profile.length>=3&&w>0&&d>0&&
       [x,z,angle,...profile.flat(),...bands.flat(),...mast||[]].every(Number.isFinite)))
      throw Error('Invalid crown '+id)
    rows+='    '+JSON.stringify(p)+',\n'
  }
  rows+='  ],\n'
}
writeFileSync(output,rows+'}\n')
