// PWA アイコン(PNG)を生成する: node scripts/make-icons.cjs
const { chromium } = require('playwright')
const path = require('path')

const svg = (size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
<rect width="512" height="512" fill="#3b5bdb"/>
<text x="256" y="330" font-size="260" font-family="serif" font-style="italic" fill="#fff" text-anchor="middle">∫x</text>
</svg>`

;(async () => {
  const browser = await chromium.launch()
  for (const [name, size] of [['icon-192', 192], ['icon-512', 512], ['apple-touch-icon', 180]]) {
    const page = await browser.newPage({ viewport: { width: size, height: size } })
    await page.setContent(`<body style="margin:0">${svg(size)}</body>`)
    await page.screenshot({ path: path.join(__dirname, '..', 'public', `${name}.png`) })
    await page.close()
  }
  await browser.close()
})()
