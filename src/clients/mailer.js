'use strict';

/** Local stand-in for the mail provider. Nothing is sent. */
module.exports = function createMailer({ delay = 10 } = {}) {
  return {
    async send({ to, subject }) {
      await new Promise((resolve) => { setTimeout(resolve, delay); });
      console.log(`Mail to ${to}: ${subject}`);
    },
  };
};
