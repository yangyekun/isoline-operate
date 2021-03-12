'use strict'
// NodeJS工具模块path，用来处理文件路径
const path = require('path')
// 该模块用来返回匹配指定模式的文件名或目录
const glob = require('glob')
// 引入utils工具模块
const utils = require('./utils')
// 引入webpack
const webpack = require('webpack')
// 引入配置
const config = require('../config')
// 引入webpack-merge插件用来合并webpack配置
const merge = require('webpack-merge')
// 引入webpack.base.conf.js配置文件
const baseWebpackConfig = require('./webpack.base.conf')
// copy-webpack-plugin使用来复制文件或者文件夹到指定的目录的
const CopyWebpackPlugin = require('copy-webpack-plugin')
// html-webpack-plugin插件是用来生成html文件的
const HtmlWebpackPlugin = require('html-webpack-plugin')
// 引入extract-text-webpack-plugin插件，用来将css提取到单独的css文件中
//const ExtractTextPlugin = require('extract-text-webpack-plugin')
const MiniCssExtractPlugin = require('mini-css-extract-plugin')
// 这个插件的作用是压缩css代码
const OptimizeCSSPlugin = require('optimize-css-assets-webpack-plugin')
// js代码压缩
const UglifyJsPlugin = require('uglifyjs-webpack-plugin')

// 定义env
const env = require('../config/prod.env')

// 合并配置对象
const webpackConfig = merge(baseWebpackConfig, {
  mode: 'production', // 'development
  entry: './src/index.js',
  module: {
	// 调用utils配置中的处理css类似文件的处理方法，并且不生成cssMap文件，extract为true代表表示生成独立文件
    rules: utils.styleLoaders({
      sourceMap: config.build.productionSourceMap,
      extract: true,
      usePostCSS: true
    })
  },
  // debtool是开发工具选项，用来指定如何生成sourcemap文件
  devtool: false, //'source-map',
  output: {
    libraryTarget: 'umd', // commonjs  commonjs2  amd  umd
    path: config.build.assetsRoot,
    filename: utils.assetsPath('js/isoline-operate.js')
  },
  optimization: {
	  minimizer: [
      new UglifyJsPlugin({
        cache: true,
        parallel: true,
        //sourceMap: true,
        uglifyOptions: {
          compress:{
            drop_console: true  //移除所有的console
          }
        }
      }),
      new OptimizeCSSPlugin({})
    ]
  },
  plugins: [
    // http://vuejs.github.io/vue-loader/en/workflow/production.html
	  // 利用DefinePlugin插件，定义process.env环境变量为env
    new webpack.DefinePlugin({
      'process.env': env
    }),
    // extract css into its own file
	  // 生成独立的css文件，下面是生成独立css文件的名称
    new MiniCssExtractPlugin({
      // Options similar to the same options in webpackOptions.output
      // both options are optional
      filename: utils.assetsPath('css/isoline-operate.css'),
    }),

    // keep module.id stable when vendor modules does not change
    new webpack.HashedModuleIdsPlugin(),
    // enable scope hoisting
	  // Webpack 3 中提供的插件,来允许开发者启用作用域提升特性来避免这种额外的性能损耗
    new webpack.optimize.ModuleConcatenationPlugin(),
  ]
})

// 资源压缩,开启gzip压缩打包后的文件
if (config.build.productionGzip) {
  const CompressionWebpackPlugin = require('compression-webpack-plugin')

  webpackConfig.plugins.push(
    new CompressionWebpackPlugin({
      asset: '[path].gz[query]',
      algorithm: 'gzip',
      test: new RegExp(
        '\\.(' +
        config.build.productionGzipExtensions.join('|') +
        ')$'
      ),
      threshold: 10240,
      minRatio: 0.8
    })
  )
}

// 打包编译后的文件打印出详细的文件信息
if (config.build.bundleAnalyzerReport) {
  const BundleAnalyzerPlugin = require('webpack-bundle-analyzer').BundleAnalyzerPlugin
  webpackConfig.plugins.push(new BundleAnalyzerPlugin())
}

module.exports = webpackConfig
