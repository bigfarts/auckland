// The grass scan is stored in spare bytes of the terrain array, next
// to the existing forest samples on layers 3, 6 and 10. RGB continues
// to hold the original material. No extra samplers or array layers.
export function packSward(pixels,g,n,mat){
  const source=mat.shortGrass
  if(!source)return
  const flipped=typeof ImageBitmap!=='undefined'&&source instanceof ImageBitmap
  g.setTransform(1,0,0,flipped?1:-1,0,flipped?0:n)
  g.drawImage(source,0,0,n,n)
  const scan=g.getImageData(0,0,n,n).data
  const size=n*n*4
  for(let j=0;j<size;j+=4){
    pixels[size+j+3]=scan[j+1]
    pixels[2*size+j+3]=scan[j]
    pixels[4*size+j+3]=scan[j+2]
  }
  delete mat.shortGrass
}
