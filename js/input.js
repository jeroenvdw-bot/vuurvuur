function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export class InputController {
  constructor({ topZone, bottomZone, game }) {
    this.topZone = topZone;
    this.bottomZone = bottomZone;
    this.game = game;
    this.sprayPointer = null;
    this.jumpPointers = new Set();

    this.bindZoneVisuals(topZone);
    this.bindZoneVisuals(bottomZone);
    this.bindTopZone();
    this.bindBottomZone();
    this.bindKeyboard();

    window.addEventListener("blur", () => this.cancelAll());
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") this.cancelAll();
    });
  }

  bindZoneVisuals(zone) {
    this.setTouchPoint(zone, 0.5, 0.5);
  }

  bindTopZone() {
    const zone = this.topZone;

    zone.addEventListener("pointerdown", (event) => {
      if (!this.game.acceptsInput()) return;
      if (this.sprayPointer !== null) return;
      event.preventDefault();
      this.sprayPointer = event.pointerId;
      zone.setPointerCapture?.(event.pointerId);
      zone.classList.add("is-active");
      this.setTouchPoint(zone, event.clientX, event.clientY);
      const aim = this.aimFromPointer(event);
      this.game.setSpray(true, aim);
    });

    zone.addEventListener("pointermove", (event) => {
      if (event.pointerId !== this.sprayPointer) return;
      event.preventDefault();
      this.setTouchPoint(zone, event.clientX, event.clientY);
      this.game.setSpray(true, this.aimFromPointer(event));
    });

    const release = (event) => {
      if (event.pointerId !== this.sprayPointer) return;
      this.sprayPointer = null;
      zone.classList.remove("is-active");
      if (zone.hasPointerCapture?.(event.pointerId)) {
        try { zone.releasePointerCapture(event.pointerId); } catch { /* noop */ }
      }
      this.game.setSpray(false);
    };

    zone.addEventListener("pointerup", release);
    zone.addEventListener("pointercancel", release);
    zone.addEventListener("lostpointercapture", release);
    zone.addEventListener("contextmenu", (event) => event.preventDefault());
  }

  bindBottomZone() {
    const zone = this.bottomZone;

    zone.addEventListener("pointerdown", (event) => {
      if (!this.game.acceptsInput()) return;
      event.preventDefault();
      this.jumpPointers.add(event.pointerId);
      zone.setPointerCapture?.(event.pointerId);
      zone.classList.add("is-active");
      this.setTouchPoint(zone, event.clientX, event.clientY);
      this.game.jump();
    });

    const release = (event) => {
      if (!this.jumpPointers.has(event.pointerId)) return;
      this.jumpPointers.delete(event.pointerId);
      if (this.jumpPointers.size === 0) zone.classList.remove("is-active");
      if (zone.hasPointerCapture?.(event.pointerId)) {
        try { zone.releasePointerCapture(event.pointerId); } catch { /* noop */ }
      }
    };

    zone.addEventListener("pointerup", release);
    zone.addEventListener("pointercancel", release);
    zone.addEventListener("lostpointercapture", release);
    zone.addEventListener("contextmenu", (event) => event.preventDefault());
  }

  bindKeyboard() {
    document.addEventListener("keydown", (event) => {
      if (!this.game.acceptsInput()) return;
      if (event.code === "Space" || event.code === "ArrowUp") {
        event.preventDefault();
        if (!event.repeat) this.game.jump();
      }
    });
  }

  setTouchPoint(zone, clientX, clientY) {
    const rect = zone.getBoundingClientRect();
    const x = clamp(((clientX - rect.left) / Math.max(1, rect.width)) * 100, 0, 100);
    const y = clamp(((clientY - rect.top) / Math.max(1, rect.height)) * 100, 0, 100);
    zone.style.setProperty("--touch-x", `${x}%`);
    zone.style.setProperty("--touch-y", `${y}%`);
  }

  aimFromPointer(event) {
    const rect = this.topZone.getBoundingClientRect();
    const normalized = ((event.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    return clamp(normalized, -1, 1);
  }

  cancelAll() {
    if (this.sprayPointer !== null) {
      this.sprayPointer = null;
      this.topZone.classList.remove("is-active");
      this.game.setSpray(false);
    }
    this.jumpPointers.clear();
    this.bottomZone.classList.remove("is-active");
  }
}
