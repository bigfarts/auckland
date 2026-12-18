// Outer retaining lines of the grade-separated CRL approach. Each
// record is [chainage, left, right, ballast, north and south wall tops].
// The higher track crossing the open cutting keeps its own deck.
export const westernCut=[
  [-204,-8.16,1.73,62.58,63.055,64.543],
  [-192,-8.07,2.12,62.22,62.773,66.218],
  [-181,-7.97,2.48,61.94,62.644,67.874],
  [-169,-7.89,2.84,61.71,62.443,67.251],
  [-158,-7.73,3.09,61.64,62.269,65.362],
  [-147,-7.59,3.53,61.61,62.268,64.649],
  [-137,-7.63,4.55,61.59,62.652,64.598],
  [-124,-7.68,5.87,61.58,64.316,64.335],
  [-111,-7.72,7.14,61.56,64.079,64.808],
  [-99,-7.77,7.79,61.53,68.246,68.273],
  [-87.514,-7.84,8.366,61.51,68.582,68.544]
]
// The through Western tracks are almost seven metres above the CRL.
// Test the height of the rail as well as the plan of the lower bed.
export function lowerApproach(u,v,pad=0){
  if(u<westernCut[0][0]-pad||u>westernCut.at(-1)[0]+pad)return false
  for(let i=1;i<westernCut.length;i++){
    const a=westernCut[i-1],b=westernCut[i]
    if(u>b[0]&&i<westernCut.length-1)continue
    const f=Math.min(1,Math.max(0,(u-a[0])/(b[0]-a[0])))
    return v>a[1]+(b[1]-a[1])*f-pad&&v<a[2]+(b[2]-a[2])*f+pad
  }
  return false
}
