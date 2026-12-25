// Reviewed LINZ 2024 urban survey and separately mapped footways.
// IDs use the signed road direction. Keep an unsealed gap where the
// path ends on the inner bend at Coroglen (BA31 1000 2946).
export const separateWidths=[11023324,31513315,149988939,819224504]
export const partialWidths=[-11023324,-7639009,7639009]
// BA31 1000 3950. The north side crosses the top of the low roadside
// wall, with no intervening grass berm. Values in cm from the kerb.
// BA32 1000 4336. At the Selwyn Road shop the public path
// lies between the raised asphalt court and the carriageway.
// On the other side, 19 clear transects of the 2024 laser returns
// place the concrete beyond the grass at 3.60 m. Third column is the
// measured width in cm where both edges are resolved.
// Keep the footpath straight at the splitter and close to the wall
// where the road widens for the junction. Each signed way has source
// nodes [x,z] followed by the associated concrete centre, in metres.
// The centres at both ends meet the existing adjoining walks.
export const surveyedOffsets=[
  [-7639009,106],[-28462419,102],
  [1123799094,273,130,[
    [16940.5,4405,16945.22,4411.9],
    [16936.1,4409.85,16939.63,4415.7]
  ]],
  [665247306,402,130,[
    [16936.1,4409.85,16939.63,4415.7],
    [16933.35,4412.55,16937.07,4417.55],
    [16927.45,4416.75,16930.71,4422.15],
    [16917.65,4421.15,16922.61,4428.01]
  ]],
  [28462419,360,130,[
    [16917.65,4421.15,16922.61,4428.01],
    [16846.75,4472.4,16851.7,4479.26],
    [16813.5,4496.35,16818.19,4503.39],
    [16797.85,4504.95,16803.5,4512.57],
    [16790.05,4507.9,16794.94,4518.85],
    [16782.05,4510.4,16782.12,4517.28]
  ]]
]
const paired=new Set([...separateWidths,...partialWidths])
export const widthWalk=key=>paired.has(key)
