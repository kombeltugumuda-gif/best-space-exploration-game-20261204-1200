// Starward Survey — render.js
// Everything the eye sees: the golden-hour expanse (BRINDLE's glow, warm
// rim light on the worlds), the ship, the course line, the HUD with its
// resource figures, the survey log, the market, and the title / win / lose
// screens. All drawing is plain canvas, no images, no network.

import { MAP, VIEW, PALETTE, ECONOMY } from './config.js';
import { formatClock } from './world.js';
import { marketRowDefs, nearestUncharted, actionAtHand } from './scan.js';

export function cameraFor(world) {
  // On the title screen the camera sits between home and BRINDLE, so the
  // cover shows a world, the station's neighbourhood and the star's glow.
  const focus = world.state.screen === 'title'
    ? { x: 1750, y: 1750 }
    : world.state.ship;
  const x = Math.max(0, Math.min(MAP.width - VIEW.width, focus.x - VIEW.width / 2));
  const y = Math.max(0, Math.min(MAP.height - VIEW.height, focus.y - VIEW.height / 2));
  return { x, y };
}

export function screenToWorld(world, sx, sy) {
  const cam = cameraFor(world);
  return { x: sx + cam.x, y: sy + cam.y };
}

function bar(ctx, x, y, w, h, frac, color, label, text) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * Math.min(1, Math.max(0, frac))), h - 2);
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  // Dark outline so the text reads on the bar fill as well as off it.
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.lineWidth = 3;
  ctx.strokeText(label, x + 6, y + h / 2);
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(label, x + 6, y + h / 2);
  ctx.textAlign = 'right';
  ctx.strokeText(text, x + w - 6, y + h / 2);
  ctx.fillText(text, x + w - 6, y + h / 2);
  ctx.textAlign = 'left';
}

function planetGradient(ctx, p, cam, time) {
  const x = p.x - cam.x;
  const y = p.y - cam.y;
  const g = ctx.createRadialGradient(
    x - p.r * 0.35, y - p.r * 0.35, p.r * 0.1,
    x, y, p.r,
  );
  g.addColorStop(0, p.color);
  g.addColorStop(0.75, shade(p.color, 0.55));
  g.addColorStop(1, '#0a0a18');
  return g;
}

// Darken a #rrggbb colour by a factor.
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * f);
  const g = Math.round(((n >> 8) & 255) * f);
  const b = Math.round((n & 255) * f);
  return `rgb(${r},${g},${b})`;
}

function drawStarfield(ctx, world, cam, time) {
  for (const s of world.stars) {
    const x = s.x - cam.x;
    const y = s.y - cam.y;
    if (x < -4 || x > VIEW.width + 4 || y < -4 || y > VIEW.height + 4) continue;
    const tw = 0.55 + 0.45 * Math.sin(time * 1.5 + s.tw);
    ctx.globalAlpha = tw;
    ctx.fillStyle = s.bright ? '#fff6d8' : '#cdd6ff';
    ctx.beginPath();
    ctx.arc(x, y, s.r, 0, Math.PI * 2);
    ctx.fill();
    if (s.bright) {
      ctx.globalAlpha = tw * 0.5;
      ctx.fillRect(x - 6, y - 0.5, 12, 1);
      ctx.fillRect(x - 0.5, y - 6, 1, 12);
    }
  }
  ctx.globalAlpha = 1;
}

