// Rooftop Rumble: hit sparks, dust and floating damage numbers. Pure canvas
// shapes, spawned from world events, so a hit reads even at a glance.
export function makeParticles() {
  return { sparks: [], dust: [], texts: [] };
}

function rand(seedObj, min, max) {
  seedObj.s = (seedObj.s * 1664525 + 1013904223) >>> 0;
  return min + (seedObj.s / 4294967296) * (max - min);
}

export function spawnHit(particles, at, heavy, damage, combo) {
  const seed = { s: (at.x * 31 + at.y * 17 + damage * 7) >>> 0 || 1 };
  const count = heavy ? 16 : 10;
  for (let i = 0; i < count; i += 1) {
    const angle = rand(seed, 0, Math.PI * 2);
    const speed = rand(seed, 90, heavy ? 420 : 300);
    particles.sparks.push({
      x: at.x,
      y: at.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      life: rand(seed, 0.18, 0.4),
      maxLife: 0.4,
      size: rand(seed, 3, heavy ? 9 : 6),
      colour: i % 3 === 0 ? '#ffffff' : '#ffd94d',
    });
  }
  particles.texts.push({
    x: at.x,
    y: at.y - 26,
    vy: -70,
    life: 0.7,
    maxLife: 0.7,
    text: `${damage}`,
    combo,
  });
}

export function spawnBlock(particles, at) {
  const seed = { s: (at.x * 13 + at.y * 29) >>> 0 || 3 };
  for (let i = 0; i < 7; i += 1) {
    const angle = rand(seed, -Math.PI / 2 - 0.7, -Math.PI / 2 + 0.7);
    const speed = rand(seed, 80, 200);
    particles.sparks.push({
      x: at.x,
      y: at.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.25,
      maxLife: 0.25,
      size: 3,
      colour: '#9be8ff',
    });
  }
  particles.texts.push({ x: at.x, y: at.y - 24, vy: -50, life: 0.5, maxLife: 0.5, text: 'BLOCK', combo: 0 });
}

export function spawnDust(particles, x, y, count = 4) {
  for (let i = 0; i < count; i += 1) {
    particles.dust.push({
      x: x + (Math.random() - 0.5) * 30,
      y: y - 2,
      vx: (Math.random() - 0.5) * 40,
      vy: -Math.random() * 30,
      life: 0.45,
      maxLife: 0.45,
      size: 4 + Math.random() * 6,
    });
  }
}

export function stepParticles(particles, dt) {
  for (const list of [particles.sparks, particles.dust, particles.texts]) {
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const p = list[i];
      p.life -= dt;
      if (p.life <= 0) {
        list.splice(i, 1);
        continue;
      }
      if (p.vx !== undefined) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.vy !== undefined) p.vy += 500 * dt;
      }
    }
  }
}

export function drawParticles(ctx, particles) {
  for (const s of particles.sparks) {
    const alpha = Math.max(0, s.life / s.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = s.colour;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size * alpha + 1, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const d of particles.dust) {
    const alpha = Math.max(0, d.life / d.maxLife) * 0.35;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#cbb8ff';
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const t of particles.texts) {
    const alpha = Math.max(0, t.life / t.maxLife);
    ctx.globalAlpha = alpha;
    ctx.font = '900 22px "Arial Black", sans-serif';
    ctx.fillStyle = t.text === 'BLOCK' ? '#9be8ff' : '#ffd94d';
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 4;
    ctx.strokeText(t.text, t.x, t.y);
    ctx.fillText(t.text, t.x, t.y);
    if (t.combo > 1) {
      ctx.font = '700 13px Arial, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`${t.combo} HITS`, t.x, t.y + 18);
    }
  }
  ctx.globalAlpha = 1;
}
