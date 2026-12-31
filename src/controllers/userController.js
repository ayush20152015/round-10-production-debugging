'use strict';

module.exports = (userService) => ({
  register(req, res) {
    res.status(201).json(userService.register(req.body));
  },

  login(req, res) {
    res.json(userService.login(req.body));
  },

  logout(req, res) {
    userService.logout(req.token);
    res.status(204).end();
  },

  me(req, res) {
    res.json(req.user);
  },

  changeRole(req, res) {
    res.json(userService.changeRole(req.params.id, req.body.role));
  },
});
