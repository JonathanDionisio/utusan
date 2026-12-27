// sprites.js: the 2D artwork, drawn with canvas code instead of image files.
import { makeTexture } from './engine.js';

// Draws one person at horizontal offset ox, so several poses can sit side by side on one canvas
function drawPerson(g, ox, shirt, hair, o) {
  g.save(); g.translate(ox, 0);
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(32, 90, 18, 5, 0, 0, 7); g.fill();   // shadow
    g.fillStyle = o.pants || '#33415c'; g.fillRect(20, 62, 10, 26); g.fillRect(34, 62, 10, 26);   // legs
    g.fillStyle = '#d9c7a0'; g.fillRect(19, 85, 12, 4); g.fillRect(33, 85, 12, 4);                // tsinelas
    g.fillStyle = shirt; g.fillRect(16, 34, 32, 32); g.fillRect(8, 36, 9, 24); if (!o.armUp) g.fillRect(47, 36, 9, 24); // body + arms
    g.fillStyle = o.skin || '#c68b59'; g.fillRect(8, 58, 9, 6); if (!o.armUp) g.fillRect(47, 58, 9, 6);
    if (o.armUp) { g.fillStyle = shirt; g.fillRect(47, 22, 9, 16); g.fillStyle = o.skin || '#c68b59'; g.fillRect(47, 14, 9, 8); }   // right arm raised (waving)         // hands
    g.beginPath(); g.arc(32, 22, 15, 0, 7); g.fill();                                              // head
    g.fillStyle = hair; g.beginPath(); g.arc(32, 19, 15, Math.PI, 0); g.fill();                    // hair
    if (o.cap) { g.fillStyle = o.cap; g.beginPath(); g.arc(32, 17, 15, Math.PI, 0); g.fill(); g.fillRect(30, 14, 22, 4); }
    g.fillStyle = '#111'; g.fillRect(26, 23, 3, 4); g.fillRect(36, 23, 3, 4);                      // eyes
    if (o.angry) { g.fillRect(23, 18, 8, 2.5); g.fillRect(35, 18, 8, 2.5); g.fillRect(27, 31, 10, 2); } // frown + eyebrows
    else g.fillRect(28, 30, 8, 2);                                                                  // mouth
    if (o.big) { g.fillStyle = '#fff'; g.fillRect(24, 42, 16, 3); }
  g.restore();
}

export function personTexture(shirt, hair, o = {}) {
  return makeTexture(64, 96, g => drawPerson(g, 0, shirt, hair, o));
}

// Two poses in one picture (arm down | arm up), used by the waving NPCs
export function personSheetTexture(shirt, hair, o = {}) {
  return makeTexture(128, 96, g => {
    drawPerson(g, 0, shirt, hair, o);
    drawPerson(g, 64, shirt, hair, { ...o, armUp: true });
  });
}

export const dogTexture = makeTexture(96, 64, g => {
  g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(48, 58, 30, 5, 0, 0, 7); g.fill();
  g.fillStyle = '#8d5a2b'; g.beginPath(); g.ellipse(46, 36, 28, 14, 0, 0, 7); g.fill();           // body
  g.fillRect(24, 44, 6, 14); g.fillRect(36, 44, 6, 14); g.fillRect(56, 44, 6, 14); g.fillRect(66, 44, 6, 14); // legs
  g.beginPath(); g.arc(76, 28, 14, 0, 7); g.fill();                                                // head
  g.fillStyle = '#5e3a18'; g.beginPath(); g.ellipse(68, 18, 5, 10, 0.4, 0, 7); g.fill();           // ear
  g.fillStyle = '#8d5a2b'; g.fillRect(8, 22, 16, 6);                                               // tail
  g.fillStyle = '#111'; g.fillRect(80, 24, 4, 4); g.fillRect(88, 30, 5, 5);                        // eye, nose
  g.fillStyle = '#e76f6f'; g.fillRect(80, 38, 7, 6);                                               // tongue
});

// The yellow "!" above the person who has a chore for you
export const bangTexture = makeTexture(64, 64, g => {
  g.fillStyle = '#f4a261'; g.beginPath(); g.arc(32, 32, 28, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.font = 'bold 44px sans-serif'; g.textAlign = 'center'; g.fillText('!', 32, 48);
});

export function signTexture(text, color) {
  return makeTexture(384, 64, g => {
    g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 384, 64);
    g.fillStyle = color; g.fillRect(0, 0, 384, 8);
    g.fillStyle = '#3a2a1a'; g.font = 'bold 27px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 192, 36);
  });
}

