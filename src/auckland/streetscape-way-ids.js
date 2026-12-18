// Sorted positive way IDs are stored as unsigned variable-length deltas.
export function wayIds(source){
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
