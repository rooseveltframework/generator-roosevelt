const { describe, it } = require('node:test')

process.env.SILENT_MODE = 'true'
const yeomanTest = require('yeoman-test')
const helpers = new yeomanTest.YeomanTest()
const path = require('path')
const assert = require('assert')
const fs = require('fs')
const standard = require('standard').default
const { ref } = require('roosevelt/config')
const helper = require('../../generators/app/promptingHelpers')

// the roosevelt config is a javascript module as of roosevelt 0.32.0, so it is evaluated rather than read as json
//
// it is run here rather than required, because it asks for roosevelt itself and nothing is installed in the throwaway directory the generator wrote it to, so the copy this repo has is handed to it instead
function readRooseveltConfig (runner) {
  const source = fs.readFileSync(path.join(runner.cwd, 'roosevelt.config.js'), 'utf8')
  const generated = { exports: {} }
  const run = new Function('module', 'exports', 'require', source) // eslint-disable-line no-new-func
  run(generated, generated.exports, specifier => require(specifier))
  return generated.exports
}

// asserts the generated config contains at least the given values, the way assertJsonFileContent did
//
// objects and arrays alike are compared key by key, so a test can name only the settings it cares about
function assertRooseveltConfig (runner, expected) {
  const walk = (expectedNode, actualNode, at) => {
    if (Array.isArray(expectedNode)) {
      assert.strictEqual(actualNode?.length, expectedNode.length, `roosevelt.config.js ${at} had a different number of entries`)
    }
    for (const key of Object.keys(expectedNode)) {
      const where = at ? `${at}.${key}` : key
      const value = expectedNode[key]
      if (value !== null && typeof value === 'object') walk(value, actualNode?.[key] ?? (Array.isArray(value) ? [] : {}), where)
      else assert.deepStrictEqual(actualNode?.[key], value, `roosevelt.config.js ${where} did not match`)
    }
  }
  walk(expected, readRooseveltConfig(runner), '')
}

