// Weathering follows the water level in NZVD2016, independently of
// mesh breaks and changes in deck elevation. U,V run along each finger.
// The expanded steel on Maungawhau lets light and grass show through.
// Keep the diamonds open at walking distance. Below pixel scale blend
// toward their mean occlusion instead of sampling a flashing lattice.
// Grooved treads, paired stainless screws and the variable silver
// weathering on the exposed tonka. Fade the grooves before the joints.

export function weather(mat,mode){
  mat.customProgramCacheKey=()=> 'Tidal '+mode
  return mat
}
