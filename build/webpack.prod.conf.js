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
  mode: 'production',
  module: {
	// 调用utils配置中的处理css类似文件的处理方法，并且不生成cssMap文件，extract为true代表表示生成独立文件
    rules: utils.styleLoaders({
      sourceMap: config.build.productionSourceMap,
      extract: true,
      usePostCSS: true
    })
  },
  // debtool是开发工具选项，用来指定如何生成sourcemap文件
  devtool: config.build.productionSourceMap ? config.build.devtool : false,
  output: {
    path: config.build.assetsRoot,
    filename: utils.assetsPath('js/[name].[chunkhash].js'),
    chunkFilename: utils.assetsPath('js/[name].[chunkhash].js')
  },
  optimization: {
    runtimeChunk: {
      name: 'water'
    },
	  minimizer: [
      new UglifyJsPlugin({
        cache: true,
        parallel: true,
        //sourceMap: true,
        uglifyOptions: {
          compress:{
            //drop_console: true  //移除所有的console
          }
        }
      }),
      new OptimizeCSSPlugin({})
    ],
    splitChunks: {
      chunks: 'async',// all, async, initial 三选一, 插件作用的chunks范围(默认就是async)
      minSize: 30000, //最小尺寸
      minChunks: 2, //最小chunks
      maxAsyncRequests: 5, // 最大异步请求数， 默认1
      maxInitialRequests: 3, // 最大初始化请求数，默认1
      name: false, // split 的 chunks name
      //automaticNameDelimiter： 如果不指定name，自动生成name的分隔符（‘runtime~[name]’）
      //filename: ‘‘
      cacheGroups: {//缓存组，主要配置在这里
        /* vendor: { //key
          chunks: 'initial', 
          priority: -10,  //缓存优先级权重
          name: 'water', //split 出来的 chunk 的名字
          enforce: true,
          //minSize: 最小尺寸,
          //minChunks: 最小chunks,
          //maxAsyncRequests: 5, // 最大异步请求数， 默认1
          //maxInitialRequests : 3, // 最大初始化请求数，默认1
          //filename: 最后output的文件名,
          reuseExistingChunk: false, // 可设置是否重用该chunk
          test: /\/node_modules\//, // 正则规则验证，如果符合就提取 chunk
          //automaticNameDelimiter： 如果不指定name，自动生成name的分隔符（‘runtime~[name]’）
        }, */
        vendor: {
          chunks: 'initial',
          priority: -10,
          minChunks: 2, //最小chunks
          reuseExistingChunk: false,
          name: 'water',
          test: /\.js$/,
          enforce: true
        },

        // Extracting all CSS in a single file
        styles: {
          name: 'water',
          test: /\.css$/,
          chunks: 'all',
          minChunks: 2,
          reuseExistingChunk: true,
          enforce: true
        }
      }
    },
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
      filename: utils.assetsPath('css/[name].[contenthash].css'),
    }),

    // keep module.id stable when vendor modules does not change
    new webpack.HashedModuleIdsPlugin(),
    // enable scope hoisting
	// Webpack 3 中提供的插件,来允许开发者启用作用域提升特性来避免这种额外的性能损耗
    new webpack.optimize.ModuleConcatenationPlugin(),

    // copy custom static assets
	  // 将单个文件或整个目录复制到构建目录
    new CopyWebpackPlugin([
      {
        from: path.resolve(__dirname, '../static'),
        to: path.join(config.build.assetsSubDirectory,'/'),
        ignore: ['.*']
      }/* ,{
        from: path.resolve(__dirname, '../mapdata'),
        to: path.join(config.build.assetsRoot,'/mapdata'),
        ignore: ['.*']
      } */
    ])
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

// 定义pages,模板文件数组
var pages=getPage('./src/page/**/*.html')
//var pages = getPage('./index.html')
// 匹配src/page目录下所有文件夹里面的所有html文件
function getPage(globPath){
	var entries={}, basename
	glob.sync(globPath).forEach(function(entry){
		basename = path.basename(entry,path.extname(entry))
    entries[basename] = entry
    //entries["tpl/"+basename] = entry
	})
	return entries
}
//console.log(pages)
//{ index: './index.html' }
// 遍历pages
var hts = ['score', 'login', 'waterTable', 'waterTable-region', 'rainStatistics', 'evaluate', 'course', 'scfpTools', 'total-days', 'score-atc-day', 'score-atc-days', 'leader']
for(var pathname in pages){
  var chunks = hts.includes(pathname) ? [pathname, "water"] : ['ol', pathname, "water"];
  // 定义html-webpack-plugin的配置
	var conf={
		filename: pathname + '.html', // 生成的文件的名称 index.html
		template: pages[pathname], // 指定模板html文件
		inject: true, // 引入模块的注入位置 ，true或body表示所有的 javascript 资源将被放置到 body 元素的底部
		chunks: chunks // 引入的模块，vender.js index.js，此处注意，公共js打包
  }
  // 使用该配置实例化html-webpack-plugin，并添加到plugins选项中
	webpackConfig.plugins.push(new HtmlWebpackPlugin(conf))
}

module.exports = webpackConfig
