'use strict'
console.time('buildTime')

// 检查NodeJS和npm的版本
require('./check-versions')()
// 设置Node环境变量为production
process.env.NODE_ENV = 'production'
// loading动画插件
const ora = require('ora')
// 用来执行UNIX命令rm和-rf删除文件夹和文件，清空旧文件
const rm = require('rimraf')
// NodeJS工具模块path，用来处理文件路径
const path = require('path')
// chalk用于在命令行中显示不同的文字颜色
const chalk = require('chalk')
// 引入webpack模块
const webpack = require('webpack')
// 获取配置
const config = require('../config')
// 获取webpack生产环境的配置
const webpackConfig = require('./webpack.prod.conf2')
// 开启转圈圈动画
const spinner = ora('building for production...')
spinner.start()
// 调用rm方法，path.join返回 dist/static，表示删除这个文件夹
rm(config.build.assetsRoot/* path.join(config.build.assetsRoot, config.build.assetsSubDirectory) */, err => {
    // 删除过程出现错误，抛出错误，终止程序
    if (err) throw err
    webpack(webpackConfig, (err, stats) => {
        spinner.stop()
        if (err) throw err
        // process.stdout.write，和console.log类似，打印信息
        process.stdout.write(stats.toString({
            colors: true, // 控制台颜色开关
            modules: false, // 不增加内置模块信息
            children: false, // 不增加子级信息
            chunks: false, // 允许较少的输出
            chunkModules: false // 不将内置模块的信息加到包信息
        }) + '\n\n')
        // stats保存编译过程中的各种信息，编译出错则终止程序，警告红色
        if (stats.hasErrors()) {
            console.log(chalk.red('  Build failed with errors.\n'))
            process.exit(1)
        }
        // 编译结束后的提示信息
        console.log(chalk.cyan('  Build complete.\n'))
        console.log(chalk.yellow(
            '  Tip: built files are meant to be served over an HTTP server.\n' +
            '  Opening index.html over file:// won\'t work.\n'
        ))

        console.timeEnd('buildTime')
    })
})
