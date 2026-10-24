// film.js: ENGENHARIA REVERSA #02 (Subway Surfers). Every cue comes from timing.json (the voice, or an estimate of it),
// snapped to the eighth-note grid. Each shot draws a BASE (goes through the VHS/CRT pass) and an OVER layer (crisp UI,
// captions). Pure function of t.
import { W, H, FPS, BPM, BEAT, E8, C, DISPLAY, MONO, clamp, lerp, seg, ease, hash, q, text, measure, typed, rrect, chip, lockBox, game, gamePt, clipT, editor, edPos, ED, runnerAt, cam } from './kit.js';

const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

export function makeFilm(TM, IMG, CAM = {}) {
  const L = Object.fromEntries(TM.lines.map(l => [l.id, l]));
  const w = (id, key, nth = 0) => { const l = L[id]; let c = 0; for (const [s, a] of l.words) if (norm(s).startsWith(norm(key)) && c++ === nth) return l.t + a; throw new Error(`cue ${id}:${key}`); };
  const st = id => L[id].t, en = id => L[id].t + L[id].d;
  const X = {};   // cues
  const camIdx = fala => { const sg = (CAM.takes || []).find(x => x.fala === fala - 1); return t => sg ? Math.floor((t - (TM.voiceOffset || 0) - sg.t0) * FPS) : 0; };
  const cam1 = camIdx(1), cam6 = camIdx(6);
  Object.assign(X, {
    icon: q(w('L1a', 'subway')), y13: q(w('L1a', '13')), m60: q(w('L1a', '60')),
    rev: q(st('L1b')), motivo: q(w('L1b', 'motivo')), jogo: q(w('L1b', 'proprio')), muda: q(w('L1b', 'muda')), voce1: q(w('L1b', 'voce')),
    code1: q(st('L2a')), mec: q(w('L2a', 'mecanismo')), perfil: q(w('L2a', 'perfil')), n158: q(w('L2a', '158')),
    prof: q(st('L2b')), pagou: q(w('L2b', 'pagou')), gastou: q(w('L2b', 'gastou')), horas: q(w('L2b', 'horas')), jogos: q(w('L2b', 'jogos')),
    req: q(st('L3a')), preco: q(w('L3a', 'preco')), anunc: q(w('L3a', 'anuncios')), melh: q(w('L3a', 'melhorias')), veloc: q(w('L3a', 'velocidade')), max: q(w('L3a', 'maxima')),
    files: q(st('L3b')), json: q(w('L3b', 'json')), serv: q(w('L3b', 'servidor')),
    rule: q(en('L3b') + .1), l4a: q(st('L4a')), alt: q(w('L4a', 'alterado')), qj: q(w('L4a', 'qualquer')), mom: q(w('L4a', 'momento')),
    varA: q(st('L4b')), n112: q(w('L4b', '112')), teste: q(w('L4b', 'teste')),
    log: q(st('L4c')), an2: q(w('L4c', 'anuncio')), vv: q(w('L4c', 've')), reg: q(w('L4c', 'registrado')), rec: q(w('L4c', 'receita')), vari: q(w('L4c', 'variante')),
    shop: q(st('L5a')), varB: q(w('L5a', 'variante')), hover: q(w('L5a', 'hoverboard')), custar: q(w('L5a', 'custar')), tres: q(w('L5a', 'tres')),
    perder: q(w('L5b', 'perder')), ads: q(w('L5b', 'anuncio')),
    cover: q(st('L5c')), conh: q(w('L5c', 'conheceu')),
    ajust: q(st('L5d')), anos: q(w('L5d', 'anos')), milh: q(w('L5d', 'milhoes')), cem: q(w('L5d', 'cem')),
    tudo: q(st('L6a')), voce2: q(w('L6a', 'voce')), cta: q(st('L6b')),
  });
  const DUR = +(Math.max(en('L6b') + 2.6, X.cta + 5.5)).toFixed(3);
  X.end = DUR;
  const EV = [];   // sound events for audio/make_audio.py
  const ev = (t, s, g = 1) => EV.push({ t: +t.toFixed(3), s, g });
  const GL = [];   // glitch hits for the post pass
  const gl = (t, amt = 1, d = .22) => GL.push([t, amt, d]);

  // ── 1 · HOOK: gameplay already running, revenue counter, the icon, 13 years, $60M ──────────────────────────
  const hook = {
    a: 0, post: { scan: .55, ca: 1.6, grain: .06, vig: .4 },
    base(g, t) {
      if (CAM.f1 && t < X.icon) { cam(g, CAM.f1, cam1(t), { z: 1.16 + .04 * seg(t, 0, X.icon), oy: -170, dark: .08 }); return; }
      game(g, clipT('train', t, 0, 1, .2), { dark: .42, z: 1.04 + .05 * seg(t, 0, X.rev), fy: .7 });
    },
    over(o, t) {
      chip(o, 'ENGENHARIA REVERSA · #02', 64, 200, { size: 24, weight: 700, col: C.acc, stroke: 'rgba(255,210,63,.5)' });
      // the icon (supplied asset) pops on "Subway Surfers"
      if (t >= X.icon) {
        const k = ease.outBack(seg(t, X.icon, X.icon + .35)), s = 250 * k;
        o.save(); o.translate(540, 520); o.rotate((1 - k) * -.12);
        rrect(o, -s / 2, -s / 2, s, s, s * .22); o.clip(); o.drawImage(IMG.icon, -s / 2, -s / 2, s, s); o.restore();
        lockBox(o, 540 - 145, 520 - 145, 290, 290, t, X.icon + .15, { lw: 4 });
        text(o, 'SUBWAY SURFERS', 540, 720, { face: MONO, size: 34, weight: 700, col: C.white, align: 'center', alpha: seg(t, X.icon + .1, X.icon + .3), ls: 4 });
      }
      // the counter: digits roll from frame 0 and land on "60" (the punch)
      const land = X.m60, k = seg(t, -.6, land), v = Math.round(60e6 * (1 - (1 - k) ** 2.2));
      o.save(); const band = o.createLinearGradient(0, 760, 0, 1200); band.addColorStop(0, 'rgba(11,13,18,0)'); band.addColorStop(.5, 'rgba(11,13,18,.6)'); band.addColorStop(1, 'rgba(11,13,18,0)'); o.fillStyle = band; o.fillRect(0, 760, W, 440); o.restore();
      if (CAM.f1 && t < X.icon + .45) { o.save(); const b2 = o.createLinearGradient(0, 1040, 0, 1420); b2.addColorStop(0, 'rgba(11,13,18,0)'); b2.addColorStop(.5, 'rgba(11,13,18,.7)'); b2.addColorStop(1, 'rgba(11,13,18,0)'); o.fillStyle = b2; o.globalAlpha = 1 - seg(t, X.icon, X.icon + .45); o.fillRect(0, 1040, W, 380); o.restore(); }
      const punch = t >= land ? 1 + .14 * Math.exp(-(t - land) * 9) : 1;
      const cy = CAM.f1 ? lerp(1290, 980, ease.io3(seg(t, X.icon, X.icon + .45))) : 980;
      o.save(); o.translate(540, cy); o.scale(punch, punch);
      if (t < land) {
        text(o, 'US$', 0, -110, { face: MONO, size: 40, weight: 700, col: C.soft, align: 'center' });
        text(o, v.toLocaleString('pt-BR'), 0, 40, { size: 150, weight: 700, col: C.white, align: 'center', shadow: 30 });
      } else {
        const wA = measure(o, 'US$60', DISPLAY, 200, 700, -8), wB = measure(o, ' mi', DISPLAY, 200, 700, -8), x0 = -(wA + wB) / 2;
        text(o, 'US$60', x0, 60, { size: 200, weight: 700, col: C.acc, shadow: 40, ls: -8 });
        text(o, ' mi', x0 + wA, 60, { size: 200, weight: 700, col: C.white, shadow: 40, ls: -8 });
        text(o, 'POR ANO', 0, 150, { face: MONO, size: 40, weight: 700, col: C.white, align: 'center', ls: 10, alpha: seg(t, land + .1, land + .3) });
      }
      o.restore();
      // 13 years
      if (t >= X.y13) {
        const yr = Math.round(lerp(2012, 2026, ease.out3(seg(t, X.y13, X.y13 + .8))));
        const a = seg(t, X.y13, X.y13 + .12);
        chip(o, `2012 → ${yr}`, 540, 1150, { align: 'center', size: 34, weight: 700, fill: C.acc, col: C.bg, alpha: a });
        text(o, 'MAIS DE 13 ANOS DEPOIS', 540, 1262, { face: MONO, size: 30, weight: 700, col: C.white, align: 'center', ls: 6, alpha: a, shadow: 12 });
      }
    },
  };
  ev(0, 'scitech', .3); ev(X.icon, 'ui_pop', .45); if (CAM.f1) { gl(X.icon, .6, .14); ev(X.icon, 'woosh', .2); } ev(X.y13, 'select', .5); ev(X.m60, 'cinematic_boom', .9);

  // ── 1b · "engenharia reversa": HUD over the run, the game decompiles, variants flicker, lock on "você" ──────
  const RUN = [.5, .79];   // where the runner sits in the city segment (source coords)
  const revCam = t => ({ z: lerp(1, 1.32, ease.ioSine(seg(t, X.rev, X.code1))), fx: .5, fy: .74 });
  const revSrc = t => {
    if (t >= X.muda && t < X.muda + 6 * E8) { const i = Math.floor((t - X.muda) / E8); return clipT(['sky', 'train', 'tracks', 'city', 'train', 'sky'][i], t, X.rev, 1, i * .37); }
    return clipT('city', t, X.rev, 1, 0);
  };
  const rev = {
    a: X.rev, post: { scan: .6, ca: 1.8, grain: .06, vig: .45 },
    base(g, t) {
      game(g, revSrc(t), { ...revCam(t), dark: .18 });
      // "decompile": a scan line runs down the frame and leaves the rules behind it, then clears for the variants
      if (t >= X.motivo && t < X.muda + .2) {
        const yS = lerp(220, H, ease.io3(seg(t, X.motivo, X.motivo + .7))), fade = 1 - seg(t, X.muda - .15, X.muda + .1);
        g.save(); g.globalAlpha = fade; g.fillStyle = 'rgba(11,13,18,.72)'; g.fillRect(0, 0, W, yS);
        const R = ['if (player.isPayee)', '  store.price = A;', 'if (hoursSinceLastAd >= 168)', '  show(adOffer);', 'variant = assign(player);', 'speed.max = config[variant];'];
        R.forEach((s, i) => { const y = 420 + i * 96; if (y < yS) text(g, s, 80, y, { face: MONO, size: 46, weight: 700, col: i % 2 ? C.acc : C.white }); });
        g.fillStyle = C.acc; g.fillRect(0, yS - 3, W, 6); g.restore();
      }
    },
    over(o, t) {
      chip(o, 'segundo uma análise de engenharia reversa', 64, 200, { size: 24, weight: 500, col: C.text, stroke: C.line, fill: 'rgba(11,13,18,.6)' });
      if (t >= X.muda && t < X.muda + 6 * E8) { const i = Math.floor((t - X.muda) / E8); chip(o, `config v${String(17 + i * 19).padStart(3, '0')}`, W - 64, 270, { align: 'right', size: 28, weight: 700, fill: C.acc, col: C.bg }); }
      const [rx, ry] = runnerAt(revSrc(t)), [px, py, dw, dh] = gamePt(rx, ry, revCam(t)), bw = .16 * dw, bh = .17 * dh;
      if (t < X.motivo || t >= X.muda + 6 * E8) lockBox(o, px - bw / 2, py - bh / 2, bw, bh, t, t < X.motivo ? X.rev + .25 : X.voce1, { label: t >= X.voce1 ? 'VOCÊ' : 'PLAYER' });
      if (t >= X.voce1) chip(o, 'quanto você rende?', px + bw / 2 + 18, py - 26, { size: 26, weight: 700, col: C.acc, stroke: C.acc, fill: 'rgba(11,13,18,.7)', alpha: seg(t, X.voce1 + .15, X.voce1 + .35) });
    },
  };
  gl(X.rev, 1); ev(X.rev, 'negative_glitch_1', .8); ev(X.rev, 'woosh', .5); ev(X.rev + .25, 'scitech', .6); ev(X.motivo, 'data_loading', .6);
  for (let i = 0; i < 6; i++) ev(X.muda + i * E8, 'click', .45);
  ev(X.voce1, 'select');

  // ── 2a · user-stats.cs: the enum, a box walks the stats, the camera pushes in, 158 counts up ────────────────
  const STATS = ['// reconstituição parcial', 'public enum UserStatKind', '{', '    TotalGames,', '    TotalIAPs,', '    TotalIAPCurrencySpent,', '    NumSessions,', '    DaysPlayed,', '    HoursSinceLastAdWatch,', '    // … até 158 entradas', '}'];
  const statSteps = [[X.code1 + E8, 1], ...[3, 4, 5, 6, 7, 8].map((ln, i) => [lerp(X.mec, X.n158 - 2 * E8, i / 5), ln]), [X.n158, 9]].map(([t, ln]) => [q(t), ln]);
  const PLAYER = ['// exemplo ilustrativo', '{', '  "isPayee": false,', '  "iapCurrencySpent": 0.0,', '  "hoursSinceLastAdWatch": 31,', '  "otherGamesInstalled": 2,', '  "daysPlayed": 412,', '  "numSessions": 2318', '}'];
  const profSteps = [[X.prof, 1, 0, 1], [X.pagou, 2, 2, -1], [X.gastou, 3, 2, -1], [X.horas, 4, 2, -1], [X.jogos, 5, 2, -1]];
  function focusAt(steps, t, lines) {
    let i = -1; for (let k = 0; k < steps.length; k++) if (t >= steps[k][0]) i = k;
    if (i < 0) return { focus: null, fprev: null, fk: 1, ti: -1 };
    const f = s => ({ line: s[1], from: s[2] ?? lines[s[1]].search(/\S/), to: s[3] ?? -1 });
    return { focus: f(steps[i]), fprev: i > 0 ? f(steps[i - 1]) : null, fk: seg(t, steps[i][0], steps[i][0] + .3), ti: steps[i][0] };
  }
  function camOn(lines, fo, z, t, sy = 860) {
    const span = f => { if (!f) return null; const L = lines[f.line] ?? ''; const to = f.to < 0 ? L.length : f.to; const [x0, y] = edPos(lines, f.line, f.from); const [x1] = edPos(lines, f.line, to); return [(x0 + x1) / 2, y - 14]; };
    const b = span(fo.focus) || [W / 2, ED.y + ED.top + lines.length * ED.lh / 2], a = span(fo.fprev) || b, k = ease.outExpo(fo.fk);
    const fx = lerp(a[0], b[0], k), fy = lerp(a[1], b[1], k);
    const cx = clamp(lerp(W / 2, fx, .55), W / 2 - 40, ED.x + ED.w - W / 2 / z + 20);
    return { z, cx, cy: fy, sy };
  }
  const code1 = {
    a: X.code1, post: { scan: .18, ca: 1.0, grain: .035, vig: .3 },
    base(g, t) {
      const fo = focusAt(statSteps, t, STATS), z = lerp(1.12, 1.34, ease.ioSine(seg(t, X.code1, X.prof)));
      editor(g, t, { lines: STATS, tabs: ['user-stats.cs', 'requirements.cs'], active: 0, cam: camOn(STATS, fo, z, t, 780), ...fo, dimK: fo.focus ? 1 : 0, label: null });
    },
    over(o, t) {
      chip(o, 'reconstituição ilustrativa', W - 64, 200, { align: 'right', size: 22, stroke: C.line, col: C.dim, fill: 'rgba(11,13,18,.8)' });
      if (t >= X.perfil) {
        const n = Math.round(158 * ease.out3(seg(t, X.perfil, X.n158))), land = t >= X.n158 ? 1 + .25 * Math.exp(-(t - X.n158) * 10) : 1;
        o.save(); o.translate(W - 70, 1290); o.scale(land, land);
        text(o, String(n).padStart(3, '0'), 0, 0, { face: MONO, size: 150, weight: 700, col: C.acc, align: 'right', shadow: 30 });
        text(o, 'informações do perfil', 0, 52, { face: MONO, size: 28, weight: 500, col: C.white, align: 'right', shadow: 10 });
        o.restore();
      }
    },
  };
  gl(X.code1, .7); ev(X.code1, 'deep_whoosh', .8); ev(X.code1 + .1, 'typing_soft', .5);
  statSteps.forEach(([t], i) => i && ev(t, 'click', .45)); ev(X.n158, 'select', 1);

  const PIP = [56, 1010, 330, 330];
  const prof = {
    a: X.prof, post: code1.post,
    base(g, t) {
      const fo = focusAt(profSteps, t, PLAYER), z = lerp(1.0, 1.08, seg(t, X.prof, X.req));
      editor(g, t, { lines: PLAYER, tabs: ['player.json'], active: 0, cam: camOn(PLAYER, fo, z, t, 600), ...fo, dimK: t >= X.pagou ? 1 : 0, label: null });
      const src = clipT('city', t, X.prof, 1, .9), [rx, ry] = runnerAt(src);
      g.save(); rrect(g, ...PIP, 20); g.clip(); game(g, src, { x: PIP[0], y: PIP[1], w: PIP[2], h: PIP[3], z: 1.9, fx: rx, fy: ry, dark: .05, center: true }); g.restore();
    },
    over(o, t) {
      chip(o, 'exemplo ilustrativo', W - 64, 200, { align: 'right', size: 22, stroke: C.line, col: C.dim, fill: 'rgba(11,13,18,.8)' });
      const src = clipT('city', t, X.prof, 1, .9), [rx, ry] = runnerAt(src);
      const [px, py] = gamePt(rx, ry, { x: PIP[0], y: PIP[1], w: PIP[2], h: PIP[3], z: 1.9, fx: rx, fy: ry, center: true });
      lockBox(o, px - 70, py - 80, 140, 160, t, X.prof + .2, { lw: 3, label: 'VOCÊ' });
      const tags = [[X.pagou, 'já pagou?'], [X.gastou, 'quanto gastou'], [X.horas, 'horas sem anúncio'], [X.jogos, 'outros jogos']];
      tags.forEach(([t0, s], i) => {
        const on = t >= t0, k = ease.outBack(seg(t, t0, t0 + .25));
        chip(o, (on ? '■  ' : '□  ') + s, 418, 1018 + i * 80, { size: 30, weight: 700, col: on ? C.bg : C.mute, fill: on ? C.acc : C.panel, stroke: on ? null : C.line, alpha: on ? clamp(.6 + k) : .9 });
      });
    },
  };
  gl(X.prof, .5, .15); ev(X.prof, 'woosh', .35); profSteps.forEach(([t], i) => i && ev(t, 'click', .5));

  // ── 3a · requirements.cs sweep → the 2×2 grid of what the rules set → VELOCIDADE grows to full frame ───────
  const REQ = ['// reconstituição parcial', 'public enum RequirementType {', '    None = 0,', '    IsNonPayee = 1,', '    InPeriodOfGrace = 2,', '    AccountCreationTime = 3,', '    IsPayee = 4,', '    PlatformIOS = 5,', '    PlatformAndroid = 6,', '    DefaultInterstitialRules = 7,', '    Region = 8', '}'];
  const reqLines = [3, 6, 4, 7, 8, 10], reqSpan = Math.max(E8, (X.preco - X.req - E8) / reqLines.length);
  const reqSteps = reqLines.map((ln, i) => [X.req + E8 * .5 + i * reqSpan, ln]);
  const reqShot = {
    a: X.req, post: code1.post,
    base(g, t) {
      const fo = focusAt(reqSteps, t, REQ);
      editor(g, t, { lines: REQ, tabs: ['user-stats.cs', 'requirements.cs'], active: 1, cam: camOn(REQ, fo, lerp(1.05, 1.18, seg(t, X.req, X.preco)), t, 800), ...fo, dimK: 1, label: null });
    },
    over(o) { chip(o, 'reconstituição ilustrativa', W - 64, 200, { align: 'right', size: 22, stroke: C.line, col: C.dim, fill: 'rgba(11,13,18,.8)' }); },
  };
  gl(X.req, .6, .16); ev(X.req, 'deep_whoosh', .7); reqSteps.forEach(([t]) => ev(t, 'select', .4));

  const GX = 56, GY = 250, GW = 968, GH = 1010, GG = 16, cw = (GW - GG) / 2, ch = (GH - GG) / 2;
  const CELLS = [
    { t: X.preco, seg: 'train', off: .4, label: 'PREÇO DA LOJA', tag: '◉ 300' },
    { t: X.anunc, seg: 'tracks', off: .1, label: 'ANÚNCIOS', tag: '▶ assistir' },
    { t: X.melh, seg: 'sky', off: .6, label: 'MELHORIAS', tag: 'ímã · quando' },
    { t: X.veloc, seg: 'city', off: 1.2, label: 'VELOCIDADE', tag: 'máx 1.0×' },
  ];
  const grow0 = q(X.veloc + E8), grow1 = grow0 + .4;
  X.fast = Math.max(X.max, q(grow1 + E8));
  const cellRect = (i, t) => {
    const r = [GX + (i % 2) * (cw + GG), GY + Math.floor(i / 2) * (ch + GG), cw, ch];
    if (i === 3 && t >= grow0) { const k = ease.io3(seg(t, grow0, grow1)); return [lerp(r[0], 0, k), lerp(r[1], 0, k), lerp(r[2], W, k), lerp(r[3], H, k)]; }
    return r;
  };
  // the speed cell keeps one continuous clock: slow until "máxima", then fast (integrated, so no jump)
  const SLOW = .55, FAST = 1.9;
  const speedSrc = t => { const d = t < X.fast ? (t - X.veloc) * SLOW : (X.fast - X.veloc) * SLOW + (t - X.fast) * FAST; return clipT('city', d, 0, 1, 1.2); };
  const grid = {
    a: X.preco, post: { scan: .5, ca: 1.5, grain: .05, vig: .35 },
    base(g, t) {
      g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
      CELLS.forEach((c, i) => {
        if (t < c.t) return;
        const [x, y, cw2, ch2] = cellRect(i, t), k = ease.out3(seg(t, c.t, c.t + .3));
        const src = i === 3 ? speedSrc(t) : clipT(c.seg, t, c.t, 1, c.off);
        game(g, src, { x, y, w: cw2, h: ch2 * k, z: i === 3 && t >= grow0 ? 1 : 1.25, fy: .62, dark: i === 3 && t >= grow0 ? .1 : .25 });
      });
    },
    over(o, t) {
      const full = t >= grow1;
      CELLS.forEach((c, i) => {
        if (t < c.t || (full && i !== 3)) return;
        const [x, y] = cellRect(i, t), a = seg(t, c.t + .1, c.t + .3);
        if (i === 3 && t >= grow0) return;
        text(o, c.label, x + 22, y + 52, { face: MONO, size: 30, weight: 700, col: C.white, alpha: a, shadow: 12 });
        chip(o, c.tag, x + 20, y + ch - 76, { size: 28, weight: 700, fill: C.acc, col: C.bg, alpha: a });
      });
      if (t >= grow0) {
        // speed HUD: gauge bar + multiplier + the config key it comes from
        const a = seg(t, grow1 - .1, grow1 + .2), fast = ease.out3(seg(t, X.fast, X.fast + .5)), m = lerp(SLOW, FAST, fast);
        chip(o, 'runconfiguration.json', 64, 200, { size: 24, weight: 500, col: C.text, stroke: C.line, fill: 'rgba(11,13,18,.7)', alpha: a });
        text(o, `${m.toFixed(1)}×`, 64, 660, { face: MONO, size: 170, weight: 700, col: t >= X.fast ? C.acc : C.white, alpha: a, shadow: 30 });
        text(o, 'velocidade máx.', 70, 712, { face: MONO, size: 30, weight: 700, col: C.white, alpha: a, shadow: 12 });
        o.save(); o.globalAlpha = a; rrect(o, 64, 440, 760, 18, 9); o.fillStyle = 'rgba(11,13,18,.7)'; o.fill();
        rrect(o, 64, 440, 760 * (m / 2.2), 18, 9); o.fillStyle = C.acc; o.fill(); o.restore();
        chip(o, `"speedConfigId": "${t >= X.fast ? 'run_fast_03' : 'run_default'}"`, 64, 486, { size: 26, weight: 700, col: C.white, fill: 'rgba(11,13,18,.75)', alpha: a });
      }
    },
  };
  ev(X.preco, 'ui_pop'); ev(X.anunc, 'ui_pop'); ev(X.melh, 'ui_pop'); ev(X.veloc, 'ui_pop'); ev(grow0, 'woosh', .6); ev(X.fast, 'zap', .8);

  // ── 3b · JSON files come down from the server ──────────────────────────────────────────────────────────────
  const FILES = [['adplacements.json', '18 KB'], ['promotions.json', '9 KB'], ['spawnchances.json', '6 KB'], ['runconfiguration.json', '4 KB'], ['products.json', '22 KB'], ['analytics.json', '3 KB']];
  const fStep = Math.min(E8, Math.max(.12, (X.serv - X.files) / FILES.length));
  const files = {
    a: X.files, post: { scan: .2, ca: 1, grain: .035, vig: .3 },
    base(g, t) {
      g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
      // faint run behind the list
      game(g, clipT('city', t, X.files, 1.4, 3), { dark: .86, gray: 1 });
      rrect(g, 56, 330, 968, 140 + FILES.length * 118, 22); g.fillStyle = C.panel; g.fill(); g.strokeStyle = C.line; g.lineWidth = 2; g.stroke();
      text(g, 'servidor › config/', 96, 412, { face: MONO, size: 34, weight: 700, col: C.white });
      // download glyph: arrow into a tray, drops on each file
      const bob = Math.sin(seg(t, X.files, X.rule) * Math.PI * 8) * 4, on = t >= X.serv;
      g.save(); g.translate(964, 392 + bob); g.strokeStyle = on ? C.acc : C.soft; g.lineWidth = 5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(0, -22); g.lineTo(0, 10); g.moveTo(-14, -4); g.lineTo(0, 10); g.lineTo(14, -4); g.moveTo(-24, 14); g.lineTo(-24, 24); g.lineTo(24, 24); g.lineTo(24, 14); g.stroke(); g.restore();
      FILES.forEach(([n, sz], i) => {
        const t0 = X.files + i * fStep; if (t < t0) return;
        const k = ease.out3(seg(t, t0, t0 + .25)), y = 470 + i * 118, p = ease.io3(seg(t, t0 + .05, t0 + .05 + .55)), done = p >= 1;
        g.save(); g.globalAlpha = k; g.translate((1 - k) * 60, 0);
        text(g, n, 96, y + 56, { face: MONO, size: 34, weight: done ? 500 : 700, col: done ? C.text : C.white });
        text(g, done ? `${sz}  ✓` : `${Math.round(p * 100)}%`, 984, y + 56, { face: MONO, size: 28, weight: 700, col: done ? C.dim : C.acc, align: 'right' });
        rrect(g, 96, y + 78, 888, 6, 3); g.fillStyle = C.line; g.fill();
        rrect(g, 96, y + 78, 888 * p, 6, 3); g.fillStyle = done ? C.mute : C.acc; g.fill();
        g.restore();
      });
    },
    over(o, t) { chip(o, 'lista ilustrativa · sem endereços reais', W - 64, 200, { align: 'right', size: 22, stroke: C.line, col: C.dim, fill: 'rgba(11,13,18,.8)' }); },
  };
  gl(X.files, .5, .15); ev(X.files, 'data_loading', .7); FILES.forEach((_, i) => ev(X.files + i * fStep, 'click', .35)); ev(X.serv, 'success_ui', .6);

  // ── 3c/4a · the ad rule; the value is rewritten live ──────────────────────────────────────────────────────
  const RULE = ['// reconstituição', '{', '  "adOffer_keys_promo": {', '    "type": "HoursSinceLastAdWatch",', '    "operator": "GreaterEqual",', '    "value": "168"', '  }', '}'];
  const ruleSteps = [[X.rule, 2, 2, -1], [X.l4a, 3, 12, -1], [X.alt, 4, 16, -1], [q(X.alt + 2 * E8), 5, 13, -1]];
  const editT0 = Math.max(q(X.qj), ruleSteps[3][0] + 2 * E8);
  const ruleVal = t => {
    if (t < editT0) return '168';
    const del = Math.floor((t - editT0) / .07); if (del < 3) return '168'.slice(0, 3 - del);
    const ty = Math.floor((t - editT0 - .21 - .12) / .09); return ty < 0 ? '' : '24'.slice(0, ty + 1);
  };
  const rule = {
    a: X.rule, post: code1.post,
    base(g, t) {
      const fo = focusAt(ruleSteps, t, RULE), v = ruleVal(t);
      const edits = { 5: `    "value": "${v}"` };
      if (fo.focus && fo.focus.line === 5) { fo.focus = { ...fo.focus, to: 15 + v.length + 1 }; }
      editor(g, t, { lines: RULE, tabs: ['adplacements.json', 'promotions.json', 'spawnchances.json'], active: 0, cam: camOn(RULE, fo, lerp(1.1, 1.3, ease.ioSine(seg(t, X.rule, X.varA))), t, 760), ...fo, dimK: 1, label: null, edits });
    },
    over(o, t) {
      chip(o, 'reconstituição ilustrativa', W - 64, 200, { align: 'right', size: 22, stroke: C.line, col: C.dim, fill: 'rgba(11,13,18,.8)' });
      const tAlt = ruleSteps[3][0];
      if (t >= tAlt) chip(o, ruleVal(t) === '168' ? '168 h = 7 dias sem anúncio' : ruleVal(t) === '24' ? '24 h = 1 dia' : 'editando…', 540, 1240, { align: 'center', size: 36, weight: 700, fill: C.acc, col: C.bg, alpha: seg(t, tAlt, tAlt + .15) });
      if (t >= X.mom) {
        const k = ease.outExpo(seg(t, X.mom, X.mom + .35));
        o.save(); o.translate(0, (1 - k) * -120); o.globalAlpha = k;
        rrect(o, 64, 250, W - 128, 110, 18); o.fillStyle = C.bar; o.fill(); o.strokeStyle = C.acc; o.lineWidth = 2; o.stroke();
        o.fillStyle = C.acc; o.beginPath(); o.arc(116, 305, 12, 0, 7); o.fill();
        text(o, 'config atualizada', 150, 296, { face: MONO, size: 30, weight: 700, col: C.white });
        text(o, 'todos os jogadores · agora', 150, 336, { face: MONO, size: 24, weight: 500, col: C.dim });
        o.restore();
      }
    },
  };
  gl(X.rule, .45, .14); ev(X.rule, 'deep_whoosh', .6); ruleSteps.forEach(([t], i) => i && ev(t, 'click', .5));
  for (let i = 0; i < 3; i++) ev(editT0 + i * .07, 'typing_short', .5); for (let i = 0; i < 2; i++) ev(editT0 + .33 + i * .09, 'typing_short', .6);
  ev(X.mom, 'notification', .8);

  // ── 4b · variants A/B/C, then the 112-cell grid ──────────────────────────────────────────────────────────
  const VARS = [['A', 'train', .3, 1.0, 1.0], ['B', 'city', 2.0, 1.25, 1.35], ['C', 'sky', .2, .8, 1.15]];
  const vLen = Math.max(E8 * 2, Math.min(4 * E8, (X.n112 - X.varA) / 3));
  const vars = {
    a: X.varA, post: { scan: .6, ca: 1.8, grain: .06, vig: .4 },
    base(g, t) {
      const i = clamp(Math.floor((t - X.varA) / vLen), 0, 2), [, s, off, rate, z] = VARS[i];
      game(g, clipT(s, t, X.varA + i * vLen, rate, off), { z, fy: .7, dark: .2 });
    },
    over(o, t) {
      const i = clamp(Math.floor((t - X.varA) / vLen), 0, 2), t0 = X.varA + i * vLen, k = ease.outBack(seg(t, t0, t0 + .25));
      chip(o, 'segundo o autor da análise', 64, 200, { size: 24, weight: 500, col: C.text, stroke: C.line, fill: 'rgba(11,13,18,.7)' });
      o.save(); o.translate(64, 330); o.scale(k, k);
      rrect(o, 0, 0, 430, 170, 18); o.fillStyle = C.acc; o.fill();
      text(o, 'VARIANTE', 30, 58, { face: MONO, size: 30, weight: 700, col: C.bg });
      text(o, VARS[i][0], 30, 150, { size: 110, weight: 700, col: C.bg });
      o.restore();
      const el = t - X.varA;
      text(o, `00:0${Math.floor(el)}.${String(Math.floor((el % 1) * 100)).padStart(2, '0')}`, W - 70, 296, { face: MONO, size: 40, weight: 700, col: C.white, align: 'right', shadow: 12 });
    },
  };
  gl(X.varA, .8); ev(X.varA, 'ui_pop'); ev(X.varA + vLen, 'ui_pop'); ev(X.varA + 2 * vLen, 'ui_pop');
  ev(X.varA, 'modern_shutter', .4); ev(X.varA + vLen, 'modern_shutter', .4); ev(X.varA + 2 * vLen, 'modern_shutter', .4);

  const NC = 8, NR = 14, gw = (968 - (NC - 1) * 8) / NC, gh = (1010 - (NR - 1) * 8) / NR;
  const ORDER = Array.from({ length: 112 }, (_, i) => i).sort((a, b) => hash(a, 11) - hash(b, 11));
  const RANK = []; ORDER.forEach((c, r) => (RANK[c] = r));
  const segNames = ['train', 'city', 'tracks', 'sky'];
  const g112 = {
    a: X.n112, post: { scan: .4, ca: 1.3, grain: .05, vig: .35 },
    base(g, t) {
      g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
      for (let c = 0; c < 112; c++) {
        const t0 = X.n112 + RANK[c] / 112 * .9; if (t < t0) continue;
        const x = 56 + (c % NC) * (gw + 8), y = 250 + Math.floor(c / NC) * (gh + 8);
        game(g, clipT(segNames[c % 4], t, t0, .8 + hash(c, 3) * .6, hash(c, 5) * 3), { x, y, w: gw, h: gh, z: 1.6, fy: .72, dark: .35 + .3 * hash(c, 9) });
      }
    },
    over(o, t) {
      let n = 0; for (let c = 0; c < 112; c++) if (t >= X.n112 + RANK[c] / 112 * .9) n++;
      for (let c = 0; c < 112; c++) {
        if (t < X.n112 + RANK[c] / 112 * .9) continue;
        const x = 56 + (c % NC) * (gw + 8), y = 250 + Math.floor(c / NC) * (gh + 8);
        const live = t >= X.teste && hash(c, Math.floor((t - X.teste) / E8)) > .86;
        if (live) { o.strokeStyle = C.acc; o.lineWidth = 3; o.strokeRect(x + 1.5, y + 1.5, gw - 3, gh - 3); }
        text(o, `v${String(c + 1).padStart(3, '0')}`, x + 8, y + 22, { face: MONO, size: 15, weight: 700, col: live ? C.acc : C.white, alpha: .9 });
      }
      o.save(); rrect(o, 300, 640, 480, 250, 24); o.fillStyle = 'rgba(11,13,18,.88)'; o.fill(); o.restore();
      text(o, String(n), 540, 820, { face: MONO, size: 170, weight: 700, col: C.acc, align: 'center' });
      text(o, 'versões em teste', 540, 868, { face: MONO, size: 30, weight: 700, col: C.white, align: 'center' });
      chip(o, 'segundo o autor da análise', 64, 180, { size: 22, weight: 500, col: C.text, stroke: C.line });
    },
  };
  gl(X.n112, .5, .15); ev(X.n112, 'data_loading', .8); ev(X.teste, 'ui_triple_beep', .5);

  // ── 4c · analytics: each ad is logged with revenue and the experiment variant ──────────────────────────────
  const AN = ['// exemplo ilustrativo', '{', '  "event_name": "ad_impression",', '  "placement": "RewardDoubler",', '  "ad_network": "Unity",', '  "revenue": 0.1051064972,', '  "variant": "exp_047_B"', '}'];
  const anSteps = [[X.an2, 2, 16, -1], [X.vv, 3, 15, -1], [X.reg, 4, 16, -1], [X.rec, 5, 13, -1], [X.vari, 6, 13, -1]];
  const anal = {
    a: X.log, post: code1.post,
    base(g, t) {
      const fo = focusAt(anSteps, t, AN);
      const z = lerp(1.05, 1.15, seg(t, X.log, X.rec)) + (t >= X.rec ? .3 * ease.io3(seg(t, X.rec, X.rec + .5)) - .3 * ease.io3(seg(t, X.vari, X.vari + .4)) : 0);
      editor(g, t, { lines: AN, tabs: ['analytics.json'], active: 0, cam: camOn(AN, fo, z, t, 760), ...fo, dimK: fo.focus ? 1 : 0, label: null });
    },
    over(o, t) {
      chip(o, 'exemplo ilustrativo', W - 64, 200, { align: 'right', size: 22, stroke: C.line, col: C.dim, fill: 'rgba(11,13,18,.8)' });
      // event counter ticking: every ad you watch becomes a row
      const n = 1 + Math.floor(seg(t, X.log, X.shop) * 41);
      chip(o, `ad_impression  #${String(18230 + n).padStart(6, '0')}`, 64, 1250, { size: 28, weight: 700, col: C.white, stroke: C.line, fill: C.panel });
    },
  };
  gl(X.log, .5, .15); ev(X.log, 'deep_whoosh', .6); anSteps.forEach(([t], i) => ev(t, i === 3 ? 'notification' : 'click', i === 3 ? .7 : .5));

  // ── 5a/5b · the store: the same hoverboard, variant A vs B ───────────────────────────────────────────────
  const shop = {
    a: X.shop, post: { scan: .3, ca: 1.2, grain: .045, vig: .32 },
    base(g, t) {
      g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
      const card = (y, t0, src) => {
        const k = ease.out3(seg(t, t0, t0 + .35)); if (k <= 0) return;
        g.save(); g.globalAlpha = k; g.translate(0, (1 - k) * 80);
        rrect(g, 56, y, 968, 470, 26); g.fillStyle = C.panel; g.fill(); g.strokeStyle = C.line; g.lineWidth = 2; g.stroke();
        g.save(); rrect(g, 80, y + 24, 380, 422, 18); g.clip(); const [rx, ry] = runnerAt(src); game(g, src, { x: 80, y: y + 24, w: 380, h: 422, z: 2.6, fx: rx, fy: ry, dark: .05, center: true }); g.restore();
        g.restore();
      };
      card(270, X.shop, clipT('city', t, X.shop, .5, .1));
      card(800, X.varB, clipT('city', t, X.shop, .5, .1));
    },
    over(o, t) {
      const price = (y, t0, label, val, ad, hl, slam) => {
        const k = ease.out3(seg(t, t0, t0 + .35)); if (k <= 0) return;
        o.save(); o.globalAlpha = k; o.translate(0, (1 - k) * 80);
        chip(o, label, 490, y + 30, { size: 24, weight: 700, col: C.bg, fill: C.white });
        text(o, 'HOVERBOARD', 490, y + 130, { face: MONO, size: 34, weight: 700, col: C.white });
        const sc = slam ? 1 + .3 * Math.exp(-(t - slam) * 9) * (t >= slam) : 1;
        o.save(); o.translate(490, y + 290); o.scale(sc, sc);
        o.fillStyle = C.acc; o.beginPath(); o.arc(38, -44, 36, 0, 7); o.fill(); o.fillStyle = C.bg; o.beginPath(); o.arc(38, -44, 20, 0, 7); o.fill();
        text(o, val, 96, 0, { size: 130, weight: 700, col: hl ? C.acc : C.white });
        o.restore();
        text(o, 'moedas', 494, y + 340, { face: MONO, size: 26, weight: 500, col: C.dim });
        if (ad === 'on' || ad === 'pulse') {
          const p = ad === 'pulse' ? .5 + .5 * Math.cos((t - X.ads) * 12) * Math.exp(-(t - X.ads) * 2) : 0;
          rrect(o, 490, y + 370, 500, 70, 14); o.fillStyle = `rgba(255,210,63,${.12 + .5 * p})`; o.fill(); o.strokeStyle = C.acc; o.lineWidth = 2.5; o.stroke();
          text(o, '▶  ou assista 1 anúncio', 516, y + 416, { face: MONO, size: 28, weight: 700, col: C.white });
        } else if (ad === 'gone') {
          const a = 1 - seg(t, X.perder + .4, X.perder + .9);
          o.save(); o.globalAlpha *= .9 * a + .1; o.setLineDash([10, 8]);
          rrect(o, 490, y + 370, 500, 70, 14); o.strokeStyle = C.mute; o.lineWidth = 2.5; o.stroke(); o.setLineDash([]);
          text(o, '▶  ou assista 1 anúncio', 516, y + 416, { face: MONO, size: 28, weight: 700, col: C.mute });
          const sw = 500 * ease.out3(seg(t, X.perder, X.perder + .3)); o.fillStyle = C.white; o.fillRect(490, y + 403, sw, 4);
          o.restore();
          text(o, 'sem opção de anúncio', 494, y + 468, { face: MONO, size: 24, weight: 700, col: C.white, alpha: seg(t, X.perder + .5, X.perder + .8) });
        }
        o.restore();
      };
      price(270, X.shop, 'VARIANTE A', '300', t >= X.ads ? 'pulse' : 'on', t >= X.custar && t < X.tres, 0);
      price(800, X.varB, 'VARIANTE B', '1000', t >= X.perder ? 'gone' : 'none', t >= X.tres, X.tres);
      if (t >= X.hover) { lockBox(o, 80, 294, 380, 422, t, X.hover, { lw: 4 }); lockBox(o, 80, 824, 380, 422, t, X.hover + E8, { lw: 4, label: 'MESMO ITEM' }); }
      if (t >= X.tres) {
        const k = ease.outBack(seg(t, X.tres + .15, X.tres + .45));
        o.save(); o.translate(540, 784); o.scale(k, k);
        rrect(o, -250, -46, 500, 92, 46); o.fillStyle = C.acc; o.fill();
        text(o, '300 → 1000   ×3', 0, 16, { face: MONO, size: 42, weight: 700, col: C.bg, align: 'center' });
        o.restore();
      }
    },
  };
  gl(X.shop, .5, .15); ev(X.shop, 'open_ui', .7); ev(X.varB, 'woosh', .5); ev(X.hover, 'scitech', .5); ev(X.custar, 'click', .5);
  ev(X.tres, 'impact_ring', .9); ev(X.perder, 'negative_glitch_2', .6); ev(X.ads, 'ui_pop', .8);

  // ── 5c/5d · the game you knew (the supplied cover) → tuned for years → millions of players, 100+ versions ──
  const cover = {
    a: X.cover, post: { scan: .75, ca: 2.2, grain: .07, vig: .5 },
    base(g, t) {
      const im = IMG.cover, s = Math.max(W / im.width, H / im.height) * lerp(1.0, 1.1, seg(t, X.cover, X.milh));
      const gray = seg(t, X.conh, X.conh + .6);
      g.save(); if (gray) g.filter = `grayscale(${gray * .85}) brightness(${1 - .45 * seg(t, X.ajust, X.ajust + .4)})`;
      g.drawImage(im, W / 2 - im.width * s / 2, H / 2 - im.height * s * .47, im.width * s, im.height * s); g.restore();
    },
    over(o, t) {
      if (t < X.ajust) return;
      // tuning panel: four sliders keep moving (seeded, smooth)
      const k = ease.out3(seg(t, X.ajust, X.ajust + .4));
      o.save(); o.globalAlpha = k; o.translate(0, (1 - k) * 60);
      rrect(o, 56, 760, 968, 420, 24); o.fillStyle = 'rgba(11,13,18,.88)'; o.fill(); o.strokeStyle = C.line; o.lineWidth = 2; o.stroke();
      ['preço', 'anúncios', 'velocidade', 'spawn de moedas'].forEach((s, i) => {
        const y = 850 + i * 92, v = .5 + .38 * Math.sin(t * (1.3 + i * .37) + i * 2.1) * Math.sin(t * .51 + i);
        text(o, s, 96, y, { face: MONO, size: 28, weight: 700, col: C.white });
        rrect(o, 430, y - 14, 540, 8, 4); o.fillStyle = C.line; o.fill();
        rrect(o, 430, y - 14, 540 * v, 8, 4); o.fillStyle = C.acc; o.fill();
        o.fillStyle = C.white; o.beginPath(); o.arc(430 + 540 * v, y - 10, 14, 0, 7); o.fill();
      });
      o.restore();
      if (t >= X.ajust + E8) {
        // counts the years up to today (2026) and holds there until the cut
        const yr = Math.round(lerp(2012, 2026, ease.io3(seg(t, X.ajust + E8, X.anos + E8))));
        text(o, String(yr), 540, 560, { face: MONO, size: 200, weight: 700, col: C.white, align: 'center', shadow: 30 });
        text(o, 'ajustes contínuos', 540, 630, { face: MONO, size: 30, weight: 700, col: C.acc, align: 'center', shadow: 12 });
      }
    },
  };
  gl(X.cover, 1); ev(X.cover, 'glitch_transition', .6); ev(X.conh, 'reverb_hit', .5); ev(X.ajust, 'gears', .6); ev(X.anos, 'riser_click', .5);

  // dot field: every dot a player; 100+ clusters = versions; then the camera dives into one dot = you
  // 11 x 13 blocks of 4 x 4 dots: each dot a player, each block one version of the game
  const BX = 11, BY = 13, BD = 4, DS = 19, BG = 8, BW = BD * DS + BG, DX = (W - BX * BW + BG) / 2 + DS / 2, DY = 262;
  const dotXY = (bx, by, i, j) => [DX + bx * BW + i * DS, DY + by * BW + j * DS];
  const YOU = dotXY(6, 6, 1, 2);
  const dotCam = t => { const k = ease.io3(seg(t, X.tudo, X.voce2 - E8)); return { z: lerp(1, 8, k), x: YOU[0], y: YOU[1], ax: lerp(YOU[0], 540, k), ay: lerp(YOU[1], 860, k) }; };
  const dots = {
    a: X.milh, post: { scan: .3, ca: 1.2, grain: .05, vig: .35 },
    base(g, t) {
      g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
      const cm = dotCam(t), cl = seg(t, X.cem, X.cem + .5);
      g.save(); g.translate(cm.ax, cm.ay); g.scale(cm.z, cm.z); g.translate(-cm.x, -cm.y);
      for (let by = 0; by < BY; by++) for (let bx = 0; bx < BX; bx++) {
        const ver = by * BX + bx, tone = lerp(.62, .25 + .75 * hash(ver, 2), cl);
        // versions light up as blocks once "cem versões" lands
        if (cl > 0) { const [x0, y0] = dotXY(bx, by, 0, 0); g.save(); g.globalAlpha = .1 * cl * tone; g.fillStyle = C.text; rrect(g, x0 - DS / 2 - 1, y0 - DS / 2 - 1, BD * DS + 2, BD * DS + 2, 6); g.fill(); g.restore(); }
        for (let j = 0; j < BD; j++) for (let i = 0; i < BD; i++) {
          const [x, y] = dotXY(bx, by, i, j), d = Math.hypot(x - 540, y - 880) / 900;
          const a = seg(t, X.milh + d * .8, X.milh + d * .8 + .2); if (a <= 0) continue;
          const you = Math.abs(x - YOU[0]) < .5 && Math.abs(y - YOU[1]) < .5 && t >= X.tudo;
          g.fillStyle = you ? C.acc : `rgba(214,217,233,${tone * a})`;
          g.beginPath(); g.arc(x, y, you ? 6 : 4.6, 0, 7); g.fill();
        }
      }
      g.restore();
    },
    over(o, t) {
      const lbl = t < X.cem ? 'milhões de jogadores' : '100+ versões ao mesmo tempo';
      if (t < X.tudo) chip(o, lbl, 540, 1290, { align: 'center', size: 32, weight: 700, fill: t >= X.cem ? C.acc : C.white, col: C.bg, alpha: seg(t, X.milh + .2, X.milh + .4) });
      if (t >= X.tudo) {
        const k = seg(t, X.tudo + .6, X.voce2 - E8);
        if (k > 0) { lockBox(o, 540 - 90, 860 - 90, 180, 180, t, X.tudo + .6, { label: 'VOCÊ' }); chip(o, 'quanto dá pra tirar?', 540, 1010, { align: 'center', size: 30, weight: 700, col: C.acc, stroke: C.acc, fill: 'rgba(11,13,18,.8)', alpha: seg(t, X.tudo + .9, X.tudo + 1.1) }); }
      }
    },
  };
  ev(X.milh, 'synth_sparkle', .6); ev(X.cem, 'select', .7); ev(X.tudo, 'ui_riser', .6);

  // ── 6a end · the run again, fast ──────────────────────────────────────────────────────────────────────────
  const fast = {
    a: X.voce2, post: { scan: .7, ca: 2.2, grain: .07, vig: .45 },
    base(g, t) { game(g, clipT('city', t, X.voce2, 2.1, 2.5), { z: 1.15, fy: .74, dark: .1 }); },
    over(o, t) { const [rx, ry] = runnerAt(clipT('city', t, X.voce2, 2.1, 2.5)), [px, py, dw, dh] = gamePt(rx, ry, { z: 1.15, fy: .74 }); lockBox(o, px - .08 * dw, py - .085 * dh, .16 * dw, .17 * dh, t, X.voce2 + .1, { label: 'VOCÊ' }); },
  };
  gl(X.voce2, 1); ev(X.voce2, 'basscrack', .8);

  // ── 6b · CTA ───────────────────────────────────────────────────────────────────────────────────────────────
  X.ctaFade = q(en('L6b') + .15);
  const cta = {
    a: X.cta, post: { scan: .4, ca: 1.4, grain: .05, vig: .45 },
    base(g, t) {
      if (CAM.f6) {
        const i = cam6(t), last = CAM.f6.length - 1;
        cam(g, CAM.f6, Math.min(i, last), { z: 1.04, dark: .1 + .9 * ease.ioSine(seg(t, X.ctaFade, X.ctaFade + 1.0)) });
      } else game(g, clipT('city', t, X.cta, .5, 5), { dark: .8, gray: 1, z: 1.2 });
      const gr = g.createLinearGradient(0, 900, 0, 1700); gr.addColorStop(0, 'rgba(11,13,18,0)'); gr.addColorStop(.45, 'rgba(11,13,18,.82)'); gr.addColorStop(1, 'rgba(11,13,18,.95)');
      g.fillStyle = gr; g.fillRect(0, 900, W, 1020);
    },
    over(o, t) {
      const Y0 = 1130, LH = 122;
      const L3 = [['O que você', C.white], ['quer ver', C.white], ['a seguir?', C.acc]];
      L3.forEach(([s, col], i) => {
        const t0 = X.cta + .1 + i * E8, k = ease.out3(seg(t, t0, t0 + .4));
        o.save(); o.beginPath(); o.rect(0, Y0 + i * LH - 115, W, 140); o.clip();
        text(o, s, 64, Y0 + i * LH + (1 - k) * 130, { size: 124, weight: 700, col, ls: -4 });
        o.restore();
      });
      const sk = seg(t, X.cta + .8, X.cta + 1.6);
      if (sk > 0 && sk < 1) {
        o.save(); o.globalCompositeOperation = 'lighter';
        const x = lerp(-300, W + 300, ease.ioSine(sk)), gr = o.createLinearGradient(x - 160, 0, x + 160, 0);
        gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,.2)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        o.fillStyle = gr; o.fillRect(0, Y0 - 120, W, 3 * LH + 20); o.restore();
      }
      text(o, '↓ comenta aqui', 64, Y0 + 3 * LH + 6, { face: MONO, size: 38, weight: 700, col: C.white, alpha: seg(t, X.cta + .7, X.cta + 1.1) });
      text(o, '@pedroborela.dev', 64, Y0 + 3 * LH + 92, { size: 52, weight: 600, col: C.white, alpha: seg(t, X.cta + 1, X.cta + 1.3) });
      chip(o, 'ENGENHARIA REVERSA · #02', 64, 200, { size: 24, weight: 700, col: C.acc, stroke: 'rgba(255,210,63,.5)', fill: 'rgba(11,13,18,.6)' });
    },
  };
  gl(X.cta, .7); ev(X.cta, 'logo_sting', .8);

  const SHOTS = [hook, rev, code1, prof, reqShot, grid, files, rule, vars, g112, anal, shop, cover, dots, fast, cta];
  SHOTS.forEach((s, i) => (s.b = i + 1 < SHOTS.length ? SHOTS[i + 1].a : DUR));
  for (let i = 1; i < SHOTS.length; i++) if (SHOTS[i].a <= SHOTS[i - 1].a) throw new Error(`shot ${i} starts before shot ${i - 1}: ${SHOTS[i].a} <= ${SHOTS[i - 1].a}`);
  const shotAt = t => { let s = SHOTS[0]; for (const x of SHOTS) if (t >= x.a) s = x; return s; };
  const glitchAt = t => GL.reduce((m, [t0, a, d]) => (t >= t0 - .03 && t < t0 + d ? Math.max(m, a * (1 - seg(t, t0, t0 + d))) : m), 0);

  // ── captions: big, word by word, chunks of a few words, keywords in the accent ───────────────────────────
  const CH = [];
  for (const l of TM.lines) {
    const keys = new Set((l.keys || []).map(norm));
    let cur = [];
    const flush = () => { if (cur.length) CH.push({ words: cur, t0: cur[0].t }); cur = []; };
    l.words.forEach(([s, a, b], i) => {
      const wd = { s, t: l.t + a, e: l.t + b, key: keys.has(norm(s)) };
      const len = cur.reduce((n, x) => n + x.s.length + 1, 0) + s.length;
      if (cur.length && (len > 22 || cur.length >= 4)) flush();
      cur.push(wd);
      if (/[,.:?]$/.test(s) && cur.length >= 2) flush();
    });
    flush();
  }
  CH.forEach((c, i) => { const nx = CH[i + 1]; c.t1 = Math.min(nx ? nx.t0 : Infinity, c.words[c.words.length - 1].e + .6); });
  function captions(o, t) {
    if (t >= X.cta) return;
    const c = CH.find(c => t >= c.t0 && t < c.t1); if (!c) return;
    const size = 74, gap = 20, y = 1430;
    const ws = c.words.map(x => measure(o, x.s, DISPLAY, size, 700));
    const tot = ws.reduce((a, b) => a + b, 0) + gap * (ws.length - 1);
    let x = 540 - tot / 2;
    const pa = seg(t, c.t0 - .02, c.t0 + .08);
    let shown = 0; c.words.forEach((wd, i) => { if (t >= wd.t - .02) shown = ws.slice(0, i + 1).reduce((a, b) => a + b, 0) + gap * i; });
    const grow = lerp(ws[0], shown, 1);
    o.save(); rrect(o, x - 28, y - size * .86, grow + 56, size * 1.2, 18); o.fillStyle = `rgba(11,13,18,${.62 * pa})`; o.fill(); o.restore();
    c.words.forEach((wd, i) => {
      if (t >= wd.t - .02) {
        const k = ease.outBack(seg(t, wd.t - .02, wd.t + .1)), s = .82 + .18 * k;
        o.save(); o.translate(x + ws[i] / 2, y); o.scale(s, s);
        text(o, wd.s, 0, 0, { size, weight: 700, col: wd.key ? C.acc : C.white, align: 'center', shadow: 22, alpha: clamp(k * 2) });
        o.restore();
      }
      x += ws[i] + gap;
    });
  }

  function draw(g, o, t, post, f) {
    const s = shotAt(t);
    g.globalAlpha = 1; g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
    s.base(g, t);
    const gx = glitchAt(t);
    const pic = post(g.canvas, f, { ...s.post, glitch: gx, ca: (s.post.ca ?? 1.5) + 8 * gx });
    o.globalAlpha = 1; o.drawImage(pic, 0, 0);
    s.over(o, t);
    if (!window.NOSUB) captions(o, t);
  }
  const SUBS = CH.map(c => ({ t0: c.t0, t1: c.t1, text: c.words.map(x => x.s).join(' ') }));
  return { DUR, EV: EV.sort((a, b) => a.t - b.t), SUBS, CUES: X, BPM, draw };
}
