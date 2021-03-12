const buble = require('rollup-plugin-buble')
const alias = require('rollup-plugin-alias')
const commonjs = require('rollup-plugin-commonjs')
const replace = require('rollup-plugin-replace')
const nodeResolve = require('rollup-plugin-node-resolve')
const babel = require('rollup-plugin-babel');
const postcss = require('rollup-plugin-postcss');
const cssnano = require('cssnano');


export default {
	input: 'src/index.js',
	output: [
		{
			file: 'dist/js/isoline-operate.es.js',
			format: 'esm',
		},
	],
	plugins: [
    //打包css进js
    postcss({
      plugins: [
        cssnano()
      ],
      extensions: ['.css', '.scss']
    }),
    alias({ he: './entity-decoder' }),
    nodeResolve(), 
    commonjs(),
    babel({
      exclude: 'node_modules/**', // 仅仅转译我们的源码
      plugins: [
        "external-helpers"
      ],
      //externalHelpers: true 
      runtimeHelpers: true
    })
  ],
};