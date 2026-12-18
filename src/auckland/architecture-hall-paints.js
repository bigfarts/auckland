// Sheet metal, applied letters and sign boxes use separate colours.
// Reuse the same finishes where a tenancy recurs in another centre.
const off=0xeae9e1,white=0xfbfaf4,dark=0x28282a,ink=0x23242a
const grey=0x868b8d,charcoal=0x33383c,aluminium=0xb5b8b7
const gold=0xe8bd25,red=0xb22024,blue=0x0f376f,purple=0x512953
// sheet, sign background, letters, shop stock, canopy edge
const surfaces={
  'Animates':[gold,gold,ink,1,gold],
  'Home by Farmers':[off,off,dark,4,off],
  'Farmers':[off,off,purple,4,aluminium],
  'JD':[0x1a1b1e,0x1a1b1e,white,4,ink],
  'North Beach':[dark,ink,off,4,charcoal],
  'Briscoes':[blue,blue,white,23,blue],
  'Bedpost':[grey,0x1854af,white,18,0x134b92],
  'Rebel Sport':[charcoal,ink,white,22,ink],
  'Warehouse Stationery':[0x167eac,0x167eac,white,15,0x147eb3],
  'Kathmandu':[0x326351,0x326351,white,4,dark],
  'Noel Leeming':[0xe9bb36,0xbb231e,white,20,0xad201d],
  'Cotton On':[grey,red,white,4,grey],
  'Chemist Warehouse':[0xf0cb15,blue,gold,7,blue],
  'Lighting Direct':[charcoal,charcoal,off,21,aluminium],
  'The Baby Factory':[0x5e2b44,0x5e2b44,white,4,grey],
  'Mountain Warehouse':[0x23465b,ink,off,4,grey],
  'Bivouac Outdoor':[charcoal,charcoal,white,4,off],
  'Hallensteins':[grey,ink,white,4,dark],
  'Macpac':[dark,dark,white,4,charcoal],
  'The Warehouse':[0xcecaca,red,white,4,red],
  'Look Sharp Store':[off,0x8e2043,white,4,grey],
  'No. 11 Cafe Eatery':[aluminium,dark,white,2,aluminium],
  'Crackerjack':[0xe1dcd4,0x386c30,white,1,grey],
  'Repco':[grey,red,white,10,ink],
  'Toyworld':[off,blue,gold,24,aluminium],
  'Spotlight':[blue,blue,white,23,blue],
  'La-Z-Boy':[grey,white,charcoal,19,grey],
  'baby bunting':[0x66afbf,0x16475a,white,4,charcoal],
  'PB Tech':[grey,0x173f61,white,20,grey],
  'Music Works':[grey,dark,off,6,grey],
  'KBB Music':[grey,dark,off,6,grey],
  'Kreem':[off,charcoal,white,2,charcoal],
  'The Beauty Boutique':[off,dark,white,11,aluminium],
  'Naturally Organic':[grey,0x68803e,white,13,grey],
  'Smart Supermarket':[grey,0x326d42,white,1,charcoal],
  'Resene':[0x3b424c,blue,white,10,grey],
  'Harvey Norman':[aluminium,red,white,19,red],
  'Yimai Grocery':[grey,0x2e7649,white,1,grey],
  'H & H Gifts':[grey,0x8f4950,white,1,grey],
  'Ajisen Ramen':[charcoal,red,white,3,dark],
  'Peking Roast Duck':[grey,0x8b2323,white,3,charcoal],
  'Star Seafood Restaurant':[grey,0x8b2323,white,3,charcoal],
  'YH Hair Salon':[grey,dark,white,11,grey],
  'The Outlet':[grey,dark,white,4,grey],
  'Da Hua':[grey,0x9a2727,white,1,grey],
  'Hospice Shop':[off,0x7b4455,white,4,grey],
  'Ballentynes':[off,0x3f3a36,white,4,grey],
  'Brand New Face Clinic':[off,0x565559,white,5,grey],
  'Ziera Shoes':[off,0x302e2c,white,22,grey],
  'Baby On The Move':[grey,0x5d254e,white,4,grey],
  'Totally Workwear':[charcoal,ink,white,4,ink],
  'Early Settler':[grey,0x333132,white,19,grey],
  'Feltex Carpets':[grey,0x23546a,white,23,grey],
  "Victor's Choice Furniture":[grey,dark,white,19,grey],
  'Dagu Rice Noodle':[off,0x922924,white,3,grey],
  'Shosha':[grey,dark,white,1,grey]
}
const alternatives=[
  [aluminium,0x36444b,white,0,grey],[grey,0x49514b,off,4,aluminium],
  [charcoal,0x383339,white,0,dark],[0xa4a49d,off,ink,4,charcoal]
]
export function tenantPaint(u){
  const [sheet,sign,letters,stock,edge]=surfaces[u.name]||alternatives[(u.seed>>>4)%alternatives.length]
  const frame=u.office?0x243c44:u.name==='JD'?0x121415:(u.seed&3)===2?0x686d70:charcoal
  return {sheet,sign,letters,stock,edge,frame}
}
