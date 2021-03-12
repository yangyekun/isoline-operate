'use strict'
// NodeJS工具模块path，用来处理文件路径
const path = require('path')
// 获取配置
const config = require('../config')
// 引入extract-text-webpack-plugin插件，用来将css提取到单独的css文件中
//const ExtractTextPlugin = require('extract-text-webpack-plugin')
const MiniCssExtractPlugin = require('mini-css-extract-plugin')
const packageConfig = require('../package.json')

// 导出assetsPath
exports.assetsPath = function (_path) {
  // 判断是否生产环境，二者的设置其实都是static
  const assetsSubDirectory = process.env.NODE_ENV === 'production'
    ? config.build.assetsSubDirectory
    : config.dev.assetsSubDirectory

  return path.posix.join(assetsSubDirectory, _path)
}

// 导出cssloader的相关配置
exports.cssLoaders = function (options) {
  options = options || {} // option默认为空对象

  // cssloader的基本配置
  const cssLoader = {
    loader: 'css-loader',
    options: {
      // 如果是生产环境，则进行压缩
      minimize: process.env.NODE_ENV === 'production',
      // 是否开启cssmap
      sourceMap: options.sourceMap
    }
  }

  const postcssLoader = {
    loader: 'postcss-loader',
    options: {
      // 如果是生产环境，则进行压缩
      minimize: process.env.NODE_ENV === 'production',
      // 是否开启cssmap
      sourceMap: options.sourceMap
    }
  }

  // generate loader string to be used with extract text plugin
  // 定义一个函数，来返回最终读取和导入的loader，
  function generateLoaders(loader, loaderOptions) {
    const loaders = options.usePostCSS ? [cssLoader, postcssLoader] : [cssLoader]
    // 如果该函数传递了单独的loader就加到这个loaders数组里面，这个loader可能是less,sass,stylus之类的
    //loader: 'style-loader!css-loader!postcss-loader!sass-loader'
    if (loader) {
      loaders.push({
        loader: loader + '-loader', // 加载相对应的loader
        options: Object.assign({}, loaderOptions, {
          sourceMap: options.sourceMap
        })
      })
    }

    // Extract CSS when that option is specified
    // (which is the case during production build)
    // 当option的extract属性为true，会提取出单独的css，否则不提取，extract为自定义属性
    /*if (options.extract) {
        return ExtractTextPlugin.extract({
          use: loaders,
          fallback: 'vue-style-loader',
          publicPath:'../../'
        })
      } else {
        return ['vue-style-loader'].concat(loaders)
      }*/
    if (options.extract) {
      //loaders.unshift(MiniCssExtractPlugin.loader)
      loaders.unshift({
        loader: MiniCssExtractPlugin.loader,
        options: {
          publicPath:'../../'
        }
      })
    }

    return ['style-loader'].concat(loaders)
    //return ['vue-style-loader'].concat(loaders)
  }

  // https://vue-loader.vuejs.org/en/configurations/extract-css.html
  return {
    css: generateLoaders(), // css对应 vue-style-loader 和 css-loader
    postcss: generateLoaders(), // postcss对应 vue-style-loader 和 css-loader
    less: generateLoaders('less'), // less对应 vue-style-loader 和 less-loader
    sass: generateLoaders('sass', { indentedSyntax: true }), // sass对应 vue-style-loader 和 sass-loader
    scss: generateLoaders('sass'), // scss对应 vue-style-loader 和 sass-loader
    stylus: generateLoaders('stylus'), // stylus对应 vue-style-loader 和 stylus-loader
    styl: generateLoaders('stylus') // styl对应 vue-style-loader 和 styl-loader 
  }
}

// Generate loaders for standalone style files (outside of .vue)
// 这个是处理import这种方式导入的文件类型的打包，上面的exports.cssLoaders是为这一步服务的
exports.styleLoaders = function (options) {
  const output = []
  // 生产各种css文件的loader对象
  const loaders = exports.cssLoaders(options)

  for (const extension in loaders) {
    // 把每一种文件的loader都提取出来
    const loader = loaders[extension]
    // 把结果push到output
    output.push({
      test: new RegExp('\\.' + extension + '$'),
      use: loader
    })
  }

  return output
}

exports.createNotifierCallback = () => {
  const notifier = require('node-notifier')

  return (severity, errors) => {
    if (severity !== 'error') return

    const error = errors[0]
    const filename = error.file && error.file.split('!').pop()

    notifier.notify({
      title: packageConfig.name,
      message: severity + ': ' + error.name,
      subtitle: filename || '',
      icon: path.join(__dirname, 'w-logo.png')
    })
  }
}
