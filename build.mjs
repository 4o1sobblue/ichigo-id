import { mkdir, copyFile } from 'node:fs/promises'
await mkdir('dist/js', { recursive: true })
for (const file of [
  'ichigo.html',
  'style.css',
  'js/scene.js',
  'js/codec.js',
  'js/analysis.js',
  'js/app.js',
  'favicon.png',
  'ogp.png',
  'DotGothic16-Regular.ttf',
  'OFL.txt',
]) {
  await copyFile(file, 'dist/' + (file === 'ichigo.html' ? 'index.html' : file))
}
