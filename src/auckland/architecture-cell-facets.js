import {facetTag} from './architecture-facet-planes.js'
import {shedBaseStamps,shedFaces} from './architecture-garage-roof-data.js'
import {pairedFaces} from './architecture-paired-data.js'
import {cellFaces} from './architecture-cell-facets-data.js'

// Street tiles and the horizon stream independently. Decode one 1,200 m
// sheet on demand. The second copy of the outline is needed by the
// horizon, which doesn't have access to street geometry.
export function readCellFaces(text){
  if(!text)return
  const data=atob(text)
  let at=0
  function byte(){
    if(at===data.length)throw Error('Truncated roof survey')
    return data.charCodeAt(at++)
  }
  const pair=()=>byte()|(byte()<<8)
  const short=()=>pair()<<16>>16
  const colour=()=>pair()|(byte()<<16)
  const word=()=>(pair()|(pair()<<16))>>>0
  function uint(){
    let n=0
    for(let shift=0;shift<32;shift+=7){
      const b=byte()
      n|=(b&127)<<shift
      if(!(b&128))return n>>>0
    }
    throw Error('Invalid roof survey')
  }
  function delta(){
    const x=uint()
    return (x>>>1)^-(x&1)
  }
  const page=[uint(),uint()]
  while(at<data.length){
    const first=uint(),length=uint(),digest=word(),stamp=word(),id=colour()
    const base=short(),wall=byte(),peak=byte(),lid=colour(),code=byte()
    const palette=[colour(),pair(),byte()]
    const size=byte(),ring=[]
    let x=0,z=0
    for(let i=0;i<size;i++)ring.push(x+=delta(),z+=delta())
    const rise=pair(),groups=byte(),count=groups&15
    const pitch=[facetTag,rise,count]
    for(let i=0;i<count;i++)pitch.push(short(),short(),delta())
    for(let i=0;i<(groups>>4);i++)pitch.push(uint())
    const row=[id,ring,base,wall,peak,lid,code&15,code>>4&7,1,palette,[],[],pitch]
    if(code&128)row.push([short(),short(),short(),short(),short(),short()])
    page.push([first,length,digest,row,stamp])
  }
  return page
}

export function cellFacetPage(i,j){
  return readCellFaces(cellFaces[i+'_'+j])
}

// Both surface generations must support the same house profile.
export function pairedFacetPage(i,j){
  return readCellFaces(pairedFaces[i+'_'+j])
}

// Most garages have the same source ring at every distance. If a street
// sheet carries supplemental pitch data, require its exact signature there
// and the original unpitched signature when reading the plain base sheet.
export function garageFacetPage(i,j,supplement=true){
  const key=i+'_'+j
  const page=readCellFaces(shedFaces[key])
  if(page&&!supplement){
    const stamps=shedBaseStamps[key]
    if(stamps)for(let k=2;k<page.length;k++){
      const row=page[k]
      row[4]=stamps[row[3][0]]??row[4]
    }
  }
  return page
}
