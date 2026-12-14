const { describe, it } = require('node:test')

process.env.SILENT_MODE = 'true'
const assert = require('assert')
const helper = require('../../generators/app/promptingHelpers')

describe('Prompt Helpers', function () {
  describe('inputRequired()', function () {
    it('should accept www.github.com', function () {
      assert.strictEqual(helper.inputRequired('www.github.com'), true)
    })

    it('should fail with a space', function () {
      assert.strictEqual(helper.inputRequired(' '), 'This is required')
    })
  })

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

    it('should not allow port \'0\'', function () {
      assert.strictEqual(helper.validatePortNumber('0'), 'Invalid port, input a port between 1 and 65535')
    })
  })

  describe('randomPort()', function () {
    it('should return a number.', function () {
      assert.strictEqual(typeof helper.randomPort(), 'number')
    })
  })

  describe('sanitizePackageName()', function () {
    it('should keep underscores inside the name', function () {
      assert.strictEqual(helper.sanitizePackageName('my_cool_app'), 'my_cool_app')
    })

    it('should drop leading dots and underscores', function () {
      assert.strictEqual(helper.sanitizePackageName('._app'), 'app')
    })

    it('should drop characters npm does not allow', function () {
      assert.strictEqual(helper.sanitizePackageName('Hello! World?'), 'hello-world')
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
