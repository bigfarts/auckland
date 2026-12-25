// Give Way bars, ties to measured centre lines, and warning triangles.
// Auckland Council orthophotos 2024–25 via LINZ. See corner-returns.md.
// Arms are paired with exact junction nodes because one approach road
// can carry Give Way controls at both ends.
export default {
  "12_10":[
    { // Gilston Avenue at Collier Drive
      centre:[14659.45,12670.8],reach:28,arms:[337561919],
      bars:[[14655.3,12664.15,14654.06,12668.98]],white:[[14654.06,12668.98,14643.04,12666.25]],
      triangles:[[14647.21,12665.51,14643.44,12664.55]],amber:[]
    }
  ],
  "12_20":[
    { // Gidran Street at Kuhanui Drive
      centre:[14568.65,24897.25],reach:28,arms:[282591487],
      bars:[[14578.71,24899.33,14574.6,24893.3]],white:[[14574.6,24893.3,14574.95,24893.06]],
      triangles:[[14581.37,24890.56,14584.71,24888.32]],amber:[]
    },
    { // Gidran Street at Andalusian Way
      centre:[14631.1,24855.75],reach:28,arms:[282591487],
      bars:[[14622.36,24852.02,14626.83,24858.58]],white:[[14626.83,24858.58,14626.45,24858.83]],
      triangles:[[14620.11,24860.23,14616.74,24862.49]],amber:[]
    }
  ],
  "5_11":[
    { // Hokianga Street at Raglan Street
      centre:[6910.55,13275.2],reach:28,arms:[8670536],
      bars:[[6920.13,13277.08,6913.57,13271.54]],white:[[6913.57,13271.54,6925.85,13256.82]],
      triangles:[[6924.52,13260.75,6926.95,13257.77]],amber:[]
    }
  ]
}
