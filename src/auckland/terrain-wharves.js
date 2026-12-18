// The pedestrian centreline and its short approach share the same
// physical deck. Keep it in the street index, but never generate a
// second span (or its walk plane) on top of the surveyed wharf.
const replaced=new Set([
  939138115,1163560587,1163560596,  // Devonport, both boarding ramps
  1044086476,1044086477,1044086478, // Pine Harbour, southern pontoon
  1188412057,1188412058,203966052,  // Hobsonville Point
  86575599,1165070734,1165070737,   // Birkenhead
  1188628770,                        // Beach Haven
  837996456,837996457,952641188,1347945089,1347945091,1347945092,907603972, // Bayswater
  1198225982,288389040,626051801,   // Gulf Harbour
  769040786,1135631116,866109138,   // Westpark, Pier C
  1215900357,1215900358,1215900359, // Wynyard Point
  1210231719,1210231721,1210231722,1210231723,1210231770, // Old Mātiatia Wharf
  1210231739,1210231740,1210231741,1210231742,1210231750,1210231754
])
export const wharfWalk=id=>replaced.has(id)
