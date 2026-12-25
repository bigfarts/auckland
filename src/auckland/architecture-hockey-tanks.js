// Service tanks behind Miller 3. The small caps are absent from AKV2.
// Source stamp and tint, centre and size, lip, crest and visible tint.
// The last two IDs are local inferences. See scripts/auckland/hockey-tanks.md.
import {vicinityStamp} from './architecture-passage-stamp.js'
import {pitchStamp} from './architecture-hips.js'

const yard=[[0,[11753,6695,11794,6962,11686,6978,11645,6711]]]
// Last column in degrees along the survey frame. Large opening,
// phase of the radial folds, then each resolved pale fitting.
export const hockeyTanks=[
  [-1093265753,3706156546,300,6781567,116760,67335,170,3252,3298,2,0x6c9196,[-95,0,-135,-45,45,135]],
  [-1093265754,226264542,300,6716548,116819,67683,170,3258,3299,2,0x6a93aa,[-89,0,-135,-45,45,135]],
  [-1093265755,1129641759,301,6979210,116872,68039,170,3254,3298,2,0x6f95a3,[-93,-1,-135,-45,45,135]],
  [-1093265758,1518757234,304,6453638,116953,68599,170,3284,3329,2,0x688f94,[-86,0,-16,74,164]],
  [-1093265757,3574852676,304,6583675,117014,68991,170,3284,3329,2,0x688e95,[-94,-2,-17,73,163]],
  [-1093265756,4144282771,304,6057852,117076,69354,170,3287,3331,2,0x6d96af,[-89,-1,-17,73,163]],
  [-1093265759,112010559,303,4480357,117470,68786,170,3281,3326,2,0x6e9498,[79,-2,-107,-17,163]],
  [-1093265760,2174416052,302,4480357,117416,68432,170,3282,3326,2,0x7299a8,[89,-1,-106,-16,164]],
  [-6000002043101,0,300,0,117305,67386,170,3258,3302,2,0x779c9d,[-60,-2,-127,38,128]],
  [-6000002043102,0,301,0,117405,67944,170,3260,3304,2,0x6e9496,[-174,-2,-135,-45,45,135]],
]

// Register all ten together only against the unchanged service area,
// after the two earlier one-metre fits. Retain the raw source objects
// for a replay even where the older measured records are superseded.
const previous=new WeakMap()
export function originalTank(r){return previous.get(r)}
export function installHockeyTanks(s,prepared){
  if(!s.r||vicinityStamp(s,yard,.3)!==4237010321)return
  const pending=[]
  for(const row of hockeyTanks){
    const [id,stamp,,tone]=row
    const k=s.b.findIndex(t=>t[0]===id),r=s.b[k]
    if(stamp){
      if(!r||r.length!==9||r[5]!==tone||pitchStamp(r)!==stamp)return
    }else if(k>=0)return
    const q=prepared.get(id)
    pending.push([k,[id,q.far[1].slice(),...q.far.slice(2)]])
  }
  for(const [k,r] of pending){
    if(k<0)s.b.push(r)
    else{
      previous.set(r,s.b[k])
      s.b[k]=r
    }
  }
  return true
}
