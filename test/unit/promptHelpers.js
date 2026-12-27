const { describe, it } = require('node:test')

process.env.SILENT_MODE = 'true'
const assert = require('assert')
const helper = require('../../generators/app/promptingHelpers')

describe('Prompt Helpers', function () {
  describe('validatePortNumber()', function () {
    it('should allow port number \'1234\'', function () {
      assert.strictEqual(helper.validatePortNumber('1234'), true)
    })

    it('should not allow port number \'8888\'', function () { // 8888 is frequently reserved by other software
      assert.strictEqual(helper.validatePortNumber('8888'), 'Invalid port: 8888 and 5000 are not allowed')
    })

    it('should not allow port number \'5000\'', function () { // 5000 is used by macOS monterey
      assert.strictEqual(helper.validatePortNumber('5000'), 'Invalid port: 8888 and 5000 are not allowed')
    })

    it('should not allow 8888 or 5000 given as numbers', function () { // randomPort checks its picks this way
      assert.strictEqual(helper.validatePortNumber(8888), 'Invalid port: 8888 and 5000 are not allowed')
      assert.strictEqual(helper.validatePortNumber(5000), 'Invalid port: 8888 and 5000 are not allowed')
    })

    it('should not allow a port web browsers refuse to open', function () {
      for (const port of ['6000', '6666', '10080', 6000]) assert.strictEqual(helper.validatePortNumber(port), `Invalid port: web browsers refuse to open port ${port}`)
    })

    it('should not allow port \'0\'', function () {
      assert.strictEqual(helper.validatePortNumber('0'), 'Invalid port, input a port between 1 and 65535')
    })
  })

  describe('randomPort()', function () {
    it('should return a number.', function () {
      assert.strictEqual(typeof helper.randomPort(), 'number')
    })

    it('should draw again when it draws a port web browsers refuse to open', function (t) {
      const drawn = [6000, 6666, 4321]
      t.mock.method(Math, 'random', () => (drawn.shift() - 2000) / (32767 - 2000))
      assert.strictEqual(helper.randomPort(), 4321)
    })
  })

  describe('sanitizePackageName()', function () {
    it('should keep underscores inside the name', function () {
      assert.strictEqual(helper.sanitizePackageName('my_cool_app'), 'my_cool_app')
    })

    it('should drop leading dots, underscores, and dashes', function () {
      assert.strictEqual(helper.sanitizePackageName('._app'), 'app')
      assert.strictEqual(helper.sanitizePackageName('- app'), 'app')
    })

    it('should drop characters npm does not allow', function () {
      assert.strictEqual(helper.sanitizePackageName('Hello! World?'), 'hello-world')
      assert.strictEqual(helper.sanitizePackageName('~app~'), 'app')
    })

    it('should keep a letter that has an accent, without the accent', function () {
      assert.strictEqual(helper.sanitizePackageName('Café Niño'), 'cafe-nino')
    })

    it('should turn the default app name into the default folder name', function () {
      assert.strictEqual(helper.sanitizePackageName('My Roosevelt Sample App'), 'my-roosevelt-sample-app')
    })

    it('should cap the name at npm\'s 214 characters', function () {
      assert.strictEqual(helper.sanitizePackageName('a'.repeat(300)).length, 214)
    })

    it('should never return an empty name', function () {
      assert.strictEqual(helper.sanitizePackageName('!!!'), 'roosevelt-app')
    })
  })
})
