// Pakuranga Plaza. The Rā Hihi fascia passes over the shallow east
// extension. A single 20 m plate through the whole footprint closes the
// gap beneath the bridge. Fit three levels from the 1 m urban DSM,
// NZVD heights 14.4, 17.6 and 19.8 m. The upper two contours sit inside
// the outer wall, including the service entrance and awning setback.
// The 10,794 interior samples exclude a 1.43 m margin around the eaves.
// Mean absolute height error falls from 1.70 m to 0.69 m. The original
// eleven surveyed pieces of plant remain on their supporting levels.
const outline=[
  10728,5454,11256,4962,11264,4970,11341,4900,11332,4891,11732,4518,11708,4492,
  11813,4394,11841,4425,12000,4276,12472,4782,12466,4787,12498,4821,12481,4837,
  12490,4847,12411,4921,12368,4876,12317,4924,12287,4892,12114,5052,12036,4968,
  11865,5128,11976,5247,11205,5966,10995,5740,11056,5683,10930,5548,10869,5604
]
const store=[
  11256,4966,11264,4974,11345,4900,11336,4891,11838,4426,11841,4429,
  11961,4316,12426,4818,12317,4920,12287,4888,12114,5048,12036,4964,
  11861,5128,11972,5247,11205,5962,10999,5740,11060,5683,10930,5544,
  10869,5600,10843,5572,11363,5090,11251,4970
]
const hall=[
  12114,5045,12036,4960,11858,5128,11969,5247,11205,5959,11002,5740,11063,5683,
  10930,5541,10869,5597,10849,5575,11392,5073,11415,5097,11981,4573,12278,4893
]
const plant=[
  -172,11386,4908,24,14,9,11601,4838,94,84,20,11791,4675,114,84,15,11440,5002,17,27,14,
  11039,5423,34,14,14,11098,5369,94,14,15,11284,5195,27,17,10,12084,4681,14,74,9,
  11280,5623,77,57,25,11572,5350,77,57,24,12203,4823,14,64,13
]
const levels=[[73,store],[95,hall]]
const replacement=[4041539,outline,103,41,41,13028043,4,3,0,'',levels,[],null,plant]

// As for generated roofPages, verify both the complete sheet geometry
// and this building's independent packed XYZ signature before replacing.
export const pakurangaRoof=[166529,217965,
  [4041539,3306169511,null,23657,330,3743003555,replacement]
]