describe('Generator Prompts', async function () {
  describe('Templating Engine', function () {
    it('should use multiple view engines and templating extensions', async function () {
      const runner = await helpers
        .create(path.join(__dirname, '../../generators/app'))
        .withAnswers({
          configMode: 'Custom app',
          customAppVariant: 'MPA — multi-page app (recommended for most apps)',
          templatingEngine: true,
          templatingEngineName1: 'test1',
          templatingExtension1: 'html1',
          additionalTemplatingEngines1: true,
          templatingEngineName2: 'test2',
          templatingExtension2: 'html2',
          additionalTemplatingEngines2: true,
          templatingEngineName3: 'test3',
          templatingExtension3: 'html3',
          additionalTemplatingEngines3: false
        })
        .run()

      // this fun line ensures that the runner context is looking at the folder the app got generated in
      runner.cwd += '/my-roosevelt-sample-app'

      assertRooseveltConfig(runner, {
        viewEngine: ['html1: test1', 'html2: test2', 'html3: test3']
      })

      // the teddy extension would be no use to an app that does not use teddy
      runner.assertNoFile('.vscode/extensions.json')
      runner.assertNoFileContent('README.md', /vscode-teddy/)
    })
  })

  describe('HTTPS Ports', function () {
    it('should set the HTTPS Port to a custom port', async function () {
      const runner = await helpers
        .create(path.join(__dirname, '../../generators/app'))
        .withAnswers({
          configMode: 'Custom app',
          customAppVariant: 'MPA — multi-page app (recommended for most apps)',
          enableHTTPS: true,
          httpsPortNumber: 'Custom',
          customHttpsPort: 1234
        })
        .run()

      // this fun line ensures that the runner context is looking at the folder the app got generated in
      runner.cwd += '/my-roosevelt-sample-app'

      assertRooseveltConfig(runner, {
        https: {
          port: 1234
        }
      })
    })

    it('should write a typed custom port as a number', async function () {
      const runner = await helpers
        .create(path.join(__dirname, '../../generators/app'))
        .withAnswers({
          configMode: 'Custom app',
          customAppVariant: 'MPA — multi-page app (recommended for most apps)',
          httpsPortNumber: 'Custom',
          customHttpsPort: '4321' // the input prompt hands back what was typed as a string
        })
        .run()

      // this fun line ensures that the runner context is looking at the folder the app got generated in
      runner.cwd += '/my-roosevelt-sample-app'

      assert.strictEqual(readRooseveltConfig(runner).https.port, 4321)
    })

    it('should offer a usable default for a custom port', async function () {
      let offered
      const runner = await helpers
        .create(path.join(__dirname, '../../generators/app'))
        .withAnswers({
          configMode: 'Custom app',
          customAppVariant: 'MPA — multi-page app (recommended for most apps)',
          httpsPortNumber: 'Custom'
        }, {
          callback: (answer, { question }) => {
            if (question.name === 'customHttpsPort') offered = answer
            return answer
          }
        })
        .run()

      // this fun line ensures that the runner context is looking at the folder the app got generated in
      runner.cwd += '/my-roosevelt-sample-app'

      assert.strictEqual(helper.validatePortNumber(offered), true)
      assert.strictEqual(readRooseveltConfig(runner).https.port, Number(offered))
    })

    it('should set the HTTPS Port to a random port', async function () {
      const runner = await helpers
        .create(path.join(__dirname, '../../generators/app'))
        .withAnswers({
          configMode: 'Custom app',
          customAppVariant: 'MPA — multi-page app (recommended for most apps)',
          enableHTTPS: true,
          httpsPortNumber: 'Random'
        })
        .run()

      // this fun line ensures that the runner context is looking at the folder the app got generated in
      runner.cwd += '/my-roosevelt-sample-app'

      assert.strictEqual(typeof readRooseveltConfig(runner).https.port, 'number')
    })
  })

  it('should set the CSS preprocessor to SASS', async function () {
    const runner = await helpers
      .create(path.join(__dirname, '../../generators/app'))
      .withAnswers({
        configMode: 'Custom app',
        customAppVariant: 'MPA — multi-page app (recommended for most apps)',
        cssCompiler: 'Sass'
      })
      .run()

    // this fun line ensures that the runner context is looking at the folder the app got generated in
    runner.cwd += '/my-roosevelt-sample-app'

    assertRooseveltConfig(runner, {
      css: {
        compiler: {
          module: 'sass'
        }
      }
    })

    runner.assertFile('statics/css/styles.scss')
  })

  describe('Statics', function () {
    it('should set the CSS preprocessor to SASS', async function () {
      const runner = await helpers
        .create(path.join(__dirname, '../../generators/app'))
        .withAnswers({
          configMode: 'Custom app',
          customAppVariant: 'MPA — multi-page app (recommended for most apps)',
          cssCompiler: 'Sass'
        })
        .run()

      // this fun line ensures that the runner context is looking at the folder the app got generated in
      runner.cwd += '/my-roosevelt-sample-app'

      assertRooseveltConfig(runner, {
        css: {
          compiler: {
            module: 'sass'
          }
        }
      })

      runner.assertFile('statics/css/styles.scss')
    })

    it('should set the CSS preprocessor to LESS', async function () {
      const runner = await helpers
        .create(path.join(__dirname, '../../generators/app'))
        .withAnswers({
          configMode: 'Custom app',
          customAppVariant: 'MPA — multi-page app (recommended for most apps)',
          cssCompiler: 'Less'
        })
        .run()

      // this fun line ensures that the runner context is looking at the folder the app got generated in
      runner.cwd += '/my-roosevelt-sample-app'

      assertRooseveltConfig(runner, {
        css: {
          compiler: {
            module: 'less'
          }
        }
      })

      runner.assertFile('statics/css/styles.less')
    })

    it('should set the CSS preprocessor to Stylus', async function () {
      const runner = await helpers
        .create(path.join(__dirname, '../../generators/app'))
        .withAnswers({
          configMode: 'Custom app',
          customAppVariant: 'MPA — multi-page app (recommended for most apps)',
          cssCompiler: 'Stylus'
        })
        .run()

      // this fun line ensures that the runner context is looking at the folder the app got generated in
      runner.cwd += '/my-roosevelt-sample-app'

      assertRooseveltConfig(runner, {
        css: {
          compiler: {
            module: 'stylus'
          }
        }
      })

      runner.assertFile('statics/css/styles.styl')
    })

    it('should set the CSS preprocessor to none', async function () {
      const runner = await helpers
        .create(path.join(__dirname, '../../generators/app'))
        .withAnswers({
          configMode: 'Custom app',
          customAppVariant: 'MPA — multi-page app (recommended for most apps)',
          cssCompiler: 'none'
        })
        .run()

      // this fun line ensures that the runner context is looking at the folder the app got generated in
      runner.cwd += '/my-roosevelt-sample-app'

      assertRooseveltConfig(runner, {
        css: {
          compiler: {
            enable: false,
            module: 'none'
          }
        }
      })

      runner.assertFile('statics/css/styles.css')
    })

    it('should default to esbuild and write a config in its own vocabulary', async function () {
      const runner = await helpers
        .create(path.join(__dirname, '../../generators/app'))
        .withAnswers({
          configMode: 'Custom app',
          customAppVariant: 'MPA — multi-page app (recommended for most apps)'
        })
        .run()

      // this fun line ensures that the runner context is looking at the folder the app got generated in
      runner.cwd += '/my-roosevelt-sample-app'

      assertRooseveltConfig(runner, {
        js: {
          bundler: {
            enable: true,
            module: 'esbuild'
          }
        }
      })

      // esbuild names these differently from webpack, and finds node_modules on its own rather than being told about it
      const bundle = readRooseveltConfig(runner).js.bundles[0].config
      const params = { js: { sourcePath: 'statics/js' }, publicFolder: 'public', buildFolder: '.build', appDir: '/somewhere/app' }
      const resolve = value => ref.isRef(value) ? ref.resolve(value, params) : value

      assert.deepStrictEqual(bundle.entryPoints.map(resolve), ['statics/js/main.js'])
      assert.strictEqual(bundle.bundle, true)
      assert.strictEqual(resolve(bundle.outfile), 'public/js/main.js')
      assert.deepStrictEqual(bundle.nodePaths.map(resolve), ['statics/js', '.build/js', '/somewhere/app'])
    })

    it('should setup a default webpack config when webpack is chosen', async function () {
      const runner = await helpers
        .create(path.join(__dirname, '../../generators/app'))
        .withAnswers({
          configMode: 'Custom app',
          customAppVariant: 'MPA — multi-page app (recommended for most apps)',
          jsBundler: 'webpack'
        })
        .run()

      // this fun line ensures that the runner context is looking at the folder the app got generated in
      runner.cwd += '/my-roosevelt-sample-app'

      assertRooseveltConfig(runner, {
        js: {
          bundler: {
            enable: true,
            module: 'webpack'
          }
        }
      })

      // the paths in the bundle are refs rather than plain strings, since roosevelt no longer substitutes ${param} placeholders itself, so they are resolved against a stand-in set of params to check what they produce
      const bundles = readRooseveltConfig(runner).js.bundles
      assert.strictEqual(bundles.length, 1)
      const bundle = bundles[0].config
      const params = { js: { sourcePath: 'statics/js' }, publicFolder: 'public', buildFolder: '.build', appDir: '/somewhere/app' }
      const resolve = value => ref.isRef(value) ? ref.resolve(value, params) : value

      assert.strictEqual(resolve(bundle.entry), 'statics/js/main.js')
      assert.strictEqual(resolve(bundle.output.path), 'public/js')
      assert.strictEqual(bundle.output.filename, 'main.js')
      assert.deepStrictEqual(bundle.resolve.modules.map(resolve), ['statics/js', '.build/js', '/somewhere/app', 'node_modules'])
    })

    it('should wrap rollup plugins in a ref so they are built after the params are known', async function () {
      const runner = await helpers
        .create(path.join(__dirname, '../../generators/app'))
        .withAnswers({
          configMode: 'Custom app',
          customAppVariant: 'MPA — multi-page app (recommended for most apps)',
          jsBundler: 'rollup'
        })
        .run()

      // this fun line ensures that the runner context is looking at the folder the app got generated in
      runner.cwd += '/my-roosevelt-sample-app'

      // asserted against the text rather than by loading it, because loading it would mean installing rollup's plugins here
      const source = fs.readFileSync(path.join(runner.cwd, 'roosevelt.config.js'), 'utf8')

      assert.ok(source.includes("require('@rollup/plugin-node-resolve')"), 'expected the node resolve plugin to be required')
      assert.ok(source.includes("require('@rollup/plugin-commonjs')"), 'expected the commonjs plugin to be required')

      // a plugin reads its options the moment it is called, so a ref handed to one would still be a ref by then the whole array has to be inside the ref instead, which is what this guards
      assert.match(source, /plugins: rooseveltConfig\.ref\(params => \[nodeResolve\(/)
      assert.ok(!/modulePaths: \[rooseveltConfig\.ref/.test(source), 'the module paths must be plain params inside the ref, not refs of their own')
    })

    it('should disable bundling when the bundler is set to none', async function () {
      const runner = await helpers
        .create(path.join(__dirname, '../../generators/app'))
        .withAnswers({
          configMode: 'Custom app',
          customAppVariant: 'MPA — multi-page app (recommended for most apps)',
          jsBundler: 'none'
        })
        .run()

      // this fun line ensures that the runner context is looking at the folder the app got generated in
      runner.cwd += '/my-roosevelt-sample-app'

      assertRooseveltConfig(runner, {
        js: {
          bundler: {
            enable: false
          },
          bundles: []
        }
      })

      // with nothing bundling, the js folder is served straight from statics instead
      const symlinks = readRooseveltConfig(runner).symlinks
      const params = { staticsRoot: '/app/statics', publicFolder: '/app/public' }
      const resolve = value => ref.isRef(value) ? ref.resolve(value, params) : value // the module a no bundler app vendors lives at a fixed path, so that symlink is a plain string rather than a ref
      const resolved = symlinks.map(link => ({ source: resolve(link.source), dest: resolve(link.dest) }))
      assert.ok(resolved.some(link => link.source === '/app/statics/js' && link.dest === '/app/public/js'), `expected a js symlink, got ${JSON.stringify(resolved)}`)

      // nothing can pull check-if-CSS-is-disabled out of node_modules and into main.js without a bundler, so its standalone build is served as a script of its own
      assert.ok(resolved.some(link => link.source === 'node_modules/check-if-css-is-disabled/dist/check-if-css-is-disabled.js' && link.dest === '/app/public/js/lib/check-if-css-is-disabled.js'), `expected a symlink to the standalone build, got ${JSON.stringify(resolved)}`)

      // the whole point of the symlink above: a require in a file the browser reads directly would only throw
      const mainJs = fs.readFileSync(path.join(runner.cwd, 'statics/js/main.js'), 'utf8')
      assert.ok(!mainJs.includes('require('), 'a no bundler app serves main.js to the browser as it is, so it cannot require anything')
      assert.ok(mainJs.includes('checkIfCssIsDisabled()'), 'expected main.js to call the global the standalone build leaves behind')

      // and the script tag that leaves that global behind has to be on the page, ahead of main.js
      const layout = fs.readFileSync(path.join(runner.cwd, 'mvc/views/layouts/main.html'), 'utf8')
      assert.ok(layout.indexOf('<script src="/js/lib/check-if-css-is-disabled.js" defer></script>') < layout.indexOf('<script src="/js/main.js" defer></script>'), 'expected the vendored script to be loaded before main.js')
    })

    it('should let the bundler pull check-if-CSS-is-disabled into main.js when there is one', async function () {
      const runner = await helpers
        .create(path.join(__dirname, '../../generators/app'))
        .withAnswers({
          configMode: 'Custom app',
          customAppVariant: 'MPA — multi-page app (recommended for most apps)',
          jsBundler: 'esbuild'
        })
        .run()

      // this fun line ensures that the runner context is looking at the folder the app got generated in
      runner.cwd += '/my-roosevelt-sample-app'

      assert.ok(fs.readFileSync(path.join(runner.cwd, 'statics/js/main.js'), 'utf8').includes("require('check-if-css-is-disabled')()"), 'expected main.js to require the module, since the bundler will resolve it')
      assert.ok(!fs.readFileSync(path.join(runner.cwd, 'mvc/views/layouts/main.html'), 'utf8').includes('/js/lib/'), 'a bundled app has no need of a vendored script tag')
    })
  })

  describe('Isomorphic models', function () {
    it('should give a single page app one _defaultModel rather than one model file per model', async function () {
      // roosevelt generates the rote per model files; this is the one the developer is meant to read and edit
      const runner = await helpers
        .create(path.join(__dirname, '../../generators/app'))
        .withAnswers({ configMode: 'Custom app', customAppVariant: 'SPA — single page app (advanced users only)' })
        .run()

      runner.cwd += '/my-roosevelt-sample-app'

      runner.assertFile('statics/js/models/_defaultModel.js')
      runner.assertNoFile('statics/js/models/homepage.js')
      runner.assertNoFile('statics/js/models/global.js')
      runner.assertNoFile('statics/js/models/getRandomNumber.js')

      const contents = fs.readFileSync(path.join(runner.cwd, 'statics/js/models/_defaultModel.js'), 'utf8')
      assert.ok(contents.includes('async ({ model, route })'), 'it should take the descriptor roosevelt hands it')
    })

    it('should not give a multi page app one, since nothing generates models for it', async function () {
      const runner = await helpers
        .create(path.join(__dirname, '../../generators/app'))
        .withAnswers({ configMode: 'Custom app', customAppVariant: 'MPA — multi-page app (recommended for most apps)' })
        .run()

      runner.cwd += '/my-roosevelt-sample-app'

      runner.assertNoFile('statics/js/models/_defaultModel.js')
    })
  })

  describe('How a generated app is started', function () {
    async function generate (variant) {
      const runner = await helpers
        .create(path.join(__dirname, '../../generators/app'))
        .withAnswers({
          configMode: 'Custom app',
          customAppVariant: variant
        })
        .run()

      // this fun line ensures that the runner context is looking at the folder the app got generated in
      runner.cwd += '/my-roosevelt-sample-app'
      return runner
    }

    function manifest (runner) {
      return JSON.parse(fs.readFileSync(path.join(runner.cwd, 'package.json'), 'utf8'))
    }

    it('should start an app with node rather than with nodemon', async function () {
      const pkg = manifest(await generate('MPA — multi-page app (recommended for most apps)'))

      // node's own --watch only watches the files the app loads, so editing a template or a stylesheet no longer restarts the app and races roosevelt's own statics rebuild
      assert.strictEqual(pkg.scripts.d, 'node --watch app.js --development-mode')
      assert.strictEqual(pkg.scripts.p, 'node app.js --production-mode')
      assert.strictEqual(pkg.devDependencies.nodemon, undefined, 'nodemon should not be a dependency')
      assert.strictEqual(pkg.nodemonConfig, undefined, 'there should be no nodemon config left behind')
      assert.strictEqual(pkg.main, 'app.js')
    })

    it('should not run a production app under a file watcher', async function () {
      const pkg = manifest(await generate('MPA — multi-page app (recommended for most apps)'))

      for (const script of ['p', 'prod', 'production', 'start']) {
        assert.ok(!pkg.scripts[script].includes('--watch'), `${script} should not watch for file changes`)
      }
    })

    it('should serve a static site with roosevelt rather than with http-server', async function () {
      const runner = await generate('Static site generator (easiest to use, but fewer features available)')
      const pkg = manifest(runner)

      // roosevelt serves the site it builds as of 0.33.0, so the one file that builds the site serves and watches it too
      runner.assertFile('test-server.js')
      runner.assertNoFile('build.js')
      runner.assertNoFile('app.js')
      assert.strictEqual(pkg.main, 'test-server.js')
      assert.strictEqual(pkg.devDependencies['http-server'], undefined, 'http-server should not be a dependency')
      assert.strictEqual(pkg.scripts.d, 'node --watch test-server.js --development-mode')
      assert.strictEqual(pkg.scripts.start, 'node test-server.js --production-mode')
      assert.strictEqual(pkg.scripts.build, 'node test-server.js --build --production-mode')
      assert.strictEqual(pkg.scripts['build-dev'], 'node test-server.js --build --development-mode')
    })

    it('should write its config to roosevelt.config.js', async function () {
      const runner = await generate('MPA — multi-page app (recommended for most apps)')

      runner.assertFile('roosevelt.config.js')
      runner.assertNoFile('rooseveltConfig.js')
    })
  })

  // the config is javascript now, and a generated app lints itself with standard, so a config written in json's dialect of javascript would fail the app's own `npm test` the moment it was generated
  describe('The generated config as javascript', function () {
    it('should quote a key only where javascript requires it', async function () {
      const runner = await helpers
        .create(path.join(__dirname, '../../generators/app'))
        .withAnswers({
          configMode: 'Custom app',
          customAppVariant: 'MPA — multi-page app (recommended for most apps)'
        })
        .run()

      // this fun line ensures that the runner context is looking at the folder the app got generated in
      runner.cwd += '/my-roosevelt-sample-app'

      const source = fs.readFileSync(path.join(runner.cwd, 'roosevelt.config.js'), 'utf8')
      assert.ok(source.includes('makeBuildArtifacts:'), 'expected an unquoted key')
      assert.ok(!/^\s*"[^"]+":/m.test(source), `no key should be quoted in the way json quotes them:\n${source}`)
      assert.ok(!source.includes('"'), `strings should be single quoted the way standard wants them:\n${source}`)
    })

    for (const bundler of ['esbuild', 'webpack', 'rspack', 'rollup', 'none']) {
      it(`should pass standard with the ${bundler} bundler`, async function () {
        const runner = await helpers
          .create(path.join(__dirname, '../../generators/app'))
          .withAnswers({
            configMode: 'Custom app',
            customAppVariant: 'MPA — multi-page app (recommended for most apps)',
            jsBundler: bundler
          })
          .run()

        // this fun line ensures that the runner context is looking at the folder the app got generated in
        runner.cwd += '/my-roosevelt-sample-app'

        const source = fs.readFileSync(path.join(runner.cwd, 'roosevelt.config.js'), 'utf8')
        const [result] = await standard.lintText(source, { filename: 'roosevelt.config.js' })
        assert.deepStrictEqual(result.messages.map(message => `${message.line}:${message.column} ${message.message} (${message.ruleId})`), [])
      })
    }
  })

  // the generator is run many times in one process by this very suite, so nothing one run chooses may carry over into the next
  describe('Repeated runs in one process', function () {
    const generatorPath = path.join(__dirname, '../../generators/app')
    const readPackage = dir => JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'))

    it('should not carry one run\'s dependencies into the next', async function () {
      await helpers.create(generatorPath).withAnswers({
        configMode: 'Custom app',
        customAppVariant: 'MPA — multi-page app (recommended for most apps)',
        cssCompiler: 'Less',
        jsBundler: 'rollup'
      }).run()
      const runner = await helpers.create(generatorPath).withAnswers({
        configMode: 'Custom app',
        customAppVariant: 'MPA — multi-page app (recommended for most apps)',
        cssCompiler: 'Stylus',
        jsBundler: 'webpack'
      }).run()

      const dependencies = readPackage(path.join(runner.cwd, 'my-roosevelt-sample-app')).dependencies
      assert.ok(dependencies.stylus && dependencies.webpack)
      assert.strictEqual(dependencies.less, undefined)
      assert.strictEqual(dependencies.rollup, undefined)
    })

    it('should not carry one run\'s app name into the next', async function () {
      await helpers.create(generatorPath).withOptions({ 'standard-static-install': 'first-app' }).run()
      const runner = await helpers.create(generatorPath).withOptions({ 'standard-spa-install': 'second-app' }).run()

      assert.strictEqual(readPackage(path.join(runner.cwd, 'second-app')).name, 'second-app')
    })
  })

  // the same field order as every other roosevelt app's package.json, so a generated app reads like the rest of them
  describe('package.json field order', function () {
    const order = ['name', 'description', 'version', 'private', 'author', 'license', 'homepage', 'repository', 'main', 'engines', 'dependencies', 'devDependencies', 'standard', 'scripts']

    for (const variant of ['standard-mpa-install', 'standard-static-install', 'standard-spa-install']) {
      it(`should order the fields of a ${variant} app's package.json the usual way`, async function () {
        const runner = await helpers
          .create(path.join(__dirname, '../../generators/app'))
          .withOptions({ [variant]: 'ordered-app' })
          .run()

        const source = fs.readFileSync(path.join(runner.cwd, 'ordered-app', 'package.json'), 'utf8')
        assert.deepStrictEqual(Object.keys(JSON.parse(source)), order)
        assert.ok(source.endsWith('}\n'), 'package.json should end with a newline')
      })
    }
  })
})