function drawBrindle(ctx, world, cam, time) {
  const st = world.star;
  const x = st.x - cam.x;
  const y = st.y - cam.y;
  // The golden-hour glow: a wide warm halo, then the burning disc.
  const halo = ctx.createRadialGradient(x, y, st.radius * 0.4, x, y, st.radius * 5.0);
  halo.addColorStop(0, 'rgba(255, 190, 90, 0.65)');
  halo.addColorStop(0.35, 'rgba(255, 150, 60, 0.26)');
  halo.addColorStop(1, 'rgba(255, 140, 50, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(x - st.radius * 5.0, y - st.radius * 5.0, st.radius * 10, st.radius * 10);
  const disc = ctx.createRadialGradient(x - 30, y - 30, 10, x, y, st.radius);
  disc.addColorStop(0, '#fff3c4');
  disc.addColorStop(0.5, '#ffb347');
  disc.addColorStop(1, '#e05a1e');
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(x, y, st.radius, 0, Math.PI * 2);
  ctx.fill();
  // Corona shimmer.
  ctx.strokeStyle = `rgba(255, 200, 110, ${0.25 + 0.1 * Math.sin(time * 2)})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, st.radius * 1.25, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('BRINDLE', x, y + st.radius + 24);
}

function drawPlanet(ctx, world, p, cam, time) {
  const x = p.x - cam.x;
  const y = p.y - cam.y;
  if (x < -p.r - 140 || x > VIEW.width + p.r + 140 || y < -p.r - 40 || y > VIEW.height + p.r + 40) return;
  if (p.ring) {
    ctx.strokeStyle = 'rgba(232, 226, 208, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y, p.r * 1.7, p.r * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = planetGradient(ctx, p, cam, time);
  ctx.beginPath();
  ctx.arc(x, y, p.r, 0, Math.PI * 2);
  ctx.fill();
  // Warm rim light on the side facing BRINDLE.
  const toStar = Math.atan2(world.star.y - p.y, world.star.x - p.x);
  ctx.strokeStyle = 'rgba(255, 200, 110, 0.75)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x, y, p.r - 1, toStar - 1.1, toStar + 1.1);
  ctx.stroke();
  // Surface speckles, fixed per planet.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  const n = 5 + (p.r % 4);
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2 + p.x;
    const d = p.r * 0.45;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7, p.r * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = p.charted ? PALETTE.green : PALETTE.gold;
  ctx.fillText(p.name, x, y + p.r + 18);
  ctx.font = '11px monospace';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText(p.charted ? 'CHARTED' : `UNCHARTED · +${p.reward} cr`, x, y + p.r + 34);
}

function drawStation(ctx, s, cam) {
  const x = s.x - cam.x;
  const y = s.y - cam.y;
  if (x < -120 || x > VIEW.width + 120 || y < -120 || y > VIEW.height + 120) return;
  ctx.strokeStyle = PALETTE.cyan;
  ctx.lineWidth = 2;
  // A ring station: hub, spokes, docking ring.
  ctx.beginPath();
  ctx.arc(x, y, s.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, s.r * 0.45, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * s.r * 0.45, y + Math.sin(a) * s.r * 0.45);
    ctx.lineTo(x + Math.cos(a) * s.r, y + Math.sin(a) * s.r);
    ctx.stroke();
  }
  ctx.fillStyle = '#0d2036';
  ctx.beginPath();
  ctx.arc(x, y, s.r * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(s.name, x, y + s.r + 18);
  ctx.font = '11px monospace';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('STATION · press E to dock', x, y + s.r + 33);
}

function drawAnomaly(ctx, a, cam, time) {
  const x = a.x - cam.x;
  const y = a.y - cam.y;
  if (x < -80 || x > VIEW.width + 80 || y < -80 || y > VIEW.height + 80) return;
  const pulse = 0.5 + 0.3 * Math.sin(time * 2.5);
  ctx.strokeStyle = `rgba(111, 211, 231, ${pulse})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, a.r * (1 + 0.15 * Math.sin(time * 2.5)), 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, a.r * 0.55, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(a.name, x, y + a.r + 18);
  ctx.font = '11px monospace';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText(a.surveyed ? 'SURVEYED' : 'ANOMALY · press E to survey', x, y + a.r + 33);
}

function drawDerelict(ctx, d, cam) {
  const x = d.x - cam.x;
  const y = d.y - cam.y;
  if (x < -100 || x > VIEW.width + 100 || y < -100 || y > VIEW.height + 100) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.5);
  ctx.strokeStyle = '#8a7a5a';
  ctx.lineWidth = 2;
  ctx.strokeRect(-34, -10, 68, 20);
  ctx.beginPath();
  ctx.moveTo(34, 0);
  ctx.lineTo(52, -8);
  ctx.lineTo(52, 8);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(d.name, x, y + 52);
  ctx.font = '11px monospace';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText(d.salvaged ? 'SALVAGED' : 'DERELICT · press E to salvage', x, y + 67);
}

