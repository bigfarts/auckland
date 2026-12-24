// Map symbols and coordinate copies locate the object. A visit goes to
// an approach on the public walking surface, clear of any memorial or pool.
const sites=[
  ['Maungakiekie','One Tree Hill','One Tree Hill',2875.487,4876.785,
    [2862,4840,-2.778,.357],['One Tree Hill','One Tree Hill Obelisk','Maungakiekie / One Tree Hill','One Tree Hill Summit']],
  ['Auckland Cenotaph','Cenotaph','Court of Honour · Auckland Domain',2479.61,399.294,
    [2472.55,379.3,-2.802,.154],['Cenotaph','War Memorial','Auckland War Memorial Museum Cenotaph']],
  ['Michael Joseph Savage Memorial','Savage Memorial','Takaparawhau · Ōrākei',6811.587,-1092.16,
    [6804.948,-1054.613,-.175,.158],['Bastion Point','Takaparawhau','MJ Savage','Savage Memorial','Michael Joseph Savage Memorial Park']]
]

export const memorialPlaces=sites.map(([name,caption,sub,x,z,[u,v,yaw,pitch],synonyms])=>({
  name,caption,sub,x,z,standing:[u,v],pose:[yaw,pitch],marker:true,memorial:true,
  zoom:1.14,synonyms,aliases:[...synonyms,'memorial','monument'].join(' ')
}))
