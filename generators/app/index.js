const fs = require('fs')
const path = require('path')
const GeneratorModule = require('yeoman-generator')
const Generator = GeneratorModule.default
const helper = require('./promptingHelpers')
const defaults = require('./templates/defaults.json')

// options that skip the prompts. each one can take a name for the app, e.g. `yo roosevelt --standard-install my-app`
const standardInstalls = ['standard-install', 'standard-mpa-install', 'standard-static-install', 'standard-spa-install']

module.exports = class extends Generator {
  constructor (args, opts) {
    super(args, opts)

    this.option('standard-install', {
      alias: 's',
      type: String,
      required: false,
      description: 'Skips all prompts and creates a Roosevelt app with all defaults.'
    })

    this.option('standard-mpa-install', {
      type: String,
      required: false,
      description: 'Skips all prompts and creates a Roosevelt multi-page app with all defaults.'
    })

    this.option('standard-static-install', {
      type: String,
      required: false,
      description: 'Skips all prompts and creates a Roosevelt static site generator with all defaults.'
    })

    this.option('standard-spa-install', {
      type: String,
      required: false,
      description: 'Skips all prompts and creates a Roosevelt single page app with all defaults.'
    })

    this.option('skip-closing-message', {
      type: Boolean,
      required: false,
      default: false,
      description: 'Skips the closing message when app generation is complete.'
    })
  }

  start () {
    this.standardInstall = standardInstalls.find(option => this.options[option] !== undefined)
    if (this.standardInstall) {
      // an option with no name is 'true' or an empty string, depending on how the generator is run
      const givenName = this.options[this.standardInstall]
      const isNamed = givenName !== '' && givenName !== 'true'
      this.appName = isNamed ? givenName : defaults.appName
      this.packageName = helper.sanitizePackageName(this.appName)
      this.dirname = isNamed ? givenName : this.packageName
      return true
    }

    if (!process.env.SILENT_MODE) console.log(`  🧸 Roosevelt app generator (version ${require('../../package').version}${fs.existsSync(path.resolve(__dirname, '../../.gitignore')) ? ' [development mode]' : ''})\n`)

    return this.prompt(
      [
        {
          type: 'input',
          name: 'appName',
          message: 'What would you like to name your Roosevelt app?',
          default: defaults.appName
        },
        {
          type: 'confirm',
          name: 'createDir',
          message: 'Would you like to create a new directory for your app?',
          default: defaults.createDir
        }
      ]
    )
      .then((response) => {
        this.appName = response.appName
        this.packageName = helper.sanitizePackageName(this.appName)
        this.createDir = response.createDir
      })
  }

  chooseDirName () {
    if (!this.createDir) return true

    return this.prompt(
      [
        {
          type: 'input',
          name: 'dirname',
          message: 'Enter directory name',
          default: this.packageName
        }
      ]
    )
      .then((response) => {
        this.dirname = response.dirname
      })
  }

  chooseAppVariant () {
    if (this.standardInstall) return true

    return this.prompt(
      [
        {
          type: 'select',
          name: 'configMode',
          choices: [
            'MPA — multi-page app (recommended for most apps)',
            'Static site generator (easiest to use, but fewer features available)',
            'SPA — single page app (advanced users only)',
            'Custom app'
          ],
          message: 'Which type of app do you want?'
        }
      ]
    )
      .then((response) => {
        this.configMode = response.configMode
      })
  }

  setStaticSiteModeIfSelected () {
    if (this.standardInstall === 'standard-static-install') {
      this.staticSiteMode = true
      return true
    }
    if (this.configMode !== 'Static site generator (easiest to use, but fewer features available)') return true
    this.staticSiteMode = true
  }

  setSpaModeIfSelected () {
    if (this.standardInstall === 'standard-spa-install') {
      this.spaMode = true
      return true
    }
    if (this.configMode !== 'SPA — single page app (advanced users only)') return true
    this.spaMode = true
  }

  chooseAppVariantToCustomize () {
    if (this.configMode !== 'Custom app') return true

    return this.prompt(
      [
        {
          type: 'select',
          name: 'customAppVariant',
          choices: [
            'MPA — multi-page app (recommended for most apps)',
            'Static site generator (easiest to use, but fewer features available)',
            'SPA — single page app (advanced users only)'
          ],
          message: 'Customize which type of app?'
        }
      ]
    )
      .then((response) => {
        if (response.customAppVariant === 'SPA — single page app (advanced users only)') this.spaMode = true
        if (response.customAppVariant === 'Static site generator (easiest to use, but fewer features available)') this.staticSiteMode = true
      })
  }

  customizeAppStart () {
    if (this.configMode !== 'Custom app') return true
    if (this.staticSiteMode) return true

    return this.prompt(
      [
        {
          type: 'select',
          name: 'httpsPortNumber',
          choices: [
            'Random',
            'Custom'
          ],
          message: 'Which HTTPS port would you like to use?',
          default: 'Random'
        },
        {
          when: (answers) => answers.httpsPortNumber === 'Custom',
          type: 'input',
          name: 'customHttpsPort',
          message: 'Custom HTTPS port your app will run on:',
          default: () => String(helper.randomPort()),
          validate: helper.validatePortNumber
        },
        {
          type: 'input',
          name: 'secretsPath',
          message: 'Name of the directory secrets will be stored in:',
          default: defaults.secretsPath
        }
      ]
    )
      .then((response) => {
        // a typed port is a string
        if (response.httpsPortNumber === 'Custom') this.httpsPort = Number(response.customHttpsPort)
        else this.httpsPort = helper.randomPort()
        this.secretsPath = response.secretsPath
      })
  }

  customizeAppChooseStaticsPreprocessors () {
    if (this.configMode !== 'Custom app') return true

    return this.prompt(
      [
        {
          type: 'select',
          name: 'cssCompiler',
          choices: [
            'Sass',
            'Less',
            'Stylus',
            'none'
          ],
          message: 'Which CSS preprocessor would you like to use?',
          default: 'Sass'
        },
        {
          type: 'select',
          name: 'jsBundler',
          // single page apps need a bundler
          choices: () => this.spaMode ? Object.keys(defaults.jsBundlers) : [...Object.keys(defaults.jsBundlers), 'none'],
          message: 'Which JS bundler would you like to use?',
          default: defaults.defaultJSBundler
        }
      ]
    )
      .then((response) => {
        this.cssCompiler = response.cssCompiler
        this.jsBundler = response.jsBundler
      })
  }

  customizeAppChooseMVC () {
    if (this.configMode !== 'Custom app') return true
    if (this.staticSiteMode) return true

    // these 3 questions will always be asked
    const questions = [
      {
        type: 'input',
        name: 'modelsPath',
        message: 'Where should data model files be located in the app\'s directory structure?',
        default: defaults.modelsPath
      },
      {
        type: 'input',
        name: 'viewsPath',
        message: 'Where should view (HTML template) files be located in the app\'s directory structure?',
        default: defaults.viewsPath
      },
      {
        type: 'input',
        name: 'controllersPath',
        message: 'Where should controller (Express route) files be located in the app\'s directory structure?',
        default: defaults.controllersPath
      }
    ]

    questions.push(
      {
        when: () => !this.spaMode,
        type: 'confirm',
        name: 'templatingEngine',
        message: 'Do you want to use a HTML templating engine?',
        default: defaults.templatingEngine
      }
    )

    return this.prompt(questions)
      .then((response) => {
        this.modelsPath = response.modelsPath
        this.viewsPath = response.viewsPath
        this.controllersPath = response.controllersPath
        this.templatingEngine = response.templatingEngine
      })
  }

  customizeAppChooseViewEngine (num) {
    if (!this.templatingEngine) return true

    if (!num) num = 1
    this.viewEngineList = this.viewEngineList || []
    this.viewEngineDependencies = this.viewEngineDependencies || {}

    return this.prompt(
      [
        {
          type: 'input',
          name: `templatingEngineName${num}`,
          message: 'What templating engine do you want to use? (Supply npm module name.)',
          default: defaults.templatingEngineName,
          filter: (name) => name.trim()
        },
        {
          when: (answers) => answers['templatingEngineName' + num] !== 'teddy', // teddy only loads .html files
          type: 'input',
          name: `templatingExtension${num}`,
          message: (answers) => `What file extension do you want ${answers['templatingEngineName' + num]} to use?`,
          default: (answers) => answers['templatingEngineName' + num]
        },
        {
          type: 'confirm',
          name: `additionalTemplatingEngines${num}`,
          message: 'Do you want to support an additional templating engine?',
          default: defaults.additionalTemplatingEngines
        }
      ]
    )
      .then((answers) => {
        const engine = answers['templatingEngineName' + num]
        if (engine === 'teddy') {
          // teddy goes first, because roosevelt renders the generated pages with the first engine on the list
          this.viewEngineList.unshift(...defaults.viewEngine)
        } else {
          this.viewEngineList.push(`${answers['templatingExtension' + num]}: ${engine}`)
          this.viewEngineDependencies[engine] = 'latest' // this can be any npm module, so its version is not known
        }
        if (answers['additionalTemplatingEngines' + num]) {
          num++
          return this.customizeAppChooseViewEngine(num)
        }
      })
  }

  async makeApp () {
    this.destinationRoot(this.dirname) // with no dirname, the app goes in the current folder

    // copied, because every run in the process shares defaults
    this.dependencies = { ...defaults.dependencies }

    this.httpsPort = this.httpsPort || defaults.httpsPort
    if (this.httpsPort === 'Random') this.httpsPort = helper.randomPort()
    this.httpParams = {
      enable: false
    }
    this.httpsParams = {
      enable: true,
      port: this.httpsPort,
      options: {
        cert: 'cert.pem',
        key: 'key.pem'
      }
    }

    this.secretsPath = this.secretsPath || defaults.secretsPath

    this.modelsPath = this.modelsPath || defaults.modelsPath
    this.viewsPath = this.viewsPath || defaults.viewsPath
    this.controllersPath = this.controllersPath || defaults.controllersPath

    // the app's code requires its models by their folder's name, e.g. `models/homepage`
    const modelsFolder = path.basename(this.modelsPath)

    // values for the app's code, escaped to go between single quotes
    const codeData = {
      appName: escapeQuotes(this.appName),
      modelsFolder: escapeQuotes(modelsFolder)
    }

    this.symlinks = [
      {
        source: '${staticsRoot}/images', // eslint-disable-line
        dest: '${publicFolder}/images' // eslint-disable-line
      }
    ]

    if (this.staticSiteMode) {
      this.symlinks.push(
        {
          source: '${staticsRoot}/images/favicon.ico', // eslint-disable-line
          dest: '${publicFolder}/favicon.ico' // eslint-disable-line
        }
      )
    }

    // defaults.json has an entry for each css preprocessor, and one for none
    this.cssCompiler = this.cssCompiler || defaults.defaultCSSCompiler
    const css = defaults[this.cssCompiler]
    this.dependencies = Object.assign(this.dependencies, css.dependencies)
    this.cssCompilerOptions = css.config
    this.cssExt = css.scripts.cssExt
    if (this.cssCompiler === 'none') {
      this.symlinks.push(
        {
          source: '${staticsRoot}/css', // eslint-disable-line
          dest: '${publicFolder}/css' // eslint-disable-line
        }
      )

      // plain css can only import files that are served
      if (this.spaMode) {
        this.symlinks.push(
          {
            source: 'node_modules/semantic-forms/dist/semantic-forms.css',
            dest: '${publicFolder}/lib/semantic-forms.css' // eslint-disable-line
          }
        )
      }
    }

    this.jsBundler = this.jsBundler || defaults.defaultJSBundler

    // single page apps need a bundler
    if (this.spaMode && this.jsBundler === 'none') this.jsBundler = defaults.defaultJSBundler

    this.bundlerRequires = []
    if (this.jsBundler !== 'none') {
      this.jsBundlerEnabled = true
      this.dependencies = Object.assign(this.dependencies, defaults.jsBundlers[this.jsBundler].dependencies)
      this.jsBundles = [{ config: bundleConfigFor(this.jsBundler, !!this.spaMode, this.bundlerRequires) }]
      if (this.spaMode) {
        this.clientControllers = defaults.clientControllers
        this.clientViews = defaults.clientViews
        this.clientModels = defaults.clientModels
        if (modelsFolder !== 'models') this.clientModels = { ...this.clientModels, output: `js/${modelsFolder}` } // the frontend requires models by the same names as the server
      }
    } else {
      this.jsBundlerEnabled = false
      this.jsBundles = []
      this.symlinks.push(
        {
          source: '${staticsRoot}/js', // eslint-disable-line
          dest: '${publicFolder}/js' // eslint-disable-line
        },
        // without a bundler, main.js cannot require this module, so its standalone build is served as a separate script. it goes in /lib because /js is a symlink to the app's source code
        {
          source: 'node_modules/check-if-css-is-disabled/dist/check-if-css-is-disabled.js',
          dest: '${publicFolder}/lib/check-if-css-is-disabled.js' // eslint-disable-line
        }
      )
    }

    // html-validate is only used in development mode, so it is a dev dependency
    this.spaDevDependencies = ''

    if (this.spaMode) {
      this.dependencies = Object.assign(this.dependencies, defaults['semantic-forms'])
      this.dependencies = Object.assign(this.dependencies, defaults['single-page-express'])
      this.spaDevDependencies = Object.entries(defaults.spaDevDependencies).map(([name, version]) => `"${name}": "${version}",`).join('\n    ')

      // rollup needs plugins to replace process.env.NODE_ENV and to load json files
      if (this.jsBundler === 'rollup') this.dependencies = Object.assign(this.dependencies, defaults.spaRollupPlugins)
    }
    this.viewEngine = this.templatingEngine !== false ? this.viewEngineList || defaults.viewEngine : 'none'
    this.usesTeddy = this.viewEngine.includes(defaults.viewEngine[0])
    this.dependencies = Object.assign(this.dependencies, this.viewEngineDependencies)
    if (this.usesTeddy) this.dependencies = Object.assign(this.dependencies, defaults.teddy)

    const appVariant = this.spaMode ? '.spa' : ''

    this.fs.copyTpl(
      this.templatePath('package.json.ejs'),
      this.destinationPath('package.json'),
      {
        spaMode: !!this.spaMode,
        staticSiteMode: !!this.staticSiteMode,
        appName: this.packageName,
        dependencies: this.dependencies,
        spaDevDependencies: this.spaDevDependencies,
        stylelintVersion: css.scripts.stylelintVersion,
        stylelintConfigModule: css.scripts.stylelintConfigModule,
        cssExt: this.cssExt
      }
    )

    // sort the dependencies and tidy the formatting before the file is written to disk
    const pkg = this.fs.readJSON(this.destinationPath('package.json'))
    pkg.dependencies = sortObjectKeys(pkg.dependencies)
    pkg.devDependencies = sortObjectKeys(pkg.devDependencies)
    this.fs.writeJSON(this.destinationPath('package.json'), pkg)

    const refs = []
    const toPlaceholder = code => {
      refs.push(code)
      return `@@rooseveltConfigRef${refs.length - 1}@@`
    }
    const convertRefs = node => {
      if (typeof node === 'string') return node.includes('${') ? toPlaceholder(refExpression(node)) : node
      if (Array.isArray(node)) return node.map(convertRefs)
      if (node !== null && typeof node === 'object') {
        // bundler plugins and the helmet params are already written as code
        if (typeof node.emitAsCode === 'string') return toPlaceholder(node.emitAsCode)
        const converted = {}
        for (const key of Object.keys(node)) converted[key] = convertRefs(node[key])
        return converted
      }
      return node
    }

    const rooseveltConfig = {
      makeBuildArtifacts: this.staticSiteMode ? 'staticsOnly' : true
    }
    if (!this.staticSiteMode) {
      rooseveltConfig.http = this.httpParams
      rooseveltConfig.https = this.httpsParams
      for (const folder of ['secretsPath', 'modelsPath', 'viewsPath', 'controllersPath']) {
        if (this[folder] !== defaults[folder]) rooseveltConfig[folder] = this[folder] // roosevelt's defaults are left out
      }
      rooseveltConfig.favicon = 'images/favicon.ico'
    }
    rooseveltConfig.viewEngine = this.viewEngine
    if (!this.staticSiteMode) rooseveltConfig.helmet = { emitAsCode: helmetParams } // a static site's headers are set by whatever serves it
    rooseveltConfig.css = {
      compiler: this.cssCompilerOptions
    }
    rooseveltConfig.js = {
      bundler: {
        enable: this.jsBundlerEnabled,
        module: this.jsBundler === 'none' ? defaults.defaultJSBundler : this.jsBundler
      },
      bundles: this.jsBundles
    }
    if (this.spaMode) {
      rooseveltConfig.clientControllers = this.clientControllers
      rooseveltConfig.clientViews = this.clientViews
      rooseveltConfig.clientModels = this.clientModels
    }
    rooseveltConfig.symlinks = this.symlinks

    const serializedConfig = jsLiteral(convertRefs(rooseveltConfig))
      .replace(/'@@rooseveltConfigRef(\d+)@@'/g, (match, index) => refs[index])

    this.fs.copyTpl(
      this.templatePath('roosevelt.config.js.ejs'),
      this.destinationPath('roosevelt.config.js'),
      {
        usesRefs: serializedConfig.includes('ref(params =>'),
        bundlerRequires: this.bundlerRequires,
        rooseveltConfig: serializedConfig
      }
    )

    this.fs.copyTpl(
      this.templatePath('.stylelintrc.json.ejs'),
      this.destinationPath('.stylelintrc.json'),
      {
        cssExt: this.cssExt,
        stylelintConfigName: css.scripts.stylelintConfigName
      }
    )
    this.fs.writeJSON(this.destinationPath('.stylelintrc.json'), this.fs.readJSON(this.destinationPath('.stylelintrc.json')))

    // the file that starts the app. a static site's also builds the site
    this.fs.copyTpl(
      this.templatePath(this.staticSiteMode ? 'test-server.js' : 'app.js'),
      this.destinationPath(this.staticSiteMode ? 'test-server.js' : 'app.js')
    )

    this.fs.copyTpl(
      this.templatePath('_.gitignore.ejs'),
      this.destinationPath('.gitignore'),
      {
        secretsPath: this.secretsPath
      }
    )

    this.fs.copyTpl(
      this.templatePath('README.md.ejs'),
      this.destinationPath('README.md'),
      {
        appName: this.appName,
        staticSiteMode: !!this.staticSiteMode,
        usesTeddy: this.usesTeddy
      }
    )

    // recommend the teddy extension to vs code users
    if (this.usesTeddy) {
      this.fs.writeJSON(this.destinationPath('.vscode/extensions.json'), {
        recommendations: ['RooseveltFrameworkTeam.vscode-teddy']
      })
    }

    if (!this.staticSiteMode) {
      // models
      if (this.usesTeddy) {
        this.fs.copyTpl(
          this.templatePath('mvc/models/teddy/global.js'),
          this.destinationPath(this.modelsPath + '/global.js'),
          codeData
        )
        this.fs.copyTpl(
          this.templatePath('mvc/models/teddy/server.js.ejs'),
          this.destinationPath(this.modelsPath + '/server.js'),
          {
            ...codeData,
            spaMode: !!this.spaMode // single page apps get a comment that keeps this model out of the frontend
          }
        )
        this.fs.copyTpl(
          this.templatePath('mvc/models/teddy/homepage.js'),
          this.destinationPath(this.modelsPath + '/homepage.js'),
          codeData
        )
        if (this.spaMode) {
          this.fs.copyTpl(
            this.templatePath('mvc/models/teddy/getRandomNumber.js'),
            this.destinationPath(this.modelsPath + '/getRandomNumber.js'),
            codeData
          )
        }
      }

      // views
      this.fs.copy(
        this.templatePath('mvc/views/robots.txt'),
        this.destinationPath(this.viewsPath + '/robots.txt')
      )
      if (this.usesTeddy) {
        this.fs.copyTpl(
          this.templatePath(`mvc/views/teddy/layouts/main${appVariant}.html`),
          this.destinationPath(this.viewsPath + '/layouts/main.html'),
          {
            jsBundlerEnabled: this.jsBundlerEnabled
          }
        )
        this.fs.copy(
          this.templatePath(`mvc/views/teddy/404${appVariant}.html`),
          this.destinationPath(this.viewsPath + '/404.html')
        )
        this.fs.copy(
          this.templatePath('mvc/views/teddy/homepage.html'),
          this.destinationPath(this.viewsPath + '/homepage.html')
        )
        if (this.spaMode) {
          this.fs.copy(
            this.templatePath('mvc/views/teddy/pageWithDataRetrieval.html'),
            this.destinationPath(this.viewsPath + '/pageWithDataRetrieval.html')
          )
          this.fs.copy(
            this.templatePath('mvc/views/teddy/pageWithForm.html'),
            this.destinationPath(this.viewsPath + '/pageWithForm.html')
          )
          this.fs.copy(
            this.templatePath('mvc/views/teddy/secondPage.html'),
            this.destinationPath(this.viewsPath + '/secondPage.html')
          )
        }
      } else {
        // no view engine
        this.fs.copyTpl(
          this.templatePath('mvc/views/vanilla/homepage.html'),
          this.destinationPath(this.viewsPath + '/homepage.html'),
          {
            appName: this.appName,
            jsBundlerEnabled: this.jsBundlerEnabled
          }
        )
      }

      // controllers
      const serverFolder = this.spaMode ? '/server' : ''
      this.fs.copy(
        this.templatePath('mvc/controllers/robots.txt.js'),
        this.destinationPath(`${this.controllersPath}${serverFolder}/robots.txt.js`)
      )
      if (this.usesTeddy) {
        this.fs.copyTpl(
          this.templatePath('mvc/controllers/teddy/404.js'),
          this.destinationPath(`${this.controllersPath}${serverFolder}/404.js`),
          codeData
        )
        this.fs.copyTpl(
          this.templatePath('mvc/controllers/teddy/homepage.js'),
          this.destinationPath(this.controllersPath + '/homepage.js'),
          codeData
        )
        if (this.spaMode) {
          this.fs.copyTpl(
            this.templatePath('mvc/controllers/teddy/api.js'),
            this.destinationPath(this.controllersPath + '/server/api.js'),
            codeData
          )
          this.fs.copyTpl(
            this.templatePath('mvc/controllers/teddy/pageWithDataRetrieval.js'),
            this.destinationPath(this.controllersPath + '/pageWithDataRetrieval.js'),
            codeData
          )
          this.fs.copyTpl(
            this.templatePath('mvc/controllers/teddy/pageWithForm.js'),
            this.destinationPath(this.controllersPath + '/pageWithForm.js'),
            codeData
          )
          this.fs.copyTpl(
            this.templatePath('mvc/controllers/teddy/secondPage.js'),
            this.destinationPath(this.controllersPath + '/secondPage.js'),
            codeData
          )
        }
      } else {
        // no view engine
        this.fs.copy(
          this.templatePath('mvc/controllers/vanilla/homepage.js'),
          this.destinationPath(this.controllersPath + '/homepage.js')
        )
      }
    }

    if (this.cssExt === 'scss') {
      this.fs.copy(
        this.templatePath(`statics/css/sass/styles${appVariant}.scss`),
        this.destinationPath('statics/css/styles.scss')
      )
      this.fs.copy(
        this.templatePath('statics/css/sass/helpers.scss'),
        this.destinationPath('statics/css/helpers.scss')
      )
    } else if (this.cssExt === 'less') {
      this.fs.copy(
        this.templatePath(`statics/css/less/styles${appVariant}.less`),
        this.destinationPath('statics/css/styles.less')
      )
      this.fs.copy(
        this.templatePath('statics/css/less/helpers.less'),
        this.destinationPath('statics/css/helpers.less')
      )
    } else if (this.cssExt === 'styl') {
      this.fs.copy(
        this.templatePath(`statics/css/stylus/styles${appVariant}.styl`),
        this.destinationPath('statics/css/styles.styl')
      )
      this.fs.copy(
        this.templatePath('statics/css/stylus/helpers.styl'),
        this.destinationPath('statics/css/helpers.styl')
      )
    } else if (this.cssExt === 'css') {
      this.fs.copy(
        this.templatePath(`statics/css/vanilla/styles${appVariant}.css`),
        this.destinationPath('statics/css/styles.css')
      )
      this.fs.copy(
        this.templatePath('statics/css/vanilla/helpers.css'),
        this.destinationPath('statics/css/helpers.css')
      )
    }

    this.fs.copy(
      this.templatePath('statics/images/teddy.jpg'),
      this.destinationPath('statics/images/teddy.jpg')
    )

    this.fs.copy(
      this.templatePath('statics/images/favicon.ico'),
      this.destinationPath('statics/images/favicon.ico')
    )
    this.fs.copy(
      this.templatePath('statics/images/favicon-16x16.png'),
      this.destinationPath('statics/images/favicon-16x16.png')
    )
    this.fs.copy(
      this.templatePath('statics/images/favicon-32x32.png'),
      this.destinationPath('statics/images/favicon-32x32.png')
    )
    this.fs.copy(
      this.templatePath('statics/images/favicon-48x48.png'),
      this.destinationPath('statics/images/favicon-48x48.png')
    )
    this.fs.copy(
      this.templatePath('statics/images/favicon-64x64.png'),
      this.destinationPath('statics/images/favicon-64x64.png')
    )
    this.fs.copy(
      this.templatePath('statics/images/favicon-128x128.png'),
      this.destinationPath('statics/images/favicon-128x128.png')
    )

    this.fs.copy(
      this.templatePath(`statics/js/main${this.jsBundlerEnabled ? appVariant : '.nobundler'}.js`),
      this.destinationPath('statics/js/main.js')
    )
    if (this.spaMode) {
      // every frontend model that roosevelt generates calls this file
      this.fs.copy(
        this.templatePath('statics/js/models/_defaultModel.js'),
        this.destinationPath('statics/js/models/_defaultModel.js')
      )
    }
    if (this.staticSiteMode) {
      this.fs.copyTpl(
        this.templatePath('statics/pages/models/global.js'),
        this.destinationPath('statics/pages/models/global.js'),
        codeData
      )
      this.fs.copyTpl(
        this.templatePath('statics/pages/layouts/main.html'),
        this.destinationPath('statics/pages/layouts/main.html'),
        {
          jsBundlerEnabled: this.jsBundlerEnabled
        }
      )
      this.fs.copyTpl(
        this.templatePath('statics/pages/index.html'),
        this.destinationPath('statics/pages/index.html')
      )
      this.fs.copyTpl(
        this.templatePath('statics/pages/index.js'),
        this.destinationPath('statics/pages/index.js')
      )
    }
  }

  end () {
    if (this.options['skip-closing-message']) return

    const folder = path.relative(this.contextRoot, this.destinationRoot()) // empty if the app went in the current folder
    this.log(`\nYour app ${this.appName} has been generated.\n`)
    this.log('To run the app:')
    if (folder) this.log('- Change to your app directory:  `cd ' + (/^[\w./\\:-]+$/.test(folder) ? folder : `"${folder}"`) + '`')
    this.log('- Install dependencies:          `npm i`')
    this.log('- To run in development mode:    `npm run d`')
    this.log('- To run in production mode:     `npm run p` or `npm start`')
    if (this.staticSiteMode) {
      this.log('- To do a development build:     `npm run build-dev`')
      this.log('- To do a production build:      `npm run build`')
    }
  }
}

