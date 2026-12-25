// Reviewed LINZ 2024 urban survey and separately mapped footways.
// IDs use the signed road direction. Keep an unsealed gap where the
// path ends on the inner bend at Coroglen (BA31 1000 2946).
export const separateWidths=[11023324,31513315,149988939,819224504]
export const partialWidths=[-11023324,-7639009,7639009]
// BA31 1000 3950. The north side crosses the top of the low roadside
// wall, with no intervening grass berm. Values in cm from the kerb.
// BA32 1000 4336. At the Selwyn Road shop the public path
// lies between the raised asphalt court and the carriageway.
export const surveyedOffsets=[[-7639009,106],[-28462419,102]]
const paired=new Set([...separateWidths,...partialWidths])
export const widthWalk=key=>paired.has(key)
