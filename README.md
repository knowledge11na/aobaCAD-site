This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## 3D図面の保存と同期

エディターの「保存」から図面をブラウザ内に保存し、「サーバーへ追加保存」で同期します。
ブラウザ保存にはIndexedDBを使用します。従来のlocalStorageにある図面は読み込まれ、
次の保存時にIndexedDBへ移行されます。元のデータは削除されません。
同じ図面を両方で変更した場合は、保存日時が新しいものを採用します。
異なる端末で編集するときは、先に「サーバーと統合して読み込み」で最新版を取得してください。
ブラウザへの保存に失敗した場合、モーダルを閉じる前にサーバーへの保存またはJSONエクスポートを試してください。
サーバー同期にはVercel KVの接続設定が必要です。`fetch failed` の場合は、デプロイ先からKVへの接続と環境変数を確認してください。

You can start editing the page by modifying `app/page.js`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
