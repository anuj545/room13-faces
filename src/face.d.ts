import type * as THREE from 'three';
export function dropStill(scene: THREE.Object3D): number;
export function opening(loud: number): number;
export interface Face { gaze: { readonly weight: number; off(target: THREE.Vector3): number }; lips: { level(): number }; update(dt: number, o?: { mouth?: number; look?: THREE.Vector3 | null }): void }
export function createFace(root: THREE.Object3D): Face;
export interface Near { id: string; x: number; z: number; loud: number; low?: boolean }
export function looksAt<T extends Near>(me: { x: number; z: number }, people: T[]): T | null;
