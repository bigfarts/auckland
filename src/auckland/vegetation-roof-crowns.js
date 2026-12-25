// Overlapping canopies above registered low roofs. NZTM offsets of the
// crown, height, radii, NZVD at the root, estimated stem and growth form.
// The laser resolves the canopy more clearly than the trunk under it.
// See garage-roofs.md for the return filters and the branch exclusions.
export const roofCrowns=[
  [-6437.51,3307.45,8.12,3.38,2.05,16.28,-6437.4,3305.1,'broad'],
  [-6437.86,3312.29,8.94,3.57,2.9,16.55,-6440.6,3312.1,'broad'],
  [-6433.27,3316.22,6.76,2.58,2.54,16.45,-6433.9,3318.3,'broad'],
  [-6424.34,3312.37,8.57,4.25,4.1,16.28,-6423.6,3311.8,'broad'],
  [-6423.37,3329.29,5.93,1.74,1.6,16.41,-6424.8,3329,'ti'],
]

// Upper canopy displaced from the stem over a roof. Existing AKV2 height,
// spread, offset and habit followed by the two revised offsets in twelfths.
export const roofLeans={
  '-6_2':[[38625,46775,51,59,59,146,134,1,110,131]]
}
