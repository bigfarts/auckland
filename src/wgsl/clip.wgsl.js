// Our projection matrices use a signed depth range. Texture row zero
// follows the camera's lower edge for both offscreen and screen passes.
export const clipSpace = /* wgsl */ `
fn clipSpace(clip: vec4f) -> vec4f {
  return vec4f(clip.x, -clip.y, 0.5 * (clip.z + clip.w), clip.w);
}
`
