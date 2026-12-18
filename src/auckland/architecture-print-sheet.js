// Each card occupies one 192×128 cell, with the portrait illustrations
// rotated clockwise. First four rows are lit property and cinema displays.
export const printRows=7
export const lightRows=4

export function printUV(index){
  const u=index%8,v=printRows-1-Math.floor(index/8)
  const x0=(u+.011)/8,x1=(u+.989)/8
  const y0=(v+.016)/printRows,y1=(v+.984)/printRows
  return index<24?[x0,y0,x1,y0,x1,y1,x0,y1]:[x0,y1,x0,y0,x1,y0,x1,y1]
}
