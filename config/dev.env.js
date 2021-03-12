'use strict'
// 入的是webpack的merge插件，该插件是用来合并对象的，也就是配置文件用的，相同的选项会被覆盖
var merge = require('webpack-merge')
// 导入prod.env.js配置文件
var prodEnv = require('./prod.env')
// 将两个配置合并，最终结果是NODE_ENV:'"develoopment"'
module.exports = merge(prodEnv, {
  NODE_ENV: '"development"'
})