function drawShip(ctx, world, cam, time) {
  const { ship } = world.state;
  const x = ship.x - cam.x;
  const y = ship.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle + Math.PI / 2);
  // Thrust flame, flickering.
  if (world.state.thrusting) {
    const fl = 16 + Math.random() * 10;
    ctx.fillStyle = 'rgba(255, 170, 60, 0.9)';
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(0, 12 + fl);
    ctx.lineTo(6, 12);
    ctx.closePath();
    ctx.fill();
  }
  // The SS Starward: a gold-trimmed dart with a lit cockpit.
  ctx.fillStyle = '#e8e2d0';
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(11, 12);
  ctx.lineTo(0, 7);
  ctx.lineTo(-11, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.cyan;
  ctx.beginPath();
  ctx.arc(0, -6, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Scan channel ring around the target.
  const scan = world.state.scan;
  if (scan) {
    const tx = scan.ref.x - cam.x;
    const ty = scan.ref.y - cam.y;
    ctx.strokeStyle = PALETTE.cyan;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(tx, ty, scan.ref.r + 16, -Math.PI / 2, -Math.PI / 2 + scan.progress * Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.cyan;
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    const label = scan.kind === 'scan' ? 'SCANNING…' : scan.kind === 'survey' ? 'SURVEYING…' : 'SALVAGING…';
    ctx.fillText(label, tx, ty - scan.ref.r - 26);
  }
}

function drawCourse(ctx, world, cam) {
  const { course, ship } = world.state;
  if (!course || world.state.docked) return;
  const x0 = ship.x - cam.x;
  const y0 = ship.y - cam.y;
  const x1 = course.x - cam.x;
  const y1 = course.y - cam.y;
  ctx.strokeStyle = 'rgba(242, 193, 78, 0.8)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(x1, y1, 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'center';
  const label = course.kind === 'world' ? `COURSE: ${course.ref.name}`
    : course.kind === 'station' ? `COURSE: ${course.ref.name}` : 'COURSE SET';
  ctx.fillText(label, x1, y1 - 14);
}

function drawHud(ctx, world) {
  const { state } = world;
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.fillRect(14, 12, 320, 132);
  ctx.strokeRect(14, 12, 320, 132);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('SS STARWARD', 26, 32);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '11px monospace';
  ctx.fillText(`T+${formatClock(state.time)}`, 250, 32);
  const fuelColor = state.fuel < 20 ? PALETTE.red : PALETTE.gold;
  bar(ctx, 26, 42, 296, 18, state.fuel / state.fuelMax, fuelColor, 'FUEL',
    `${Math.floor(state.fuel)}/${state.fuelMax}`);
  bar(ctx, 26, 64, 296, 18, state.hull / 100, state.hull < 30 ? PALETTE.red : PALETTE.green, 'HULL',
    `${Math.floor(state.hull)}%`);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 13px monospace';
  ctx.fillText(`SUPPLIES  ${Math.floor(state.supplies)}`, 26, 100);
  ctx.fillText(`CREDITS   ${state.credits} cr`, 26, 118);
  ctx.fillText(`CHARTED   ${state.charted}/9  ·  DISCOVERIES ${state.discoveries}`, 26, 136);
}

function drawLog(ctx, world) {
  const { state } = world;
  const x = VIEW.width - 314;
  const y = 12;
  const h = 232;
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.fillRect(x, y, 300, h);
  ctx.strokeRect(x, y, 300, h);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('SURVEY LOG', x + 12, y + 22);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '11px monospace';
  ctx.fillText(`${state.discoveries} discoveries`, x + 190, y + 22);
  const entries = state.log.slice(-8);
  ctx.font = '12px monospace';
  if (entries.length === 0) {
    ctx.fillStyle = PALETTE.textDim;
    ctx.fillText('No discoveries yet —', x + 12, y + 52);
    ctx.fillText('fly to a world and press E.', x + 12, y + 70);
  } else {
    entries.forEach((e, i) => {
      ctx.fillStyle = i === entries.length - 1 ? PALETTE.text : PALETTE.textDim;
      ctx.fillText(`${formatClock(e.t)}  ${e.text}`, x + 12, y + 52 + i * 20);
    });
  }
}

function drawObjective(ctx, world) {
  const { state } = world;
  const next = nearestUncharted(world);
  ctx.fillStyle = 'rgba(8, 14, 32, 0.6)';
  ctx.fillRect(14, VIEW.height - 66, 560, 52);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'left';
  const goal = state.charted >= 9
    ? 'All 9 worlds charted — dock at HARBOUR LIGHT to finish.'
    : 'Chart all 9 worlds, then dock at HARBOUR LIGHT.';
  ctx.fillText(goal, 26, VIEW.height - 44);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '12px monospace';
  const nav = next
    ? `Nearest uncharted: ${next.planet.name} — ${Math.round(next.distance)} px`
    : 'Every world is charted.';
  const act = actionAtHand(world);
  const hint = act ? `E: ${act.kind === 'dock' ? `dock at ${act.ref.name}` : act.kind === 'undock' ? 'undock' : act.kind === 'scan' ? `scan ${act.ref.name}` : act.kind === 'survey' ? `survey ${act.ref.name}` : `salvage ${act.ref.name}`}` : '';
  ctx.fillText(`${nav}${hint ? `   ·   ${hint}` : ''}`, 26, VIEW.height - 24);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '11px monospace';
  ctx.fillText('W thrust · A/D steer · S brake · click map to set a course · P pause · M mute · R restart', 26, VIEW.height - 8);
}

function drawMarket(ctx, world) {
  const { state } = world;
  const station = state.docked;
  if (!station) return;
  const rows = marketRowDefs(world);
  const panelX = 340;
  const panelW = 600;
  const rowH = 36;
  const panelY = 470;
  const panelH = 34 + rows.length * rowH + 14;
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.fillRect(panelX, panelY, panelW, panelH);
  ctx.strokeRect(panelX, panelY, panelW, panelH);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`${station.name} — MARKET`, panelX + 16, panelY + 22);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '12px monospace';
  ctx.fillText('click a row to buy · E to undock', panelX + 360, panelY + 22);
  world.ui.marketRows = [];
  rows.forEach((row, i) => {
    const y = panelY + 34 + i * rowH;
    const rect = { x: panelX + 10, y, w: panelW - 20, h: rowH - 6, id: row.id };
    world.ui.marketRows.push(rect);
    ctx.fillStyle = row.disabled ? 'rgba(255,255,255,0.04)' : 'rgba(242, 193, 78, 0.10)';
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.strokeStyle = row.disabled ? 'rgba(255,255,255,0.08)' : PALETTE.panelEdge;
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
    ctx.fillStyle = row.owned ? PALETTE.green : row.disabled ? PALETTE.textDim : PALETTE.text;
    ctx.font = 'bold 13px monospace';
    ctx.fillText(row.owned ? `${row.label} — INSTALLED` : row.label, rect.x + 10, rect.y + rect.h / 2 + 1);
    ctx.textAlign = 'right';
    ctx.fillText(row.owned ? '' : `${row.cost} cr`, rect.x + rect.w - 10, rect.y + rect.h / 2 + 1);
    ctx.textAlign = 'left';
  });
}

function drawTitle(ctx, world, time) {
  ctx.fillStyle = 'rgba(5, 7, 15, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 64px monospace';
  ctx.fillText('STARWARD SURVEY', VIEW.width / 2, 260);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '20px monospace';
  ctx.fillText('Chart the nine worlds of the Meridian Expanse', VIEW.width / 2, 300);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '15px monospace';
  ctx.fillText('Fuel is finite. Supplies run out in 12 minutes. BRINDLE burns.', VIEW.width / 2, 330);
  ctx.fillText('W / arrows fly · E scan & dock · click the map to set a course', VIEW.width / 2, 356);
  if (Math.sin(time * 3) > -0.2) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 22px monospace';
    ctx.fillText('— PRESS ENTER TO BEGIN —', VIEW.width / 2, 420);
  }
}

