const { describe, it } = require('node:test')

process.env.SILENT_MODE = 'true'
const yeomanTest = require('yeoman-test')
const helpers = new yeomanTest.YeomanTest()
const path = require('path')
const assert = require('assert')
const fs = require('fs')
const standard = require('standard').default
const { isBuiltin } = require('module')
const { isDeepStrictEqual } = require('util')
const { ref } = require('roosevelt/config')
const sourceParams = require('roosevelt/lib/sourceParams')
const helper = require('../../generators/app/promptingHelpers')
const generatorPath = path.join(__dirname, '../../generators/app')
const mpa = 'MPA — multi-page app (recommended for most apps)'
const spa = 'SPA — single page app (advanced users only)'
const staticSite = 'Static site generator (easiest to use, but fewer features available)'

// generates a custom app, which is a multi page app by default, and returns a runner that is looking at its folder
async function generateApp (answers) {
  const runner = await helpers
    .create(generatorPath)
    .withAnswers({ configMode: 'Custom app', customAppVariant: mpa, ...answers })
    .run()
  runner.cwd = runner.generator.destinationRoot()
  return runner
}

function readAppFile (runner, file) {
  return fs.readFileSync(path.join(runner.cwd, file), 'utf8')
}

// runs a file from a generated app, with stand-ins for the modules it requires
function runAppFile (runner, file, modules = {}) {
  const run = new Function('module', 'require', readAppFile(runner, file)) // eslint-disable-line no-new-func
  const generated = {}
  run(generated, specifier => modules[specifier])
  return generated.exports
}

// runs a generated app's config with this repo's copy of roosevelt, since the app's own dependencies are not installed
function readRooseveltConfig (runner) {
  const source = fs.readFileSync(path.join(runner.cwd, 'roosevelt.config.js'), 'utf8')
  const generated = { exports: {} }
  const run = new Function('module', 'exports', 'require', source) // eslint-disable-line no-new-func
  run(generated, generated.exports, specifier => require(specifier))
  return generated.exports
}

// asserts that the generated config contains at least the given values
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

