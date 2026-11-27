/* Room-specific masks and actions. The scene runtime owns the render loop. */
window.FridayEffects = (() => {
  const size = [1672, 941];
  const {sin, PI: pi} = Math;
  const assets = {
    packing: 'assets/classroom-daylight.webp',
    duty: 'assets/classroom-duty.webp',
    closed: 'assets/classroom-quiet-v2.webp',
    hall: 'assets/hallway-friday.webp',
    court: 'assets/court-friday.webp',
    courtQuiet: 'assets/court-friday-quiet.webp',
    canteen: 'assets/canteen-friday.webp',
    canteenClosed: 'assets/canteen-friday-closed.webp',
  };

  function load(src) {

    const img = new Image();

    img.src = src;

    return img.decode().then(() => img);

  }



  function patch(img, x, y, w, h, feather = 0.64, sx = x, sy = y) {

    const image = document.createElement('canvas');

    image.width = Math.ceil(w * 0.75);

    image.height = Math.ceil(h * 0.75);

    const p = image.getContext('2d');

    p.drawImage(img, sx, sy, w, h, 0, 0, image.width, image.height);

    p.globalCompositeOperation = 'destination-in';

    if (feather === null) {

      const horizontal = p.createLinearGradient(0, 0, image.width, 0);

      for (const [stop, opacity] of [[0,0],[.09,1],[.91,1],[1,0]]) {

        horizontal.addColorStop(stop, opacity ? '#000' : 'transparent');

      }

      p.fillStyle = horizontal;

      p.fillRect(0, 0, image.width, image.height);

      const lower = p.createLinearGradient(0, 0, 0, image.height);

      lower.addColorStop(.76, '#000');

      lower.addColorStop(1, 'transparent');

      p.fillStyle = lower;

      p.fillRect(0, 0, image.width, image.height);

    } else {

      p.translate(image.width / 2, image.height / 2);

      p.scale(image.width / 2, image.height / 2);

      const mask = p.createRadialGradient(0, 0, feather, 0, 0, 1);

      mask.addColorStop(0, '#000');

      mask.addColorStop(1, 'transparent');

      p.fillStyle = mask;

      p.fillRect(-1, -1, 2, 2);

    }

    return { image, x, y, w, h };

  }



  function stamp(ctx, sprite, dx = 0, dy = 0) {

    ctx.drawImage(sprite.image, sprite.x + dx, sprite.y + dy, sprite.w, sprite.h);

  }



  function bend(ctx, sprite, amount) {

    const {image, x, y, w, h} = sprite;

    const strips = 9;

    for (let i = 0; i < strips; i++) {

      const first = Math.round(image.height * i / strips);

      const next = Math.round(image.height * (i + 1) / strips);

      const offset = amount * (i / (strips - 1)) ** 2;

      ctx.drawImage(image, 0, first, image.width, next - first,

        x + offset, y + first * h / image.height, w, (next - first) * h / image.height);

    }

  }



  function fanBlades(ctx, t) {

    const angle = t * 4.42;

    for (let i = 0; i < 3; i++) {

      const a = angle + i * 2 * pi / 3;

      const c = Math.cos(a), s = sin(a);

      ctx.save();

      ctx.transform(c, s * 0.31, -s, c * 0.31, 1018, 46);

      ctx.beginPath();

      ctx.moveTo(22, -11);

      ctx.lineTo(146, -15);

      ctx.quadraticCurveTo(157, -13, 156, -2);

      ctx.lineTo(153, 11);

      ctx.lineTo(32, 12);

      ctx.closePath();

      ctx.fillStyle = s < 0 ? '#958e80' : '#a7a092';

      ctx.fill();

      ctx.lineWidth = 1.4;

      ctx.strokeStyle = '#797366a6';

      ctx.stroke();

      ctx.restore();

    }

  }




  function ease(t) { return t * t * (3 - 2 * t); }

  // Interpolate successive gusts so a gust can move neighboring objects with a delay.
  function wind(t, seed) {
    const point = i => { const n = sin((i + seed) * 78.233) * 43758.5453; return 2 * (n - Math.floor(n)) - 1; };
    const scaled = t / 2.9;
    const step = Math.floor(scaled);
    const a = point(step);
    return a + (point(step + 1) - a) * ease(scaled - step);
  }

  function breeze(ctx, t, leaves, curtains, strength) {
    leaves.forEach((leaf, i) => {
      const local = t + i * .64;
      stamp(ctx, leaf, (2.8 * wind(local, 31) + sin(local * (2.2 + i * .28))) * strength,
        sin(local * 1.09 + i) * strength);
    });
    curtains.forEach((curtain, i) => {
      bend(ctx, curtain, (5.2 * wind(t - .6 - i * .3, 31) + 1.55 * sin(t * .84 + i)) * strength);
    });
  }

  function actionClock(first, wait, length) {
    let start = first + Math.random() * .8, duration = length;
    return t => {
      if (t > start + duration) {
        start = t + wait + Math.random() * 3.3;
        duration = length * (.88 + Math.random() * .24);
      }
      return Math.max(0, Math.min(1, (t - start) / duration));
    };
  }

  function lightPatch(ctx, t, points, strength) {
    const [a, b, c, d] = points;
    const flicker = wind(t - .33, 31);
    ctx.save();
    ctx.globalAlpha = (0.045 + flicker * 0.025) * strength;
    ctx.fillStyle = '#ffe7c4';
    ctx.beginPath();
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    ctx.lineTo(c[0] + flicker * 5, c[1]);
    ctx.lineTo(...d);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function classroom(phase) {
    const packing = phase === 'packing', closed = phase === 'closed';
    return {
      size, fade: packing ? 0 : 335,
      async prepare() {
        const [base, fan, eyes] = await Promise.all([
          load(assets[phase]),
          closed ? null : load('assets/room-fan-ceiling.webp').catch(() => null),
          packing ? load('assets/room-eyes-open.webp').catch(() => null) : null,
        ]);
        return {
          leaves: [patch(base,120,177,69,241), patch(base,214,133,103,277), patch(base,356,13,116,93), patch(base,737,258,48,151)],
          curtains: [patch(base,6,184,134,304,.53), patch(base,578,197,103,258,.52)],
          fan: fan ? patch(fan,817,0,412,130,null,0,0) : null,
          eyes: eyes ? patch(eyes,532,359,82,64,.79,0,0) : null,
          actor: closed ? null : packing ? patch(base,771,362,241,228) : patch(base,1246,411,179,265,.74),
        };
      },
      createDraw(ctx, parts) {
        const blink = actionClock(2.1, 2.6, .21);
        const pack = actionClock(.7, 3.1, 1.32);
        const sweep = actionClock(.6, 2.5, 1.75);
        return t => {
          breeze(ctx, t, parts.leaves, parts.curtains, closed ? .57 : 1);
          if (parts.fan) {
            stamp(ctx, parts.fan);
            fanBlades(ctx, t);
          }
          if (packing) {
            const motion = sin(pack(t) * pi) ** 2;
            stamp(ctx, parts.actor, -2.5 * motion, -4.9 * motion + .8 * sin(t * 1.92));
            if (parts.eyes) {
              ctx.globalAlpha = 1 - sin(blink(t) * pi) ** 2;
              stamp(ctx, parts.eyes);
              ctx.globalAlpha = 1;
            }
          } else if (!closed) {
            const motion = sweep(t);
            bend(ctx, parts.actor, sin(motion * 4 * pi) * sin(motion * pi) * 14);
          }
          if (!closed) {
            // A few dust flecks appear only along the window light.
            ctx.save();
            ctx.fillStyle = '#fff2d1';
            for (let i = 0; i < 3; i++) {
              ctx.globalAlpha = Math.max(0, wind(t * .52 + i * .9, 67)) * .11;
              ctx.fillRect(158 + i * 190 + 10 * wind(t - i, 31), 314 + i * 35 + 11 * sin(t * .33 + i), 2.3, 2.3);
            }
            ctx.restore();
          }
          lightPatch(ctx, t, [[1367,670],[1423,688],[1535,784],[1490,771]], closed ? .62 : 1);
        };
      },
    };
  }

  function hallway(quiet) {
    return {
      size,
      async prepare() {
        const base = await load(assets.hall);
        return {
          leaves: [patch(base,127,150,91,344), patch(base,255,183,83,293), patch(base,387,364,48,118), patch(base,973,483,66,87)],
          curtains: [patch(base,7,266,147,351,.56), patch(base,506,238,83,266,.59)],
        };
      },
      createDraw(ctx, parts) {
        return t => {
          breeze(ctx, t, parts.leaves, parts.curtains, quiet ? .61 : .9);
          lightPatch(ctx, t, [[626,669],[674,665],[830,719],[740,711]], quiet ? .57 : 1);
          lightPatch(ctx, t + .51, [[555,725],[595,727],[785,797],[709,783]], .79);
        };
      },
    };
  }

  function court(quiet) {
    return {
      size,
      async prepare() {
        const base = await load(quiet ? assets.courtQuiet : assets.court);
        return {
          leaves: [patch(base,565,0,221,94), patch(base,769,23,260,157), patch(base,1120,98,299,184),
                   patch(base,1418,230,198,151)],
          actor: quiet ? null : patch(base,812,447,48,50),
        };
      },
      createDraw(ctx, parts) {
        const shift = actionClock(1.35, 3.6, .95);
        return t => {
          breeze(ctx, t, parts.leaves, [], quiet ? .74 : 1.22);
          if (parts.actor) stamp(ctx, parts.actor, 1.35 * sin(shift(t) * pi) ** 2, .5 * sin(t * 1.27));
          lightPatch(ctx, t, [[1026,594],[1092,584],[1315,645],[1243,655]], .87);
        };
      },
    };
  }

  function canteen(closed) {
    return {
      size,
      async prepare() {
        const base = await load(closed ? assets.canteenClosed : assets.canteen);
        return {
          leaves: [patch(base,118,119,121,135), patch(base,216,130,73,117)],
          plant: patch(base,21,387,189,287,.51),
          tray: closed ? null : patch(base,1092,418,157,63,.69),
        };
      },
      createDraw(ctx, parts) {
        const slide = actionClock(.9, 3.8, 1.05);
        return t => {
          breeze(ctx, t, parts.leaves, [], .71);
          bend(ctx, parts.plant, 4.8 * wind(t -.3, 48));
          if (parts.tray) {
            const shift = sin(slide(t) * pi) ** 2;
            stamp(ctx, parts.tray, -.9 * shift, 1.8 * shift);
          }
          lightPatch(ctx, t, [[253,620],[360,582],[629,583],[492,621]], closed ? .6 : 1);
          lightPatch(ctx, t -.24, [[852,651],[963,632],[1130,663],[1021,684]], closed ? .76 : .94);
        };
      },
    };
  }

  function landscape({asset, leaves, cloth = [], lights = [], strength = 1}) {
    return {
      size,
      async prepare() {
        const base = await load(asset);
        return {leaves: leaves.map(rect => patch(base,...rect)), curtains: cloth.map(rect => patch(base,...rect))};
      },
      createDraw(ctx, areas) {
        return t => {
          breeze(ctx,t,areas.leaves,areas.curtains,strength);
          lights.forEach((points,index) => lightPatch(ctx,t+.5*index,points,strength));
        };
      },
    };
  }

  return {assets, classroom, hallway, court, canteen, landscape};
})();
