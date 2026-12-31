'use strict';

const wait = (milliseconds) => new Promise((resolve) => { setTimeout(resolve, milliseconds); });

/** Local stand-in for the payment provider. The payment token "declined" is refused. */
module.exports = function createPaymentClient({ delay = 30 } = {}) {
  return {
    async charge(order, paymentToken) {
      await wait(delay);
      return { approved: paymentToken !== 'declined' };
    },

    async refund() {
      await wait(delay);
    },
  };
};
