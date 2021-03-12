'use strict'
// chalk用于在命令行中显示不同的文字颜色
const chalk = require('chalk')
// semver插件用来对特定的版本号做判断
// 如：semver.gt('1.2.3','4.5.6') false 1.2.3的版本比4.5.6低
const semver = require('semver')
// 导入package.json文件，需要里面的engines选项
const packageConfig = require('../package.json')
// shelljs插件，用来执行UNIX系统命令
const shell = require('shelljs')
// 通过 child_process 模块新建子进程，从而执行 Unix 系统命令
// 把cmd这个参数传递的值转化成前后没有空格的字符串(trim()方法)，也就是版本号
function exec (cmd) {
    return require('child_process').execSync(cmd).toString().trim()
}

const versionRequirements = [
    {
        name: 'node',
        currentVersion: semver.clean(process.version), // 当前node版本，用semver将'=v1.2.3'转换为'1.2.3'
        versionRequirement: packageConfig.engines.node // 需要的node版本，在package.json中定义
    }
]
// 在npm环境中
/* if (shell.which('npm')) {
    versionRequirements.push({
        name: 'npm',
        //这个会导致打包卡住
        currentVersion: exec('npm --version'), // 调用上述exec方法格式化npm版本号
        versionRequirement: packageConfig.engines.npm // 需要的npm版本，在package.json中定义
    })
} */

module.exports = function () {
    const warnings = []

    for (let i = 0; i < versionRequirements.length; i++) {
        const mod = versionRequirements[i]
        // 如果当前版本不符合要求的版本，则添加一条警告信息
        if (!semver.satisfies(mod.currentVersion, mod.versionRequirement)) {
            warnings.push(mod.name + ': ' +
                chalk.red(mod.currentVersion) + ' should be ' +
                chalk.green(mod.versionRequirement)
            )
        }
    }
    // 如果有警告信息，将其输出
    if (warnings.length) {
        console.log('')
        console.log(chalk.yellow('To use this template, you must update following to modules:'))

        for (let i = 0; i < warnings.length; i++) {
            const warning = warnings[i]
            console.log('  ' + warning)
        }

        process.exit(1)
    }
}
