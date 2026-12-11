// Builds one self-contained HTML page for the claude.ai Artifact version.
const fs = require('fs'); const path = require('path');
const R = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const libs = [
  'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.js',
  'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js',
  'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js',
  'https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js'
];
const scripts = ['public/i18n.js', 'public/ui.js', 'shared/a1-course.js', 'shared/unit-games.js', 'shared/extra-games.js', 'shared/final-exam.js', 'shared/core.js', 'artifact/platform-artifact.js', 'public/app.js', 'public/courses.js', 'public/teacher.js', 'public/library.js', 'public/games.js', 'public/points.js', 'public/livetest.js', 'public/livegame.js', 'public/videos.js', 'public/student.js'];
const html = '<!DOCTYPE html>\n<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n<title>Julia Polyglot</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n' +
  '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Golos+Text:wght@400;500;600;700&family=Unbounded:wght@500;600;700&display=swap">\n' +
  '<style>\n' + R('public/styles.css') + '\n</style>\n<div id="app"></div>\n' +
  libs.map(u => '<script src="' + u + '"></script>').join('\n') + '\n' +
  scripts.map(s => '<script>\n' + R(s).replace(/<\/script/gi, '<\\/script') + '\n</script>').join('\n') + '\n<script>App.start();</script>\n';
fs.mkdirSync(path.join(__dirname, '..', 'dist'), { recursive: true });
const out = path.join(__dirname, '..', 'dist', 'julia-polyglot.html');
fs.writeFileSync(out, html); console.log('wrote', out, (html.length / 1024).toFixed(0) + ' KB');
