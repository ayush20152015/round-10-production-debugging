'use strict';

const { canTransition } = require('../../src/utils/orderStatus');

describe('canTransition', () => {
  test.each([['placed', 'paid'], ['placed', 'cancelled'], ['paid', 'shipped'], ['paid', 'cancelled'], ['shipped', 'delivered']])(
    'from %s to %s', (from, to) => expect(canTransition(from, to)).toBe(true),
  );

  test('a shipped order cannot be cancelled', () => {
    expect(canTransition('shipped', 'cancelled')).toBe(false);
  });
});
