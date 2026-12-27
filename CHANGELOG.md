This project's versioning tracks Roosevelt's major and minor versioning only. Patch versions of this generator do not match Roosevelt's versioning. Also some version numbers are skipped, which happens when the generator did not need to be updated for that version of Roosevelt.

## 0.34.5

- Added Roosevelt's default `helmet` settings to the generated `roosevelt.config.js`, with a comment on each `Content-Security-Policy` directive.
- Changed refs in the generated `roosevelt.config.js` to `ref(params => ...)` instead of `rooseveltConfig.ref(params => ...)`.
- Removed settings that only repeat Roosevelt's defaults from the generated `roosevelt.config.js`.
- Removed the file extension prompt for Teddy, which only supports `.html`.
- Fixed generated apps removing all CSS from the page when a `<link>` tag that is not a stylesheet fails to load.
- Fixed apps that use Stylus failing to install.
- Fixed new apps that use Less, Stylus, or plain CSS failing to lint.
- Fixed single page apps failing to generate with no CSS preprocessor.
- Fixed single page apps that use Less or Stylus not loading the CSS of `semantic-forms`.
- Fixed apps with no JS bundler breaking when cloned to another machine, because of a symlink in `statics/js/lib`.
- Fixed custom apps breaking when the models folder is not named `models`, and single page apps breaking when the controllers are not in `mvc/controllers`.
- Fixed custom apps not installing the templating engines you choose, and failing to render pages when another engine is listed before Teddy.
- Fixed the app name given with `-s` being ignored.
- Fixed the closing message showing the wrong `cd` command for apps with no name, no new folder, or a space in their name.
- Fixed app names with quotes, ampersands, or backslashes in them being shown wrong or breaking the app.
- Fixed `package.json` and `.stylelintrc.json` being changed when you choose not to overwrite them.
- Fixed the `standard` and `stylelint` scripts of generated apps not running in the Windows command prompt.
- Fixed ports that web browsers refuse to open, such as 6000, being accepted and picked at random.
- Fixed the form page of single page apps letting form fields replace the page's data, and logging submitted forms.
- Fixed package names losing accented letters, and keeping `~` and leading dashes.
- Fixed `yo roosevelt --help` not describing the options.
- Updated dependencies.

## 0.34.1

- Fixed the generated `robots.txt` having no `User-agent` line, without which crawlers ignore the `Disallow` rules under it.
- Updated dependencies.

## 0.34.0

- Removed the hand written frontend models from generated single page apps. Roosevelt writes one per model as of 0.34.0, so a generated app now ships a single `statics/js/models/_defaultModel.js` saying what reaching its API means, rather than one near-identical fetch per model.
- Altered the default SPA app to use `single-page-express` HTML validation by default.
- Fixed the random port offered for HTTPS being drawn from a range operating systems hand out for outbound connections, so a generated app could be given a port that something else on the machine borrows first. Ports are now drawn from 2000-32767, which is below every such range.
- Fixed default Roosevelt config having formatting that would not pass the default linter.
- Fixed issues with creating a Roosevelt app without a JS bundler.
- Updated dependencies.

## 0.33.2

- Made esbuild the default JS bundler and added a prompt for which JS bundler to use, the way there has long been one for which CSS preprocessor to use. The choices are the four Roosevelt drives: esbuild, webpack, rspack, and rollup. A single page app is not offered `none`, since its templates and controllers are only reachable through the bundle.
- Removed nodemon from generated apps in favor of Node.js's own `--watch` flag. Nodemon watched whole directories by extension, which meant every static file edit restarted the whole app; `--watch` only watches the files the app actually loads, so editing a template or a stylesheet now leaves the process alone and lets Roosevelt's `watchStatics` rebuild just what changed.
- Removed http-server from generated static sites. Roosevelt serves the site it builds as of 0.33.0, so a static site is now started the same way as any other app.
- Altered generated static sites to be started from `test-server.js`, which builds the site, serves it, and rebuilds the pages you edit as you edit them, rather than from a `build.js` paired with nodemon and http-server. Pass Roosevelt's `--build` flag to write the site out without serving it, which is what `npm run build` and `npm run build-dev` do.
- Altered the generated config file's name to `roosevelt.config.js`, which is the name Roosevelt now prefers.
- Altered the production scripts in generated apps to stop running under a file watcher, which is what nodemon was doing.
- Improved generator's automated test suite.
- Updated dependencies.

