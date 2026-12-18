// A source way can appear in two sheets with different clipping and
// vertex numbers. Use the same projected end node in every copy. The
// generator checks uniqueness against every vertex of the whole way.
export function sectionKey(x,z){
  const n=Math.imul(Math.round(x*20),0x963d8a3b)^Math.imul(Math.round(z*20),0xea738dd3)
  return (n^(n>>>16))&16777215
}
