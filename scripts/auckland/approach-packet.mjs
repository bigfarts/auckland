// Sheet row numbers vary with later corrected plans and retired outlines.
// Keep the complete signed source ID, including multi-part OSM identifiers.
export function approachPacket(id,stamp,code){
  const data=Buffer.alloc(code===undefined?10:12)
  data.writeIntLE(id,0,6)
  data.writeUInt32LE(stamp,6)
  if(code!==undefined)data.writeUInt16LE(code,10)
  return data
}
