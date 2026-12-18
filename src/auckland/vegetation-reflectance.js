// The returns are averaged over 12 m cells. A dark wooded slope and a
// row of white containers can both stand 15 m above the terrain. Require
// a stronger vegetation signal on flat shorelines and very pale surfaces.
// Deep canopy shade tends to be cooler and needs a wider colour tolerance.
export function crownSignal(r,g,b,y,h){
  if(y<5.66){
    return g<67&&g>b*.91&&g>r*.87||
      g<88&&g>b*1.026&&g>r*.954||
      g<157&&g>b*1.167&&g>r*1.042
  }
  if(g<91)return g>r*.893&&g>b*.928||h>8.53
  if(g<125)return g>r*.919&&g>b*1.023
  return g<171&&g>b*1.142&&g>r*.997
}