// the symlinks in the generated config, with their refs resolved
function servedLinks (runner) {
  const params = { staticsRoot: '/app/statics', publicFolder: '/app/public' }
  const resolve = value => ref.isRef(value) ? ref.resolve(value, params) : value
  return readRooseveltConfig(runner).symlinks.map(({ source, dest }) => ({ source: resolve(source), dest: resolve(dest) }))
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

      // roosevelt loads each of these from the app's own node_modules
      const { dependencies } = JSON.parse(readAppFile(runner, 'package.json'))
      for (const engine of ['test1', 'test2', 'test3']) assert.strictEqual(dependencies[engine], 'latest')

      // the teddy extension is only recommended to apps that use teddy
      runner.assertNoFile('.vscode/extensions.json')
      runner.assertNoFileContent('README.md', /vscode-teddy/)
    })

    it('should put teddy ahead of the other engines, since roosevelt renders the generated pages with whichever is first', async function () {
      const runner = await generateApp({
        templatingEngine: true,
        templatingEngineName1: 'ejs',
        additionalTemplatingEngines1: true,
        templatingEngineName2: 'teddy',
        templatingExtension2: 'tdy' // teddy only loads .html files, so this should not be asked for
      })

      assertRooseveltConfig(runner, {
        viewEngine: ['html: teddy', 'ejs: ejs']
      })
      runner.assertFile('mvc/views/layouts/main.html')
    })

    it('should not take an engine with teddy in its name for teddy', async function () {
      const runner = await generateApp({ templatingEngine: true, templatingEngineName1: 'not-teddy' })

      assertRooseveltConfig(runner, {
        viewEngine: ['not-teddy: not-teddy']
      })
      runner.assertNoFile('mvc/views/layouts/main.html')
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
          customHttpsPort: '4321' // the prompt returns a string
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

      // the paths are refs, so they are resolved with stand-in params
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

      // the paths are refs, so they are resolved with stand-in params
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

      // checks the text of the config, because loading it needs rollup's plugins to be installed
      const source = fs.readFileSync(path.join(runner.cwd, 'roosevelt.config.js'), 'utf8')

      assert.ok(source.includes("require('@rollup/plugin-node-resolve')"), 'expected the node resolve plugin to be required')
      assert.ok(source.includes("require('@rollup/plugin-commonjs')"), 'expected the commonjs plugin to be required')

      // plugins read their options as soon as they are called, so the whole array has to be inside one ref
      assert.match(source, /plugins: ref\(params => \[nodeResolve\(/)
      assert.ok(!/modulePaths: \[ref/.test(source), 'the module paths must be plain params inside the ref, not refs of their own')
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

      // without a bundler, the js folder is served from statics
      const symlinks = readRooseveltConfig(runner).symlinks
      const params = { staticsRoot: '/app/statics', publicFolder: '/app/public' }
      const resolve = value => ref.isRef(value) ? ref.resolve(value, params) : value
      const resolved = symlinks.map(link => ({ source: resolve(link.source), dest: resolve(link.dest) }))
      assert.ok(resolved.some(link => link.source === '/app/statics/js' && link.dest === '/app/public/js'), `expected a js symlink, got ${JSON.stringify(resolved)}`)

      // the standalone build of check-if-CSS-is-disabled is served as a separate script
      assert.ok(resolved.some(link => link.source === 'node_modules/check-if-css-is-disabled/dist/check-if-css-is-disabled.js' && link.dest === '/app/public/lib/check-if-css-is-disabled.js'), `expected a symlink to the standalone build, got ${JSON.stringify(resolved)}`)

      // browsers do not have require
      const mainJs = fs.readFileSync(path.join(runner.cwd, 'statics/js/main.js'), 'utf8')
      assert.ok(!mainJs.includes('require('), 'a no bundler app serves main.js to the browser as it is, so it cannot require anything')
      assert.ok(mainJs.includes('checkIfCssIsDisabled()'), 'expected main.js to call the global the standalone build leaves behind')

      // the standalone build has to load before main.js
      const layout = fs.readFileSync(path.join(runner.cwd, 'mvc/views/layouts/main.html'), 'utf8')
      assert.ok(layout.indexOf('<script src="/lib/check-if-css-is-disabled.js" defer></script>') < layout.indexOf('<script src="/js/main.js" defer></script>'), 'expected the vendored script to be loaded before main.js')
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
      assert.ok(!fs.readFileSync(path.join(runner.cwd, 'mvc/views/layouts/main.html'), 'utf8').includes('/lib/'), 'a bundled app has no need of a vendored script tag')
    })

    // public/js is a symlink to statics/js in these apps, so a symlink made in it would end up in the app's source code
    for (const [kind, answers] of Object.entries({ 'a multi page app': { customAppVariant: mpa }, 'a static site': { customAppVariant: staticSite }, 'an app with no templating engine': { templatingEngine: false } })) {
      it(`should not put links in the source code of ${kind} that has no js bundler or css preprocessor`, async function () {
        const links = servedLinks(await generateApp({ jsBundler: 'none', cssCompiler: 'none', ...answers }))
        for (const link of links) assert.deepStrictEqual(links.filter(({ dest }) => dest.startsWith(link.dest + '/')), [], `${link.dest} is a link itself`)
      })
    }
  })

  // single page apps also import the stylesheet of semantic-forms
  describe('Stylesheets', function () {
    const kinds = { 'a multi page app': mpa, 'a static site': staticSite, 'a single page app': spa }
    const extensions = { Sass: 'scss', Less: 'less', Stylus: 'styl', none: 'css' }

    for (const [kind, customAppVariant] of Object.entries(kinds)) {
      for (const [cssCompiler, extension] of Object.entries(extensions)) {
        it(`should have everything they import in ${kind} with the css preprocessor set to ${cssCompiler}`, async function () {
          const runner = await generateApp({ customAppVariant, cssCompiler })
          const { dependencies } = JSON.parse(readAppFile(runner, 'package.json'))
          const imports = [...readAppFile(runner, `statics/css/styles.${extension}`).matchAll(/^@(?:import|use) .*?"(.+?)"/gm)].map(match => match[1])
          assert.strictEqual(imports.length, customAppVariant === spa ? 2 : 1)

          for (const file of imports) {
            if (file.startsWith('/')) assert.ok(servedLinks(runner).some(({ dest }) => dest === '/app/public' + file), `nothing is served from ${file}`)
            else if (file.includes('node_modules/')) assert.ok(dependencies[file.split('node_modules/')[1].split('/')[0]], `${file} is not installed`)
            else runner.assertFile(`statics/css/${path.parse(file).name}.${extension}`)
          }
        })
      }
    }

    // less and stylus do not include imported .css files by default
    it('should build the imported stylesheet into the css of a single page app that uses less or stylus', async function () {
      const less = await generateApp({ customAppVariant: spa, cssCompiler: 'Less' })
      less.assertFileContent('statics/css/styles.less', /^@import \(inline\) "[^"]+semantic-forms\.css";$/m)

      const stylus = await generateApp({ customAppVariant: spa, cssCompiler: 'Stylus' })
      assertRooseveltConfig(stylus, { css: { compiler: { options: { 'include css': true } } } })
    })

    for (const cssCompiler of Object.keys(extensions)) {
      it(`should be linted with a config the app installs when the css preprocessor is set to ${cssCompiler}`, async function () {
        const runner = await generateApp({ cssCompiler })
        const { extends: config } = JSON.parse(readAppFile(runner, '.stylelintrc.json'))
        const { devDependencies } = JSON.parse(readAppFile(runner, 'package.json'))
        assert.ok(devDependencies[config.split('/')[0]], `${config} is not installed`)
      })
    }
  })

  // each of these apps has its own copy of the script
  describe('The inline script for check-if-CSS-is-disabled', function () {
    // copied from the module's usage docs. the end-to-end tests check that it is up to date
    const script = "<script>window.addEventListener('error', (event) => { if (event.target?.matches?.('link[rel~=stylesheet i]:not([rel~=alternate i])')) { window.linkTagError = true } }, true)</script>"

    const apps = [
      { kind: 'a multi page app', page: 'mvc/views/layouts/main.html', answers: { customAppVariant: 'MPA — multi-page app (recommended for most apps)' } },
      { kind: 'a single page app', page: 'mvc/views/layouts/main.html', answers: { customAppVariant: 'SPA — single page app (advanced users only)' } },
      { kind: 'a static site', page: 'statics/pages/layouts/main.html', answers: { customAppVariant: 'Static site generator (easiest to use, but fewer features available)' } },
      { kind: 'an app with no templating engine', page: 'mvc/views/homepage.html', answers: { customAppVariant: 'MPA — multi-page app (recommended for most apps)', templatingEngine: false } }
    ]

    for (const { kind, page, answers } of apps) {
      it(`should be up to date in ${kind}`, async function () {
        const runner = await helpers
          .create(path.join(__dirname, '../../generators/app'))
          .withAnswers({ configMode: 'Custom app', ...answers })
          .run()

        // this fun line ensures that the runner context is looking at the folder the app got generated in
        runner.cwd += '/my-roosevelt-sample-app'

        const html = fs.readFileSync(path.join(runner.cwd, page), 'utf8')
        assert.ok(html.includes(script), `expected ${page} to have the script from the module's usage docs`)
        assert.ok(html.indexOf(script) < html.indexOf('<link '), 'expected the script to come before every link tag, since it cannot hear about one that fails before it runs')
      })
    }
  })

  describe('Isomorphic models', function () {
    it('should give a single page app one _defaultModel rather than one model file per model', async function () {
      // roosevelt generates the other frontend models when the app runs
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

      // --watch only watches the files that the app loads, so editing a template or a stylesheet does not restart the app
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

      // one file builds, serves, and watches the site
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

  // generated apps lint their config with standard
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
      assert.ok(!source.replace(/"[^"]*'[^"]*"/g, '').includes('"'), `strings should be single quoted the way standard wants them, other than ones holding an apostrophe:\n${source}`)
    })

    it('should import ref on its own, and use a template string only where there is a string to build', async function () {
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

      const source = fs.readFileSync(path.join(runner.cwd, 'roosevelt.config.js'), 'utf8')
      assert.ok(source.includes("const { ref } = require('roosevelt/config')"), `expected ref to be imported on its own:\n${source}`)
      assert.ok(source.includes('ref(params => params.appDir)'), `a ref to one param should be just that param:\n${source}`)
      assert.ok(source.includes('ref(params => `${params.buildFolder}/js`)'), `a ref to part of a string should build the string:\n${source}`) // eslint-disable-line no-template-curly-in-string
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

  describe('Helmet', function () {
    const directives = { 'script-src': ["'self'", "'unsafe-inline'"], 'form-action': null }

    for (const customAppVariant of ['MPA — multi-page app (recommended for most apps)', 'SPA — single page app (advanced users only)']) {
      it(`should say what each security policy directive is for on its own line in the config of an ${customAppVariant.slice(0, 3)}`, async function () {
        const runner = await helpers
          .create(path.join(__dirname, '../../generators/app'))
          .withAnswers({ configMode: 'Custom app', customAppVariant })
          .run()

        // this fun line ensures that the runner context is looking at the folder the app got generated in
        runner.cwd += '/my-roosevelt-sample-app'

        assert.deepStrictEqual(readRooseveltConfig(runner).helmet, { contentSecurityPolicy: { directives } })
        const source = fs.readFileSync(path.join(runner.cwd, 'roosevelt.config.js'), 'utf8')
        for (const directive of Object.keys(directives)) assert.match(source, new RegExp(`^ +'${directive}': .+ // .+$`, 'm'))
      })
    }

    it('should be left out of a static site, which roosevelt does not serve once it is built', async function () {
      const runner = await helpers
        .create(path.join(__dirname, '../../generators/app'))
        .withAnswers({ configMode: 'Custom app', customAppVariant: 'Static site generator (easiest to use, but fewer features available)' })
        .run()

      // this fun line ensures that the runner context is looking at the folder the app got generated in
      runner.cwd += '/my-roosevelt-sample-app'

      assert.strictEqual(readRooseveltConfig(runner).helmet, undefined)
    })
  })

  describe('Settings that match Roosevelt\'s defaults', function () {
    // these are always written, because they say what the app uses
    const choices = ['css.compiler.enable', 'css.compiler.module', 'js.bundler.enable', 'js.bundler.module', 'js.bundles']

    for (const { kind, answers } of [
      { kind: 'a multi page app', answers: { customAppVariant: mpa } },
      { kind: 'a single page app', answers: { customAppVariant: spa } },
      { kind: 'a static site', answers: { customAppVariant: staticSite } },
      { kind: 'an app with no css preprocessor or js bundler', answers: { customAppVariant: mpa, cssCompiler: 'none', jsBundler: 'none' } }
    ]) {
      it(`should be left out of the config of ${kind}`, async function () {
        const runner = await helpers
          .create(path.join(__dirname, '../../generators/app'))
          .withAnswers({ configMode: 'Custom app', ...answers })
          .run()

        // this fun line ensures that the runner context is looking at the folder the app got generated in
        runner.cwd += '/my-roosevelt-sample-app'

        const config = readRooseveltConfig(runner)
        const finish = config => sourceParams({ appDir: '/somewhere/app', mode: 'production', ...config }) // a folder that does not exist, so that roosevelt does not read the app's config file too
        const without = (settings, [key, ...rest]) => {
          const { [key]: value, ...others } = settings
          return rest.length ? { ...settings, [key]: without(value, rest) } : others
        }

        // finds the settings that can be removed without changing roosevelt's params
        const params = finish(config)
        const repeated = []
        const look = (settings, at) => {
          for (const [key, value] of Object.entries(settings)) {
            const setting = [...at, key]
            if (isDeepStrictEqual(finish(without(config, setting)), params)) repeated.push(setting.join('.'))
            if (value?.constructor === Object) look(value, setting)
          }
        }
        look(config, [])
        assert.deepStrictEqual(repeated.filter(setting => !choices.includes(setting)), [])
      })
    }

    for (const { kind, folders } of [
      { kind: 'the default folders', folders: {} },
      { kind: 'folders of its own', folders: { secretsPath: 'certs', modelsPath: 'app/models', viewsPath: 'app/views', controllersPath: 'app/controllers' } }
    ]) {
      it(`should leave roosevelt looking in the right places in an app with ${kind}`, async function () {
        const runner = await helpers
          .create(path.join(__dirname, '../../generators/app'))
          .withAnswers({ configMode: 'Custom app', customAppVariant: mpa, ...folders })
          .run()

        // this fun line ensures that the runner context is looking at the folder the app got generated in
        runner.cwd += '/my-roosevelt-sample-app'

        const config = readRooseveltConfig(runner)
        for (const folder of ['secretsPath', 'modelsPath', 'viewsPath', 'controllersPath']) assert.strictEqual(config[folder], folders[folder])

        const appDir = path.resolve('/somewhere/app') // adds a drive letter on windows, as roosevelt does
        const params = sourceParams({ appDir, mode: 'production', ...config })
        assert.strictEqual(params.secretsPath, path.join(appDir, folders.secretsPath || 'secrets'))
        for (const file of [
          path.join(params.modelsPath, 'global.js'),
          path.join(params.viewsPath, 'homepage.html'),
          path.join(params.controllersPath, 'homepage.js'),
          path.join(params.css.sourcePath, 'styles.scss'),
          path.join(params.js.sourcePath, 'main.js')
        ]) assert.ok(fs.existsSync(path.join(runner.cwd, path.relative(appDir, file))), `roosevelt would look for ${file}, which the generator did not make`)
      })
    }
  })

  describe('Models and controllers in folders with other names', function () {
    for (const [kind, customAppVariant] of Object.entries({ 'a multi page app': mpa, 'a single page app': spa })) {
      it(`should be found by the rest of the code of ${kind}`, async function () {
        const runner = await generateApp({ customAppVariant, modelsPath: 'app/data', controllersPath: 'app/routes' })

        // the app's code can require anything in the folder that its models folder is in
        const files = ['data', 'routes', 'routes/server'].flatMap(folder => {
          const dir = path.join(runner.cwd, 'app', folder)
          return fs.existsSync(dir) ? fs.readdirSync(dir).filter(file => file.endsWith('.js')).map(file => `app/${folder}/${file}`) : []
        })
        const required = files.flatMap(file => [...readAppFile(runner, file).matchAll(/require\('(.+?)'\)/g)].map(match => match[1])).filter(specifier => !isBuiltin(specifier))
        assert.ok(required.includes('data/global'))
        for (const specifier of required) runner.assertFile(`app/${specifier}.js`)
      })
    }

    it('should be found by the frontend of a single page app', async function () {
      const config = readRooseveltConfig(await generateApp({ customAppVariant: spa, modelsPath: 'app/data', controllersPath: 'app/routes' }))
      const params = { js: { sourcePath: '/app/statics/js' }, buildFolder: '/app/.build', appDir: '/app', controllersPath: '/app/app/routes' }

      assert.strictEqual(config.clientModels.output, 'js/data')
      assert.deepStrictEqual(config.js.bundles[0].config.nodePaths.map(folder => ref.resolve(folder, params)), ['/app/statics/js', '/app/.build/js', '/app', '/app/app/routes'])
    })
  })

  describe('An app name with punctuation in it', function () {
    const appName = 'Teddy\'s "C:\\users" & <friends>'

    for (const [kind, { customAppVariant, model }] of Object.entries({
      'a multi page app': { customAppVariant: mpa, model: 'mvc/models/global.js' },
      'a static site': { customAppVariant: staticSite, model: 'statics/pages/models/global.js' }
    })) {
      it(`should come out the way it was typed in ${kind}`, async function () {
        const runner = await generateApp({ customAppVariant, appName })
        assert.strictEqual(runAppFile(runner, model)().content.appTitle, appName)
        assert.strictEqual(readAppFile(runner, 'README.md').split(/\r?\n/)[0], `# ${appName}`)
        assert.strictEqual(JSON.parse(readAppFile(runner, 'package.json')).name, 'teddys-cusers--friends')
      })
    }
  })

  it('should not let the fields of a form replace what is in the page\'s model', async function () {
    const runner = await generateApp({ customAppVariant: spa })
    const routes = {}
    const router = { route: () => ({ get: () => {}, post: handler => { routes.post = handler } }) }
    runAppFile(runner, 'mvc/controllers/pageWithForm.js', { 'models/global': () => ({ content: { appTitle: 'App' } }) })(router)

    let rendered
    await routes.post({ body: { content: 'typed', some_textbox: 'typed' } }, { render: (view, model) => { rendered = model } })
    assert.deepStrictEqual(rendered, { content: { appTitle: 'App', pageTitle: 'Page with form' }, some_textbox: 'typed' })
  })

  it('should leave files that were already there alone when told not to overwrite them', async function () {
    const existing = { 'package.json': '{ "name": "existing-app" }', '.stylelintrc.json': '{ "rules": {} }' }
    const runner = await helpers
      .create(generatorPath, {}, { force: false }) // asks before it overwrites a file
      .inTmpDir(dir => {
        for (const [file, contents] of Object.entries(existing)) fs.writeFileSync(path.join(dir, file), contents)
      })
      .withAnswers({ createDir: false, configMode: mpa, action: 'skip' })
      .run()

    runner.assertFile('app.js')
    for (const [file, contents] of Object.entries(existing)) assert.strictEqual(readAppFile(runner, file), contents)
  })

  describe('Scripts', function () {
    for (const [kind, customAppVariant] of Object.entries({ 'a multi page app': mpa, 'a static site': staticSite, 'a single page app': spa })) {
      it(`should all be there when the readme of ${kind} mentions them`, async function () {
        const runner = await generateApp({ customAppVariant })
        const { scripts } = JSON.parse(readAppFile(runner, 'package.json'))
        const mentioned = [...readAppFile(runner, 'README.md').matchAll(/`npm run ([\w-]+)`/g)].map(match => match[1])
        assert.deepStrictEqual(mentioned.filter(script => !scripts[script]), [])
        assert.deepStrictEqual(Object.keys(scripts).filter(script => !mentioned.includes(script)).sort(), ['lint', 'standard', 'start', 'stylelint', 'test']) // npm start needs no run, and the rest are for linting
      })
    }

    it('should run in a windows command prompt, which takes the dot in ./node_modules for a command', async function () {
      const { scripts } = JSON.parse(readAppFile(await generateApp(), 'package.json'))
      for (const [name, script] of Object.entries(scripts)) assert.ok(!script.startsWith('.'), `${name} runs ${script}`)
    })
  })

  // nothing chosen in one run may carry over into the next
  describe('Repeated runs in one process', function () {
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

  // the field order that roosevelt's other projects use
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
