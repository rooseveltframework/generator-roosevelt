const { describe, it, before, after } = require('node:test')

process.env.SILENT_MODE = 'true'
const yeomanTest = require('yeoman-test')
const helpers = new yeomanTest.YeomanTest()
const fs = require('fs')
const path = require('path')
const assert = require('assert')
const defaults = require('../../generators/app/templates/defaults.json')
const defaultFiles = [
  '.gitignore',
  '.stylelintrc.json',
  '.vscode/extensions.json',
  'README.md',
  'app.js',
  'package.json',
  'roosevelt.config.js',
  'mvc/controllers/404.js',
  'mvc/controllers/homepage.js',
  'mvc/controllers/robots.txt.js',
  'mvc/models/global.js',
  'mvc/views/404.html',
  'mvc/views/homepage.html',
  'mvc/views/robots.txt',
  'mvc/views/layouts/main.html',
  'statics/css/styles.scss',
  'statics/images/favicon.ico',
  'statics/images/teddy.jpg',
  'statics/js/main.js'
]

describe('generator options', async function () {
  let runner

  describe('should automatically do a standard install with -s', function () {
    before(async function () {
      runner = await helpers
        .create(path.join(__dirname, '../../generators/app'))
        .withOptions({
          'standard-install': true
        })
        .run()

      // this fun line ensures that the runner context is looking at the folder the app got generated in
      runner.cwd += `/${defaults.appName.toLowerCase().replace(/ /g, '-')}`
    })

    after(() => {
      if (runner) {
        runner.restore()
      }
    })

    it('created and navigated to default app folder', function () {
      assert.strictEqual(path.basename(runner.cwd), defaults.appName.toLowerCase().replace(/ /g, '-'))
    })

    it('generated default app files', function () {
      runner.assertFile(defaultFiles)
    })

    it('filled package.json with correct contents', function () {
      runner.assertJsonFileContent('package.json', {
        name: defaults.appName.toLowerCase().replace(/ /g, '-'),
        dependencies: {
          roosevelt: defaults.dependencies.roosevelt,
          sass: defaults.Sass.dependencies.sass,
          teddy: defaults.teddy.teddy
        }
      })
    })

    it('generated correct controller file(s)', function () {
      runner.assertFileContent('mvc/controllers/homepage.js', /model\.content\.pageTitle = 'Homepage'/)
      runner.assertFileContent('mvc/controllers/404.js', /res\.render\('404', model\)/)
    })

    it('generated correct model file(s)', function () {
      runner.assertFileContent('mvc/models/global.js', /{content\.appTitle}/)
    })

    it('generated correct view file(s)', function () {
      runner.assertFileContent('mvc/views/homepage.html', /{content\.hello}/)
      runner.assertFileContent('mvc/views/404.html', /{server.appVersion}/)
      runner.assertFileContent('mvc/views/robots.txt', /^User-agent: \*\r?\n/) // crawlers ignore disallow rules that are not under one
    })

    it('recommended the teddy extension to vs code users', function () {
      runner.assertJsonFileContent('.vscode/extensions.json', { recommendations: ['RooseveltFrameworkTeam.vscode-teddy'] })
      runner.assertFileContent('README.md', /RooseveltFrameworkTeam\.vscode-teddy/)
    })
  })

  // yo passes options that are already parsed, and mkroosevelt passes arguments
  describe('the name given to a standard install', function () {
    const defaultFolder = 'my-roosevelt-sample-app'
    const runs = [
      { args: ['-s', 'named-app'], folder: 'named-app' },
      { args: ['--standard-install=named-app'], folder: 'named-app' },
      { args: ['-s'], folder: defaultFolder }
    ]
    for (const install of ['standard-install', 'standard-mpa-install', 'standard-static-install', 'standard-spa-install']) {
      runs.push(
        { args: [`--${install}`, 'named-app'], folder: 'named-app' },
        { args: [`--${install}`], folder: defaultFolder },
        { options: { [install]: 'named-app' }, folder: 'named-app' },
        { options: { [install]: true }, folder: defaultFolder }
      )
    }

    for (const { args = [], options = {}, folder } of runs) {
      it(`should make ${folder} from ${args.length ? `the arguments ${args.join(' ')}` : `the options ${JSON.stringify(options)}`}`, async function () {
        const runner = await helpers.create(path.join(__dirname, '../../generators/app')).withArguments(args).withOptions(options).run()

        assert.deepStrictEqual(runner.askedQuestions, [])
        assert.deepStrictEqual(fs.readdirSync(runner.cwd), [folder])
        assert.strictEqual(JSON.parse(fs.readFileSync(path.join(runner.cwd, folder, 'package.json'), 'utf8')).name, folder)
        assert.deepStrictEqual(foldersToChangeTo(runner), [folder])
      })
    }
  })

  describe('the closing message', function () {
    it('should quote a folder that has a space in its name', async function () {
      const runner = await helpers.create(path.join(__dirname, '../../generators/app')).withOptions({ 'standard-install': 'My App' }).run()
      assert.deepStrictEqual(foldersToChangeTo(runner), ['"My App"'])
    })

    it('should not say to change folders when the app was not given one', async function () {
      const runner = await helpers.create(path.join(__dirname, '../../generators/app')).withAnswers({ createDir: false, configMode: 'MPA — multi-page app (recommended for most apps)' }).run()
      assert.ok(fs.existsSync(path.join(runner.cwd, 'app.js')))
      assert.deepStrictEqual(foldersToChangeTo(runner), [])
    })

    it('should be left out when it is skipped', async function () {
      const runner = await helpers.create(path.join(__dirname, '../../generators/app')).withOptions({ 'standard-install': true, 'skip-closing-message': true }).run()
      assert.deepStrictEqual(messages(runner), [])
    })
  })

  it('should say what each option does in the help text', async function () {
    const runner = await helpers.create(path.join(__dirname, '../../generators/app')).withOptions({ 'standard-install': true }).run()
    const help = runner.generator.optionsHelp()
    assert.match(help, /--standard-spa-install +# Skips all prompts/)
    assert.doesNotMatch(help, /Description for/) // what yeoman shows for an option with no description
  })
})

// what the generator printed
function messages (runner) {
  return runner.env.adapter.log.mock.calls.map(call => call.arguments[0])
}

// the folders in the closing message's `cd` commands
function foldersToChangeTo (runner) {
  return messages(runner).map(message => message.match(/`cd (.+)`/)?.[1]).filter(Boolean)
}
