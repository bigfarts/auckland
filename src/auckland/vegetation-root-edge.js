// Space on the soil side of a front boundary. For wide trees the
// flared roots can curve away from an existing fence. If the actual
// bole would meet the fence, the fence needs an opening instead.
export const trunkMargin=width=>.094+.043*width

export function fenceClearance(width){
  return width<.195?0:Math.max(.181,.367*width)+trunkMargin(width)
}
