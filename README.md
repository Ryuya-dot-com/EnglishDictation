# English Dictation Studio

[英語の聞き取りと書き取りを練習する](https://ryuya-dot-com.github.io/EnglishDictation/)

373問の書き取りと、39カテゴリの文法チェックをブラウザで利用できます。設定画面で日本語訳と学習のアドバイスを個別に非表示にできます。履歴と復習する問題は同じブラウザに保存されます。

## 採点の見方

- ヒントなし正答率は、音声再生後に英語のヒントや解答を見ずに一致した問題数を、出題数で割った割合です。初回再生と再聴後の内訳を表示します。日本語訳は任意で、設定を結果に併記します。
- 一致した時点で自動採点します。途中までの入力は「入力を採点」または Enter で確認できます。打ち直しや採点後の再生は判定に影響しません。
- ヒントを使った後の一致、解答を参照した練習、音声再生前の一致、提出時の不一致はそれぞれ分けて記録します。旧方式の履歴は新しい平均に含めません。
- シャドーイングでは英文を表示してフレーズを選ぶと、全文と同じ音源の該当箇所を再生します。音読を自己評価し、「もう一度練習」を選んだ問題を復習できます。録音は任意で、サーバーには送りません。

## ローカルで確認する

```bash
python3 -m http.server 8000
```

ブラウザで `http://localhost:8000` を開いてください。

マイク録音を使う場合は、`localhost` または `https` で開き、ブラウザのマイク権限を許可してください。

## 問題データを検証する

```bash
node scripts/validate-questions.mjs
node scripts/test-learning.mjs
node scripts/test-design.mjs
```

問題の空欄、解説、音源、フレーズの境界、採点の内訳、文法チェックの出題と採点を確認できます。画面の検査では余白、文字色と背景色のコントラスト、共通のナビゲーション、資料の表示構造も確認します。

## 教材を更新するとき

- `difficulty` を省略すると、語数から難易度が決まります。
- `blankWord` が複数ある場合は、`blankOccurrence` に空欄にする語の出現順を1から指定します。
- `explanation` に、その英文に即した解説を書きます。
- `phraseBreaks` の各要素には、先頭から数えた語数 `after` と元音源の秒数 `time` を指定します。音源または英文を差し替えたときは、前後のフレーズを再生し、区切りを確認します。既存の時刻は英語の語順と音声を PocketSphinx で照合し、語の境界付近の音量をもとに調整しました。
- 既存の音源と履歴は問題の順序に対応します。既存問題を並べ替える場合は、元の識別子を `id` で指定して対応を維持します。

## 関連資料

- [画面設計と検証基準（6つのデザインシステムの比較を含む）](docs/ui-design.md)
- [文法の復習](docs/grammar-review.md)
- [文法問題と解答](docs/grammar-review-quiz.md)
- [文法の1問チェック](https://ryuya-dot-com.github.io/EnglishDictation/grammar-quiz.html)
- [文法教材の設計方針](docs/grammar-review-plan.md)
- [上級者向け英語学](docs/advanced-linguistics.md)
- [英語学教材の設計方針](docs/advanced-linguistics-plan.md)
