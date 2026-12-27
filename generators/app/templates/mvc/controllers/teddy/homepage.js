module.exports = (router, app) => {
  router.route('/').get(async (req, res) => {
    const model = await require('<%- modelsFolder %>/homepage')(req, res)
    model.content.pageTitle = 'Homepage'
    res.render('homepage', model)
  })
}
