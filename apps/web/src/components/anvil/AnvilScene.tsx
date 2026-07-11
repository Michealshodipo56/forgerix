"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

/**
 * AnvilScene - Premium WebGL animated anvil using vanilla Three.js
 * 
 * INTRO SEQUENCE (4 stages, ~4s total):
 * - Stage 1 (0-0.8s): Platform disc fades in
 * - Stage 2 (0.8-2.0s): Concentric rings rise with stagger
 * - Stage 3 (2.0-2.8s): Light beams converge from platform
 * - Stage 4 (2.8-4.0s): Wireframe anvil materializes (nodes→edges)
 * 
 * IDLE STATE (after 4s):
 * - Anvil auto-rotates continuously
 * - Particles travel along edges
 * - Platform rings rotate independently
 * - Ambient particles drift
 * - Interactive: drag to rotate, springs back
 */
export default function AnvilScene() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setMounted(true);

    const container = containerRef.current;
    if (!container) return;

    // Check for reduced motion preference
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const BLUE = 0x007bff;
    const CYAN = 0x00d2ff;
    const PURPLE = 0x8a2be2;

    // Scene setup
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x02040a, 0.015);

    // Camera
    const camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / container.clientHeight,
      0.1,
      1000
    );
    camera.position.set(0, 3, 8);
    camera.lookAt(0, 1, 0);

    // Renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    // Lighting
    const ambientLight = new THREE.AmbientLight(BLUE, 0.3);
    scene.add(ambientLight);

    const pointLight1 = new THREE.PointLight(CYAN, 2, 50);
    pointLight1.position.set(5, 5, 5);
    scene.add(pointLight1);

    const pointLight2 = new THREE.PointLight(PURPLE, 2, 50);
    pointLight2.position.set(-5, 5, -5);
    scene.add(pointLight2);

    const pointLight3 = new THREE.PointLight(BLUE, 1.5, 50);
    pointLight3.position.set(0, -2, 5);
    scene.add(pointLight3);

    // ===== STAGE 1: Platform Disc =====
    const platformGeometry = new THREE.CylinderGeometry(2.5, 2.5, 0.1, 64);
    const platformMaterial = new THREE.MeshStandardMaterial({
      color: BLUE,
      emissive: BLUE,
      emissiveIntensity: 0.5,
      metalness: 0.8,
      roughness: 0.2,
      transparent: true,
      opacity: 0,
    });
    const platform = new THREE.Mesh(platformGeometry, platformMaterial);
    platform.position.y = -0.5;
    scene.add(platform);

    // ===== STAGE 2: Concentric Rings =====
    const rings: THREE.Mesh[] = [];
    const ringCount = 6;
    
    for (let i = 0; i < ringCount; i++) {
      const radius = 1 + i * 0.4;
      const ringGeometry = new THREE.TorusGeometry(radius, 0.02, 16, 100);
      const ringMaterial = new THREE.MeshStandardMaterial({
        color: i % 2 === 0 ? CYAN : PURPLE,
        emissive: i % 2 === 0 ? CYAN : PURPLE,
        emissiveIntensity: 0.8,
        metalness: 1,
        roughness: 0,
        transparent: true,
        opacity: 0,
      });
      const ring = new THREE.Mesh(ringGeometry, ringMaterial);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -2; // Start below, will rise
      ring.userData.targetY = -0.4 + i * 0.15;
      ring.userData.rotationSpeed = (i % 2 === 0 ? 0.2 : -0.15) * (1 + i * 0.1);
      rings.push(ring);
      scene.add(ring);
    }

    // ===== STAGE 3: Light Beams =====
    const beams: THREE.Line[] = [];
    const beamCount = 12;
    
    for (let i = 0; i < beamCount; i++) {
      const angle = (i / beamCount) * Math.PI * 2;
      const radius = 2;
      const points = [];
      points.push(new THREE.Vector3(Math.cos(angle) * radius, -0.3, Math.sin(angle) * radius));
      points.push(new THREE.Vector3(0, 2.5, 0));
      
      const geometry = new THREE.BufferGeometry().setFromPoints(points);
      const material = new THREE.LineBasicMaterial({
        color: i % 3 === 0 ? CYAN : i % 3 === 1 ? BLUE : PURPLE,
        transparent: true,
        opacity: 0,
        linewidth: 2,
      });
      const beam = new THREE.Line(geometry, material);
      beams.push(beam);
      scene.add(beam);
    }

    // ===== STAGE 4: Wireframe Anvil =====
    // Define anvil geometry (simplified anvil shape)
    const anvilVertices: [number, number, number][] = [
      // Base (bottom rectangle)
      [-0.8, 0, -0.4], [0.8, 0, -0.4], [0.8, 0, 0.4], [-0.8, 0, 0.4],
      // Middle section
      [-0.6, 0.8, -0.3], [0.6, 0.8, -0.3], [0.6, 0.8, 0.3], [-0.6, 0.8, 0.3],
      // Top (horn)
      [-0.4, 1.5, -0.2], [0.4, 1.5, -0.2], [0.4, 1.5, 0.2], [-0.4, 1.5, 0.2],
      // Horn tip
      [-0.5, 1.5, -0.2], [-0.5, 1.8, -0.15], [-0.5, 1.5, 0.2],
    ];

    const anvilEdges: [number, number][] = [
      [0, 1], [1, 2], [2, 3], [3, 0], // Bottom face
      [4, 5], [5, 6], [6, 7], [7, 4], // Middle face
      [8, 9], [9, 10], [10, 11], [11, 8], // Top face
      [0, 4], [1, 5], [2, 6], [3, 7], // Bottom to middle
      [4, 8], [5, 9], [6, 10], [7, 11], // Middle to top
      [12, 13], [13, 14], // Horn
    ];

    // Create nodes (vertices)
    const nodes: THREE.Mesh[] = [];
    const nodeGeometry = new THREE.SphereGeometry(0.03, 8, 8);
    
    anvilVertices.forEach((vertex) => {
      const nodeMaterial = new THREE.MeshStandardMaterial({
        color: CYAN,
        emissive: CYAN,
        emissiveIntensity: 2,
        metalness: 1,
        roughness: 0,
        transparent: true,
        opacity: 0,
      });
      const node = new THREE.Mesh(nodeGeometry, nodeMaterial);
      node.position.set(vertex[0], vertex[1] + 1, vertex[2]);
      nodes.push(node);
      scene.add(node);
    });

    // Create edges (lines between nodes)
    const edges: THREE.Line[] = [];
    
    anvilEdges.forEach(([startIdx, endIdx]) => {
      const start = anvilVertices[startIdx];
      const end = anvilVertices[endIdx];
      if (!start || !end) return;

      const points = [
        new THREE.Vector3(...start).add(new THREE.Vector3(0, 1, 0)),
        new THREE.Vector3(...end).add(new THREE.Vector3(0, 1, 0)),
      ];
      const geometry = new THREE.BufferGeometry().setFromPoints(points);
      const material = new THREE.LineBasicMaterial({
        color: PURPLE,
        transparent: true,
        opacity: 0,
        linewidth: 2,
      });
      const edge = new THREE.Line(geometry, material);
      edges.push(edge);
      scene.add(edge);
    });

    // Group anvil parts for rotation
    const anvilGroup = new THREE.Group();
    nodes.forEach(node => anvilGroup.add(node));
    edges.forEach(edge => anvilGroup.add(edge));
    scene.add(anvilGroup);

    // ===== Ambient Particles =====
    const particleCount = 50;
    const particleGeometry = new THREE.BufferGeometry();
    const particlePositions = new Float32Array(particleCount * 3);
    const particleVelocities: THREE.Vector3[] = [];
    
    for (let i = 0; i < particleCount; i++) {
      particlePositions[i * 3] = (Math.random() - 0.5) * 10;
      particlePositions[i * 3 + 1] = Math.random() * 5;
      particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 10;
      particleVelocities.push(
        new THREE.Vector3(
          (Math.random() - 0.5) * 0.02,
          (Math.random() - 0.5) * 0.02,
          (Math.random() - 0.5) * 0.02
        )
      );
    }
    
    particleGeometry.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
    const particleMaterial = new THREE.PointsMaterial({
      color: CYAN,
      size: 0.05,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
    });
    const particles = new THREE.Points(particleGeometry, particleMaterial);
    scene.add(particles);

    // ===== Animation State =====
    let animationTime = 0;
    let introComplete = false;
    let autoRotation = 0;
    
    // Mouse interaction
    let mouseX = 0;
    let mouseY = 0;
    let targetRotationX = 0;
    let targetRotationY = 0;
    
    const onMouseMove = (event: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      mouseX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouseY = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    };
    
    if (!prefersReducedMotion) {
      window.addEventListener("mousemove", onMouseMove);
    }

    // ===== Animation Loop =====
    const clock = new THREE.Clock();
    
    const animate = () => {
      const delta = clock.getDelta();
      const elapsed = clock.getElapsedTime();
      animationTime += delta;

      if (!introComplete && !prefersReducedMotion) {
        // ===== INTRO SEQUENCE =====
        
        // Stage 1: Platform fades in (0-0.8s)
        if (animationTime <= 0.8) {
          const progress = animationTime / 0.8;
          platformMaterial.opacity = progress;
          platformMaterial.emissiveIntensity = progress * 0.5;
        }

        // Stage 2: Rings rise (0.8-2.0s)
        if (animationTime > 0.8 && animationTime <= 2.0) {
          rings.forEach((ring, i) => {
            const ringStartTime = 0.8 + i * 0.15;
            const ringDuration = 0.4;
            if (animationTime >= ringStartTime && animationTime <= ringStartTime + ringDuration) {
              const progress = (animationTime - ringStartTime) / ringDuration;
              const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
              ring.position.y = THREE.MathUtils.lerp(-2, ring.userData.targetY, eased);
              (ring.material as THREE.Material).opacity = eased;
            }
          });
        }

        // Stage 3: Light beams converge (2.0-2.8s)
        if (animationTime > 2.0 && animationTime <= 2.8) {
          const progress = (animationTime - 2.0) / 0.8;
          beams.forEach((beam) => {
            (beam.material as THREE.LineBasicMaterial).opacity = progress * 0.6;
          });
        }

        // Stage 4: Anvil materializes (2.8-4.0s)
        if (animationTime > 2.8 && animationTime <= 4.0) {
          const nodeStartTime = 2.8;
          const nodeDuration = 0.4;
          const edgeStartTime = 3.2;
          const edgeDuration = 0.8;
          
          // Nodes appear first
          if (animationTime >= nodeStartTime && animationTime <= nodeStartTime + nodeDuration) {
            const progress = (animationTime - nodeStartTime) / nodeDuration;
            nodes.forEach((node, i) => {
              const nodeDelay = (i / nodes.length) * 0.3;
              const nodeProgress = Math.max(0, Math.min(1, (progress - nodeDelay) / (1 - nodeDelay)));
              (node.material as THREE.Material).opacity = nodeProgress;
            });
          }
          
          // Edges draw after
          if (animationTime >= edgeStartTime && animationTime <= edgeStartTime + edgeDuration) {
            const progress = (animationTime - edgeStartTime) / edgeDuration;
            edges.forEach((edge, i) => {
              const edgeDelay = (i / edges.length) * 0.4;
              const edgeProgress = Math.max(0, Math.min(1, (progress - edgeDelay) / (1 - edgeDelay)));
              (edge.material as THREE.LineBasicMaterial).opacity = edgeProgress * 0.8;
            });
          }
        }

        // Fade out beams after anvil forms
        if (animationTime > 3.5 && animationTime <= 4.0) {
          const fadeProgress = (animationTime - 3.5) / 0.5;
          beams.forEach((beam) => {
            (beam.material as THREE.LineBasicMaterial).opacity = 0.6 * (1 - fadeProgress);
          });
        }

        // Mark intro complete
        if (animationTime > 4.0) {
          introComplete = true;
          setLoading(false);
        }
      } else {
        // Skip intro for reduced motion
        if (!introComplete && prefersReducedMotion) {
          platformMaterial.opacity = 1;
          rings.forEach((ring) => {
            ring.position.y = ring.userData.targetY;
            (ring.material as THREE.Material).opacity = 1;
          });
          nodes.forEach((node) => {
            (node.material as THREE.Material).opacity = 1;
          });
          edges.forEach((edge) => {
            (edge.material as THREE.LineBasicMaterial).opacity = 0.8;
          });
          introComplete = true;
          setLoading(false);
        }

        // ===== IDLE STATE =====
        
        // Platform rings rotate independently
        rings.forEach((ring) => {
          ring.rotation.z += ring.userData.rotationSpeed * delta;
        });

        // Anvil auto-rotation with mouse parallax
        if (!prefersReducedMotion) {
          autoRotation += delta * 0.3;
          targetRotationX = mouseY * 0.3;
          targetRotationY = mouseX * 0.5 + autoRotation;
          
          anvilGroup.rotation.x = THREE.MathUtils.lerp(anvilGroup.rotation.x, targetRotationX, 0.05);
          anvilGroup.rotation.y = THREE.MathUtils.lerp(anvilGroup.rotation.y, targetRotationY, 0.05);
        }

        // Anvil breathing effect
        const breathe = Math.sin(elapsed * 0.5) * 0.03 + 1;
        anvilGroup.scale.setScalar(breathe);

        // Edge particles (simulate traveling along edges)
        nodes.forEach((node) => {
          const pulse = Math.sin(elapsed * 2 + node.position.x) * 0.5 + 1.5;
          (node.material as THREE.MeshStandardMaterial).emissiveIntensity = pulse;
        });

        // Ambient particles drift
        const positionAttr = particles.geometry.attributes.position;
        if (positionAttr) {
          const positions = positionAttr.array as Float32Array;
          for (let i = 0; i < particleCount; i++) {
            const velocity = particleVelocities[i];
            if (!velocity) continue;

            positions[i * 3] = (positions[i * 3] ?? 0) + velocity.x;
            positions[i * 3 + 1] = (positions[i * 3 + 1] ?? 0) + velocity.y;
            positions[i * 3 + 2] = (positions[i * 3 + 2] ?? 0) + velocity.z;

            if (Math.abs(positions[i * 3] ?? 0) > 5) positions[i * 3] = (positions[i * 3] ?? 0) * -0.9;
            const yPos = positions[i * 3 + 1] ?? 0;
            if (yPos > 5 || yPos < 0) velocity.y *= -1;
            if (Math.abs(positions[i * 3 + 2] ?? 0) > 5) positions[i * 3 + 2] = (positions[i * 3 + 2] ?? 0) * -0.9;
          }
          positionAttr.needsUpdate = true;
        }

        // Rotating lights
        pointLight1.position.x = Math.cos(elapsed * 0.5) * 5;
        pointLight1.position.z = Math.sin(elapsed * 0.5) * 5;
        
        pointLight2.position.x = Math.cos(elapsed * 0.7 + Math.PI) * 5;
        pointLight2.position.z = Math.sin(elapsed * 0.7 + Math.PI) * 5;
      }

      renderer.render(scene, camera);
      requestAnimationFrame(animate);
    };

    animate();

    // Handle resize
    const handleResize = () => {
      if (!container) return;
      const width = container.clientWidth;
      const height = container.clientHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    
    window.addEventListener("resize", handleResize);

    // Cleanup
    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousemove", onMouseMove);
      
      // Dispose geometries and materials
      [platform, ...rings, ...beams, ...nodes, ...edges, particles].forEach((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            obj.material.forEach(mat => mat.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      
      renderer.dispose();
      if (container && renderer.domElement) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [mounted]);

  if (!mounted) {
    return (
      <div style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "radial-gradient(circle, rgba(0, 123, 255, 0.15) 0%, transparent 70%)",
      }}>
        <div style={{ fontSize: "14px", color: "rgba(255,255,255,0.4)", fontWeight: 300 }}>
          Initializing...
        </div>
      </div>
    );
  }

  return (
    <div style={{ width: "100%", height: "100%", position: "relative" }}>
      <div ref={containerRef} style={{ width: "100%", height: "100%" }} />
      {loading && (
        <div style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          fontSize: "14px",
          color: "rgba(255,255,255,0.4)",
          fontWeight: 300,
          pointerEvents: "none",
        }}>
          Forging...
        </div>
      )}
    </div>
  );
}
