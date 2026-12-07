import { createCanvas, loadImage } from '@napi-rs/canvas';
import fs from 'node:fs';
import { computePose, project } from '../src/game/objects/goatSkeleton.ts';

const man = JSON.parse(fs.readFileSync('src/game/assets/manifest.json','utf8'));
const skin = man.skins.bramble;
async function img(key){ return loadImage('public/' + man.images.find(i=>i.key===key).path); }
const P = {};
for (const k of [skin.body.key, skin.head.key, skin.leg.thigh.key, skin.leg.shin.key, skin.tail.key]) P[k] = await img(k);

const boneAngle = (ax,ay,bx,by)=>{const dx=bx-ax,dy=by-ay;const l=Math.hypot(dx,dy)||1;return Math.atan2(-dx/l,dy/l);};

const poses = [
  ['idle', { state:'idle', aimPower:0, aimX:0, aimY:0, velX:0, velY:0, bobT:0.4, bounce:1, headScale:1 }],
  ['crouch 50%', { state:'crouch', aimPower:0.5, aimX:0.9, aimY:0.6, velX:0, velY:0, bobT:0, bounce:1, headScale:1 }],
  ['crouch 100% up-right', { state:'crouch', aimPower:1, aimX:0.8, aimY:0.9, velX:0, velY:0, bobT:0, bounce:1, headScale:1 }],
  ['jump steep', { state:'jump', aimPower:0, aimX:0, aimY:0, velX:300, velY:700, bobT:0, bounce:1, headScale:1 }],
  ['fall tuck', { state:'fall', aimPower:0, aimX:0, aimY:0, velX:200, velY:150, bobT:0, bounce:1, headScale:1 }],
  ['land', { state:'land', aimPower:0, aimX:0, aimY:0, velX:0, velY:0, bobT:0, bounce:1, headScale:1 }],
];

const CW = 150, CH = 170;
const c = createCanvas(CW*poses.length, CH);
const ctx = c.getContext('2d');
ctx.fillStyle = '#8fc7a8';
ctx.fillRect(0,0,c.width,c.height);
const RIG = 1.18;
poses.forEach(([name, input], i) => {
  const pose = computePose(input);
  ctx.save();
  ctx.translate(i*CW + CW/2, CH - 40);
  ctx.scale(RIG, RIG);
  // shadow
  ctx.save(); ctx.globalAlpha=0.4; ctx.beginPath(); ctx.ellipse(0, 2, 34, 7, 0, 0, Math.PI*2); ctx.fillStyle='rgba(20,30,20,0.6)'; ctx.fill(); ctx.restore();
  const pel = project(pose.pelvis), ch = project(pose.chest);
  const nk = project(pose.neck);
  const tb = project(pose.tailBase), tt = project(pose.tailTip);
  // tail
  ctx.save(); ctx.translate(tb.x, tb.y); ctx.rotate(Math.atan2(tt.y-tb.y, tt.x-tb.x)+2.5);
  ctx.drawImage(P[skin.tail.key], -skin.tail.w*skin.tail.originX, -skin.tail.h*skin.tail.originY, skin.tail.w, skin.tail.h); ctx.restore();
  // far legs (side -1 when facing right: far = z<0 → drawn first)
  const drawLeg = (lp, far) => {
    const hipS = project(lp.hip), kneeS = project(lp.knee), hoofS = project(lp.hoof);
    if (far) { ctx.save(); ctx.globalAlpha = 0.85; }
    ctx.save(); ctx.translate(hipS.x, hipS.y); ctx.rotate(boneAngle(hipS.x,hipS.y,kneeS.x,kneeS.y));
    ctx.drawImage(P[skin.leg.thigh.key], -skin.leg.thigh.w*0.5, -skin.leg.thigh.h*0.08, skin.leg.thigh.w, skin.leg.thigh.h); ctx.restore();
    ctx.save(); ctx.translate(kneeS.x, kneeS.y); ctx.rotate(boneAngle(kneeS.x,kneeS.y,hoofS.x,hoofS.y));
    ctx.drawImage(P[skin.leg.shin.key], -skin.leg.shin.w*0.5, -skin.leg.shin.h*0.1, skin.leg.shin.w, skin.leg.shin.h); ctx.restore();
    if (far) ctx.restore();
  };
  pose.legs.filter(l=>l.side<0).forEach(l=>drawLeg(l,true));
  // body
  ctx.save(); ctx.translate((pel.x+ch.x)/2,(pel.y+ch.y)/2); ctx.rotate(-pose.bodyAng);
  ctx.drawImage(P[skin.body.key], -skin.body.w/2, -skin.body.h/2, skin.body.w, skin.body.h); ctx.restore();
  pose.legs.filter(l=>l.side>0).forEach(l=>drawLeg(l,false));
  // head
  ctx.save(); ctx.translate(nk.x, nk.y + 8); ctx.rotate(-pose.headAng); ctx.scale(pose.headScale, pose.headScale);
  ctx.drawImage(P[skin.head.key], -skin.head.w*skin.head.originX, -skin.head.h*skin.head.originY, skin.head.w, skin.head.h); ctx.restore();
  ctx.restore();
  ctx.fillStyle = '#1d3328'; ctx.font = '11px sans-serif'; ctx.textAlign='center';
  ctx.fillText(name, i*CW+CW/2, CH-8);
});
fs.writeFileSync('/tmp/pose-sheet.png', c.toBuffer('image/png'));
console.log('ok');
