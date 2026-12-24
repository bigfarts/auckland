// node scripts/auckland/vegetation-profiles.mjs --check
// Regenerate without --check after changing the geometry of a listed form.
// These are support functions of the models in their local metre frame.
// Measuring them here avoids constructing any of their meshes in workers.
import {readFileSync,writeFileSync} from 'node:fs'
import {crown} from '../../src/auckland/vegetation-growth.js'
import {plant,gardenForms} from '../../src/auckland/vegetation-flora.js'

const output=new URL('../../src/auckland/vegetation-profiles.js',import.meta.url)
const forms=[
  'broad','plane','verge','lime','bush','coast','rock','thicket','avenue',
  'road-trailing','road-broad','road-plane','road-verge','road-lime','road-bush','road-coast',
  'road-rock','road-thicket','road-avenue','road-standard','road-young',
  'pine','pineGrove','norfolk','norfolkTall','cedar','fig','kauri','poplar','podocarp',
  'vault0','vault1','vault2','vault3','vault4','vault5',
  'shrub','scrub','karamu','horoeka','fern','mamaku','ti','tiRosette','tiYoung','tiTall','topiary',
  'nikau','nikauYoung','palm','fan','fanCompact','fanTall','plume'
]
const angles=16,tiers=24
const normals=Array.from({length:angles},(_,k)=>{
  const theta=2*Math.PI*k/angles
  return [Math.cos(theta),Math.sin(theta)]
})
function envelope(form){
  const make=gardenForms.has(form)?plant:crown
  const peak=new Float32Array(angles*tiers)
  const cache=new Map()
  for(const level of [0,1,2]){
    for(const [mesh,material] of make(form,level,cache)){
      // At long range a smaller number of enlarged sprays preserve
      // canopy area. Their transparent margins are not solid branches.
      const extent=material.startsWith('treeWood')?1:[.984,.941,.836][level]
      const p=mesh.attributes.position.array
      for(let i=0;i<p.length;i+=3){
        if(p[i+1]<0)continue
        const x=p[i]*extent,z=p[i+2]*extent
        const k=Math.min(tiers-1,Math.floor(p[i+1]*2))*angles
        for(let j=0;j<angles;j++){
          const n=normals[j]
          const d=x*n[0]+z*n[1]
          if(d>peak[k+j])peak[k+j]=d
        }
      }
    }
  }
  // One sample per half-metre and 22.5 degrees. Quantisation error is
  // at most 1/64 m before scaling by the measured radii.
  return Buffer.from(peak.map(v=>Math.min(255,Math.round(v*32)))).toString('base64')
}

const lines=[
  '// From scripts/auckland/vegetation-profiles.mjs. Check with --check.',
  '// 16 outward supports per half metre, in units of 1/32 model metre.',
  'export const profiles={',
  ...forms.map(name=>'  '+JSON.stringify(name)+':'+JSON.stringify(envelope(name))+','),
  '}',''
]
const source=lines.join('\n')
if(process.argv.includes('--check')){
  if(readFileSync(output,'utf8')!==source){
    console.error('Vegetation profiles changed. Run node scripts/auckland/vegetation-profiles.mjs')
    process.exitCode=1
  }
}else writeFileSync(output,source)
if(!process.exitCode)console.log(forms.length+' vegetation profiles, '+angles*tiers+' support samples each.')
