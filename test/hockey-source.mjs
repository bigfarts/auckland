import assert from 'node:assert/strict'
import {unpackSheet} from '../src/auckland/archive.js'
import {isHockeyCentre,registerHockeyCentre} from '../src/auckland/architecture-hockey-centre-plan.js'

// openFields checks the original ground, paths and adjacent house before
// registerHockeyCentre replaces that house and the old stand. Invalidate
// just the centre's path signature in a private copy to replay this stage.
export function beforeHockeyCentre(raw,roofs){
  const bytes=Buffer.from(raw)
  const offset=bytes.indexOf('1228324236,12,156')
  assert(offset>0)
  bytes[offset+9]++
  const before=unpackSheet(bytes,false,roofs)
  const turn=before.r.find(q=>q[0]===1228324237&&q[7][0]===22298)
  assert(turn&&before.b.some(r=>r[0]===3788158)&&!before.b.some(isHockeyCentre))
  turn[0]--
  // Prove that restoring the source really does activate the signed
  // replacement before accepting this inventory as a test fixture.
  const check=structuredClone({r:before.r,b:before.b,d:before.d})
  assert(registerHockeyCentre(check,true))
  assert(check.b.some(isHockeyCentre)&&!check.b.some(r=>r[0]===3788158))
  return before
}
