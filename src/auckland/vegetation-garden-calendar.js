// Deciduous beds and raised garden flowers vary with the same Auckland
// calendar as the tree canopy. Timing is indicative, not an observation
// for a particular garden. NZPCN documents the summer agapanthus, flax
// and toetoe spikes. Scarlet sage follows Auckland Botanic Gardens.
// Mophead blooms hang on as dry bracts until pruning (Tui garden guide).
import {clamp} from './world.js'

export const habit={
  agapanthus:1,mophead:2,scarlet:3,pairedLeaves:4,plume:5,flax:6,
  camellia:7,meyer:8,citrusBloom:9,karamu:10,hebe:11,crane:12,cordyline:13
}

// A stalk or flower opens from its attachment to the plant. Keep each
// attachment identical across its faces, the three levels and the sun
// pass. Pack its local coordinates into the existing two float UVs so
// an ordinary unmarked frond doesn't need another vertex attribute.
// Each coordinate is 9 bits. The original UVs keep 6 bits per axis.
const quantise=x=>clamp(Math.round(x),0,511)
export function seasonalPart(g,from,kind,anchor){
  const x=quantise(anchor.x*40+256),z=quantise(anchor.z*40+256),y=quantise(anchor.y*40+60)
  const uBase=kind*32768+x,vBase=z*512+y
  for(let j=from;j<g.uv.length;j+=2){
    const u=g.uv[j]<0?0:1+Math.round(62*clamp(g.uv[j],0,1))
    const v=Math.round(63*clamp(g.uv[j+1],0,1))
    g.uv[j]=-uBase-u*512
    g.uv[j+1]=vBase+v*262144
  }
}

// Anchor all marked vertices together, including their shadow, and do
// not collapse the supporting woody stem when last year's heads dry.

export function seasonalGarden(s,mat){
  s.uniforms.gardenDay=mat.weather?.canopyDay||{value:46}
}
