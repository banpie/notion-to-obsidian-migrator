#!/usr/bin/env node
require('dotenv').config();
const fs = require('fs');
const path = require('path');

const VAULT = process.env.VAULT_PATH;
const DIRS = (process.env.TARGET_DIRS || '').split(',').map(d => d.trim()).filter(Boolean);

if (!VAULT || !DIRS.length) {
    console.error('❌ 请在 .env 文件中设置 VAULT_PATH 和 TARGET_DIRS');
    process.exit(1);
}

const uuidMap = {}; // uuid -> filename

function scanAllFiles() {
    const allFiles = [];
    for (const dir of DIRS) {
        const fullDir = path.join(VAULT, dir);
        if (!fs.existsSync(fullDir)) continue;

        function traverse(currentPath) {
            if (!fs.existsSync(currentPath)) return;
            const stats = fs.statSync(currentPath);
            if (stats.isDirectory()) {
                if (currentPath.includes('.obsidian')) return;
                fs.readdirSync(currentPath).forEach(c => traverse(path.join(currentPath, c)));
            } else if (currentPath.endsWith('.md')) {
                allFiles.push(currentPath);
            }
        }
        traverse(fullDir);
    }
    return allFiles;
}

function buildMap(files) {
    for (const file of files) {
        const content = fs.readFileSync(file, 'utf8');
        const match = content.match(/Notion_ID:\s*"([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})"/i);
        if (match) {
            const uuid = match[1].toLowerCase();
            const basename = path.basename(file, '.md');
            uuidMap[uuid] = basename;
        }
    }
    console.log(`📌 提取了 ${Object.keys(uuidMap).length} 个 Notion_ID 映射.`);
}

function processFiles(files) {
    let modifiedCount = 0;
    const uuidRegex = /"([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})"/gi;

    for (const file of files) {
        const content = fs.readFileSync(file, 'utf8');
        const parts = content.split(/^---\s*$/m);

        if (parts.length >= 3 && content.startsWith('---')) {
            let frontmatter = parts[1];
            let originalFrontmatter = frontmatter;

            // 1. Tags: Replace UUIDs with plain text name
            frontmatter = frontmatter.replace(/^标签:\s*\[([^\]]+)\]/gm, (match, arrStr) => {
                let newArrStr = arrStr.replace(uuidRegex, (m, uuid) => {
                    uuid = uuid.toLowerCase();
                    if (uuidMap[uuid]) return `"${uuidMap[uuid]}"`;
                    return m;
                });
                return `标签: [${newArrStr}]`;
            });

            // 2. All other fields: Remove redundants, and map UUIDs to [[...]]
            const lines = frontmatter.split('\n');
            const newLines = [];
            for (const line of lines) {
                if (line.startsWith('标签:')) {
                    newLines.push(line);
                    continue;
                }
                // Custom Cleanup: Remove redundant Notion fields
                if (line.startsWith('创建时间:') || line.startsWith('上次编辑时间:')) {
                    continue;
                }
                // Relation mapping
                const newLine = line.replace(uuidRegex, (m, uuid) => {
                    uuid = uuid.toLowerCase();
                    if (uuidMap[uuid]) return `"[[${uuidMap[uuid]}]]"`;
                    return m;
                });
                newLines.push(newLine);
            }

            frontmatter = newLines.join('\n');

            if (frontmatter !== originalFrontmatter) {
                parts[1] = frontmatter;
                const newContent = parts.join('---');
                fs.writeFileSync(file, newContent, 'utf8');
                modifiedCount++;
            }
        }
    }
    console.log(`✅ 成功清洗了 ${modifiedCount} 个文件的关联数据和冗余字段.`);
}

function main() {
    console.log('🔍 扫描 Vault 本地文件...');
    const files = scanAllFiles();
    console.log(`📁 找到 ${files.length} 个 Markdown 文件.`);

    buildMap(files);
    console.log('⚙️ 开始执行元数据清洗与双向链接替换...');
    processFiles(files);
    console.log('🎉 全部完成!');
}

main();
