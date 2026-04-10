import { randomUUID } from 'crypto';

export class AuditLog {
  constructor() {
    this.runId = randomUUID();
    this.lines = [];
  }

  log(event, data = {}) {
    this.lines.push({
      runId: this.runId,
      timestamp: new Date().toISOString(),
      event,
      ...data,
    });
  }

  getLines() {
    return this.lines;
  }
}
