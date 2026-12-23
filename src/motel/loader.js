// One loader for every model. The files in /fast are packed (tools/shrink.sh), so they need the decoder that comes with three.js.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
export const modelLoader = () => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
