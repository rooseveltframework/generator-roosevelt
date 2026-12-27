module.exports = (router, app) => {
  router.route('/pageWithForm').get(async (req, res) => {
    const model = await require('<%- modelsFolder %>/global')(req, res)
    model.content.pageTitle = 'Page with form'
    res.render('pageWithForm', model)
  })

  router.route('/pageWithForm').post(async (req, res) => {
    const model = await require('<%- modelsFolder %>/global')(req, res)
    model.content.pageTitle = 'Page with form'
    res.render('pageWithForm', { ...req.body, ...model }) // the model goes last so that form fields cannot replace it
  })
}
