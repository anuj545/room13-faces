// Things players can read. Data first, so the game can show the same text in a close-up. Wording is open to Pine.
import * as THREE from 'three';

export const documents = {
  housekeeping: {
    title: 'HOUSEKEEPING, NIGHT CART', clue: 'log', // kills "13 has been empty since Tuesday"
    rows: [['', 'Rm 11', 'Rm 12', 'Rm 13'], ['Wed', 'strip bed', '-', '2 towels'], ['Thu', '-', '-', '2 towels, soap'], ['Fri', '-', 'bulb out', '2 towels'], ['Sat', '-', '-', '2 towels, soup'], ['Sun', '-', '-', '2 towels'], ['Mon', '-', '-', '2 towels, soap'], ['Tue', '-', '-', '2 towels, soup'], ['Wed', '', '', '2 towels']],
    foot: 'signed D.M. every night',
  },
};

// Taped to the ice machine. The words match story.js iceLabel. Without it, nobody can work out how to thaw the key.
export const iceNote = { title: 'OUT OF ORDER', cols: [44, 44], rows: [['Runs off the CORRIDOR circuit.', ''], ['Somebody has to HOLD', ''], ['the ICE switch at the', ''], ['office breaker.', ''], ['Corridor goes dark.', '']], foot: 'let go and it freezes again. D.M.' };

// Taped up over the dryers. The words match story.js dryerNote.
export const dryerPaper = { title: 'DRYERS', cols: [44, 44], rows: [['NOT AFTER 10 PM.', ''], ['The whole motel', ''], ['can hear it.', ''], ['It runs on after', ''], ['you let go.', '']], foot: 'D.M.' };

// The register before the wardrobe opens. The empty box is the evidence: paid to the 30th, never checked out.
export const registerThirteen = { title: 'REGISTER, ROOM 13', cols: [44, 290, 420, 590], rows: [['Guest', 'In', 'Paid to', 'Out'], ['M. Voss', '2nd', '30th', '']], foot: 'nothing written under Out. D. Marsh' };

// Step 8. pages come from the server's 'document' event. The wall has what was banked, the register what was written down.
// Each gap is a single digit, in thousands, and the three gaps in date order open the safe.
const money = (n) => '$' + n.toLocaleString('en-US'), nth = (d) => d + (d % 10 === 1 && d !== 11 ? 'st' : d % 10 === 2 && d !== 12 ? 'nd' : d % 10 === 3 && d !== 13 ? 'rd' : 'th');
export function booksDoc(id, pages) {
  return id === 'wall'
    ? { title: 'BANK SLIPS, circled in red', cols: [44, 380], rows: [['Paid in', 'Amount'], ...pages.map((p) => [nth(p.day), money(p.banked)])], foot: 'what he BANKED. what he wrote: her register' }
    : { title: 'REGISTER, NIGHT TAKINGS', cols: [44, 380], rows: [['Night of', 'Taken'], ...pages.map((p) => [nth(p.day), money(p.written)])], foot: 'the gap is always whole thousands' };
}

export function paper(doc, w = 0.3, h = 0.4) {
  const c = document.createElement('canvas'); c.width = 768; c.height = 1024; const g = c.getContext('2d');
  g.fillStyle = '#efe6d0'; g.fillRect(0, 0, 768, 1024); g.fillStyle = '#2a2522'; g.font = 'bold 40px Georgia'; g.fillText(doc.title, 44, 84);
  g.strokeStyle = '#a99c82'; g.lineWidth = 2; const x = doc.cols || [44, 150, 320, 480], big = doc.cols ? 1.9 : 1, gap = doc.cols ? 170 : 82;
  doc.rows.forEach((r, i) => { const y = 170 + i * gap; g.beginPath(); g.moveTo(40, y + 24); g.lineTo(728, y + 24); g.stroke(); r.forEach((t, k) => { g.fillStyle = i && k === 3 ? '#1d2f63' : '#2a2522'; g.font = i ? `italic ${32 * big}px Georgia` : `bold ${30 * big * 0.8}px Georgia`; g.fillText(t, x[k], y); }); });
  g.fillStyle = '#1d2f63'; g.font = 'italic 36px Georgia'; g.fillText(doc.foot, doc.cols ? 44 : 300, 960);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }));
}
