const path = require('path')
const buble = require('rollup-plugin-buble')
const alias = require('rollup-plugin-alias')
const commonjs = require('rollup-plugin-commonjs')
const replace = require('rollup-plugin-replace')
const nodeResolve = require('rollup-plugin-node-resolve')
const babel = require('rollup-plugin-babel');
const postcss = require('rollup-plugin-postcss');
const cssnano = require('cssnano');

const version = process.env.VERSION || require('../../package.json').version;

const banner =
  '/*!\n' +
  ` * isoline-operate.js v${version}\n` +
  ` * (c) 2021-${new Date().getFullYear()} hfhan\n` +
  ' */'

const resolve = p => {
  return path.resolve(__dirname, '../../', p)
}

const builds = {
  // development build (Browser)
  'web-full-es-dev': {
    entry: resolve('src/index.js'),
    dest: resolve('dist/isoline-operate.es.js'),
    format: 'es',  // amd, cjs, es, iife 和 umd
    env: 'development',
    alias: { he: './entity-decoder' },
    banner
  },
  // production build  (Browser)
  'web-full-es-prod': {
    entry: resolve('src/index.js'),
    dest: resolve('dist/isoline-operate.es.min.js'),
    format: 'es',
    env: 'production',
    alias: { he: './entity-decoder' },
    banner
  },
  // development build (Browser)
  'web-full-cjs-dev': {
    entry: resolve('src/index.js'),
    dest: resolve('dist/isoline-operate.cjs.js'),
    format: 'cjs',  // amd, cjs, es, iife 和 umd
    env: 'development',
    alias: { he: './entity-decoder' },
    banner
  },
  // production build  (Browser)
  'web-full-cjs-prod': {
    entry: resolve('src/index.js'),
    dest: resolve('dist/isoline-operate.cjs.min.js'),
    format: 'cjs',
    env: 'production',
    alias: { he: './entity-decoder' },
    banner
  },
  // development build (Browser)
  'web-full-dev': {
    entry: resolve('src/index.js'),
    dest: resolve('dist/isoline-operate.js'),
    format: 'umd',  // amd, cjs, es, iife 和 umd
    env: 'development',
    alias: { he: './entity-decoder' },
    banner
  },
  // production build  (Browser)
  'web-full-prod': {
    entry: resolve('src/index.js'),
    dest: resolve('dist/isoline-operate.min.js'),
    format: 'umd',
    env: 'production',
    alias: { he: './entity-decoder' },
    banner
  }
}

function genConfig (name) {
  const opts = builds[name]
  const config = {
    input: opts.entry,
    external: opts.external,
    plugins: [
      //打包css进js
      postcss({
        plugins: [
          cssnano()
        ],
        extensions: ['.css', '.scss']
      }),
      alias(Object.assign({}, opts.alias)),
      nodeResolve(), 
      commonjs(),
      babel({
        exclude: 'node_modules/**', // 仅仅转译我们的源码
        plugins: ["external-helpers"],
        runtimeHelpers: true
      })
    ].concat(opts.plugins || []),
    output: {
      file: opts.dest,
      format: opts.format,
      banner: opts.banner,
      name: opts.moduleName || 'isoline-operate'
    },
    onwarn: (msg, warn) => {
      if (!/Circular/.test(msg)) {
        warn(msg)
      }
    }
  }

  // built-in vars
  const vars = {
    __VERSION__: version
  }
  // build-specific env
  if (opts.env) {
    vars['process.env.NODE_ENV'] = JSON.stringify(opts.env)
  }
  config.plugins.push(replace(vars))

  if (opts.transpile !== false) {
    config.plugins.push(buble())
  }

  Object.defineProperty(config, '_name', {
    enumerable: false,
    value: name
  })

  return config
}

if (process.env.TARGET) {
  module.exports = genConfig(process.env.TARGET)
} else {
  exports.getBuild = genConfig
  exports.getAllBuilds = () => Object.keys(builds).map(genConfig)
}