// One backwards-compatible JPEG, with a full-resolution, three-channel
// gain map. Both ISO 21496-1 readers and older Ultra HDR / XMP readers
// reference the same secondary image. White has two stops of headroom.
// Compact sRGB v4 profile in src/srgb.icc. Keep the metadata synchronous.
const profile='data:application/vnd.iccprofile;base64,AAAB4GxjbXMEIAAAbW50clJHQiBYWVogB+IAAwAUAAkADgAdYWNzcE1TRlQAAAAAc2F3c2N0cmwAAAAAAAAAAAAAAAAAAPbWAAEAAAAA0y1oYW5keem/Vlo+AbaDI4VVRvdPqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKZGVzYwAAAPwAAAAkY3BydAAAASAAAAAid3RwdAAAAUQAAAAUY2hhZAAAAVgAAAAsclhZWgAAAYQAAAAUZ1hZWgAAAZgAAAAUYlhZWgAAAawAAAAUclRSQwAAAcAAAAAgZ1RSQwAAAcAAAAAgYlRSQwAAAcAAAAAgbWx1YwAAAAAAAAABAAAADGVuVVMAAAAIAAAAHABzAFIARwBCbWx1YwAAAAAAAAABAAAADGVuVVMAAAAGAAAAHABDAEMAMAAAWFlaIAAAAAAAAPbWAAEAAAAA0y1zZjMyAAAAAAABDD8AAAXd///zJgAAB5AAAP2S///7of///aIAAAPcAADAcVhZWiAAAAAAAABvoAAAOPIAAAOPWFlaIAAAAAAAAGKWAAC3iQAAGNpYWVogAAAAAAAAJKAAAA+FAAC2xHBhcmEAAAAAAAMAAAACZmkAAPKnAAANWQAAE9AAAApb'

const bytes=str=>new TextEncoder().encode(str)
function words(...values){
  const data=new DataView(new ArrayBuffer(4*values.length))
  for(let i=0;i<values.length;i++)data.setUint32(i*4,values[i])
  return new Uint8Array(data.buffer)
}
function marker(tag,...parts){
  const size=parts.reduce((sum,p)=>sum+p.length,2)
  if(size>65535)throw Error('Oversize JPEG marker')
  const data=new Uint8Array(size+2)
  data.set([255,tag,size>>8,size&255])
  let at=4
  for(const p of parts){data.set(p,at);at+=p.length}
  return data
}

const isoID=bytes('urn:iso:std:iso:ts:21496:-1\0')
const version=words(0)
const baseISO=marker(226,isoID,version)
// One set of rational numbers applies equally to R, G and B. Use the
// primary profile for both, forward direction, individual denominators.
const boostISO=marker(226,isoID,version,[0x40],words(
  0,1,2,1, // base and alternate headroom
  0,1,2,1,1,1, // log2 range and gamma
  1,64,1,64 // offsets
))

function metadata(properties,body=''){
  const xml='<?xpacket begin="\ufeff" id="W5M0MpCehiHzreSzNTczkc9d"?>'+
    '<x:xmpmeta xmlns:x="adobe:ns:meta/">'+
    '<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">'+
    '<rdf:Description rdf:about="" xmlns:hdrgm="http://ns.adobe.com/hdr-gain-map/1.0/" '+
    'hdrgm:Version="1.0" '+properties+'>'+body+'</rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="r"?>'
  return marker(225,bytes('http://ns.adobe.com/xap/1.0/\0'+xml))
}
const boostXMP=metadata('hdrgm:BaseRenditionIsHDR="False" hdrgm:GainMapMin="0" '+
  'hdrgm:GainMapMax="2" hdrgm:Gamma="1" hdrgm:OffsetSDR="0.015625" hdrgm:OffsetHDR="0.015625" '+
  'hdrgm:HDRCapacityMin="0" hdrgm:HDRCapacityMax="2"')
function baseXMP(size){
  // Some XMP readers treat a slash in the nested attribute as the
  // end of the tag. XML decodes this character reference to image/jpeg.
  const row=(type,attrs='')=>'<rdf:li rdf:parseType="Resource"><Container:Item Item:Mime="image&#47;jpeg" '+
    'Item:Semantic="'+type+'"'+attrs+'/></rdf:li>'
  return metadata('xmlns:Container="http://ns.google.com/photos/1.0/container/" '+
    'xmlns:Item="http://ns.google.com/photos/1.0/container/item/"',
    '<Container:Directory><rdf:Seq>'+row('Primary')+row('GainMap',' Item:Length="'+size+'"')+
    '</rdf:Seq></Container:Directory>')
}

// MP offsets are relative to the TIFF header, except the zero sentinel
// for the primary. The TIFF directory has three 12-byte records.
function directory(size,remaining,secondary){
  return marker(226,bytes('MPF\0MM\0*'),words(8),[0,3],
    words(0xb0000007,4,0x30313030,0xb0010004,1,2,0xb0020007,32,50,0),
    words(0x030000,size,0,0,0,secondary,remaining+82,0))
}
async function header(blob){
  const a=new Uint8Array(await blob.slice(0,65536).arrayBuffer())
  if(a[0]!==255||a[1]!==216)throw Error('Expected a JPEG stream')
  let icc=false,start=2
  while(a[start]===255&&a[start+1]>=224&&a[start+1]<=239){
    if(a[start+1]===226&&a[start+4]===73&&a[start+5]===67&&a[start+6]===67)icc=true
    start+=2+256*a[start+2]+a[start+3]
  }
  return {start,icc}
}
export async function dualJPEG(sdr,boost){
  const {start,icc}=await header(sdr)
  const aux=(await header(boost)).start
  const second=new Blob([boost.slice(0,aux),boostXMP,boostISO,boost.slice(aux)])
  const preamble=[sdr.slice(0,start)]
  if(!icc){
    // CC0 compact sRGB v4 profile, only for encoders omitting an ICC.
    const rgb=Uint8Array.from(atob(profile.split(',')[1]),c=>c.charCodeAt(0))
    preamble.push(marker(226,bytes('ICC_PROFILE\0'),[1,1],rgb))
  }
  preamble.push(baseXMP(second.size),baseISO)
  const prefix=new Blob(preamble)
  const tail=sdr.slice(start)
  const index=directory(prefix.size+90+tail.size,tail.size,second.size)
  return new Blob([prefix,index,tail,second],{type:'image/jpeg'})
}
