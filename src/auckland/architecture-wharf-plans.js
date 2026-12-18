// Construction axes and the covered public routes inside the four
// apparent footprints north of the Wynyard Quarter service buildings.
// Heights remain those of the quays and street survey.
export const wharfSites={
  3955086:[608.27,-1790.41,.3384],
  3955090:[687.8,-1760.2,.3332],
  3955058:[733.1,-1747.1,.3459],
  3954672:[658.73,-1724.78,.3498]
}
export const wharfPots={
  3955086:[1.496,11.62,18.469,24.512,36.431,47.082,55.189,67.493,77.875],
  3955090:[.813,13.414,27.144,39.346],
  3955058:[1.453,14.875,21.228,27.463,34.358,43.429,50.939]
}
export const wharfPotRow=id=>id===3955090?-5.035:-3.994
export function wharfArcade(id,x,z,r){
  const [a,b,t]=wharfSites[id]
  const c=Math.cos(t),s=Math.sin(t)
  const u=(x-a)*c+(z-b)*s,v=(z-b)*c-(x-a)*s
  if(id===3955090)return v<.173-r
  if(id===3955086||id===3955058)return v<2.576-r
  // Waikokota Lane continues through both glazed bridges. The pedestrian
  // end of Logan Campbell Yard cuts the throat of the Halsey Street block.
  if(u>67.529+r&&u<73.726-r)return true
  if(u>74.961&&v>57.881+r&&v<61.315-r)return true
  if(u<66.6&&v<3.625-r)return true
  if(u<66.97&&u>3.582+r&&v>47.17+r)return true
  return false
}
