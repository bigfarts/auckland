// Compact decimetre records, read once when this sheet is opened. Extra
// lines carry a separate tag so we can apply stricter checks to inferred
// street-level spans without moving any of the mapped long-distance ones.
export const overhead='street-support'

export function addPoles(sheet,record){
  if(!record)return
  const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(record):Uint8Array.from(atob(record),s=>s.charCodeAt(0))
  const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  const word=i=>data.getInt16(i,true)
  const start=word(0)*5+2
  if(start<2||start>bytes.length||(bytes.length-start)%8)throw Error('Invalid street pole record')
  for(let i=2;i<start;i+=5)sheet.p.push([15,word(i),word(i+2),bytes[i+4],overhead])
  for(let i=start;i<bytes.length;i+=8)
    sheet.l.push([15,0,overhead,[word(i),word(i+2),word(i+4),word(i+6)]])
}
