"use client";

import { useRef, useEffect, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { 
  PerspectiveCamera, 
  Environment, 
  Float,
  MeshTransmissionMaterial,
  Sparkles
} from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import * as THREE from "three";
import { gsap } from "gsap";

// Platform with rising rings
function PlatformRings({ introComplete }: { introComplete: boolean }) {
  const ringsRef = useRef<THREE.Group>(null);
  const [ringsVisible, setRingsVisible] = useState(false);

  useEffect(() => {
    // Stage 1: Platform awakens (0.0s - 0.8s)
    const timeline = gsap.timeline();
    
    // Fade in base platform
    timeline.to({}, {
      duration: 0.8,
      onComplete: () => setRingsVisible(true)
    });

    // Stage 2: Rings rise (0.8s - 2.0s)
    if (ringsRef.current && ringsVisible) {
      const rings = ringsRef.current.children;
      rings.forEach((ring, i) => {
        gsap.fromTo(ring.position,
          { y: -2 },
          {
            y: i * 0.15,
            duration: 0.3,
            delay: 0.8 + i * 0.15,
            ease: "power2.out"
          }
        );
        gsap.fromTo(ring.scale,
          { x: 0, y: 0, z: 0 },
          {
            x: 1, y: 1, z: 1,
            duration: 0.3,
            delay: 0.8 + i * 0.15,
            ease: "back.out(1.7)"
          }
        );
      });
    }
  }, [ringsVisible]);

  useFrame((state) => {
    if (!ringsRef.current || !introComplete) return;
    
    // Continuous slow rotation in idle state
    ringsRef.current.children.forEach((ring, i) => {
      ring.rotation.y += (i % 2 === 0 ? 0.001 : -0.001) * (i + 1) * 0.3;
    });
  });

  const ringCount = 8;
  const rings = Array.from({ length: ringCount }, (_, i) => ({
    radius: 2 + i * 0.3,
    thickness: 0.08,
    segments: 64
  }));

  return (
    <group ref={ringsRef} position={[0, -1.5, 0]}>
      {/* Base glowing disc */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 0]}>
        <circleGeometry args={[2.5, 64]} />
        <meshBasicMaterial 
          color="#6366f1" 
          transparent 
          opacity={0.3}
        />
      </mesh>

      {/* Rising rings */}
      {rings.map((ring, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[ring.radius, ring.radius + ring.thickness, ring.segments]} />
          <meshStandardMaterial
            color={i % 2 === 0 ? "#6366f1" : "#8b5cf6"}
            emissive={i % 2 === 0 ? "#6366f1" : "#ec4899"}
            emissiveIntensity={0.5}
            transparent
            opacity={0.7}
          />
        </mesh>
      ))}
    </group>
  );
}

// Light convergence beams
function LightBeams({ show }: { show: boolean }) {
  const beamsRef = useRef<THREE.Group>(null);

  useEffect(() => {
    if (!beamsRef.current || !show) return;

    // Stage 3: Light convergence (2.0s - 2.8s)
    const beams = beamsRef.current.children;
    beams.forEach((beam, i) => {
      gsap.fromTo(beam.scale,
        { y: 0 },
        {
          y: 1,
          duration: 0.8,
          delay: 2.0 + i * 0.05,
          ease: "power2.inOut"
        }
      );
    });
  }, [show]);

  const beamCount = 12;

  return (
    <group ref={beamsRef}>
      {Array.from({ length: beamCount }).map((_, i) => {
        const angle = (i / beamCount) * Math.PI * 2;
        const x = Math.cos(angle) * 0.8;
        const z = Math.sin(angle) * 0.8;
        
        return (
          <mesh key={i} position={[x, -1, z]} rotation={[0, angle, 0]}>
            <boxGeometry args={[0.02, 3, 0.02]} />
            <meshBasicMaterial 
              color="#6366f1" 
              transparent 
              opacity={0.6}
            />
          </mesh>
        );
      })}
    </group>
  );
}

