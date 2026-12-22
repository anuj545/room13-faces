// Things players can read. Data first, so the game can show the same text in a close-up. Wording is open to Pine.
import * as THREE from 'three';

export const documents = {
  housekeeping: {
    title: 'HOUSEKEEPING, NIGHT CART', clue: 'log', // kills "13 has been empty since Tuesday"
    rows: [['', 'Rm 11', 'Rm 12', 'Rm 13'], ['Wed', 'strip bed', '-', '2 towels'], ['Thu', '-', '-', '2 towels, soap'], ['Fri', '-', 'bulb out', '2 towels'], ['Sat', '-', '-', '2 towels, soup'], ['Sun', '-', '-', '2 towels'], ['Mon', '-', '-', '2 towels, soap'], ['Tue', '-', '-', '2 towels, soup'], ['Wed', '', '', '2 towels']],
    foot: 'signed D.M. every night',
  },
};

export function paper(doc, w = 0.3, h = 0.4) {
  const c = document.createElement('canvas'); c.width = 768; c.height = 1024; const g = c.getContext('2d');
  g.fillStyle = '#efe6d0'; g.fillRect(0, 0, 768, 1024); g.fillStyle = '#2a2522'; g.font = 'bold 40px Georgia'; g.fillText(doc.title, 44, 84);
  g.strokeStyle = '#a99c82'; g.lineWidth = 2; const x = [44, 150, 320, 480];
  doc.rows.forEach((r, i) => { const y = 170 + i * 82; g.beginPath(); g.moveTo(40, y + 24); g.lineTo(728, y + 24); g.stroke(); r.forEach((t, k) => { g.fillStyle = i && k === 3 ? '#1d2f63' : '#2a2522'; g.font = i ? 'italic 32px Georgia' : 'bold 30px Georgia'; g.fillText(t, x[k], y); }); });
  g.fillStyle = '#1d2f63'; g.font = 'italic 36px Georgia'; g.fillText(doc.foot, 300, 960);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }));
}
