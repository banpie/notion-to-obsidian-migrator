#!/usr/bin/env node
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const readline = require('readline/promises');

// Import the core logic functions from the separate scripts
// Since we don't want to duplicate code, we can actually just run them as child processes
// or we can just ask questions and write to .env, then instruct the user to run the steps.
// Wait, better yet, we ask the questions, write to .env, and then `require()` or `execSync()` the scripts!

const { execSync } = require('child_process');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const envPath = path.join(__dirname, '.env');

async function askQuestion(promptText, defaultValue = '') {
    const answer = await rl.question(`\x1b[36m?\x1b[0m ${promptText}${defaultValue ? ` \x1b[90m(${defaultValue})\x1b[0m` : ''} `);
    return answer.trim() || defaultValue;
}

async function main() {
    console.log('\n\x1b[1m\x1b[32m🚀 欢迎使用 Notion → Obsidian 终极迁移卫士\x1b[0m\n');
    console.log('本向导将帮助你完成配置，修复导出的 Notion 笔记中的正文缺失和双链关联乱码问题。\n');

    let currentToken = process.env.NOTION_TOKEN || '';
    let currentVault = process.env.VAULT_PATH || process.cwd();
    let currentDirs = process.env.TARGET_DIRS || '01_效率,02_财务,03_创作,04_生活,05_资源,99_归档';

    const token = await askQuestion('请输入你的 Notion Integration Token (以 ntn_ 开头):', currentToken);
    if (!token) {
        console.log('\x1b[31m❌ 必须提供 Notion Token 才能抓取缺失的正文内容。\x1b[0m');
        console.log('💡 获取方法: https://www.notion.so/my-integrations -> New integration -> 选择 Workspace -> 赋予 Read content 权限 -> 复制 Secret。');
        process.exit(1);
    }

    const vault = await askQuestion('请输入你的 Obsidian Vault 文件夹绝对路径:', currentVault);
    if (!fs.existsSync(vault)) {
        console.log(`\x1b[31m❌ 找不到路径: ${vault}\x1b[0m`);
        console.log('💡 请检查路径是否输入正确。你可以将文件夹直接拖入终端窗口来获取绝对路径。');
        process.exit(1);
    }

    const dirs = await askQuestion('请输入你要扫描的子文件夹名称 (英文逗号隔开):', currentDirs);

    // Write to .env
    const envContent = `NOTION_TOKEN=${token}\nVAULT_PATH=${vault}\nTARGET_DIRS=${dirs}\n`;
    fs.writeFileSync(envPath, envContent, 'utf8');

    console.log('\n\x1b[32m✅ 配置已保存到 .env 文件\x1b[0m\n');

    const action = await askQuestion('你要执行哪一步操作？\n  1) 联网补全缺失的正文 (推荐先做)\n  2) 本地闪电清洗冗余字段与 UUID 关联转双链\n  3) 退出\n请选择 (1/2/3):', '1');

    rl.close();

    try {
        if (action === '1') {
            console.log('\n\x1b[35m▶️ 开始执行【正文补全】操作...\x1b[0m\n');
            execSync('node 1_fetch_notion_content.js', { stdio: 'inherit' });
            console.log('\n\x1b[32m🎉 正文补全完毕！你可以再次运行本向导执行第2步，或者直接在终端运行: npm run step2\x1b[0m\n');
        } else if (action === '2') {
            console.log('\n\x1b[35m▶️ 开始执行【本地数据清洗】操作...\x1b[0m\n');
            execSync('node 2_clean_vault_data.js', { stdio: 'inherit' });
            console.log('\n\x1b[32m🎉 数据清洗完毕！现在你可以打开 Obsidian 享受干净的双链网络了。\x1b[0m\n');
        } else {
            console.log('\n🚪 已安全退出。随时可以使用 `npm start` 重新唤起向导。');
        }
    } catch (error) {
        console.log('\n\x1b[31m❌ 执行过程中遇到错误已中断。\x1b[0m');
    }
}

main().catch(e => {
    console.error(e);
    rl.close();
});