## 0.31.3

- Added better docs link in default README.
- Updated dependencies.

## 0.31.2

- Improved default nodemon config.
- Updated dependencies.

## 0.31.1

- Improved default static site generator boilerplate.
- Added CSRF token example to SPA version of the sample app.
- Updated dependencies.

## 0.30.3

- Improved default webpack bundle boilerplate.
- Updated dependencies.

## 0.30.2

- Added the public folder to `standard`'s ignore list.
- Updated dependencies.

## 0.30.1

- Fixed a bug when generating static sites.
- Updated dependencies.

## 0.30.0

- Added `standard-mpa-install`, `standard-static-install`, and `standard-spa-install` CLI flags.
- Added a demonstration of a global model for static sites.
- Added more favicon PNG files.
- Fixed a bug that caused favicon.ico to be placed in the wrong folder in static site generator mode.
- Updated dependencies.

## 0.29.4

- Fixed a bug with the default helpers CSS file.
- Updated dependencies.

## 0.29.3

- Fixed a bug that could cause customizing an app to skip some user selections.
- Added tilda `~` to http-server dependency.

## 0.29.2

- Fixed a bug that caused the "development mode" label to show up inappropriately when the generator is not in development mode.

## 0.29.1

- Added new static site generator app option.
- Added new single page app option.
- Added some sugar for developers hacking on this module:
  - Added a script that lets developers run the generator from within the clone: `node run-generator.js`
  - Added an end-to-end test suite.
- Altered default output to `await` the startServer call.
- Fixed a bug causing chaotic formatting of JSON files.
- Fixed a bug if you generate a sample app with no templating system. Also made the sample plain HTML template consistent with the Teddy variant as well.
- Refactored lots of stuff to improve maintainability.
- Updated dependencies.

## 0.29.0

- Refactored sample app to account for breaking changes in Roosevelt.
- Enabled MPA view transitions in default CSS.
- Added debug markup to the default 404 not found page in development mode.
- Added `.visuallyHidden` CSS helper class to default CSS.
- Fixed broken Stylus CSS option.
- Added `check-if-CSS-is-disabled` module to the default JS.
- Removed broken SPA option. Will return soon...
- Refactored sample app controller code to better prepare it for the return of the SPA option.
- Updated dependencies.

## 0.23.0

- Added preload markup and meta description to sample app.
- Changed default CSS compiler to SASS.
- Updated various dependencies.

## 0.22.3

- Updated `rooseveltConfig.json` to account for the latest changes in Roosevelt.
- Updated various dependencies.

## 0.22.2

- Updated `.gitignore` to account for the latest changes in Roosevelt.
- Updated various dependencies.

## 0.22.1

- Updated `.gitignore` to account for the latest changes in Roosevelt.
- Updated various dependencies.

## 0.22.0

- Updated generator to account for breaking changes in Roosevelt.
- Fixed a bug that displayed `undefined` as the directory name on the app start instructions.
- Updated various dependencies.

## 0.21.11

- Added generator version to console output.
- Various dependencies updated.

## 0.21.10

- Altered default global model to prevent a common race condition.
- Various dependencies updated.

## 0.21.9

- Added `eslint-plugin-html` to the default devDependency list.
- Fixed typo in CLI output when app is generated.
- Various dependencies updated.

## 0.21.8

- Various dependencies updated.

## 0.21.7

- Fixed issue that would cause `npx mkroosevelt` to return an undefined variable in its output.
- Refactored deprecated APIs.
- Various dependencies updated.

## 0.21.6

