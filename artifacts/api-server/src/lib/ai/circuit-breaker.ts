import type { AiCircuitSnapshot, AiCircuitState, AiProviderName } from "./types.js";

export class CircuitBreaker {
  private state: AiCircuitState = "closed";
  private failures = 0;
  private openedAt = 0;
  private probeInFlight = false;

  constructor(
    private readonly failureThreshold: number,
    private readonly cooldownMs: number,
    private readonly provider: AiProviderName,
  ) {}

  allow(now = Date.now()): boolean {
    if (this.state === "closed") return true;

    if (this.state === "open") {
      if (now - this.openedAt < this.cooldownMs) return false;
      this.state = "half_open";
      this.probeInFlight = true;
      return true;
    }

    if (this.probeInFlight) return false;
    this.probeInFlight = true;
    return true;
  }

  recordSuccess(isProbe = false): void {
    if (this.state === "open") return;

    if (this.state === "half_open") {
      if (!isProbe) return;
      this.state = "closed";
      this.failures = 0;
      this.openedAt = 0;
      this.probeInFlight = false;
      return;
    }

    this.failures = 0;
    this.openedAt = 0;
    this.probeInFlight = false;
  }

  recordFailure(isProbe = false, now = Date.now()): void {
    if (this.state === "half_open") {
      if (!isProbe) return;
      this.state = "open";
      this.failures = Math.max(this.failures, this.failureThreshold);
      this.openedAt = now;
      this.probeInFlight = false;
      return;
    }

    if (this.state === "open") return;

    this.failures++;
    if (this.failures >= this.failureThreshold) {
      this.state = "open";
      this.openedAt = now;
    }
  }

  recordNeutral(): void {
    if (this.state === "half_open") this.probeInFlight = false;
  }

  snapshot(now = Date.now()): AiCircuitSnapshot {
    if (this.state === "open") {
      return {
        state: this.state,
        failures: this.failures,
        retryAfterMs: Math.max(0, this.openedAt + this.cooldownMs - now),
      };
    }

    return { state: this.state, failures: this.failures, retryAfterMs: 0 };
  }

  get providerName(): AiProviderName {
    return this.provider;
  }
}
