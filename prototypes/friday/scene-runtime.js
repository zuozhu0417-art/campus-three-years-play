/* Shared scene primitives. Scene-specific content and game state are injected by the caller. */
window.CampusScene = (() => {
  class SceneLayerManager {
    constructor(stage, backdrop, plate, light) {
      Object.assign(this, {stage, backdrop, plate, light});
      this.preloaded = new Set();
    }

    preload(paths) {
      for (const path of paths) {
        if (!path || this.preloaded.has(path)) continue;
        this.preloaded.add(path);
        const image = new Image();
        image.onerror = () => this.preloaded.delete(path);
        image.src = path;
      }
    }

    show(id, phase, view, motion) {
      const sameScene = this.stage.dataset.scene === id;
      const nextPaint = view.plate || '';
      const lastPaint = this.plate.dataset.image || '';
      this.stage.dataset.scene = id;
      this.stage.dataset.roomPhase = phase;
      this.stage.style.setProperty('--portrait-x', view.portraitX || '50%');
      this.backdrop.style.backgroundImage = view.background ? 'url("' + view.background + '")' : '';
      this.plate.hidden = !nextPaint;
      if (lastPaint !== nextPaint) {
        for (const animation of this.plate.getAnimations()) animation.cancel();
        this.plate.dataset.image = nextPaint;
        this.plate.style.backgroundImage = nextPaint ? 'url("' + nextPaint + '")' : '';
        if (nextPaint && sameScene && motion) {
          this.plate.animate?.([{opacity: .36}, {opacity: 1}], {duration: 340, easing: 'ease-out'});
        }
      }
      this.light.hidden = !view.light;
      this.light.style.background = view.light || '';
    }

    cancelTransition() {
      for (const layer of [this.backdrop, this.plate]) {
        for (const animation of layer.getAnimations()) animation.cancel();
      }
    }

    arrive() {
      for (const animation of this.backdrop.getAnimations()) animation.cancel();
      this.backdrop.animate?.([{opacity: .67}, {opacity: 1}], {duration: 245, easing: 'ease-out'});
    }
  }

  class EnvironmentAnimator {
    constructor(canvas, button, onPreference = () => {}, externalPreference) {
      this.canvas = canvas;
      this.button = button;
      this.ctx = canvas.getContext('2d');
      this.onPreference = onPreference;
      this.externalPreference = externalPreference;
      this.media = matchMedia('(prefers-reduced-motion: reduce)');
      this.cache = new WeakMap();
      this.generation = 0;
      this.visible = true;
      this.frame = 0;
      const refresh = () => this.refresh();
      if (button) {
        button.disabled = !this.ctx;
        button.onclick = () => {
          this.override = !this.enabled;
          refresh();
        };
      }
      if (externalPreference) document.addEventListener('campus-motion-change', refresh);
      this.media.addEventListener?.('change', refresh);
      document.addEventListener('visibilitychange', refresh);
      window.addEventListener('pagehide', () => { this.visible = false; refresh(); });
      window.addEventListener('pageshow', () => { this.visible = true; refresh(); });
    }

    get enabled() { return !!this.ctx && (this.externalPreference?.() ?? this.override ?? !this.media.matches); }
    get active() { return this.visible && !document.hidden; }

    show(effect) {
      this.effect = effect;
      this.refresh();
    }

    refresh() {
      const enabled = this.enabled;
      this.button?.setAttribute('aria-pressed', String(enabled));
      this.onPreference(enabled, this.active);
      const effect = enabled && this.active ? this.effect : null;
      if (effect === this.running) return;
      const generation = ++this.generation;
      cancelAnimationFrame(this.frame);
      for (const animation of this.canvas.getAnimations()) animation.cancel();
      this.canvas.hidden = true;
      this.running = effect;
      if (!effect) return;

      if (!this.cache.has(effect)) this.cache.set(effect, effect.prepare());
      const prepared = this.cache.get(effect);
      prepared.then(assets => {
        if (generation !== this.generation) return;
        const {ctx, canvas} = this;
        const [width, height] = effect.size;
        ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
        ctx.clearRect(0, 0, width, height);
        const draw = effect.createDraw(ctx, assets);
        const start = performance.now();
        let last = -33;
        const tick = now => {
          if (generation !== this.generation) return;
          this.frame = requestAnimationFrame(tick);
          if (now - last < 32) return;
          last = now;
          ctx.clearRect(0, 0, width, height);
          draw(Math.max(0, now - start) / 1000);
        };
        canvas.hidden = false;
        if (effect.fade) canvas.animate?.([{opacity: 0}, {opacity: 1}], {duration: effect.fade});
        this.frame = requestAnimationFrame(tick);
      }).catch(() => {
        if (this.cache.get(effect) === prepared) this.cache.delete(effect);
        if (generation !== this.generation) return;
        this.canvas.hidden = true;
      });
    }
  }

  class TimePhaseController {
    constructor(phases) { this.phases = phases; }
    at(minute) { return this.phases.findLast(phase => minute >= phase.from) ?? this.phases[0]; }
    spend(state, minutes) { state.minute += minutes; }
  }

  class NPCStateController {
    constructor(schedules) { this.schedules = schedules; }
    at(context) {
      const actors = {};
      for (const [id, schedule] of Object.entries(this.schedules)) {
        const state = schedule(context);
        if (state) actors[id] = state;
      }
      return actors;
    }
  }

  class SceneEventTrigger {
    constructor(events) { this.events = events; }
    run(id, context) {
      const event = this.events[id];
      if (!event || (event.when && !event.when(context))) return false;
      event.run(context);
      return true;
    }
  }

  class HotspotManager {
    constructor(root, onActivate) {
      this.root = root;
      this.nodes = new Map();
      this.onActivate = onActivate;
    }

    show(spots) {
      const requested = new Set(spots.map(spot => spot.id));
      for (const [id, button] of this.nodes) {
        if (!requested.has(id)) {
          button.remove();
          this.nodes.delete(id);
        }
      }
      spots.forEach((spot, index) => {
        let button = this.nodes.get(spot.id);
        if (!button) {
          button = document.createElement('button');
          button.id = spot.id;
          button.type = 'button';
          this.nodes.set(spot.id, button);
        }
        button.dataset.kind = spot.kind || 'object';
        button.style.setProperty('--spot-x', spot.x + '%');
        button.style.setProperty('--spot-y', spot.y + '%');
        button.style.setProperty('--spot-mobile-x', (spot.mobile?.[0] ?? spot.x) + '%');
        button.style.setProperty('--spot-mobile-y', (spot.mobile?.[1] ?? spot.y) + '%');
        button.textContent = spot.label;
        button.onclick = () => this.onActivate(spot);
        if (this.root.children[index] !== button) this.root.insertBefore(button, this.root.children[index] ?? null);
      });
    }
  }

  class DialogueEntryBinder {
    constructor({reader, world, who, words, next, replies, rerender, fallback}) {
      Object.assign(this, {reader, world, who, words, next, replies, rerender, fallback});
      this.speech = words.closest('.talk');
      this.busy = false;
    }

    open(lines, choices = [], done = () => {}) {
      if (this.busy) return;
      if (!lines.length) { done(); return; }
      const opener = document.activeElement;
      const { reader, world, who, words, next, replies } = this;
      let index = 0, choosing = false, finished = false;
      this.busy = true;
      world.inert = true;
      reader.hidden = false;

      const finish = value => {
        if (finished) return;
        finished = true;
        this.busy = false;
        reader.hidden = true;
        world.inert = false;
        this.rerender();
        const target = opener?.id ? document.getElementById(opener.id) : opener;
        const focused = target?.getClientRects().length ? target : this.fallback();
        focused?.focus({preventScroll: true});
        done(value);
      };

      const paint = () => {
        const row = lines[index];
        who.textContent = row.who;
        this.speech.classList.toggle('speech', !!row.who);
        words.textContent = row.text;
        replies.replaceChildren();
        next.hidden = false;
        next.textContent = index < lines.length - 1 ? '继续' : choices.length ? '回应' : '收好';
      };

      words.onclick = next.onclick = () => {
        if (choosing) return;
        if (index < lines.length - 1) {
          index++;
          paint();
          return;
        }
        if (!choices.length) { finish(); return; }
        choosing = true;
        next.hidden = true;
        for (const choice of choices) {
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = choice.text;
          button.dataset.reply = choice.id;
          button.onclick = () => finish(choice.id);
          replies.append(button);
        }
        replies.firstElementChild.focus();
      };
      paint();
      words.focus({preventScroll: true});
    }
  }

  class SceneTransitionController {
    constructor({routes, current, locked, commit, arrive}) {
      Object.assign(this, {routes, current, locked, commit, arrive});
    }

    move(destination) {
      const route = this.routes[this.current()];
      if (this.locked() || !route || !Object.hasOwn(route, destination)) return false;
      this.commit(destination, route[destination]);
      this.arrive();
      return true;
    }
  }

  return {SceneLayerManager, EnvironmentAnimator, TimePhaseController, HotspotManager,
    NPCStateController, SceneEventTrigger, DialogueEntryBinder, SceneTransitionController};
})();
