'use strict';

/** Lets modules react to events without the publisher knowing them. */
class EventBus {
  constructor() {
    this.handlers = new Map();
  }

  subscribe(name, handler) {
    this.handlers.set(name, [...(this.handlers.get(name) || []), handler]);
  }

  /** Resolves when every handler has finished. */
  async publish(name, payload) {
    for (const handler of this.handlers.get(name) || []) await handler(payload);
  }
}

module.exports = EventBus;
