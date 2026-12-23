import { defineConfig } from 'vite';
import fs from 'node:fs'; import path from 'node:path';
// Dev only: lets the test page save its own screenshots and video frames into captures/ (git-ignored).
const capture = { name: 'capture', configureServer(s) { s.middlewares.use('/__capture', (req, res) => {
  const name = path.basename(new URL(req.url, 'http://x').searchParams.get('name') || 'shot.jpg'); const dir = path.resolve('captures'); fs.mkdirSync(dir, { recursive: true });
  const chunks = []; req.on('data', (c) => chunks.push(c)); req.on('end', () => { fs.writeFileSync(path.join(dir, name), Buffer.concat(chunks)); res.end('ok'); }); }); } };
export default defineConfig({ plugins: [capture], server: { proxy: { '/ws': { target: 'ws://localhost:8787', ws: true }, '/v/': 'http://localhost:8787' }, watch: { ignored: ['**/assets/**', '**/captures/**'] } }, build: { rollupOptions: { input: { motel: 'motel.html', play: 'play.html', viewer: 'viewer.html' } } } });
