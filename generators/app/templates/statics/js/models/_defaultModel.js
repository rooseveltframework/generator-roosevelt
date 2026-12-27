// gets a model's data from the server. every frontend model uses this, except for the ones you write yourself in this folder
//
// `model` is the model's name, e.g. 'homepage', and `route` is its API route, e.g. '/api/homepage'. any arguments the model was called with come after them
module.exports = async ({ model, route }) => {
  const response = await fetch(route, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({})
  })
  return response.json()
}