// Wireframe anvil with animated edges
function WireframeAnvil({ 
  introComplete,
  onIntroComplete 
}: { 
  introComplete: boolean;
  onIntroComplete: () => void;
}) {
  const anvilRef = useRef<THREE.Group>(null);
  const [nodesVisible, setNodesVisible] = useState(false);
  const [edgesVisible, setEdgesVisible] = useState(false);

  useEffect(() => {
    // Stage 4: Anvil forms (2.8s - 4.0s)
    const timeline = gsap.timeline({
      onComplete: () => {
        onIntroComplete();
      }
    });

    timeline.to({}, {
      duration: 2.8,
      onComplete: () => setNodesVisible(true)
    });

    timeline.to({}, {
      duration: 0.4,
      onComplete: () => setEdgesVisible(true)
    });
  }, [onIntroComplete]);

  useFrame((state, delta) => {
    if (!anvilRef.current) return;

    if (introComplete) {
      // Continuous auto-rotation in idle state
      anvilRef.current.rotation.y += delta * 0.3;
    }

    // Gentle floating
    anvilRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.1;
  });

  // Create anvil geometry
  const anvilGeometry = () => {
    const shape = new THREE.Shape();
    
    // Define anvil silhouette
    shape.moveTo(-1, 0);
    shape.lineTo(-1, 0.3);
    shape.lineTo(-0.8, 0.5);
    shape.lineTo(-0.8, 0.8);
    shape.lineTo(0.8, 0.8);
    shape.lineTo(0.8, 0.5);
    shape.lineTo(1, 0.3);
    shape.lineTo(1, 0);
    shape.lineTo(-1, 0);

    return new THREE.ExtrudeGeometry(shape, {
      depth: 2,
      bevelEnabled: true,
      bevelThickness: 0.1,
      bevelSize: 0.1,
      bevelSegments: 3
    });
  };

  return (
    <group ref={anvilRef}>
      {/* Wireframe edges */}
      {edgesVisible && (
        <lineSegments>
          <edgesGeometry args={[anvilGeometry()]} />
          <lineBasicMaterial 
            color="#6366f1" 
            transparent
            opacity={0.8}
            linewidth={2}
          />
        </lineSegments>
      )}

      {/* Main anvil with transmission material */}
      <mesh geometry={anvilGeometry()}>
        <MeshTransmissionMaterial
          backside
          backsideThickness={5}
          thickness={0.5}
          chromaticAberration={0.5}
          anisotropy={0.5}
          distortion={0.3}
          distortionScale={0.3}
          temporalDistortion={0.1}
          transmission={0.9}
          roughness={0.1}
          metalness={0.1}
          color="#6366f1"
        />
      </mesh>

      {/* Animated particles along edges */}
      {introComplete && (
        <Sparkles
          count={100}
          scale={3}
          size={2}
          speed={0.5}
          color="#8b5cf6"
        />
      )}
    </group>
  );
}

// Floating info cards
function FloatingCards({ show }: { show: boolean }) {
  const cardsData = [
    { label: "Multi-Agent", sublabel: "Pipeline", position: [-3, 1, 0], color: "#3b82f6" },
    { label: "Architecture", sublabel: "Blueprints", position: [3, 1, 0], color: "#8b5cf6" },
    { label: "AI Ready", sublabel: "Prompts", position: [-3, -1, 0], color: "#ec4899" },
    { label: "Validated", sublabel: "Specs", position: [3, -1, 0], color: "#10b981" }
  ];

  return (
    <>
      {show && cardsData.map((card, i) => (
        <Float
          key={i}
          speed={2}
          rotationIntensity={0.2}
          floatIntensity={0.5}
          floatingRange={[-0.1, 0.1]}
        >
          <mesh position={card.position as [number, number, number]}>
            <planeGeometry args={[1.5, 0.8]} />
            <meshBasicMaterial 
              color={card.color}
              transparent
              opacity={0.1}
            />
          </mesh>
        </Float>
      ))}
    </>
  );
}

// Main scene component
function Scene() {
  const [introStage, setIntroStage] = useState(0);
  const [introComplete, setIntroComplete] = useState(false);

  useEffect(() => {
    // Manage intro sequence stages
    const timers = [
      setTimeout(() => setIntroStage(1), 800),   // Stage 1 → 2
      setTimeout(() => setIntroStage(2), 2000),  // Stage 2 → 3
      setTimeout(() => setIntroStage(3), 2800),  // Stage 3 → 4
    ];

    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 0, 8]} fov={45} />
      
      {/* Lighting */}
      <ambientLight intensity={0.2} />
      <pointLight position={[10, 10, 10]} intensity={0.5} color="#6366f1" />
      <pointLight position={[-10, -10, -10]} intensity={0.3} color="#ec4899" />
      <spotLight
        position={[0, 5, 0]}
        angle={0.5}
        penumbra={1}
        intensity={1}
        color="#8b5cf6"
      />

      {/* Platform and rings */}
      <PlatformRings introComplete={introComplete} />

      {/* Light beams */}
      {introStage >= 2 && <LightBeams show={true} />}

      {/* Wireframe anvil */}
      {introStage >= 3 && (
        <WireframeAnvil 
          introComplete={introComplete}
          onIntroComplete={() => setIntroComplete(true)}
        />
      )}

      {/* Floating cards */}
      <FloatingCards show={introComplete} />

      {/* Environment */}
      <Environment preset="night" />

      {/* Post-processing */}
      <EffectComposer>
        <Bloom
          intensity={1.5}
          luminanceThreshold={0.2}
          luminanceSmoothing={0.9}
        />
      </EffectComposer>
    </>
  );
}

// Main export component
export default function AnvilScene() {
  const prefersReducedMotion = typeof window !== 'undefined' 
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches 
    : false;

  if (prefersReducedMotion) {
    return (
      <div style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'radial-gradient(circle, rgba(99, 102, 241, 0.2) 0%, transparent 70%)'
      }}>
        <div style={{ fontSize: '24px', color: 'rgba(255,255,255,0.3)' }}>
          [Anvil Visualization]
        </div>
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height: '100%' }}>
      <Canvas
        dpr={[1, 2]}
        gl={{ 
          antialias: true,
          alpha: true,
          powerPreference: "high-performance"
        }}
      >
        <Scene />
      </Canvas>
    </div>
  );
}