- Fixed bug with template rendering in generated apps.
- Various dependencies updated.

## 0.21.5

- Various refactoring.
- Various dependencies updated.

## 0.21.4

- Fixed bug resulting in a non-fatal error when generating apps.

## 0.21.3

- Enabled source-maps on webpack by default.
- Pinned deps.
- Various dependencies bumped.

## 0.21.2

- Improvements to the SPA variant of the generator.
- Various dependencies bumped.

## 0.21.1

- Added a README.md to the list of files generated for sample apps.
- Improved clarity of command line output.
- Improved docs.
- Various dependencies bumped.

## 0.21.0

- Fixed certs generator npm script.
- Various dependencies bumped.

## 0.20.0

- Various dependencies bumped.

## 0.19.10

- Various fixes related to CSS preprocessor linting scripts.
- Removed support for stylus CSS preprocessor for now because it was broken and too difficult to fix in a short turnaround.
- Fixed compatibility with `mkroosevelt` in node v17+.
- Removed `install-deps` flag, as newer versions of yeoman won't allow this to work in subdirectories.
- Added `certs` directory to generated .gitignore.
- Updated dependency versions for generated apps.
- Remove obsolete `node-forge` and `yeoman-assert` dependencies.
- Various dependencies bumped.

## 0.19.9

- Generator will now only generate apps that use HTTPS by default. It will also generate a self-signed cert for you. Non-secure HTTP can still be used, but you have to enable it manually after the app is generated.
- Various dependencies bumped.

## 0.19.8

- Added option to generate isomorphic app (comes with bootstrapping for Roosevelt's single page app support) off by default.
- Refactored sample app to improve some defaults.
- Various dependencies bumped. Notably large refactors were needed to update dependencies this time, mostly due to breaking changes with Stylelint.

## 0.19.7

- Generator now generates apps with deferred scripts by default.
- Various dependencies bumped.

## 0.19.6

- Added some additional Webpack config defaults to make it easier to bundle third party dependencies without needing to add additional Webpack configs manually.
- Dropped Node 15 support. Added Node 16 support.
- Various dependencies bumped.

## 0.19.5

- Fixed bug that caused custom app names not to propagate correctly into the generated app if the the app was generated using the `mkroosevelt` command.
- Removed husky and lint-staged from the default deps in generated apps.
- Suppressed unnecessary logs in tests.
- Various dependencies bumped.

## 0.19.4

- Removed deprecated code from generator.
- Dropped Node 12.
- Various dependencies bumped.

## 0.19.3

- Fixed custom app name supplied via CLI.
- Various dependencies bumped.

## 0.19.2

- Fixed missing favicon from generated app.
- Bumped default version of Node.js required to run the sample app.
- Various dependencies bumped.

## 0.19.1

- Fixed some typos in the generated files.
- Various dependencies bumped.

## 0.19.0

- Updated to Roosevelt 0.19.0.
- Various dependencies bumped.

## 0.18.3

- Updated to Roosevelt 0.18.3.
- Various dependencies bumped.

## 0.18.0

- Updated to Roosevelt 0.18.x.
- Various dependencies bumped.

## 0.17.0

- Updated to Roosevelt 0.17.x.
- Generated Roosevelt config is now placed in rooseveltConfig.json.
- Various dependencies bumped.

## 0.16.0

- Updated to Roosevelt 0.16.x. Matched generator major and minor version to Roosevelt version, thus the big jump in version numbers.
- Various dependencies bumped.

## 0.7.2

- Various dependencies bumped.

## 0.7.1

- Updated to Roosevelt 0.15.x.
- Various dependencies bumped.

## 0.7.0

- Updated to Roosevelt 0.14.x.
- Fixed sample app's package.json formatting.
- Various dependencies bumped.

## 0.6.0

- Updated to Roosevelt 0.13.x.
- Updated default .gitignore created by the generator.

## 0.5.0 and below

[Here be dragons](https://en.wikipedia.org/wiki/Here_be_dragons)...
