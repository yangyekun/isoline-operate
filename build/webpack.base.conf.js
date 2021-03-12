'use strict'
// NodeJS工具模块path，用来处理文件路径
const path = require('path')
// 该模块用来返回匹配指定模式的文件名或目录
const glob = require('glob')
// 引入utils工具模块，utils主要用来处理css-loader和vue-style-loader
const utils = require('./utils')
// 引入webpack
const webpack = require('webpack')
// 引入配置
const config = require('../config')

//const MiniCssExtractPlugin = require('mini-css-extract-plugin')

// 此方法用来返回当前目录的平行目录的路径，因为有个'..'
function resolve (dir) {
  return path.join(__dirname, '..', dir)
}

module.exports = {
  mode: process.env.NODE_ENV || 'development',
  //context: path.resolve(__dirname, '../'),
  // 入口文件
  //entry: {},
  // 输出配置
  output: {
	  // config配置的路径，即为dist
    path: config.build.assetsRoot,
    filename: '[name].js', // 文件名，[name]占位

	  // 上线地址
    publicPath: process.env.NODE_ENV === 'production'
      ? config.build.assetsPublicPath
      : config.dev.assetsPublicPath
  },
  // resolve,要做的事，如 import xxx from '../../xxx/xx/xx'太麻烦，可以取个别名简化操作
  resolve: {
	  // 省略扩展名，即js,vue,json结尾的文件引入是可以省略后缀
    extensions: ['.js', '.json'],
	  // 路径别名
    alias: {
      '@': resolve('src'),
      '&': resolve('static'),
    }
  },
  // 增加一个plugins插件，里面的资源会作用到组件中(入口文件需要引入)
  plugins:[
    //自动加载模块，而不必到处 import 或 require 。
    new webpack.ProvidePlugin({
      //Axios:"axios",
    })
  ],
  module: {
    rules: [
      {
        test: /\.js$/,
        loader: 'babel-loader',
		    // include，指明src和test目录下的js文件使用该loader
        // include: [resolve('src'), resolve('test')]
        include: [resolve('src'), resolve('test'), resolve('node_modules/webpack-dev-server/client')]
      },
      /* { //不在这里写的，在until中写
        test: /\.(scss|sass)$/,
        //loader: 'style-loader!css-loader!postcss-loader!sass-loader'
        use: [
          "style-loader", // creates style nodes from JS strings
          "css-loader", // translates CSS into CommonJS
          "sass-loader" // compiles Sass to CSS, using Node Sass by default
        ]
      }, */
      {
        test: /\.(png|jpe?g|gif|svg)(\?.*)?$/,
        loader: 'url-loader',
        options: {
		      // 10000字节以下的图片会被转换为base64编码
          limit: 10000,
          //publicPath: '../../',
		      // 生成 name+7位hash+ext格式的文件名
          name: utils.assetsPath('img/[name].[hash:7].[ext]')
        }
      },
      {
        test: /\.(mp4|webm|ogg|mp3|wav|flac|aac)(\?.*)?$/,
        loader: 'url-loader',
        options: {
          limit: 10000,
          name: utils.assetsPath('media/[name].[hash:7].[ext]')
        }
      },
      {
        test: /\.(woff2?|eot|ttf|otf)(\?.*)?$/,
        loader: 'url-loader',
        options: {
          limit: 10000,
          name: utils.assetsPath('fonts/[name].[hash:7].[ext]')
        }
      }
    ]
  },
  /*node: {
    // prevent webpack from injecting useless setImmediate polyfill because Vue
    // source contains it (although only uses it if it's native).
    setImmediate: false,
    // prevent webpack from injecting mocks to Node native modules
    // that does not make sense for the client
    dgram: 'empty',
    fs: 'empty',
    net: 'empty',
    tls: 'empty',
    child_process: 'empty'
  },*/
}
