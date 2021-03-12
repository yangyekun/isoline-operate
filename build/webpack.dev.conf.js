'use strict'
// 引入utils工具模块
const utils = require('./utils')
// 引入webpack
const webpack = require('webpack')
// 引入配置
const config = require('../config')
// 引入webpack-merge插件用来合并webpack配置
const merge = require('webpack-merge')
// NodeJS工具模块path，用来处理文件路径
const path = require('path')
// 引入webpack.base.conf.js配置文件
const baseWebpackConfig = require('./webpack.base.conf')
//将单个文件或整个目录复制到构建目录
const CopyWebpackPlugin = require('copy-webpack-plugin')
// html-webpack-plugin插件是用来生成html文件的
const HtmlWebpackPlugin = require('html-webpack-plugin')
// 这个插件是用来把webpack的错误和日志收集起来，漂亮的展示给用户
const FriendlyErrorsPlugin = require('friendly-errors-webpack-plugin')
// 该模块用来返回匹配指定模式的文件名或目录
const glob = require('glob')
const portfinder = require('portfinder')

const HOST = process.env.HOST
const PORT = process.env.PORT && Number(process.env.PORT)

// 定义入口数组
const entries = getEntry('./src/examples/**/*.js')

// 匹配src/page目录下所有文件夹里面的所有js文件
function getEntry(globPath){
	var entries = {
    ol: './static/ol/ol_me.js'
  }, basename;
	glob.sync(globPath).forEach(function (entry){
		basename = path.basename(entry, path.extname(entry)) // 获取文件名
    entries[basename] = entry // {'index':'index.js'}
  })
	return entries
}

//console.log(utils.styleLoaders({ sourceMap: config.dev.cssSourceMap, usePostCSS: true }))
// 合并配置对象，将这个配置文件特有的配置添加替换到base配置文件中
const devWebpackConfig = merge(baseWebpackConfig, {
  mode: 'development',

  entry: entries,

  module: {
    // 调用utils配置中的处理css类似文件的处理方法，并且不生成cssMap文件
    rules: utils.styleLoaders({ sourceMap: config.dev.cssSourceMap, usePostCSS: true })
  },
  // cheap-module-eval-source-map is faster for development
  // debtool是开发工具选项，用来指定如何生成sourcemap文件
  devtool: config.dev.devtool,

  plugins: [
    new webpack.DefinePlugin({
      'process.env': require('../config/dev.env')
    }),
    // https://github.com/glenjamin/webpack-hot-middleware#installation--usage
    // 这个插件用来实现无刷新加载
    new webpack.HotModuleReplacementPlugin(),
    // 这个插件比较简单，就是当webpack编译错误的时候，来中端打包进程，防止错误代码打包到文件中
    new webpack.NamedModulesPlugin(), // HMR shows correct file names in console on update.
    new webpack.NoEmitOnErrorsPlugin(),
    // https://github.com/ampedandwired/html-webpack-plugin
    
    // copy custom static assets
    new CopyWebpackPlugin([
      {
        from: path.resolve(__dirname, '../static'),
        to: path.join(config.build.assetsSubDirectory, '/'),
        ignore: ['.*']
      }/* ,{
        from: path.resolve(__dirname, '../mapdata'),
        to: path.join(config.build.assetsRoot, '/mapdata'),
        ignore: ['.*']
      } */
    ]),
    //Friendly-errors-webpack-plugin可识别某些类型的webpack错误并清理，聚合并优先考虑它们以提供更好的开发者体验。
    // 使用FriendlyErrorsPlugin插件
    new FriendlyErrorsPlugin()
  ],

  // these devServer options should be customized in /config/index.js
  devServer: {
    clientLogLevel: 'warning',
    // 在开发单页应用时非常有用，它依赖于HTML5 history API，如果设置为true，所有未知的跳转将指向index.html
    // historyApiFallback: true,
    // 一般的,这个配置属性是用来应对返回404页面时定向到特定页面用的,即跳转到 404.html
    historyApiFallback: {
      rewrites: [
        { from: /.*/, to: path.posix.join(config.dev.assetsPublicPath, 'index.html') },
      ],
    },
    hot: true,
    // 本地服务器在哪个目录搭建页面，一般我们在当前目录即可
    // contentBase："./",
    contentBase: false, // since we use CopyWebpackPlugin.
    compress: true,
    // 启动webpack热模块替换特性
    host: HOST || config.dev.host,
    // 端口号
    port: PORT || config.dev.port,
    open: config.dev.autoOpenBrowser,
    overlay: config.dev.errorOverlay
      ? { warnings: false, errors: true }
      : false,
    publicPath: config.dev.assetsPublicPath,
    proxy: config.dev.proxyTable,
    quiet: true, // necessary for FriendlyErrorsPlugin
    watchOptions: {
      poll: config.dev.poll,
    }
  },
})
// 定义pages,模板文件数组
var pages = getPage('./src/examples/**/*.html')
// 匹配src/page目录下所有文件夹里面的所有html文件
function getPage(globPath) {
  var entries = {}, basename
  glob.sync(globPath).forEach(function (entry) {
    basename = path.basename(entry, path.extname(entry))
    entries[basename] = entry // {'index','index.html'}
  })
  return entries
}
//console.log(pages)
// 遍历pages
for (var pathname in pages) {
  // 定义html-webpack-plugin的配置
  var conf = {
    filename: pathname + '.html', // 生成的文件的名称 index.html
    template: pages[pathname], // 指定模板html文件
    inject: true, // // 引入模块的注入位置 ，true或body表示所有的 javascript 资源将被放置到 body 元素的底部
    chunks: ['ol', pathname]
  }
  // 使用该配置实例化html-webpack-plugin，并添加到plugins选项中
  //console.log(conf)
  devWebpackConfig.plugins.push(new HtmlWebpackPlugin(conf))
}

module.exports = new Promise((resolve, reject) => {
  portfinder.basePort = process.env.PORT || config.dev.port
  portfinder.getPort((err, port) => {
    if (err) {
      reject(err)
    } else {
      // publish the new Port, necessary for e2e tests
      process.env.PORT = port
      // add port to devServer config
      devWebpackConfig.devServer.port = port

      // Add FriendlyErrorsPlugin
      devWebpackConfig.plugins.push(new FriendlyErrorsPlugin({
        compilationSuccessInfo: {
          messages: [`Your application is running here: http://${devWebpackConfig.devServer.host}:${port}`],
        },
        onErrors: config.dev.notifyOnErrors
          ? utils.createNotifierCallback()
          : undefined
      }))

      resolve(devWebpackConfig)
    }
  })
})
