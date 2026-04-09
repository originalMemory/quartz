#!/usr/bin/env node

/**
 * Timeline CSS 生成器
 * 自动生成一年365天的timeline标记样式
 */

import fs from 'fs';

// 2025年每月天数 (平年)
const monthDays = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
                   'July', 'August', 'September', 'October', 'November', 'December'];

// 计算时间轴位置
function calculatePosition(dayOfYear) {
    // 基础公式：position = 10.3 + (天数 - 1) * 10.3
    return 10.3 + (dayOfYear - 1) * 10.3;
}

// 特殊节日配置 (使用金色标记)
const specialDays = {
    1: '元旦',
    41: '春节', // 假设2月10日
    95: '清明节', // 假设4月5日  
    121: '劳动节', // 5月1日
    152: '儿童节', // 6月1日
    274: '国庆节', // 10月1日
    365: '除夕'
};

// 生成单个日期的CSS
function generateDayCSS(dayOfYear, month, day, monthName, isSpecial = false) {
    const position = calculatePosition(dayOfYear).toFixed(1);
    const color = isSpecial ? 'gold' : 'red';
    const comment = isSpecial ? `${monthName} ${day} - ${specialDays[dayOfYear]}` : `${monthName} ${day}`;
    
    return `[data-dv-key^="timeline${dayOfYear}"]::after { /* ${comment} */
	content: "";
	position: absolute;
	z-index: 1;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	display: block;
	background-repeat: no-repeat;
	background-size: 100% 100%;
	background-position: center;
	background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 -100 3760 200'%3E%3Cg transform='translate(${position},0)'%3E%3Crect x='-5' width='10' height='25' fill='${color}' /%3E%3C/g%3E%3C/svg%3E");
}

`;
}

// 生成完整的timeline CSS文件
function generateTimelineCSS() {
    let css = `/* === Timeline 时间轴样式 - 自动生成 === */

/* 基础时间轴样式 */
[data-dv-key^="timeline"] {
	position: relative;
	display: block;
	width: 100%;
	height: 60px;
	background-repeat: no-repeat;
	background-size: 100% 100%;
	background-position: center;
	background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 -100 3760 200'%3E%3Ctitle%3ETimeline 2025%3C/title%3E%3Cg class='bars'%3E%3Crect fill='%23cfe2f3' x='0' width='310' height='25'%3E%3C/rect%3E%3Crect fill='%23a2b1c9' x='320' width='280' height='25'%3E%3C/rect%3E%3Crect fill='%2376a5af' x='610' width='310' height='25'%3E%3C/rect%3E%3Crect fill='%2393c47d' x='930' width='300' height='25'%3E%3C/rect%3E%3Crect fill='%236aa84f' x='1240' width='310' height='25'%3E%3C/rect%3E%3Crect fill='%238fce00' x='1560' width='300' height='25'%3E%3C/rect%3E%3Crect fill='%23ffd966' x='1870' width='310' height='25'%3E%3C/rect%3E%3Crect fill='%23f1c232' x='2190' width='310' height='25'%3E%3C/rect%3E%3Crect fill='%23ce7e00' x='2510' width='300' height='25'%3E%3C/rect%3E%3Crect fill='%23e06666' x='2820' width='310' height='25'%3E%3C/rect%3E%3Crect fill='%23f4cccc' x='3140' width='300' height='25'%3E%3C/rect%3E%3Crect fill='%23eeeeee' x='3450' width='310' height='25'%3E%3C/rect%3E%3C/g%3E%3Cg class='labels' style='font-size:50px;' text-anchor='start'%3E%3Ctext fill='%23adb5bd' x='0' y='80'%3EJanuary%3C/text%3E%3Ctext fill='%23adb5bd' x='320' y='80'%3EFebruary%3C/text%3E%3Ctext fill='%23adb5bd' x='610' y='80'%3EMarch%3C/text%3E%3Ctext fill='%23adb5bd' x='930' y='80'%3EApril%3C/text%3E%3Ctext fill='%23adb5bd' x='1240' y='80'%3EMay%3C/text%3E%3Ctext fill='%23adb5bd' x='1560' y='80'%3EJune%3C/text%3E%3Ctext fill='%23adb5bd' x='1870' y='80'%3EJuly%3C/text%3E%3Ctext fill='%23adb5bd' x='2190' y='80'%3EAugust%3C/text%3E%3Ctext fill='%23adb5bd' x='2510' y='80'%3ESeptember%3C/text%3E%3Ctext fill='%23adb5bd' x='2820' y='80'%3EOctober%3C/text%3E%3Ctext fill='%23adb5bd' x='3140' y='80'%3ENovember%3C/text%3E%3Ctext fill='%23adb5bd' x='3450' y='80'%3EDecember%3C/text%3E%3C/g%3E%3C/svg%3E");
}

/* Timeline 容器样式 */
.timeline-container {
	margin: 1em 0;
	width: 100%;
	max-width: 100%;
	overflow: hidden;
}

/* 响应式调整 */
@media (max-width: 768px) {
	[data-dv-key^="timeline"] {
		height: 40px;
	}
}

/* === 365天标记样式 === */

`;

    let dayOfYear = 1;
    
    // 遍历每个月
    for (let month = 0; month < 12; month++) {
        const monthName = monthNames[month];
        css += `/* === ${monthName} === */\n`;
        
        // 遍历该月的每一天
        for (let day = 1; day <= monthDays[month]; day++) {
            const isSpecial = specialDays.hasOwnProperty(dayOfYear);
            css += generateDayCSS(dayOfYear, month + 1, day, monthName, isSpecial);
            dayOfYear++;
        }
        css += '\n';
    }

    css += `/* === 生成统计 === */
/*
- 总共生成了 365 天的timeline样式
- 特殊节日 (金色标记): ${Object.keys(specialDays).length} 个
- 普通日期 (红色标记): ${365 - Object.keys(specialDays).length} 个
- 文件生成时间: ${new Date().toLocaleString()}
*/
`;

    return css;
}

// 主函数
function main() {
    console.log('🎯 开始生成 Timeline CSS...');
    
    const css = generateTimelineCSS();
    const outputFile = 'quartz/styles/timeline-full.scss';
    
    try {
        fs.writeFileSync(outputFile, css);
        console.log(`✅ 成功生成 ${outputFile}`);
        console.log(`📊 包含 365 天的样式，文件大小: ${(fs.statSync(outputFile).size / 1024).toFixed(1)}KB`);
        console.log('');
        console.log('📝 使用方法：');
        console.log('1. 在 custom.scss 中替换 timeline.scss 引用：');
        console.log('   @use "./timeline-full.scss";');
        console.log('');
        console.log('2. 现在可以使用任意天数的timeline：');
        console.log('   [timeline1::timeline]   <!-- 1月1日 -->');
        console.log('   [timeline163::timeline] <!-- 6月12日 -->');
        console.log('   [timeline365::timeline] <!-- 12月31日 -->');
        
    } catch (error) {
        console.error('❌ 生成失败:', error.message);
    }
}

// 如果作为脚本直接运行
if (import.meta.url === `file://${process.argv[1]}`) {
    main();
}

export { generateTimelineCSS, calculatePosition }; 