import { createCanvas, loadImage } from '@napi-rs/canvas';
import fs from 'node:fs';
const man = JSON.parse(fs.readFileSync('src/game/assets/manifest.json','utf8'));
const skin = man.skins.bramble;
async function img(key){ return loadImage('public/' + man.images.find(i=>i.key===key).path); }
const P = {};
for (const k of [skin.body.key, skin.head.key, skin.leg.thigh.key, skin.leg.shin.key, skin.tail.key]) P[k] = await img(k);
const _boneAngle=(ax,ay,bx,by)=>{const dx=bx-ax,dy=by-ay;const l=Math.hypot(dx,dy)||1;return Math.atan2(-dx/l,dy/l);};

// Pose params mirror Goat.ts update(): [thighRotBack, kneeBack, thighRotFront, kneeFront, bodyDY]
const poses = {
  stand:   [0, 0.1, 0, 0.1, 0],
  crouch:  [-0.35, 0.94, 0.24, -0.65, 3.8],
  leap:    [0.42, 0.38, -0.48, -0.85, -2],
  tuck:    [-0.30, -1.05, -0.55, -1.25, -1],
};

const CW = 170, CH = 200;
const names = Object.keys(poses);
const c = createCanvas(CW*names.length, CH);
const ctx = c.getContext('2d');
ctx.fillStyle = '#8fc7a8';
ctx.fillRect(0,0,c.width,c.height);
const RIG = 1.18;
names.forEach((name, i) => {
  const [tb, kb, tf, kf, dy] = poses[name];
  ctx.save();
  ctx.translate(i*CW + CW/2, CH - 46);
  ctx.scale(RIG, RIG);
  ctx.save(); ctx.globalAlpha=0.4; ctx.beginPath(); ctx.ellipse(0, 2, 36, 7, 0, 0, Math.PI*2); ctx.fillStyle='rgba(20,30,20,0.6)'; ctx.fill(); ctx.restore();
  const hips = skin.leg.hips;
  const reach = skin.leg.thigh.h * 0.82 + skin.leg.shin.h * 0.92;
  const bodyBaseY = -Math.max(...hips.map(h => h.y + reach * h.scale)) + dy;
  ctx.save();
  ctx.translate(0, bodyBaseY);
  // tail
  ctx.save();
  ctx.translate(skin.tail.socketX, skin.tail.socketY);
  ctx.rotate(name==='leap'||name==='tuck' ? 0.25 : name==='crouch' ? -0.1 : 0);
  ctx.drawImage(P[skin.tail.key], -skin.tail.w*skin.tail.originX, -skin.tail.h*skin.tail.originY, skin.tail.w, skin.tail.h);
  ctx.restore();
  const drawLeg = (hip, rotT, rotK) => {
    ctx.save(); ctx.translate(hip.x, hip.y); ctx.scale(hip.scale, hip.scale);
    ctx.rotate(rotT);
    ctx.drawImage(P[skin.leg.thigh.key], -skin.leg.thigh.w*0.5, -skin.leg.thigh.h*0.08, skin.leg.thigh.w, skin.leg.thigh.h);
    ctx.translate(0, skin.leg.thigh.h * 0.82);
    ctx.rotate(rotK);
    ctx.drawImage(P[skin.leg.shin.key], -skin.leg.shin.w*0.5, -skin.leg.shin.h*0.1, skin.leg.shin.w, skin.leg.shin.h);
    ctx.restore();
  };
  let _bi=0, _fi=0;
  hips.forEach(h => { if (h.back) { drawLeg(h, tb, kb); _bi++; } });
  ctx.drawImage(P[skin.body.key], -skin.body.w/2, -skin.body.h/2, skin.body.w, skin.body.h);
  hips.forEach(h => { if (!h.back) { drawLeg(h, tf, kf); _fi++; } });
  ctx.save();
  ctx.translate(skin.head.socketX, skin.head.socketY + (name==='crouch'?1.3:0));
  ctx.rotate(name==='leap'?-0.08:0);
  ctx.drawImage(P[skin.head.key], -skin.head.w*skin.head.originX, -skin.head.h*skin.head.originY, skin.head.w, skin.head.h);
  ctx.restore();
  ctx.restore();
  ctx.restore();
  ctx.fillStyle = '#1d3328'; ctx.font = '12px sans-serif'; ctx.textAlign='center';
  ctx.fillText(name, i*CW+CW/2, CH-10);
});
fs.writeFileSync('/tmp/pose-sheet.png', c.toBuffer('image/png'));
console.log('ok');
