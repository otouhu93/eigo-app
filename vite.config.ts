import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // 相対パスにしておくと、GitHub Pages のリポジトリ名が何でも動く
  base: './',
  oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } },
  // テストは日本時間で書いてある。GitHub の組み立て機（UTC）でも同じ結果にする
  test: { env: { TZ: 'Asia/Tokyo' } },
  plugins: [
    VitePWA({
      // 新しい版は裏で取り込み、次に開いたときから使う。skipWaiting がないと、
      // 古い版の画面がすべて閉じるまで切り替わらない
      registerType: 'autoUpdate',
      injectRegister: 'script-defer',
      workbox: {
        globPatterns: ['**/*.{html,js,css,png,svg,txt}'],
        skipWaiting: true,
        clientsClaim: true,
      },
      manifest: {
        name: '英語学習',
        short_name: '英語',
        description: '単語と中学文法の土台を作る、自分用の英語学習アプリ',
        lang: 'ja',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#f3f5f8',
        theme_color: '#f3f5f8',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