// A coin or a bill, depending on type.bill
export function coinTexture(type) {
  return makeTexture(64, 64, g => {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (type.bill) {
      g.fillStyle = type.color; g.fillRect(4, 14, 56, 36);
      g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(9, 19, 46, 26);
      g.fillStyle = '#fff'; g.font = 'bold 20px sans-serif'; g.fillText('₱' + type.value, 32, 33);
    } else {
      g.fillStyle = type.color; g.beginPath(); g.arc(32, 32, 26, 0, 7); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 4; g.stroke();
      g.fillStyle = 'rgba(0,0,0,.6)'; g.font = 'bold 24px sans-serif'; g.fillText('₱' + type.value, 32, 34);
    }
  });
}

// Cars and motorbikes. view: 'side' (driving left/right) or 'front' (driving toward/away from the camera).
// Side views are drawn facing right; the sprite is flipped when the vehicle drives left.
export function vehicleTexture(kind, view, color) {
  const [w, h] = { car: { side: [128, 64], front: [80, 64] }, bike: { side: [96, 64], front: [48, 64] } }[kind][view];
  return makeTexture(w, h, g => {
    const wheel = (x, y, r) => { g.fillStyle = '#222'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#999'; g.beginPath(); g.arc(x, y, r * 0.45, 0, 7); g.fill(); };
    const glass = '#bfe6ff', lamp = '#ffe66d';
    if (kind === 'car' && view === 'side') {
      g.fillStyle = color; g.fillRect(4, 28, 120, 24);
      g.beginPath(); g.moveTo(26, 28); g.lineTo(40, 8); g.lineTo(88, 8); g.lineTo(104, 28); g.fill();           // cabin
      g.fillStyle = glass; g.beginPath(); g.moveTo(34, 28); g.lineTo(44, 13); g.lineTo(62, 13); g.lineTo(62, 28); g.fill();
      g.beginPath(); g.moveTo(68, 28); g.lineTo(68, 13); g.lineTo(86, 13); g.lineTo(96, 28); g.fill();
      g.fillStyle = lamp; g.fillRect(118, 32, 6, 6);
      wheel(32, 52, 10); wheel(96, 52, 10);
    } else if (kind === 'car') {
      g.fillStyle = color; g.fillRect(8, 24, 64, 28); g.fillRect(16, 6, 48, 22);
      g.fillStyle = glass; g.fillRect(20, 10, 40, 14);
      g.fillStyle = lamp; g.fillRect(10, 34, 10, 7); g.fillRect(60, 34, 10, 7);
      g.fillStyle = '#222'; g.fillRect(6, 46, 12, 16); g.fillRect(62, 46, 12, 16);
    } else if (view === 'side') {
      wheel(18, 50, 11); wheel(78, 50, 11);
      g.fillStyle = color; g.fillRect(28, 34, 38, 10); g.fillRect(66, 24, 5, 22);                                // body + front fork
      g.fillStyle = '#264653'; g.fillRect(34, 14, 14, 22);                                                       // rider
      g.fillStyle = '#c68b59'; g.beginPath(); g.arc(42, 8, 8, 0, 7); g.fill();
      g.fillStyle = '#e63946'; g.beginPath(); g.arc(42, 7, 8, Math.PI, 0); g.fill();                             // helmet
    } else {
      g.fillStyle = '#222'; g.fillRect(20, 36, 8, 28);
      g.fillStyle = color; g.fillRect(14, 28, 20, 10);
      g.fillStyle = '#264653'; g.fillRect(14, 12, 20, 18);
      g.fillStyle = '#444'; g.fillRect(8, 24, 32, 3);
      g.fillStyle = '#c68b59'; g.beginPath(); g.arc(24, 8, 8, 0, 7); g.fill();
      g.fillStyle = '#e63946'; g.beginPath(); g.arc(24, 7, 8, Math.PI, 0); g.fill();
      g.fillStyle = lamp; g.fillRect(21, 38, 6, 5);
    }
  });
}
