import * as THREE from 'three'

// Three r182 uses a comparison sampler and five Vogel samples for PCF.
// Keep that native path, with more samples so a wider penumbra stays smooth.
// If a later Three release changes the block, replacement keeps its native code.
const clothShadowChunk = THREE.ShaderChunk.shadowmap_pars_fragment.replace(
  /shadow = \(\s*texture\( shadowMap,[\s\S]*?\) \* 0\.2;/,
  `shadow = 0.0;
   for ( int clothSample = 0; clothSample < 16; clothSample ++ ) {
     shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( clothSample, 16, phi ) * radius, shadowCoord.z ) );
   }
   shadow *= 0.0625;`
)

export const softenClothShadows: THREE.Material['onBeforeCompile'] = shader => {
  shader.fragmentShader = shader.fragmentShader.replace('#include <shadowmap_pars_fragment>', clothShadowChunk)
}

export const clothShadowCacheKey = () => 'cloth-native-pcf-16-v1'