function sortObjectKeys (obj) {
  return Object.fromEntries(Object.keys(obj).sort().map(key => [key, obj[key]]))
}

// writes a value as javascript that passes standard
function jsLiteral (node, indent = '') {
  if (node === null) return 'null'
  if (Array.isArray(node)) {
    if (!node.length) return '[]'
    const inner = indent + '  '
    return '[\n' + node.map(item => inner + jsLiteral(item, inner)).join(',\n') + '\n' + indent + ']'
  }
  if (typeof node === 'object') {
    const keys = Object.keys(node)
    if (!keys.length) return '{}'
    const inner = indent + '  '
    return '{\n' + keys.map(key => inner + objectKey(key) + ': ' + jsLiteral(node[key], inner)).join(',\n') + '\n' + indent + '}'
  }
  if (typeof node === 'string') return quote(node)
  return String(node)
}

// standard only allows quotes around keys that need them
function objectKey (key) {
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key) ? key : quote(key)
}

// standard wants single quotes, but allows double quotes around a string that has an apostrophe in it
function quote (value) {
  if (value.includes("'") && !value.includes('"')) return '"' + JSON.stringify(value).slice(1, -1) + '"'
  return "'" + escapeQuotes(value) + "'"
}

// escapes text to go between single quotes
function escapeQuotes (value) {
  return JSON.stringify(value).slice(1, -1).replace(/\\"/g, '"').replace(/'/g, "\\'") // json escaping covers backslashes, newlines, and control characters
}

