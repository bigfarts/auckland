// One texture shared by urbanGlass and archAisle. Logical tile numbers
// are independent of runtime resolution. Keep handheld and low-quality
// devices below the previous 1536-square texture allocation.
export const columns=5,rows=11
export function stockSize(quality){
  return quality&&!(globalThis.navigator?.maxTouchPoints>0)?366:286
}

export const stockCoordinates=`
const vec2 stockCell=vec2(1./${columns}.,1./${rows}.);
vec2 stockOrigin(float i){
  return vec2(mod(i,${columns}.),${rows-1}.-floor(i/${columns}.));
}
`
