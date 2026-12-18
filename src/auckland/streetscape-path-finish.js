// The two-bit surface group in the published street sheets predates
// separate bitumen paths. Keep the map, bridge flags and path widths
// untouched. Decode the sorted ID differences once for both atlases.
import source from './streetscape-bitumen.js'

function read(source){
  const raw=atob(source),ways=new Set()
  let id=0
  for(let i=0;i<raw.length;){
    let digit,scale=1
    do{
      digit=raw.charCodeAt(i++)
      id+=(digit&127)*scale
      scale*=128
    }while(digit>=128)
    ways.add(id)
  }
  return ways
}

// D8/FF selects compact asphalt on the walking plane, separate from
// the wider ED/FF road yards and parking courts.
export const bitumenPath='#00d8ff'

const sealed=read(source)
export function sealedPath(id,k,flags){
  return k>=10&&k<=15&&k!==14&&!(flags&6)&&!(flags>>10&3)&&sealed.has(id)
}