function drawEnd(ctx, world) {
  const { state } = world;
  ctx.fillStyle = 'rgba(5, 7, 15, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  if (state.over === 'win') {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 52px monospace';
    ctx.fillText('SURVEY COMPLETE', VIEW.width / 2, 300);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '20px monospace';
    const s = state.winStats || { time: state.time, credits: state.credits, discoveries: state.discoveries };
    ctx.fillText(`9/9 worlds charted · ${s.discoveries} discoveries · ${s.credits} credits`, VIEW.width / 2, 344);
    ctx.fillText(`Expedition time ${formatClock(s.time)} — home at HARBOUR LIGHT`, VIEW.width / 2, 374);
  } else {
    const reason = state.over === 'hull'
      ? 'HULL BREACH — the SS Starward is lost'
      : state.over === 'fuel'
        ? 'ADRIFT — the tanks ran dry'
        : 'SUPPLIES EXHAUSTED — the expedition ends here';
    ctx.fillStyle = PALETTE.red;
    ctx.font = 'bold 46px monospace';
    ctx.fillText('EXPEDITION LOST', VIEW.width / 2, 300);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '20px monospace';
    ctx.fillText(reason, VIEW.width / 2, 344);
    ctx.fillText(`${state.charted}/9 worlds charted · ${state.discoveries} discoveries`, VIEW.width / 2, 374);
  }
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '16px monospace';
  ctx.fillText('Press R to fly again', VIEW.width / 2, 430);
}

