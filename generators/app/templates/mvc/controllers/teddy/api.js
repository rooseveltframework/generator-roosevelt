module.exports = (router, app) => {
  router.route('/api/global').post(async (req, res) => res.json(await require('<%- modelsFolder %>/global')(req, res)))
  router.route('/api/homepage').post(async (req, res) => res.json(await require('<%- modelsFolder %>/homepage')(req, res)))
  router.route('/api/getRandomNumber').post(async (req, res) => res.json(await require('<%- modelsFolder %>/getRandomNumber')(req, res)))
}