function refExpression (value) {
  return `ref(params => ${paramExpression(value)})`
}

// writes a value that has placeholders in it as an expression for a ref
function paramExpression (value) {
  if (!value.includes('${')) return quote(value)
  const withParams = value.replace(/\$\{/g, '${params.')
  const whole = withParams.match(/^\$\{([^}]+)\}$/)
  return whole ? whole[1] : '`' + withParams + '`' // a placeholder on its own does not need a template string
}

// the changes roosevelt makes to helmet's default policy
const helmetParams = `{
    contentSecurityPolicy: {
      directives: {
        'script-src': ["'self'", "'unsafe-inline'"], // which scripts can run: the app's own files and inline ones
        'form-action': null // where forms can lead: any site
      }
    }
  }`

// the folders that the app's frontend code can require modules from
function moduleSearchPaths (spaMode) {
  const paths = [
    '${js.sourcePath}', // eslint-disable-line
    '${buildFolder}/js', // eslint-disable-line
    '${appDir}' // eslint-disable-line
  ]
  if (spaMode) paths.push('${controllersPath}') // eslint-disable-line
  return paths
}

// returns the default bundle config for a bundler, and adds the lines it needs at the top of the config file to `requires`
function bundleConfigFor (bundler, spaMode, requires) {
  const searchPaths = moduleSearchPaths(spaMode)

  // webpack and rspack take the same config
  if (bundler === 'webpack' || bundler === 'rspack') {
    return {
      entry: '${js.sourcePath}/main.js', // eslint-disable-line
      output: {
        path: '${publicFolder}/js', // eslint-disable-line
        filename: 'main.js'
      },
      resolve: {
        alias: {
          fs: false,
          path: false
        },
        // node_modules has to be listed, because this replaces the default
        modules: [...searchPaths.slice(0, 3), 'node_modules', ...searchPaths.slice(3)]
      }
    }
  }

  if (bundler === 'esbuild') {
    const config = {
      entryPoints: ['${js.sourcePath}/main.js'], // eslint-disable-line
      bundle: true,
      outfile: '${publicFolder}/js/main.js', // eslint-disable-line
      nodePaths: searchPaths // esbuild's equivalent of NODE_PATH
    }

    // keeps the html validator out of production builds
    if (spaMode) config.define = { emitAsCode: "ref(params => ({ 'process.env.NODE_ENV': JSON.stringify(params.mode === 'development' ? 'development' : 'production') }))" }

    return config
  }

  if (bundler === 'rollup') {
    // rollup needs plugins to load commonjs modules and to find modules in node_modules
    requires.push("const commonjs = require('@rollup/plugin-commonjs')")
    requires.push("const { nodeResolve } = require('@rollup/plugin-node-resolve')")

    // plugins read their options as soon as they are called, so these paths cannot be refs of their own
    const modulePaths = searchPaths.map(paramExpression).join(', ')

    // replace keeps the html validator out of production builds, and json loads the json files that the validator imports
    let spaPlugins = ''
    if (spaMode) {
      requires.push("const replace = require('@rollup/plugin-replace')")
      requires.push("const json = require('@rollup/plugin-json')")
      spaPlugins = "replace({ preventAssignment: true, values: { 'process.env.NODE_ENV': JSON.stringify(params.mode === 'development' ? 'development' : 'production') } }), "
    }

    return {
      input: '${js.sourcePath}/main.js', // eslint-disable-line
      plugins: { emitAsCode: `ref(params => [${spaPlugins}nodeResolve({ browser: true, modulePaths: [${modulePaths}] }), commonjs()${spaMode ? ', json()' : ''}])` },
      output: {
        file: '${publicFolder}/js/main.js', // eslint-disable-line
        format: 'iife',
        name: 'app' // rollup warns about iife bundles with no name
      }
    }
  }
}
