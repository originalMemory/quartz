// 处理 timeline 标签
export function processTimeline(content) {
  const timelineRegex = /\[timeline(\d+)::timeline\]/g;
  return content.replace(timelineRegex, (match, dayNumber) => {
    return `<div class="timeline-container" data-dv-key="timeline${dayNumber}"></div>`;
  });
}
