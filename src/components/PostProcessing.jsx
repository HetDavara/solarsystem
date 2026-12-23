import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export default function PostProcessing({ enabled = true }) {
  const { gl, scene, camera, size } = useThree();

  const composer = useMemo(() => {
    if (!enabled) return null;
    try {
      const comp = new EffectComposer(gl);
      const renderPass = new RenderPass(scene, camera);
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(size.width, size.height),
        0.42, // restrained cinematic bloom strength
        0.55, // soft radius
        0.92 // high threshold -> selective bloom only on Sun, stars, and highlights
      );
      const outputPass = new OutputPass();

      comp.addPass(renderPass);
      comp.addPass(bloomPass);
      comp.addPass(outputPass);
      return comp;
    } catch {
      return null;
    }
  }, [enabled, gl, scene, camera]);

  useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.05;
  }, [gl]);

  useEffect(() => {
    if (composer) {
      composer.setSize(size.width, size.height);
      composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    }
  }, [composer, size.width, size.height]);

  useEffect(() => {
    return () => {
      if (composer) {
        composer.dispose();
      }
    };
  }, [composer]);

  useFrame(() => {
    if (composer) {
      composer.render();
    }
  }, 1);

  return null;
}
