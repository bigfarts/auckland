// Approximate divide between the Tasman coast and the sheltered arms
// of Kaipara and Manukau, in the same NZTM frame as the terrain sheets.
export function openTasman(x,z){
  const margin=z< -35000?-51900+.44615*(z+48000):
    z< -3000?-46100+.535*(z+35000):z<9200?-28980+.2623*(z+3000):
    z<20000?-25780+.15555*(z-9200):z<22000?-24100+2.35*(z-20000):
    -19400+.3955*(z-22000)
  return x<margin+1350
}
