'use strict'
// Template version: 1.3.1
// see http://vuejs-templates.github.io/webpack for documentation.

// NodeJS工具模块path，用来处理文件路径
var path = require('path')
// 该模块用来返回匹配指定模式的文件名或目录
var glob = require('glob')

const build = {
  // 导入prod.env，指定当前环境
  env: require('./prod.env'),
  //index: path.resolve(__dirname, '../dist/index.html'),
  // 定义静态资源的根目录，即dist文件夹
  assetsRoot: path.resolve(__dirname, '../dist'),
  // 定义静态资源根目录的子目录，即dist/static
  assetsSubDirectory: 'static',
  // 定义静态资源的公开路径，真正的引用路径
  assetsPublicPath: './',
  // 定义是否生成生产环境的sourcmap，sourcmap是用来debug编译后文件的，通过映射到编译前文件来实现
  productionSourceMap: false,
  // https://webpack.js.org/configuration/devtool/#production
  //devtool: '#source-map',
  // Gzip off by default as many popular static hosts such as
  // Surge or Netlify already gzip all static assets for you.
  // Before setting to `true`, make sure to:
  // npm install --save-dev compression-webpack-plugin
  // 定义生产环境是否需要gzip，如果要压缩则需要安装 compression-webpack-plugin
  productionGzip: false,
  // 定义要压缩哪些文件类型
  productionGzipExtensions: ['js', 'css'],
  // Run the build command with an extra argument to
  // View the bundle analyzer report after build finishes:
  // `npm run build --report`
  // Set to `true` or `false` to always turn it on or off
  // 用来开启编译完成后的报告
  bundleAnalyzerReport: process.env.npm_config_report
}

// 定义pages,模板文件数组
//var pages=getPage('./src/tpl/**/*.html','./src/pages/**/*.html')
var pages = getPage('./index.html')
// 匹配src/page目录下所有文件夹里面的所有html文件
function getPage(globPath1) {
  var entries = {},
    basename;

  glob.sync(globPath1).forEach(function(entry) {
    basename = path.basename(entry, path.extname(entry));
    entries[basename] = entry;
    //entries["tpl/"+basename] = entry;
  });
  return entries;
}
/*function getPage(globPath1,globPath2) {
  var entries = {},
    basename;

  glob.sync(globPath1).forEach(function(entry) {
    basename = path.basename(entry, path.extname(entry));
    entries["tpl/"+basename] = entry;
  });
  glob.sync(globPath2).forEach(function(entry) {
    basename = path.basename(entry, path.extname(entry));
    entries[basename] = entry;
  });
  return entries;
}*/
// 遍历pages,用于输出各个文件
for(var pathname in pages){
  // index: '../dist/index.html'
  // vchart: '../dist/vchart.html'
	build[pathname]= path.resolve(__dirname, '../dist/'+pathname+'.html')
}

module.exports = {
  build: build,
  // 开发环境的配置
  dev: {
    // 引入dev.env，指定当前环境
    env: require('./dev.env'),
    // Various Dev Server settings
    host:'127.0.0.1', // can be overwritten by process.env.HOST
    // 端口
    port: 8090, // can be overwritten by process.env.PORT, if port is in use, a free one will be determined
    //errorOverlay: true,
    //notifyOnErrors: true,
    //poll: false, // https://webpack.js.org/configuration/dev-server/#devserver-watchoptions-
    // 是否自动打开浏览器
    autoOpenBrowser: true,
    // 静态资源路径
    assetsSubDirectory: 'static',
    // 静态资源公开路径
    assetsPublicPath: '/',
    // 定义代理表，用于请求代理
    proxyTable: {
//      '/list': {
//       target: 'http://api.xxxxxxxx.com', // 目标url地址
//        changeOrigin: true, // 指示是否跨域
//        pathRewrite: {
//        '^/list': '/list' // 可以使用 /list 等价于 api.xxxxxxxx.com/list
//       }
//      }
    },

    // https://webpack.js.org/configuration/devtool/#production
    devtool: '#source-map',

    // CSS Sourcemaps off by default because relative paths are "buggy"
    // with this option, according to the CSS-Loader README
    // (https://github.com/webpack/css-loader#sourcemaps)
    // In our experience, they generally work as expected,
    // just be aware of this issue when enabling this option.
    // 是否生成css，map文件
    cssSourceMap: false
  }
}
