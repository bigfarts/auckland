// LINZ footprints superseded by long rows of attached homes. The
// surveyed roof and access lane now continue across the original plot.
// Lock both the obsolete shape and its replacement to the files checked
// against LINZ colour orthophotos and the one-metre ground/surface DEM.
import {createHash} from 'node:crypto'

export const replaced=new Map([
  [4094863,[-1088063969,'49a0a95244eda584']],
  [3758774,[-1110422295,'b231078f12c1878f']],
  [3758360,[-1110422295,'a629ccbeec9a6bee']],
  [3976869,[-1287591943,'70e6fbc76988d30b']],
  [3976873,[-1287591943,'0fc48029b63aa260']],
  [4053392,[-177278426214,'e1822fe9d453ee7d']],
  [3823116,[-981908620,'0379115948b02b47']],
  [3823114,[-981908620,'295fac42fb794093']],
  [3823115,[-981908622,'e08be9402eef746b']],
  [3992150,[-857456422,'a49360aab826c529']],
  [3859918,[-163224430266,'9bc9df0b14af27d3']],
  [3873878,[-158208891052,'c4fd8b36fdebcd63']]
])

export function replacement(r,original){
  const entry=replaced.get(r[0])
  if(!entry)return null
  const [current,expected]=entry
  const target=original.find(q=>q[0]===current)
  const digest=createHash('sha256').update(JSON.stringify([r,target])).digest('hex')
  if(!digest.startsWith(expected))throw Error('Recheck updated terrace survey '+r[0])
  return target
}
