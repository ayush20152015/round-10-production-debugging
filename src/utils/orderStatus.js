'use strict';

const TRANSITIONS = {
  placed: ['paid', 'cancelled'],
  paid: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

const STATUSES = Object.keys(TRANSITIONS);

const canTransition = (from, to) => TRANSITIONS[from].includes(to);

module.exports = { STATUSES, canTransition };
