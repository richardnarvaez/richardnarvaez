import { ShaderChunk, type WebGLProgramParametersWithUniforms } from 'three'

// A bounded height-field intersection in UV space. Derivatives retain the real
// texture scale on both the face and the unfolded walls; no extra bitmap download.
const parallax = /* glsl */`
uniform float textileDepth;
vec2 textileParallax(vec2 uv) {
  vec3 n = normalize(vNormal);
  vec3 view = normalize(vViewPosition);
  vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition);
  vec2 ux = dFdx(uv), uy = dFdy(uv);
  vec3 rx = cross(py, n), ry = cross(n, px);
  float det = dot(px, rx);
  if (abs(det) < 0.00000001) return uv;
  vec3 gradU = (rx * ux.x + ry * uy.x) / det;
  vec3 gradV = (rx * ux.y + ry * uy.y) / det;
  float facing = max(dot(n, view), 0.0);
  vec2 ray = vec2(dot(view, gradU), dot(view, gradV)) * textileDepth
    * smoothstep(0.08, 0.35, facing) / max(facing, 0.25);
  vec2 stepUv = ray / 16.0;
  vec2 current = uv;
  float layer = 0.0;
  float surface = 1.0 - textureGrad(bumpMap, current, ux, uy).r;
  float previousSurface = surface;
  for (int i = 0; i < 16; i++) {
    if (layer >= surface) break;
    previousSurface = surface;
    current -= stepUv;
    layer += 1.0 / 16.0;
    surface = 1.0 - textureGrad(bumpMap, current, ux, uy).r;
  }
  float after = surface - layer;
  float before = previousSurface - layer + 1.0 / 16.0;
  float weight = clamp(after / min(after - before, -0.00001), 0.0, 1.0);
  return mix(current, current + stepUv, weight);
}
`

export function applyFabricRelief(shader: WebGLProgramParametersWithUniforms, depth: number) {
  shader.uniforms.textileDepth = { value: depth }
  // Keep bump height in object units, matching the parallax depth. Normalizing
  // screen derivatives makes the apparent relief fade as the camera zooms in.
  const bump = ShaderChunk.bumpmap_pars_fragment.replaceAll('texture2D( bumpMap, vBumpMapUv', 'texture2D( bumpMap, textileUv')
    .replace('normalize( dFdx( surf_pos.xyz ) )', 'dFdx( surf_pos.xyz )')
    .replace('normalize( dFdy( surf_pos.xyz ) )', 'dFdy( surf_pos.xyz )')
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <bumpmap_pars_fragment>',
      'vec2 textileUv;\n' + bump + parallax)
    .replace('#include <map_fragment>',
      'textileUv = textileParallax(vMapUv);\n' + ShaderChunk.map_fragment.replaceAll('vMapUv', 'textileUv'))
}
