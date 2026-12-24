// Circular enclosure on the north shoulder. BA32_1000_4406/07 and the
// corresponding CL2 2024 point clouds in local NZTM. The growing tips,
// unlike the terrace, project several metres beyond the bare-earth grid.
export const enclosure={x:2876.03,z:4851.91,r:2.55,rail:184.45}

// The classifier grouped the close-cropped grass and the grove as high
// vegetation. Restore the continuous low surface up to the basalt walls.
// Heights in centimetres relative to the ground grid at two metre spacing,
// tapering to zero before the road and below the existing stair landings.
const lift=[
  [0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,0],
  [0,  0, 19, 28,  8,  5,  0,  0,  0,  0,  0,  0,0],
  [0, 26, 61, 75, 63, 33, 10,  0,  0,  0,  0,  0,0],
  [0, 55, 96,119,106, 80, 46, 23,  3,  0,  0,  0,0],
  [0, 48, 80,131,159,151,122, 75, 44, 14,  0,  0,0],
  [0, 17, 89,173,221,236,216,179,120, 63, 12,  0,0],
  [0,  0, 92,173,247,258,266,253,210,130, 39,  0,0],
  [0,  0,  0,162,242,257,264,255,229,144, 42,  0,0],
  [0,  0, 56,218,247,261,251,245,226,141, 32,  0,0],
  [0,  0, 41,249,251,250,229,230,205,132, 42,  4,0],
  [0,  0,103,253,247,243,227,210,191,121, 65, 40,0],
  [0,  0, 86,138,178,190,175,167,139,117, 88, 30,0],
  [0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,0]
]
export function plantingGrade(x,z,h){
  if(x<=2864||x>=2888||z<=4836||z>=4860)return h
  const u=(x-2864)*.5,v=(z-4836)*.5
  const i=Math.floor(u),j=Math.floor(v),t=v-j
  // A steeper toe against the west stair leaves its treads clear.
  let s=u-i
  if(i===2&&v>5)s+=s*(1-s)*Math.min(.98,(v-5)*.76)
  const a=lift[j],b=lift[j+1]
  return h+.01*((1-t)*((1-s)*a[i]+s*a[i+1])+t*((1-s)*b[i]+s*b[i+1]))
}
