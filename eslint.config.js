import neostandard from 'neostandard'

export default [
  ...neostandard({ files: ['scripts/**/*.js', 'test/**/*.js', 'eslint.config.js'] }),
  ...neostandard({ files: ['src/**/*.js'], env: ['browser', 'serviceworker'] })
]
