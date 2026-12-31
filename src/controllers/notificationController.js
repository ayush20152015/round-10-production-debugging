'use strict';

module.exports = (notificationService) => ({
  list(req, res) {
    res.json({ data: notificationService.list(req.user, req.query) });
  },

  markRead(req, res) {
    res.json(notificationService.markRead(req.params.id, req.user));
  },
});
