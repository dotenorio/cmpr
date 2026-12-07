'use strict'

const neostandard = require('neostandard')

module.exports = [
  ...neostandard({ files: ['scripts/**/*.js', 'eslint.config.js'] }),
  ...neostandard({ files: ['src/**/*.js'], env: ['browser', 'serviceworker'] })
]