export function draw(ctx, world) {
  const { state } = world;
  const time = state.time;
  const cam = cameraFor(world);
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  bg.addColorStop(0, PALETTE.spaceTop);
  bg.addColorStop(1, PALETTE.spaceBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawStarfield(ctx, world, cam, time);
  drawBrindle(ctx, world, cam, time);
  for (const belt of world.belts) {
    ctx.fillStyle = 'rgba(160, 150, 130, 0.10)';
    ctx.beginPath();
    ctx.arc(belt.x - cam.x, belt.y - cam.y, belt.r, 0, Math.PI * 2);
    ctx.fill();
    for (const rock of belt.rocks) {
      const x = rock.x - cam.x;
      const y = rock.y - cam.y;
      if (x < -20 || x > VIEW.width + 20 || y < -20 || y > VIEW.height + 20) continue;
      ctx.fillStyle = '#8d8578';
      ctx.beginPath();
      ctx.arc(x, y, rock.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 200, 110, 0.35)';
      ctx.beginPath();
      ctx.arc(x - rock.r * 0.3, y - rock.r * 0.3, rock.r * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (const p of world.planets) drawPlanet(ctx, world, p, cam, time);
  for (const s of world.stations) drawStation(ctx, s, cam);
  for (const a of world.anomalies) drawAnomaly(ctx, a, cam, time);
  drawDerelict(ctx, world.derelict, cam);
  drawCourse(ctx, world, cam);
  if (state.screen === 'play') drawShip(ctx, world, cam, time);
  drawHud(ctx, world);
  drawLog(ctx, world);
  if (state.screen === 'play') {
    drawObjective(ctx, world);
    drawMarket(ctx, world);
    if (state.paused) {
      ctx.fillStyle = 'rgba(5, 7, 15, 0.5)';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx.fillStyle = PALETTE.gold;
      ctx.font = 'bold 40px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED — press P to resume', VIEW.width / 2, VIEW.height / 2);
    }
    if (state.over) drawEnd(ctx, world);
  } else {
    // The title screen's blink runs on wall time: the expedition clock has
    // not started yet.
    const wall = (typeof performance !== 'undefined' ? performance.now() : 0) / 1000;
    drawTitle(ctx, world, wall);
  }
}
