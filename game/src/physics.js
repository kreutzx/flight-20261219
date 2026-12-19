// physics.js — the aeroplane. Throttle, lift, stall, wind, fuel, damage,
// gear and flaps: a sortie is a chain of small decisions, and the plane
// answers at every speed. Units: metres, knots on the dial, degrees.
import { planeById, weatherById } from './registry.js';

const D = Math.PI / 180;
export class Plane {
  constructor(mission, world) {
    this.spec = planeById(mission.plane);
    this.weather = weatherById(mission.weather);
    this.world = world;
    this.reset();
  }
  reset() {
    this.x = 0; this.z = -60; this.y = this.world.heightAt(0, -60) + 4;
    this.heading = 0; this.pitch = 0; this.roll = 0;
    this.speed = 0; this.throttle = 0; this.vsi = 0;
    this.fuel = this.spec.fuel; this.damage = 0;
    this.gear = true; this.flaps = 0; this.airborne = false;
    this.stalled = false; this.crashed = false; this.landed = false;
    this.propAngle = 0; this.time = 0;
  }
  get knots() { return this.speed * 1.944; }
  get agl() { return this.y - this.world.heightAt(this.x, this.z); }
  step(dt, input) {
    if (this.crashed) return;
    this.time += dt;
    const s = this.spec, w = this.weather;
    if (input.throttleUp) this.throttle = Math.min(1, this.throttle + dt * 0.55);
    if (input.throttleDown) this.throttle = Math.max(0, this.throttle - dt * 0.7);
    if (input.wheel) this.throttle = Math.max(0, Math.min(1, this.throttle + input.wheel * 0.06));
    const burning = this.fuel > 0;
    if (burning) this.fuel = Math.max(0, this.fuel - this.throttle * dt * (s.fuel / 420));
    const thrust = burning ? this.throttle * (s.top / 1.944) : 0;
    const drag = this.speed * (0.16 + this.flaps * 0.05 + (this.gear ? 0.035 : 0))
               + Math.max(0, Math.sin(this.pitch * D)) * 14 * s.climb;
    this.speed += (thrust * 0.42 - drag * 0.42) * dt * 2.1;
    this.speed = Math.max(0, Math.min(s.top / 1.944 * 1.22, this.speed));
    this.propAngle += dt * (4 + this.throttle * 46);

    // Controls bite harder with airspeed; a stalled wing stops listening.
    const authority = Math.min(1, this.knots / 70) * (this.stalled ? 0.35 : 1);
    const pitchIn = (input.pitchUp ? 1 : 0) - (input.pitchDown ? 1 : 0) + (input.mousePitch || 0);
    const rollIn = (input.rollRight ? 1 : 0) - (input.rollLeft ? 1 : 0) + (input.mouseRoll || 0);
    this.pitch += pitchIn * 34 * s.agility * authority * dt;
    this.pitch += -this.pitch * dt * (this.airborne ? 0.35 : 2.2); // stability / ground
    this.pitch = Math.max(-38, Math.min(42, this.pitch));
    const targetRoll = Math.max(-72, Math.min(72, rollIn * 68));
    this.roll += (targetRoll - this.roll) * Math.min(1, dt * 3.2 * s.agility);
    if (this.airborne) this.heading += Math.sin(this.roll * D) * 26 * s.agility * authority * dt
      * (62 / Math.max(38, this.knots));
    else this.heading += rollIn * 14 * dt * Math.min(1, this.knots / 30); // taxi steering

    const stallSpeed = s.stall * (1 - this.flaps * 0.09);
    this.stalled = this.airborne && this.knots < stallSpeed && this.pitch > 4;
    const lift = this.knots > stallSpeed * 0.92 || !this.airborne;
    const climbRate = Math.sin(this.pitch * D) * this.speed * (lift ? 1 : 0.25)
      - (this.stalled ? 9 : 0) + (this.flaps ? this.speed * 0.035 : 0);
    this.vsi = climbRate * 196.85; // ft/min for the dial

    // Wind pushes the airframe; gusts shake it in proportion to weather.
    const gust = Math.sin(this.time * 1.7) * Math.sin(this.time * 0.63 + 2) * w.gust;
    const windX = Math.sin(0.7) * w.wind * 0.514, windZ = Math.cos(0.7) * w.wind * 0.514;
    const vx = Math.sin(this.heading * D) * this.speed + windX + gust * 2.2;
    const vz = Math.cos(this.heading * D) * this.speed + windZ;
    this.x += vx * dt; this.z += vz * dt;
    this.y += climbRate * dt;
    this.roll += gust * dt * 5;

    const ground = this.world.heightAt(this.x, this.z);
    const onStrip = Math.abs(this.x) < 26 && this.z > -240 && this.z < 460;
    if (this.y <= ground + 3.2) {
      const sink = -climbRate, hard = sink > 7.5 || Math.abs(this.roll) > 26 || !this.gear;
      if (this.airborne && this.knots > 24 && (hard || sink > 13)) {
        this.damage += hard ? 46 : 18;
        if (this.damage >= 100 || sink > 16) { this.crashed = true; this.y = ground + 2; return; }
      }
      this.y = ground + 3.2;
      if (this.airborne && onStrip && this.knots < 92 && sink <= 7.5 && this.gear) this.landed = true;
      this.airborne = false;
      if (this.throttle < 0.25) this.speed = Math.max(0, this.speed - dt * 9);
    } else if (this.agl > 7) { this.airborne = true; this.landed = false; }
    this.y = Math.min(this.y, 1250);
  }
}
