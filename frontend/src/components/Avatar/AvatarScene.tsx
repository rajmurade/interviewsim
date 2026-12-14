import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm'
import type { VRM } from '@pixiv/three-vrm'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import type { AvatarState } from '../../avatar/state'

interface AvatarSceneProps {
  url: string
  state: AvatarState
  onFail: () => void
}

function useDocumentHidden(): boolean {
  const [hidden, setHidden] = useState(() => document.hidden)
  useEffect(() => {
    const onChange = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', onChange)
    return () => document.removeEventListener('visibilitychange', onChange)
  }, [])
  return hidden
}

function damp(current: number, target: number, lambda: number, delta: number): number {
  return THREE.MathUtils.damp(current, target, lambda, delta)
}

function InterviewerModel({ url, state, onFail }: AvatarSceneProps) {
  const [vrm, setVrm] = useState<VRM | null>(null)
  const failRef = useRef(onFail)
  useEffect(() => {
    failRef.current = onFail
  }, [onFail])
  const camera = useThree((three) => three.camera)

  const blinkAt = useRef(0)
  const blinkNext = useRef(1.5)
  const look = useRef({ x: 0, y: 0 })

  useEffect(() => {
    let disposed = false
    let loaded: VRM | null = null
    const loader = new GLTFLoader()
    loader.register((parser) => new VRMLoaderPlugin(parser))

    loader.load(
      url,
      (gltf) => {
        if (disposed) return
        const loadedVrm = gltf.userData.vrm as VRM | undefined
        if (!loadedVrm) {
          failRef.current()
          return
        }
        if (loadedVrm.meta?.metaVersion === '0') VRMUtils.rotateVRM0(loadedVrm)
        loaded = loadedVrm
        setVrm(loadedVrm)
      },
      undefined,
      () => {
        if (!disposed) failRef.current()
      },
    )

    return () => {
      disposed = true
      if (loaded) {
        VRMUtils.deepDispose(loaded.scene)
        loaded = null
      }
    }
  }, [url])

  // Frame head and shoulders from the model's own head bone: about 10% headroom,
  // chest at the bottom edge and the hands outside the frame.
  useEffect(() => {
    if (!vrm) return
    const head = vrm.humanoid?.getNormalizedBoneNode('head')
    let headY = 1.4
    if (head) {
      vrm.scene.updateMatrixWorld(true)
      headY = new THREE.Vector3().setFromMatrixPosition(head.matrixWorld).y
    }
    camera.position.set(0, headY + 0.02, 1.55)
    camera.lookAt(0, headY - 0.17, 0)
    camera.updateProjectionMatrix()
  }, [vrm, camera])

  useFrame((frame, delta) => {
    if (!vrm) return
    const t = frame.clock.elapsedTime
    const humanoid = vrm.humanoid
    const expressions = vrm.expressionManager
    const head = humanoid?.getNormalizedBoneNode('head')
    const chest = humanoid?.getNormalizedBoneNode('chest') ?? humanoid?.getNormalizedBoneNode('spine')

    // The VRM rest pose is a T-pose. Swing both upper arms down and slightly
    // forward into a relaxed A-pose; normalized bones use model-space axes.
    const leftArm = humanoid?.getNormalizedBoneNode('leftUpperArm')
    const rightArm = humanoid?.getNormalizedBoneNode('rightUpperArm')
    if (leftArm) leftArm.rotation.set(-0.12, 0, -1.15)
    if (rightArm) rightArm.rotation.set(-0.12, 0, 1.15)

    if (chest) {
      chest.rotation.x = Math.sin(t * 1.4) * 0.012
      chest.rotation.z = Math.sin(t * 0.7) * 0.004
    }

    if (head) {
      const speaking = state === 'speaking'
      const targetY =
        state === 'thinking' ? -0.32 : state === 'listening' ? 0.04 : speaking ? Math.sin(t * 1.1) * 0.09 : 0
      const targetX =
        state === 'thinking'
          ? -0.14
          : state === 'listening'
            ? 0.04 + Math.sin(t * 1.8) * 0.02
            : speaking
              ? Math.sin(t * 1.7) * 0.03
              : Math.sin(t * 0.35) * 0.012
      look.current.y = damp(look.current.y, targetY + Math.sin(t * 0.23) * 0.01, 3, delta)
      look.current.x = damp(look.current.x, targetX, 3, delta)
      head.rotation.y = look.current.y
      head.rotation.x = look.current.x
      head.rotation.z = state === 'greeting' ? Math.sin(t * 0.9) * 0.03 : 0
    }

    if (expressions) {
      if (t > blinkNext.current) {
        blinkAt.current = t
        blinkNext.current = t + 1.8 + Math.random() * 3.5
      }
      const blinkAge = t - blinkAt.current
      const blink = blinkAge >= 0 && blinkAge < 0.16 ? Math.sin((blinkAge / 0.16) * Math.PI) : 0
      expressions.setValue('blink', blink)

      // shortcut: time-driven mouth loop, replace with audio amplitude analysis when a TTS service returns audio buffers.
      const mouth =
        state === 'speaking' ? 0.18 + 0.32 * Math.abs(Math.sin(t * 7.5)) * Math.abs(Math.sin(t * 2.1)) : 0
      expressions.setValue('aa', mouth)

      const smile = state === 'greeting' ? 0.55 : state === 'listening' ? 0.14 : 0
      const happy = expressions.getValue('happy') ?? 0
      expressions.setValue('happy', damp(happy, smile, 4, delta))
    }

    vrm.update(delta)
  })

  if (!vrm) return null
  return <primitive object={vrm.scene} />
}

export default function AvatarScene({ url, state, onFail }: AvatarSceneProps) {
  const hidden = useDocumentHidden()

  return (
    <Canvas
      frameloop={hidden ? 'never' : 'always'}
      dpr={[1, 2]}
      camera={{ fov: 30, position: [0, 1.4, 1.55], near: 0.05, far: 10 }}
      gl={{ antialias: true, alpha: true }}
      style={{ width: '100%', height: '100%' }}
    >
      <ambientLight intensity={1.15} />
      <directionalLight position={[1.2, 2.2, 1.6]} intensity={1.5} />
      <directionalLight position={[-1.6, 1.2, -1]} intensity={0.6} />
      <InterviewerModel url={url} state={state} onFail={onFail} />
    </Canvas>
  )
}
