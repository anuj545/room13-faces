// red and green: the bumps. blue: light and dark of the photograph, with its average taken out, so the game keeps its own colours
import sharp from 'sharp';
const [,, raw, out] = process.argv, N = 1024;
for (const [src, name] of Object.entries({ asphalt_02: 'asphalt', painted_plaster_wall: 'plaster', white_stucco: 'stucco', dirty_carpet: 'carpet', linoleum_brown: 'lino', rosewood_veneer1: 'wood' })) {
  const get = (s, g) => { let p = sharp(`${raw}/${src}_${s}.jpg`).resize(N, N).removeAlpha(); if (g) p = p.greyscale(); return p.raw().toBuffer({ resolveWithObject: true }); };
  const n = await get('n'), d = await get('d', true), c = d.info.channels, k = n.info.channels; let mean = 0, sq = 0; for (let i = 0; i < N * N; i++) { const v = d.data[i * c]; mean += v; sq += v * v; } mean /= N * N; const sd = Math.sqrt(sq / N / N - mean * mean), gain = Math.min(3, 26 / sd);
  const b = Buffer.alloc(N * N * 3); for (let i = 0; i < N * N; i++) { b[i * 3] = n.data[i * k]; b[i * 3 + 1] = n.data[i * k + 1]; b[i * 3 + 2] = Math.max(0, Math.min(255, 128 + (d.data[i * c] - mean) * gain)); }
  const r = await sharp(b, { raw: { width: N, height: N, channels: 3 } }).jpeg({ quality: 74, chromaSubsampling: '4:4:4', mozjpeg: true }).toFile(`${out}/${name}.jpg`); console.log(name, 'mean', mean.toFixed(0), 'sd', sd.toFixed(1), (r.size / 1e3).toFixed(0) + ' kB');
}
