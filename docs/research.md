# AWS 認定 CLF-C02・SAA-C03 の調査記録

- 調べた日：2026-10-19
- 対象：AWS Certified Cloud Practitioner（CLF-C02）→ AWS Certified Solutions Architect – Associate（SAA-C03）
- 用途：KJ19-AWSLab の出題範囲・単元構成（ロードマップ）・模擬試験の根拠
- 問題文は書き写していない。範囲と形式の確認だけに使った

## 0. 調べ方と確度

- **AWS 公式を最優先にした。** 使ったのは aws.amazon.com/certification、docs.aws.amazon.com/aws-certification の試験ガイド、AWS Support と各サービスの文書、AWS 公式ブログ。非公式のブログや対策サイトは、版の告知を確かめるときだけ使った
- **公式サイトには直接つながらなかった。** この環境から aws.amazon.com・docs.aws.amazon.com を開こうとすると、WebFetch は DNS エラー、curl はプロキシで 403 になった
  - そこで WebSearch の要約と抜粋を突き合わせた
  - 調査役は 4 人（CLF・SAA・版の動き・日本語表記）で、確かめ役 1 人が照合した
- **確かめ役は追加の検索ができなかった。** 検索の上限（1 ターン 200 回・全エージェント共通）に達したため。確かめ役の知識（2026-06 まで）で補った点には「確かめ役の知識」と書く
- 確度の付け方
  - **high**：公式で確かめた
  - **medium**：公式の抜粋しか見ていない、または複数の非公式な出典で一致した
  - **low**：出典が 1 つだけ、または推測
- **呼び方の注意**
  - オーナーの言う「Fundamental」は、AWS の呼び方では **Foundational（基礎）** のこと
  - インフラを学ぶ道筋の入口は CLF-C02
  - 基礎レベルには AI Practitioner（AIF-C01）もある。ただし AI・生成 AI の別の試験で、CLF の後継でも SAA の前提でもない（medium）
  - SAA を受けるのに前提の資格は要らない（確かめ役の知識）

## 1. 結論：いま受ける版

| 試験 | いまの版 | 開始 | 後継の公式告知（2026-10-19 時点） | 確度 |
|---|---|---|---|---|
| AWS Certified Cloud Practitioner | CLF-C02 | 2023-09-19（CLF-C01 の後継） | なし（公式の Coming soon ページにも無い） | high（「無い」ことの確認は medium） |
| AWS Certified Solutions Architect – Associate | SAA-C03 | 2022-08-30（SAA-C02 の後継） | なし。2026-09-01 の公式告知は SAP-C03・DVA-C03・MLA-C02 だけ | high |

- **「SAA-C04」は誤情報として扱う。** 「SAA-C04 が現行」「2026-09-30 で旧版終了」と書く非公式サイト（tutorsbot・citadelcloudmanagement など）は、互いに内容が食い違い、公式の資料とも合わない。アプリに SAA-C04 という名前は出さない
- **改訂の告知を見続ける。** 見る場所は aws.amazon.com/certification/coming-soon/ と Training and Certification ブログ。告知が出たら `src/data/units.ts`（`EXAM_GUIDES`・`DOMAINS`）とこの記録を直す

## 2. 試験の形式

| 項目 | CLF-C02 | SAA-C03 | 確度 |
|---|---|---|---|
| 問題数 | 65 問（採点される 50 問＋採点されない 15 問。どれが採点外かは分からない） | 65 問（同じ） | high |
| 時間 | 90 分 | 130 分 | high |
| 問題の種類 | 単一選択（正解 1・誤答 3）と複数選択（5 つ以上から 2 つ以上を選ぶ） | 同じ | high |
| 合格点 | 100〜1,000 の換算点で **700 点**以上 | 同じく **720 点**以上 | high |
| 合否の決め方 | 補償型（総合点だけで決まり、分野ごとの足切りは無い）。未回答は不正解。当て推量による減点は無い | 同じ | high |
| 受験料 | 100 USD／15,000 円 | 150 USD／20,000 円 | high（下の注を参照） |
| 受け方 | Pearson VUE のテストセンターか、オンライン監督 | 同じ | high |
| 日本語での受験 | できる | できる | high |
| 想定する受験者 | AWS に最大 6 か月程度関わった人。コーディング・設計・トラブルシューティング・実装・負荷テストは問わない | AWS での設計の実務経験が 1 年以上ある人 | high |
| 資格の有効期間 | 3 年 | 3 年 | high |

- **受験料の注**：円の金額は公式の Before Testing ページの価格表による。税が別にかかることがある。円の価格は毎年 4〜5 月に為替に合わせて見直される
- **問題の種類は 2 つだけでよい**
  - AWS は 2024 年に、並べ替え・組合せ・事例（ケーススタディ）の 3 種類の問題を加えた。ただし最初の対象は AIF-C01 と MLA-C01
  - CLF-C02 と SAA-C03 の試験ガイドと試験ページには、今も単一選択と複数選択しか書かれていない（high）
  - そのため、アプリの問題は single（4 択で 1 つ）と multi（5〜6 択から 2〜3 つ）の 2 形式でよい
- **終わる言語版**（日本語版は続く）
  - CLF のイタリア語版・ドイツ語版と、SAA のイタリア語版は、2026-12-31 が最後（high）
  - CLF のインドネシア語版は 2026-07-16 で終わる、という記載もあった（別の時点の公式ページ）
- **資格の更新の方法は 3 つ**
  1. 最新版の試験に合格する（3 年延びる）
  2. 上のレベルの資格を取るか更新すると、関係する下のレベルの資格（CLF）も更新される
  3. Skill Builder の学習とハンズオンを終えて 1 年延ばす「Maintain」。2026-06-23 からオープンベータで、期限の 90 日前から使える（high）
  - このほか、CLF はゲーム形式の無料コースでも更新できる（medium）
  - 再認定すると、次の受験料が 50% 割引になる（high）
- **サービス名の書き方**：SAA の問題文では、略称があるサービスは略称で出る（例：Amazon SNS）。正式名は試験中の「Help」で見られる（high）

## 3. CLF-C02：分野・配点・タスク（19 個）

| 分野（公式の日本語） | 英語名 | 配点 | 採点される 50 問に当てはめると | タスク |
|---|---|---|---|---|
| 1 クラウドのコンセプト | Cloud Concepts | 24% | 約 12 問 | 1.1〜1.4 |
| 2 セキュリティとコンプライアンス | Security and Compliance | 30% | 約 15 問 | 2.1〜2.4 |
| 3 クラウドテクノロジーとサービス | Cloud Technology and Services | 34% | 約 17 問 | 3.1〜3.8 |
| 4 請求、料金、およびサポート | Billing, Pricing, and Support | 12% | 約 6 問 | 4.1〜4.3 |

- 配点の確度は high
- 日本語の分野名は日本語版の試験ガイド PDF の抜粋で確かめた（medium）。分野 4 の「および」の有無は、抜粋によって揺れていた

**各タスクの要点**（タスクの確度は high。版による細かい違いは medium）

分野 1 クラウドのコンセプト
- **1.1 AWS クラウドの利点**：グローバルインフラ（展開が速い・世界に届く）、高可用性・伸縮性・俊敏性
- **1.2 設計原則**：Well-Architected の 6 つの柱と、柱どうしの違い
- **1.3 移行の利点と戦略**
  - AWS CAF の構成要素と、得られる効果（ビジネスリスクの低減・ESG パフォーマンスの向上・収益の増加・運用効率の向上）
  - 移行戦略の見分け（例：データベースのレプリケーション）
  - 移行の 7R は試験ガイドではなく、Migration Lens（補助資料）にある
- **1.4 クラウドの経済性**：固定費と変動費、オンプレミスでかかるコスト、BYOL とライセンス込みの違い、ライトサイジング、自動化（CloudFormation）、マネージドサービス（RDS・ECS・EKS・DynamoDB）、規模の経済

分野 2 セキュリティとコンプライアンス
- **2.1 責任共有モデル**：AWS の責任・お客様の責任・共有する責任。使うサービス（RDS・Lambda・EC2）によって境目が動く
- **2.2 セキュリティ・ガバナンス・コンプライアンス**
  - コンプライアンス情報：AWS Artifact、AWS Compliance
  - リソースを守る：Inspector・Security Hub・GuardDuty・Shield
  - 暗号化：転送中と保管時
  - 監視は CloudWatch、監査は CloudTrail・Audit Manager・Config、報告はアクセスレポート
- **2.3 アクセス管理**
  - IAM、ルートユーザーを守ることと、ルートユーザーにしかできない作業
  - 最小権限の原則、IAM Identity Center
  - アクセスキー・パスワードポリシー・認証情報の保管（Secrets Manager・Systems Manager）
  - MFA、クロスアカウントの IAM ロール、フェデレーション
- **2.4 セキュリティの構成要素とリソース**
  - 機能とサービス：セキュリティグループ・ネットワーク ACL・WAF・Firewall Manager・Shield・GuardDuty
  - 他社のセキュリティ製品は AWS Marketplace で買える
  - 情報源：Knowledge Center・Security Center・Security Blog
  - 問題を見つける：Trusted Advisor

分野 3 クラウドテクノロジーとサービス
- **3.1 デプロイと運用の方法**：API・SDK・CLI・コンソール・IaC の使い分け、1 回限りの作業か繰り返す作業かの判断、デプロイモデル（クラウド・ハイブリッド・オンプレミス）、接続の選択肢（VPN・Direct Connect・インターネット）
- **3.2 グローバルインフラ**
  - リージョン・AZ・エッジロケーションの関係
  - 複数の AZ で高可用性にする。AZ どうしは単一障害点を共有しない
  - 複数のリージョンを使う場面：災害対策・事業継続・利用者への低遅延・データ主権
  - エッジのサービス：CloudFront・Global Accelerator
- **3.3 コンピューティング**：EC2 インスタンスタイプ、コンテナ（ECS・EKS）、サーバーレス（Fargate・Lambda）、Auto Scaling、ロードバランサーの目的
- **3.4 データベース**：EC2 に自分で立てるかマネージドを使うか、RDS・Aurora、DynamoDB、ElastiCache、DMS・SCT
- **3.5 ネットワーク**：VPC の構成要素、VPC のセキュリティ（ネットワーク ACL・セキュリティグループ・Inspector）、Route 53、CloudFront・Global Accelerator、VPN・Direct Connect
- **3.6 ストレージ**：オブジェクトストレージ、S3 ストレージクラス、EBS・インスタンスストア、EFS・FSx、Storage Gateway、ライフサイクルポリシー、AWS Backup
- **3.7 AI/ML と分析**：SageMaker AI・Lex など、Athena・Kinesis・Glue・Quick Sight
- **3.8 その他のサービス**
  - アプリケーション統合：EventBridge・SNS・SQS
  - 業務アプリ：Connect・SES
  - サポート：AWS Support
  - 開発者ツール：CodeBuild・CodePipeline・X-Ray
  - エンドユーザーコンピューティング：AppStream 2.0・WorkSpaces
  - フロントエンドとモバイル：Amplify
  - IoT：IoT Core

分野 4 請求、料金、およびサポート
- **4.1 料金モデル**
  - 購入オプション：オンデマンド・RI・スポット・Savings Plans・Dedicated Hosts・Dedicated Instances・キャパシティ予約
  - RI の柔軟性と、Organizations の中での RI の扱い
  - データ転送料金（受信と送信、リージョン間とリージョン内）、ストレージの料金
- **4.2 請求・予算・コスト管理**：Budgets・Cost Explorer・Pricing Calculator、Organizations の一括請求、コスト配分タグと Cost and Usage Report
- **4.3 技術リソースとサポート**
  - 情報源：ホワイトペーパー・ブログ・文書、Prescriptive Guidance・Knowledge Center・re:Post
  - サポートプラン
  - Trusted Advisor・Health Dashboard・Health API
  - 不正利用の報告：Trust & Safety
  - パートナー（ISV・SI）、Marketplace、Professional Services・ソリューションアーキテクト

**試験ガイドは版によって中身が違う（medium）**
- 同じ CLF-C02 でも、公式の試験ガイドは 3 種類が出回っている
  - d1.awsstatic.com の 2023 年の PDF
  - docs.aws.amazon.com の HTML（cloud-practitioner-02/ と examguides/ の 2 系統）
  - docs.aws.amazon.com の PDF と翻訳版
- いまの英語の HTML は次のように更新されている
  - 終了したサービスや、新規受付を止めたサービスを外した
  - サポートプランの名前を新しい体系に変えた
  - Amazon Q・SageMaker AI・Quick Sight などの新しい名前にした
- **アプリの方針**：いまの英語の HTML を基準にする。出典によって扱いが食い違うサービスは「参考」にする

## 4. CLF-C02：対象サービス（いまの英語の HTML が基準。確度は medium）

| カテゴリ | 対象サービス |
|---|---|
| 分析 | Athena、EMR、Glue、Kinesis、OpenSearch Service、Quick Sight（旧称 QuickSight）、Redshift |
| アプリケーション統合 | EventBridge、SNS、SQS、Step Functions |
| ビジネスアプリケーション | Amazon Connect、Amazon SES |
| クラウド財務管理 | Budgets、Cost and Usage Report、Cost Explorer、Marketplace |
| コンピューティング | Batch、EC2、Elastic Beanstalk、Lightsail、Outposts |
| コンテナ | ECR、ECS、EKS |
| カスタマーイネーブルメント | AWS Support |
| データベース | Aurora、DocumentDB、DynamoDB、ElastiCache、Neptune、RDS |
| 開発者ツール | CLI、CodeBuild、CodePipeline、X-Ray |
| エンドユーザーコンピューティング | AppStream 2.0、WorkSpaces、WorkSpaces Secure Browser |
| フロントエンドウェブとモバイル | Amplify |
| IoT | IoT Core |
| 機械学習 | Comprehend、Lex、Polly、Amazon Q、Rekognition、SageMaker AI、Textract、Transcribe、Translate |
| 管理とガバナンス | Auto Scaling、CloudFormation、CloudTrail、CloudWatch、Compute Optimizer、Config、Control Tower、Health Dashboard、License Manager、マネジメントコンソール、Organizations、Service Catalog、Service Quotas、Systems Manager、Trusted Advisor、Well-Architected Tool |
| 移行と転送 | Application Discovery Service、Application Migration Service、DMS、Migration Evaluator、Migration Hub、SCT |
| ネットワークとコンテンツ配信 | API Gateway、CloudFront、Direct Connect、Global Accelerator、PrivateLink、Route 53、Transit Gateway、VPC、AWS VPN（Site-to-Site・Client） |
| セキュリティ・アイデンティティ・コンプライアンス | Artifact、ACM、CloudHSM、Cognito、Detective、Directory Service、Firewall Manager、GuardDuty、IAM、IAM Identity Center、Inspector、KMS、Macie、RAM、Secrets Manager、Security Hub、Shield、WAF |
| サーバーレス | Fargate、Lambda |
| ストレージ | Backup、EBS、EFS、Elastic Disaster Recovery、FSx、S3、S3 Glacier、Storage Gateway |

**出典によって扱いが食い違うもの**（アプリでは「参考」にする）
- MemoryDB、Keyspaces、Kendra、AppSync、Snow Family、DataSync、Audit Manager、MSK、Data Exchange、Billing Conductor、Local Zones、Wavelength
- ELB は対象の一覧に無いが、Task 3.3 に「ロードバランサーの目的」があるので、問題にする

**主な対象外**（medium）

| カテゴリ | 対象外のサービス |
|---|---|
| 分析 | AppFlow、Clean Rooms、DataZone |
| クラウド財務管理 | Billing Conductor |
| コンピューティング | App Runner、Wavelength |
| カスタマーイネーブルメント | Activate、IQ、Managed Services |
| 開発者ツール | CodeArtifact、CodeDeploy、CodeGuru、CloudShell、Device Farm |
| ゲーム | GameLift |
| IoT | IoT Greengrass |
| 機械学習 | Personalize、Fraud Detector など |
| 管理とガバナンス | Chatbot |
| メディア | Elemental、IVS |
| 移行と転送 | Transfer Family |
| ネットワーク | Cloud Map、VPC Lattice、Ground Station |
| セキュリティ | Network Firewall |
| ロボティクス | RoboMaker |

## 5. SAA-C03：分野・配点・タスク（14 個）

| 分野（いまの公式の日本語） | 古い訳 | 英語名 | 配点 | 採点される 50 問に当てはめると | タスク |
|---|---|---|---|---|---|
| 1 セキュアなアーキテクチャの設計 | — | Design Secure Architectures | 30% | 15 問 | 1.1〜1.3 |
| 2 レジリエントなアーキテクチャの設計 | 弾力性に優れたアーキテクチャの設計 | Design Resilient Architectures | 26% | 13 問 | 2.1〜2.2 |
| 3 高パフォーマンスなアーキテクチャの設計 | 高性能なアーキテクチャの設計 | Design High-Performing Architectures | 24% | 12 問 | 3.1〜3.5 |
| 4 コストを最適化したアーキテクチャの設計 | — | Design Cost-Optimized Architectures | 20% | 10 問 | 4.1〜4.4 |

- 配点の確度は high。日本語の分野名は版によって揺れている（medium）
- **タスクは 14 個**。調査役は「15 個」としていたが数え間違いで、確かめ役が直した（high）

**各タスクの知識・スキルの要点**
- 確度 high：1.1・1.2・1.3・2.2・3.1・3.2・3.3・4.4
- 確度 medium：2.1・3.4・3.5・4.1・4.2・4.3

分野 1 セキュアなアーキテクチャの設計
- **1.1 AWS リソースへのセキュアなアクセス**
  - 複数アカウントにまたがるアクセス制御、フェデレーション（IAM・IAM Identity Center）
  - 最小権限の原則、責任共有モデル、MFA
  - ユーザー・グループ・ロール・ポリシー
  - STS・ロールの切り替え・クロスアカウントアクセス
  - Control Tower・SCP、リソースポリシーを使う場面、ディレクトリとの連携
- **1.2 セキュアなワークロードとアプリケーション**
  - アプリの設定と認証情報の保護、サービスのエンドポイント、ポートとプロトコルの制御
  - 使い分け：Cognito・GuardDuty・Macie
  - 外からの脅威：DDoS・SQL インジェクション
  - VPC の部品：セキュリティグループ・ルートテーブル・ネットワーク ACL・NAT ゲートウェイ。パブリックとプライベートのサブネットに分ける
  - アプリを守るサービス：Shield・WAF・IAM Identity Center・Secrets Manager
  - 外部との接続の保護：VPN・Direct Connect
- **1.3 データセキュリティのコントロール**
  - データのアクセスとガバナンス、復旧、保持と分類
  - 暗号化と鍵の管理：保管時は KMS、転送中は ACM と TLS。鍵へのアクセスポリシー
  - バックアップとレプリケーション、ライフサイクル
  - 鍵のローテーションと証明書の更新

分野 2 レジリエントなアーキテクチャの設計
- **2.1 スケーラブルで疎結合なアーキテクチャ**
  - API Gateway、マネージドサービス（Transfer Family・SQS・Secrets Manager）
  - キャッシュ戦略、ステートレスとステートフル、イベント駆動
  - 水平スケーリングと垂直スケーリング、CDN、コンテナへの移行
  - 負荷分散（ALB）、多層構成、パブリッシュ／サブスクライブ
  - サーバーレス（Fargate・Lambda）、ストレージの種類、コンテナのオーケストレーション（ECS・EKS）
  - リードレプリカ、ワークフロー（Step Functions）
- **2.2 高可用性・耐障害性**
  - グローバルインフラ（AZ・リージョン・Route 53）、マネージドサービス（Comprehend・Polly）、ルートテーブル
  - 災害対策の戦略：バックアップと復元・パイロットライト・ウォームスタンバイ・アクティブ/アクティブ、RPO・RTO
  - 分散システムの設計、フェイルオーバー、イミュータブルインフラ
  - ALB、RDS Proxy、サービスのクォータとスロットリング
  - ストレージの耐久性とレプリケーション、X-Ray
  - 自動化、単一障害点をなくす、アプリを変えられない既存システムの信頼性を上げる

分野 3 高パフォーマンスなアーキテクチャの設計
- **3.1 ストレージ**：ハイブリッドストレージ、S3・EFS・EBS、オブジェクト・ファイル・ブロック、性能と将来の拡張
- **3.2 コンピューティング**
  - Batch・EMR・Fargate、エッジ、キュー
  - EC2 Auto Scaling・AWS Auto Scaling、Lambda・Fargate、ECS・EKS
  - 疎結合、スケーリングの指標、インスタンスタイプ、Lambda のメモリなどのサイズの選択
- **3.3 データベース**
  - AZ・リージョン、ElastiCache
  - 読み込みが多いか書き込みが多いか
  - 容量の計画（キャパシティユニット・インスタンスタイプ・Provisioned IOPS）、接続とプロキシ
  - 異なるエンジン間・同じエンジン間の移行、リードレプリカ
  - データベースの種類（サーバーレス・リレーショナル・非リレーショナル・インメモリ）、MySQL か PostgreSQL か、Aurora・DynamoDB、キャッシュ
- **3.4 ネットワーク**
  - CloudFront・Global Accelerator
  - サブネットの階層・ルーティング・IP アドレスの設計、ALB
  - VPN・Direct Connect・PrivateLink
  - グローバル・ハイブリッド・多層のトポロジー、拡張に耐える構成、リソースの配置、負荷分散
- **3.5 データの取り込みと変換**
  - Athena・Lake Formation・Quick Sight、取り込みの頻度
  - DataSync・Storage Gateway、Glue、取り込み口の保護、データの量と速度
  - Kinesis、データレイク、ストリーミング、EMR
  - 形式の変換（.csv から .parquet など）

分野 4 コストを最適化したアーキテクチャの設計
- **4.1 ストレージのコスト**
  - リクエスタ支払い、コスト配分タグ・一括請求、Cost Explorer・Budgets・CUR
  - FSx・EFS・S3・EBS、バックアップ、HDD 系と SSD 系
  - ライフサイクル、DataSync・Transfer Family・Storage Gateway
  - アクセスパターン、コールド層、まとめてアップロードするか、最も安い転送の方法、自動拡張
- **4.2 コンピューティングのコスト**
  - コスト管理ツール、グローバルインフラ、スポット・RI・Savings Plans、エッジでの処理
  - Outposts（旧版は Snowball Edge も例に挙げていた）
  - インスタンスのタイプ・ファミリー・サイズ、コンテナ・サーバーレス・マイクロサービス
  - Auto Scaling・休止、ALB・NLB・GWLB、水平と垂直
  - Lambda・EC2・Fargate の比較、本番と非本番で必要な可用性
- **4.3 データベースのコスト**
  - コスト管理ツール、キャッシュ、データの保持、キャパシティユニット、接続とプロキシ
  - 異なるエンジン間・同じエンジン間の移行、リードレプリカ、Aurora・DynamoDB
  - スナップショットの頻度、DynamoDB と RDS の比較・サーバーレス
  - 時系列形式・列指向形式、スキーマとデータの移行
- **4.4 ネットワークのコスト**
  - コスト管理ツール、ALB、NAT ゲートウェイと NAT インスタンス
  - プライベート回線・専用線・VPN、Transit Gateway・VPC ピアリング、DNS
  - NAT ゲートウェイを共有にするか AZ ごとに置くか、Direct Connect・VPN・インターネットの比較
  - 転送コストを抑える経路（リージョン間・AZ 間・Global Accelerator・VPC エンドポイント）、CDN
  - スロットリング、帯域の割り当て

## 6. SAA-C03：対象サービス

**対象サービスの一覧には、公式に 2 つの版がある（medium）**
- 新版：solutions-architect-associate-03/saa-03-in-scope-services.html
- 旧版：examguides/saa-03-in-scope-services.html と v1.1 の PDF
- **アプリの方針**：新版を基準にし、旧版との差には注記を付ける
- 確度：分析・アプリ統合・コンピューティング・ネットワーク・セキュリティ・ストレージは high。ほかは medium

| カテゴリ | 対象サービス（新版） | 旧版との差・注意 |
|---|---|---|
| 分析 | Athena、Data Exchange、Data Firehose、EMR、Glue、Kinesis、Lake Formation、MSK、OpenSearch Service、Amazon Quick（旧称 QuickSight）、Redshift | Data Firehose は新版で追加。旧版の Data Pipeline は無い |
| アプリケーション統合 | AppFlow、AppSync、EventBridge、Amazon MQ、SNS、SQS、Step Functions | — |
| コスト管理 | Budgets、Cost and Usage Report、Cost Explorer、Savings Plans | — |
| コンピューティング | Batch、EC2、EC2 Auto Scaling、Elastic Beanstalk、Outposts、Serverless Application Repository、VMware Cloud on AWS、Wavelength | — |
| コンテナ | ECR、ECS、ECS Anywhere、EKS、EKS Anywhere、EKS Distro | — |
| データベース | Aurora、Aurora Serverless、DocumentDB、DynamoDB、ElastiCache、Keyspaces、Neptune、RDS、Redshift | 旧版の QLDB・Timestream は新版に見当たらない |
| 開発者ツール | X-Ray だけ | — |
| フロントエンド | Amplify、API Gateway、Device Farm | Pinpoint は旧版だけ |
| 機械学習 | Comprehend、Lex、Polly、Rekognition、SageMaker AI、Textract、Transcribe、Translate | 旧版の Forecast・Fraud Detector・Kendra は扱いが分からない |
| 管理とガバナンス | Auto Scaling、CloudFormation、CloudTrail、CloudWatch、CLI、Compute Optimizer、Config、Control Tower、Health Dashboard、License Manager、Managed Grafana、Managed Service for Prometheus、マネジメントコンソール、Organizations、Service Catalog、Systems Manager、Trusted Advisor、Well-Architected Tool | Proton は旧版だけの可能性 |
| メディア | Elastic Transcoder、Kinesis Video Streams | — |
| 移行と転送 | Application Migration Service、DataSync、DMS、Snow Family、Transfer Family | Application Discovery Service・Migration Hub は、どちらの版にあるか出典で食い違う |
| ネットワーク | Client VPN、CloudFront、Direct Connect、ELB、Global Accelerator、PrivateLink、Route 53、Site-to-Site VPN、Transit Gateway、VPC | Client VPN と Site-to-Site VPN は新版で別々に載った |
| セキュリティ | Artifact、Audit Manager、ACM、CloudHSM、Cognito、Detective、Directory Service、Firewall Manager、GuardDuty、IAM Identity Center、IAM、Inspector、KMS、Macie、Network Firewall、RAM、Secrets Manager、Security Hub、Shield、WAF | — |
| サーバーレス | AppSync、Fargate、Lambda | — |
| ストレージ | Backup、EBS、EFS、FSx（全種類）、S3、S3 Glacier、Storage Gateway | Elastic Disaster Recovery は一覧で確かめられなかった |

**主な対象外（medium）**

| カテゴリ | 対象外のサービス |
|---|---|
| 分析 | CloudSearch |
| アプリケーション統合 | MWAA |
| コンピューティング | Lightsail |
| データベース | RDS on VMware |
| 開発者ツール | Cloud9、CDK、CloudShell、CodeArtifact、CodeBuild、CodeCommit、CodeDeploy、CodeGuru、CodeStar、CodePipeline、Tools and SDKs |
| IoT | すべて |
| 機械学習 | Personalize、DevOps Guru、SageMaker Ground Truth など |
| 管理 | Chatbot、OpsWorks |
| メディア | Elemental、IVS |
| 移行 | Migration Evaluator |
| ネットワーク | App Mesh、Cloud Map |
| その他 | Braket、RoboMaker、Ground Station |

- **注意**：Lightsail・CodeBuild・CodePipeline・Migration Evaluator は、CLF では対象だが SAA では対象外。SAA の問題で正答にしない

## 7. 版とサービスの動き（2022〜2026）

| 日付 | 出来事 | 確度 |
|---|---|---|
| 2022-07-26 | AWS SSO が AWS IAM Identity Center に改名 | high |
| 2022-08-30 | SAA-C03 の提供開始 | medium |
| 2023-08-30 | Kinesis Data Analytics が Amazon Managed Service for Apache Flink に改名 | high |
| 2023-09-19 | CLF-C02 の提供開始 | high |
| 2024-02-01 | パブリック IPv4 アドレスの課金が始まる（使用中かどうかにかかわらず） | high |
| 2024-02-09 | Kinesis Data Firehose が Amazon Data Firehose に改名 | high |
| 2024-03-12〜04-30 | Data Engineer – Associate が始まる。Data Analytics・Database・SAP on AWS の各 Specialty が終わる | high |
| 2024-04-30 | CodeWhisperer が Amazon Q Developer に統合される | high |
| 2024 | 新しい問題の種類（並べ替え・組合せ・事例）を発表。最初の対象は AIF-C01・MLA-C01 | high |
| 2024-05-26 | OpsWorks Stacks がサービス終了 | high |
| 2024-07-25 | S3 Select・CloudSearch・Cloud9・SimpleDB・Forecast・Data Pipeline・CodeCommit が新規受付を停止 | medium |
| 2024-11-12 | Snowcone の販売終了。Snowmobile も 2024 年に終了 | high |
| 2024-12 | Amazon SageMaker が Amazon SageMaker AI に改名 | high |
| 2025-06 | 旧来の Security Hub が Security Hub CSPM に改名 | high |
| 2025-07-15 | 無料利用枠がクレジット制になる（新しいアカウント） | high |
| 2025-07-31 | QLDB のサポート終了 | high |
| 2025-09-30 | SysOps が CloudOps Engineer – Associate（SOA-C03）になる | high |
| 2025-10 | QuickSight が Amazon Quick Suite に発展し、BI の部分は Quick Sight として残る | medium |
| 2025-10-07 | Service Quotas の自動管理（Automatic Management）が一般提供。上限に近づくと通知できる。2025-11 に、使用量に応じて引き上げを自動で申請するモード（Notify and Auto-Adjust。承認は保証されない）が加わる | medium（u31 の検査役の指摘。作成者は WebSearch の上限で未確認） |
| 2025-11-07 | Snowball Edge・Fraud Detector・CodeCatalyst などが新規受付を停止 | high |
| 2025-11-24 | CodeCommit が一般提供に戻る | high |
| 2025-12-02 | サポートプランを改定。新しい Security Hub が一般提供になる | high |
| 2025-12-15 | 金庫（vault）を使う旧来の Amazon Glacier が新規受付を停止 | high |
| 2026-03-31 | Machine Learning – Specialty が終了 | high |
| 2026-04 | S3 が新しい汎用バケット（と、SSE-C のオブジェクトが無いアカウントの既存バケット）で SSE-C を既定でブロック。使うにはバケットの既定の暗号化の設定で許可する（告知では 2026-04-06 から順に適用） | high |
| 2026-04-30 | App Runner・Audit Manager が新規受付を停止 | high |
| 2026-05-31 | CloudTrail Lake が新規受付を停止 | high |
| 2026-06-23 | 資格の更新の新しい道「Maintain」がオープンベータで始まる | high |
| 2026-07-27 | AWS Shield Advanced の「自動アプリケーションレイヤー DDoS 緩和」を、AWS WAF の Anti-DDoS マネージドルールグループ（AWSManagedRulesAntiDDoSRuleSet）へ移すと告知。2026-10 から自動の移行、旧機能は 2027-01 に終了予定（終了日は当初の告知・報道で 2027-01-01。検査役は 2026-09-14 の改訂で 2027-01-29 と報告。どちらも 2027-01 なので、アプリでは「2027 年 1 月」と書く） | high |
| 2026-07-30 | Kendra・Amazon Q Business・Bedrock Agents（Classic）・Cognito Sync・Simple AD が新規受付を停止 | medium（非公式の報道） |
| 2026-09-01 | SAP-C03・DVA-C03・MLA-C02 を告知。SAA は対象外 | high |
| 2026-09-29 | AI Business Strategist のベータ開始（英語・日本語） | high |
| 2026-09-30 | App Mesh のサポート終了 | high |
| 2026-10-07 | Proton のサポート終了 | high |
| 2026-10-30 | Pinpoint のサポート終了（予定） | high |
| 2026-11-17 | SAP-C03 の提供開始（SAP-C02 は 11-16 まで） | high |
| 2026-12-01 | DVA-C03 の提供開始 | high |
| 2026-12-31 | CLF のイタリア語・ドイツ語版、SAA のイタリア語版が終了。Advanced Networking – Specialty の最終受験日 | high |
| 2027-01-01 | 旧サポートプラン（Developer・Business・Enterprise On-Ramp）が終了 | high |

## 8. 改名・終了・受付停止したサービスの扱い

| サービス | 状態（2026-10-19） | 試験の一覧での扱い | アプリでの扱い | 確度 |
|---|---|---|---|---|
| AWS IAM Identity Center | 改名（旧称 AWS SSO） | CLF・SAA | 新しい名前で出し、旧称を添える | high |
| Amazon Data Firehose | 改名（旧称 Kinesis Data Firehose） | SAA | 同上 | high |
| Amazon SageMaker AI | 改名（2024-12） | CLF・SAA | 新しい名前で出す | high |
| Amazon Quick Sight | QuickSight が Quick Suite の一部になった。「Amazon Quick」への改名の日付は確かめられていない | CLF は Quick Sight、SAA は Amazon Quick と表記 | 「Amazon Quick Sight（旧称 Amazon QuickSight）」と書き、注記する | medium |
| Amazon Q Developer | CodeWhisperer を統合 | CLF（Amazon Q として） | 新しい名前で出す | high |
| AWS Security Hub | 旧来のものは Security Hub CSPM に改名。新しい Security Hub は 2025-12 に一般提供 | CLF・SAA | 「GuardDuty などの検出結果をまとめる」と教え、名前の変化を添える | high |
| AWS CodeCommit | 2024-07 に新規受付を停止し、2025-11-24 に一般提供へ戻った | CLF・SAA とも一覧の外 | 「廃止」と書かない。出題の中心にはしない | high |
| AWS Cloud9 | 2024-07-25 から新規受付を停止 | 一覧の外 | 扱わない | medium |
| AWS CodeStar | 2024-07-31 にサービス終了（確かめ役の知識） | 一覧の外 | 扱わない | low |
| Amazon QLDB | 2025-07-31 にサポート終了 | SAA の旧版だけ | 正答にしない | high |
| AWS OpsWorks | 2024-05-26 に終了 | SAA の対象外 | 扱わない | high |
| AWS Snow Family | Snowcone・Snowmobile は終了。Snowball Edge は 2025-11-07 から新規受付を停止 | CLF は出典で食い違う。SAA の新版にはある | 「物理デバイスで運ぶ」を正答にしない。DataSync・Direct Connect・Data Transfer Terminal を教え、帯域と日数の計算で判断させる | high |
| Amazon Glacier（金庫型の旧来のサービス） | 2025-12-15 から新規受付を停止 | — | S3 Glacier の各ストレージクラスは変わらない。ストレージクラスとして教える | high |
| Data Pipeline・Forecast・CloudSearch | 2024-07-25 から新規受付を停止 | SAA の旧版、または対象外 | 正答にしない | medium |
| Amazon Fraud Detector | 2025-11-07 から新規受付を停止 | SAA の旧版。CLF では対象外 | 正答にしない | high |
| AWS App Runner | 2026-04-30 から新規受付を停止（移行先は Amazon ECS Express Mode） | CLF では対象外 | 正答にしない | high |
| AWS Audit Manager | 2026-04-30 から新規受付を停止（代わりは AWS Config の適合パック） | CLF（2.2 の例）・SAA | 用語として説明はするが、新しく作る構成の正答にはしない | high |
| CloudTrail Lake | 2026-05-31 から新規受付を停止（証跡〈Trails〉と Insights は変わらない） | — | 正答にしない | high |
| Kendra・Q Business・Bedrock Agents・Cognito Sync・Simple AD | 2026-07-30 から新規受付を停止 | Kendra は版によって食い違う | 正答にしない | medium |
| App Mesh・Proton・Pinpoint | サポート終了（2026-09-30・10-07・10-30） | SAA の旧版、または対象外 | 扱わない | high |
| Amazon Elastic Transcoder | 2025-11-13 に提供終了とされる（確かめ役の知識・未確認） | SAA の新版の一覧に残っている | 正答にしない（移行先は MediaConvert） | low |
| VMware Cloud on AWS | 2024-04-30 で AWS による再販が終了（確かめ役の知識） | SAA | 出題しない | low |
| Timestream for LiveAnalytics | 2025 年に新規受付を停止したとみられる | SAA の旧版 | 出題しない | low |
| Shield Advanced の自動アプリケーションレイヤー DDoS 緩和 | 2027-01 に終了予定。後継は AWS WAF の Anti-DDoS マネージドルールグループで、WAF のドキュメントは「HTTP フラッド対策の既定になり、L7 の自動緩和に代わる」とする | SAA（Shield Advanced の特典として出ることがある） | 正答にしない。「分散した HTTP フラッドを人の手なしで緩和＝L7 の自動緩和（いまは Anti-DDoS マネージドルールグループ。旧：Shield Advanced の自動緩和）」と対応づけて教える | high |
| サポートプラン | 2025-12 に改定。いまは Basic・Business Support+・Enterprise Support・Unified Operations。旧プランは 2027-01-01 に終了 | CLF 4.3（いまの HTML は新しい体系） | 新しい体系を主にし、新旧の対応表で旧名でも答えられるようにする | high |
| 無料利用枠 | 2025-07-15 からクレジット制 | CLF 4.1 | 新旧の違いを説明する。金額は「変わる」と添える | high |
| パブリック IPv4 アドレス | 2024-02-01 から課金 | CLF 4.1・SAA 4.4 | 「何に料金がかかるか」の題材にする（金額は問わない） | high |

**用語の状態の管理方針**（version 担当の調査役の提案を採用）
- 用語ごとに「状態（提供中／新規受付なし／終了）」と「確かめた日」を持たせる
- 改名したサービスは、新しい名前を主にして旧称を添える

**数値の扱い**
- 時期によって変わる数（リージョン・AZ・エッジロケーションの数、割引率など）は、正答に使わない
- 変わらない決まりは使ってよい。例：
  - AZ どうしは 100 km 以内
  - S3 の耐久性の設計値
  - Lambda の最大実行時間 15 分
  - SQS の保持期間は最長 14 日
  - RDS の自動バックアップは最大 35 日
  - 確度：ja の調査役が見た公式の抜粋と、確かめ役の知識による

**見直しの時期**：AWS の製品ライフサイクルの告知は四半期ごと（2025-10・2026-03・2026-06・2026-09）に出ている。告知のたびにこの表を見直す

## 9. 日本語の表記方針

**基本のルール**
- 英字とカナ・漢字の間には半角スペースを入れる。例：NAT ゲートウェイ、ネットワーク ACL、IAM ロール、マルチ AZ（high）
- サービス名・製品名は英語のまま書く。例：Savings Plans、Application Load Balancer、Business Support+（high）
- 試験名は英語の正式名を主にする。例：AWS Certified Cloud Practitioner (CLF-C02)。和名（AWS 認定 クラウドプラクティショナー）は別名にする（high。和名を主にするかは未確認）
- 長音の付け方（medium）
  - 語末に長音を付ける：アベイラビリティーゾーン（high）、レイテンシー、サーバー、ユーザー、ポリシー
  - 語末に長音を付けない：ディザスタリカバリ、セキュリティ、キャパシティ
  - 「インターフェース」ではなく「インターフェイス」

**分野ごとの表記**

| 分野 | 主表記（別表記） | 確度 |
|---|---|---|
| 責任共有モデル | クラウドのセキュリティ（AWS の責任）／クラウド内のセキュリティ（お客様の責任） | high |
| Well-Architected の柱 | 運用上の優秀性（別名：オペレーショナルエクセレンス。旧訳：運用性）・セキュリティ・信頼性・パフォーマンス効率・コスト最適化・持続可能性 | high |
| AWS CAF | パースペクティブ（視点）、人員（人材）。フェーズは英語を併記する（Envision・Align・Launch・Scale：構想・調整・立ち上げ・スケール） | high（フェーズは medium） |
| 移行の 7R | リホスト（リフトアンドシフト）・リプラットフォーム・再購入・リファクタリング・再配置・保持・リタイア。英語名を併記する | medium |
| EC2 の購入オプション | オンデマンドインスタンス・リザーブドインスタンス・Savings Plans・スポットインスタンス・専有ホスト（Dedicated Hosts）・ハードウェア専有インスタンス（Dedicated Instances） | high |
| ELB | Application Load Balancer などは英語。リスナー・ターゲットグループ・ヘルスチェック | high |
| Auto Scaling | Auto Scaling グループ・希望する容量・ターゲット追跡スケーリング・ステップスケーリング・予測スケーリング | medium |
| VPC | インターネットゲートウェイ・NAT ゲートウェイ・ルートテーブル・ゲートウェイエンドポイント・インターフェイスエンドポイント・VPC ピアリング接続・仮想プライベートゲートウェイ | medium |
| Route 53 | シンプル・加重・レイテンシーに基づく・フェイルオーバー・位置情報・地理的近接性・複数値回答・IP ベースのルーティング | medium |
| S3 | Glacier 系・Intelligent-Tiering・Express One Zone は英語。Standard 系は「S3 Standard」「S3 Standard-IA」「S3 One Zone-IA」を主にし、「S3 標準」「S3 標準 - 低頻度アクセス」を読みとして併記する | medium |
| EBS | 汎用 SSD・プロビジョンド IOPS SSD・スループット最適化 HDD・Cold HDD | medium |
| RDS | マルチ AZ 配置（マルチ AZ DB インスタンスの配置／マルチ AZ DB クラスター）・リードレプリカ・自動バックアップ・ポイントインタイムリカバリ（PITR） | medium |
| DynamoDB | オンデマンドキャパシティモード・プロビジョンドキャパシティモード・グローバルテーブル・結果整合性のある読み込み・強力な整合性のある読み込み | medium |
| SQS | 標準キュー・FIFO キュー・可視性タイムアウト・デッドレターキュー・ロングポーリング | medium |
| 災害対策 | バックアップと復元・パイロットライト・ウォームスタンバイ・マルチサイトアクティブ/アクティブ。総称は「災害対策（DR）」と「ディザスタリカバリ」の両方が公式で使われている | high |
| RTO・RPO | 目標復旧時間（RTO）・目標復旧時点（RPO）（AWS の日本語版での一字一句は確かめていない） | medium |
| 料金 | AWS 料金見積りツール（AWS Pricing Calculator）・一括請求・管理アカウント・メンバーアカウント | high |
| Trusted Advisor | コスト最適化・パフォーマンス・セキュリティ・耐障害性・サービスの制限・運用上の優秀性 | high |
| 可用性 | 高可用性・耐障害性・レジリエント・疎結合。「耐障害性」は Fault tolerance と Resilience の両方の訳に使われるので、英語を併記する | medium |
| 確かめていない用語 | KMS の鍵の種類、S3 の Transfer Acceleration・署名付き URL・オブジェクトロック・パブリックアクセスのブロック、CloudFront の OAC、Elasticity（伸縮性／弾力性）、RI の種類と支払い方法、Aurora の用語、責任共有モデルの統制の分類。いずれも英語を併記する | low |

**いまのコードで直すところ**（提案）
- `src/data/units.ts` の `DOMAINS`
  - CLF-1：「クラウドの概念」→「クラウドのコンセプト」
  - CLF-4：「請求、料金、サポート」→「請求、料金、およびサポート」
  - SAA-2：「弾力性に優れた〜」→「レジリエントなアーキテクチャの設計」（旧訳は別名に）
  - SAA-3：「高性能な〜」→「高パフォーマンスなアーキテクチャの設計」（旧訳は別名に）
  - `STAGES` は 9 段に直す（10 章）
- `src/figures/specs.ts`
  - `KinesisPipeline`：「Amazon QuickSight」→「Amazon Quick Sight」
  - `S3Lifecycle`：「S3 標準」「S3 標準-IA」→「S3 Standard」「S3 Standard-IA」
  - `TransferTimeCalc`：「Snowball Edge で運ぶ」に新規受付停止の注記を付け、DataSync・Direct Connect・Data Transfer Terminal を先に出す
  - `MultiAzVsReplica`：「スタンバイは読み取りに使えない」は、マルチ AZ DB インスタンスの配置に限る。マルチ AZ DB クラスターでは、リーダー 2 台が読み取りに使える
- `tests/validate.test.ts` の `SPELLING` に足す候補
  - インターフェース → インターフェイス
  - レイテンシ（語末の長音なし）→ レイテンシー
  - 旧称と書いていない「QuickSight」→ Quick Sight

## 10. 学習ロードマップ（単元構成）

### 10.1 ステージ（上から下へ一本の道）

| ステージ | 名前 | 単元 | 対象 | 主な分野 |
|---|---|---|---|---|
| 1 | クラウドの基本 | u01〜u05 | CLF・SAA | CLF-1・CLF-3 |
| 2 | セキュリティの基本 | u06〜u10 | CLF・SAA | CLF-2・SAA-1 |
| 3 | コンピューティングとストレージ | u11〜u15 | CLF・SAA | CLF-3 |
| 4 | データベース・ネットワーク・運用 | u16〜u19 | CLF・SAA | CLF-3 |
| 5 | 連携・分析・料金・サポート（**CLF のゴール**） | u20〜u24 | CLF・SAA | CLF-3・CLF-4 |
| 6 | セキュアな設計 | u25〜u29 | SAA | SAA-1 |
| 7 | 止まらない設計 | u30〜u32 | SAA | SAA-2 |
| 8 | 速い設計 | u33〜u37 | SAA | SAA-3 |
| 9 | 安い設計（**SAA のゴール**） | u38〜u40 | SAA | SAA-4 |

- 各ステージの最後に確認テストを置く。問題 ID は `q-sN-NNN` で、1 ステージ 10 問以上。ステージは 9 つなので、N は 1 桁（s1〜s9）で足りる。いまの検証の正規表現 `s\d` のままでよい
- 共通の単元（ステージ 1〜5）では、問題を 2 種類に分けて作る。1 つの問題を両方のレベルに付けない（模試の難しさがぶれないように）
  - CLF 向け：`levels: ["CLF"]`。用語と用途の判断を問う
  - SAA 向け：`levels: ["SAA"]`。構成を選ぶシナリオを問う
- u24（サポート）は SAA の問題を作りにくい。そこで Trusted Advisor・AWS Health・Service Quotas の 5 問にして、検証の最低数を満たす

### 10.2 単元ごとの問題数

| 単元 | 題名 | CLF | SAA | 問題の分野の内訳（CLF／SAA） |
|---|---|---|---|---|
| u01 | クラウドとは | 26 | 5 | CLF-1 20・CLF-3 6／SAA-2 5 |
| u02 | クラウドの経済性 | 28 | 5 | CLF-1 28／SAA-4 5 |
| u03 | AWS のグローバルインフラ | 22 | 8 | CLF-3 18・CLF-1 4／SAA-2 6・SAA-1 2 |
| u04 | AWS Well-Architected フレームワーク | 28 | 6 | CLF-1 28／SAA-2 3・SAA-4 3 |
| u05 | クラウド導入と移行 | 30 | 6 | CLF-1 24・CLF-3 6／SAA-3 3・SAA-4 3 |
| u06 | 責任共有モデル | 26 | 5 | CLF-2／SAA-1 |
| u07 | IAM の基本 | 30 | 8 | CLF-2／SAA-1 |
| u08 | 認証情報・シングルサインオン・フェデレーション | 22 | 6 | CLF-2／SAA-1 |
| u09 | 守るためのセキュリティサービス | 30 | 8 | CLF-2／SAA-1 |
| u10 | 暗号化・ログ・コンプライアンス | 30 | 8 | CLF-2／SAA-1 |
| u11 | Amazon EC2 の基本 | 15 | 8 | CLF-3／SAA-3 |
| u12 | コンテナとサーバーレス | 15 | 8 | CLF-3／SAA-2 |
| u13 | ロードバランサーと Auto Scaling の入門 | 16 | 8 | CLF-3 12・CLF-1 4／SAA-2 |
| u14 | Amazon S3 の基本 | 16 | 8 | CLF-3／SAA-3 4・SAA-4 4 |
| u15 | ブロック・ファイルストレージとバックアップ | 15 | 8 | CLF-3／SAA-3 |
| u16 | データベースのサービス | 18 | 8 | CLF-3／SAA-3 |
| u17 | VPC の基本 | 20 | 8 | CLF-3 15・CLF-2 5／SAA-1 |
| u18 | DNS・コンテンツ配信・ハイブリッド接続 | 15 | 8 | CLF-3／SAA-3 |
| u19 | AWS の操作と運用管理 | 20 | 6 | CLF-3 14・CLF-2 6／SAA-2 |
| u20 | アプリ連携・開発者ツール・その他のサービス | 16 | 5 | CLF-3／SAA-2 |
| u21 | データ分析と AI/ML のサービス | 18 | 5 | CLF-3／SAA-3 3・SAA-2 2 |
| u22 | 料金のしくみと購入オプション | 22 | 8 | CLF-4／SAA-4 |
| u23 | コスト管理と請求 | 18 | 6 | CLF-4／SAA-4 |
| u24 | サポートと技術リソース | 18 | 5 | CLF-4／SAA-2 3・SAA-4 2 |
| u25 | IAM ポリシーと権限の設計 | — | 28 | SAA-1 |
| u26 | マルチアカウントと ID 連携 | — | 26 | SAA-1 |
| u27 | VPC のセキュアな設計 | — | 28 | SAA-1 |
| u28 | アプリケーションの保護 | — | 26 | SAA-1 |
| u29 | データの暗号化と保護 | — | 28 | SAA-1 |
| u30 | 疎結合とイベント駆動 | — | 34 | SAA-2 |
| u31 | 高可用性とスケーリング | — | 38 | SAA-2 |
| u32 | バックアップと災害対策 | — | 34 | SAA-2 |
| u33 | 高性能なストレージ | — | 20 | SAA-3 |
| u34 | 高性能なコンピューティング | — | 20 | SAA-3 |
| u35 | 高性能なデータベースとキャッシュ | — | 22 | SAA-3 |
| u36 | ネットワークの性能とエッジ | — | 20 | SAA-3 |
| u37 | データの取り込みと分析 | — | 22 | SAA-3 |
| u38 | ストレージとデータベースのコスト最適化 | — | 28 | SAA-4 |
| u39 | コンピューティングのコスト最適化 | — | 30 | SAA-4 |
| u40 | ネットワークのコスト最適化 | — | 26 | SAA-4 |
| **合計** | | **514** | **594** | 演習 1,108 問 |

- 確認テストは 9 ステージ × 10 問 ＝ 90 問。**全体で約 1,200 問**（演習 1,108 問＋確認テスト 90 問）
- いまの検証の最低数をすべて満たす
  - 共通の単元：CLF 15 問以上・SAA 5 問以上
  - SAA だけの単元：20 問以上
  - 複数選択：単元ごとに 2 問以上（目安は全体の 15% 前後）
- 難易度の目安：難 1 が 30%、難 2 が 45%、難 3 が 25%。CLF 向けは難 1〜2、SAA 向けは難 2〜3 を中心にする

### 10.3 分野ごとの合計（試験の配点との対応）

CLF（514 問）

| 分野 | 配点 | 問題数 | 割合 | 模試 1 回の出題数 | 重ならずに作れる模試の回数 |
|---|---|---|---|---|---|
| CLF-1 クラウドのコンセプト | 24% | 108 | 21.0% | 16 | 約 6.7 回 |
| CLF-2 セキュリティとコンプライアンス | 30% | 149 | 29.0% | 19 | 約 7.8 回 |
| CLF-3 クラウドテクノロジーとサービス | 34% | 199 | 38.7% | 22 | 約 9.0 回 |
| CLF-4 請求、料金、およびサポート | 12% | 58 | 11.3% | 8 | 約 7.3 回 |

- CLF-3 は、タスクが 8 つあり対象サービスも広い。そのうえ単元ごとの最低数（15 問）があるので、練習用の問題は配点よりやや多くなる
- 模擬試験は分野の割合どおりに抽選するので、本番の配点はそのまま再現できる（`buildMock` の計算で 16・19・22・8 問）

SAA（594 問）

| 分野 | 配点 | 問題数 | 割合 | 模試 1 回の出題数 | 重ならずに作れる模試の回数 |
|---|---|---|---|---|---|
| SAA-1 セキュア | 30% | 181 | 30.5% | 19 | 約 9.5 回 |
| SAA-2 レジリエント | 26% | 152 | 25.6% | 17 | 約 8.9 回 |
| SAA-3 高パフォーマンス | 24% | 146 | 24.6% | 16 | 約 9.1 回 |
| SAA-4 コスト最適化 | 20% | 115 | 19.4% | 13 | 約 8.8 回 |

### 10.4 模擬試験

| | CLF-C02 | SAA-C03 |
|---|---|---|
| 問題数・時間 | 65 問・90 分 | 65 問・130 分 |
| 1 問あたりの時間 | 約 1.4 分 | 2 分 |
| 合格の目安（アプリ） | 正答率 70% | 正答率 72% |
| 分野ごとの出題数 | 16・19・22・8 | 19・17・16・13 |

- 本番は換算点（CLF 700 点・SAA 720 点）で、採点されない 15 問を含む。アプリでは 65 問すべてを採点し、正答率を目安にする
- 機能：見直しのフラグ・問題の一覧・中断と再開、結果に分野別の成績
- 短い練習用として「ミニ模試」を足してもよい。1 問あたりの時間を本番と同じにして、20 問なら CLF 28 分・SAA 40 分

### 10.5 用語辞典

- 用語の候補は、40 単元で延べ約 600 個（1 単元 10〜19 個）
- 単元をまたぐ重複は約 70 個ある（例：セキュリティグループ、NAT ゲートウェイ、Direct Connect、リードレプリカ）。これを除くと、見出しは**約 530 個**の見込み。内訳はサービスが約 180、用語が約 350
- レッスン 1 つに用語カードを 6 個以上置く。用語辞典はそのカードを検索する
- 用語ごとに「状態」と「確かめた日」を持たせる（8 章）

## 11. 未解決の論点（つながる環境で確かめる）

1. **対象サービスの一覧を 1 項目ずつ照合する。** 対象は CLF・SAA のいまの HTML
   - CLF で食い違うもの：MemoryDB・Keyspaces・Kendra・AppSync・Snow Family・DataSync・Audit Manager・MSK・Data Exchange・Billing Conductor・Local Zones・Wavelength
   - SAA の新版で有無が分からないもの：Kendra・Forecast・Fraud Detector・Pinpoint・Proton・Application Discovery Service・Migration Hub・Data Pipeline・QLDB・Timestream
2. **CLF の本番の問題が、新旧どちらのサポートプランの名前で出るか。** HTML の改訂日と、問題プールが切り替わった時期が分からない。当面は新旧の両方の名前で答えられるようにする
3. **試験ガイドの細かい点が新版で変わったか。**
   - CLF Task 1.3 の例に、いまも Snowball が入っているか
   - CLF Task 3.2 に、いまも Local Zones・Wavelength が入っているか
   - 規模の経済は、CLF Task 1.1 と 1.4 のどちらにあるか
   - SAA Task 4.2 から Snowball Edge が消えたか
   - SAA-C03 の改訂履歴ページ（版の番号と日付）
4. **Amazon Quick Suite が「Amazon Quick」に改名された日付と、試験での表記**
5. **2026-07-30 の新規受付停止の公式の告知**（Kendra・Q Business・Bedrock Agents・Cognito Sync・Simple AD）
6. **確かめ役の知識だけの点**（Elastic Transcoder・VMware Cloud on AWS・Timestream for LiveAnalytics の状態）
7. **2026 年に円の受験料が見直されたか。** 見直しの月が「4 月」と「5 月」で食い違っている
8. **SAA で受けられる言語の完全な一覧**（ドイツ語・インドネシア語が入るか）
9. **公式の日本語訳が確かめられていない用語**（9 章の表で確度 low としたもの）
10. **再受験の待機期間**（従来は 14 日）と、「Maintain」とゲーム形式の更新の関係
11. **CLF-C03・SAA-C04 の告知**。coming-soon ページを、四半期ごとに見る

## 12. 出典（URL と確度）

試験（公式）
- https://aws.amazon.com/certification/certified-cloud-practitioner/ ：CLF の形式・言語・受験料（high）
- https://docs.aws.amazon.com/aws-certification/latest/cloud-practitioner-02/cloud-practitioner-02.html ：CLF の試験ガイド（high）
- https://docs.aws.amazon.com/aws-certification/latest/cloud-practitioner-02/cloud-practitioner-02-domain1.html 〜 domain4.html ：CLF のタスク（high）
- https://docs.aws.amazon.com/aws-certification/latest/cloud-practitioner-02/clf-02-in-scope-services.html ：CLF の対象サービス（medium）
- https://docs.aws.amazon.com/aws-certification/latest/cloud-practitioner-02/clf-02-out-of-scope-services.html ：CLF の対象外サービス（medium）
- https://docs.aws.amazon.com/aws-certification/latest/examguides/clf-02-in-scope-services.html ：CLF の対象サービス（もう 1 つの系統）（medium）
- https://docs.aws.amazon.com/aws-certification/latest/cloud-practitioner-02/clf-technologies-concepts.html ：技術と概念の一覧（medium）
- https://docs.aws.amazon.com/pdfs/aws-certification/latest/cloud-practitioner-02/cloud-practitioner-02.pdf ：CLF の試験ガイド PDF（high）
- https://docs.aws.amazon.com/ja_jp/aws-certification/latest/cloud-practitioner-02/cloud-practitioner-02.pdf ：日本語の分野名（medium）
- https://d1.awsstatic.com/training-and-certification/docs-cloud-practitioner/AWS-Certified-Cloud-Practitioner_Exam-Guide.pdf ：2023 年版の試験ガイド（high）
- https://aws.amazon.com/blogs/training-and-certification/coming-soon-updates-to-aws-certified-cloud-practitioner-exam/ ：C01 から C02 への切り替え（high）
- https://aws.amazon.com/certification/certified-solutions-architect-associate/ ：SAA の形式・言語・受験料（high）
- https://docs.aws.amazon.com/aws-certification/latest/examguides/solutions-architect-associate-03.html ：SAA の試験ガイド（high）
- https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03.html ：SAA の試験ガイド（high）
- https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03-domain1.html 〜 domain4.html ：SAA のタスク（high〜medium）
- https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/saa-03-in-scope-services.html ：SAA の対象サービス（新版）（medium）
- https://docs.aws.amazon.com/aws-certification/latest/examguides/saa-03-in-scope-services.html ：SAA の対象サービス（旧版）（medium）
- https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/saa-03-out-of-scope-services.html ：SAA の対象外サービス（medium）
- https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/saa-service-mentions.html ：問題文でのサービス名の書き方（high）
- https://docs.aws.amazon.com/pdfs/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03.pdf ：SAA の試験ガイド PDF（high）
- https://docs.aws.amazon.com/ja_jp/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03.pdf ：日本語の分野名（medium）
- https://d1.awsstatic.com/training-and-certification/docs-sa-assoc/AWS-Certified-Solutions-Architect-Associate_Exam-Guide.pdf ：v1.1 の試験ガイド（medium）
- https://aws.amazon.com/blogs/training-and-certification/aws-certified-solutions-architect-associate-exam-updated-to-align-with-latest-trends-and-innovations/ ：SAA-C03 への更新（medium）
- https://docs.aws.amazon.com/aws-certification/latest/examguides/aws-certification-exam-guides.html ：試験ガイドの一覧（high）
- https://aws.amazon.com/certification/coming-soon/ ：改訂の予定（high）
- https://aws.amazon.com/certification/policies/before-testing/ ：円の価格表（high）
- https://aws.amazon.com/certification/faqs/ ：よくある質問（high）
- https://aws.amazon.com/certification/recertification/ ：再認定（medium）
- https://aws.amazon.com/blogs/training-and-certification/a-new-way-to-keep-your-aws-certification-current/ ：Maintain（high）
- https://aws.amazon.com/blogs/training-and-certification/september-2026-new-offerings/ ：2026-09 の改訂の告知（high）
- https://aws.amazon.com/blogs/training-and-certification/aws-certification-new-exam-question-types ：新しい問題の種類（high）
- https://aws.amazon.com/blogs/training-and-certification/big-news-aws-expands-ai-certification-portfolio-and-updates-security-certification/ ：AI 系の資格と Security の改訂（high）
- https://aws.amazon.com/blogs/training-and-certification/aws-certification-retirements-and-launches ：2024 年の終了と新設（high）
- https://docs.aws.amazon.com/aws-certification/latest/sysops-administrator-associate-03/soa-03-revisions.html ：版のまま範囲を更新する例（medium）

サービスの状態（公式が中心）
- https://docs.aws.amazon.com/awssupport/latest/user/support-plans-eos.html ：旧サポートプランの終了（high）
- https://docs.aws.amazon.com/awssupport/latest/user/aws-support-plans.html ：いまのサポートプラン（high）
- https://aws.amazon.com/premiumsupport/pricing/ ：サポートの料金（high）
- https://aws.amazon.com/blogs/aws/new-and-enhanced-aws-support-plans-add-ai-capabilities-to-expert-guidance ：サポートプランの改定（high）
- https://aws.amazon.com/about-aws/whats-new/2025/07/aws-free-tier-credits-month-free-plan/ ：無料利用枠のクレジット制（high）
- https://aws.amazon.com/blogs/aws/new-aws-public-ipv4-address-charge-public-ip-insights ：パブリック IPv4 アドレスの課金（high）
- https://aws.amazon.com/about-aws/whats-new/2022/07/aws-single-sign-on-aws-sso-now-aws-iam-identity-center ：IAM Identity Center への改名（high）
- https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/service-rename.html ：Amazon Q Developer への改名（high）
- https://aws.amazon.com/blogs/aws/introducing-the-next-generation-of-amazon-sagemaker-the-center-for-all-your-data-analytics-and-ai ：SageMaker AI への改名（high）
- https://docs.aws.amazon.com/ja_jp/quicksuite/latest/userguide/what-is.html ：Quick Suite（medium）
- https://aws.amazon.com/about-aws/whats-new/2025/12/security-hub-near-real-time-risk-analytics/ ：新しい Security Hub（high）
- https://aws.amazon.com/blogs/storage/aws-snow-device-updates ：Snow の機種の終了（high）
- https://docs.aws.amazon.com/snowball/latest/developer-guide/snowball-edge-availability-change.html ：Snowball Edge の新規受付停止（high）
- https://aws.amazon.com/about-aws/whats-new/2025/10/aws-service-availability/ ：2025-10 の告知（high）
- https://aws.amazon.com/about-aws/whats-new/2026/03/aws-service-availability ：2026-03 の告知（high）
- https://aws.amazon.com/about-aws/whats-new/2026/09/aws-service-availability/ ：2026-09 の告知（high）
- https://docs.aws.amazon.com/general/latest/gr/maintenance_services.html ：メンテナンス中のサービスの一覧（high）
- https://docs.aws.amazon.com/general/latest/gr/sunset_services.html ：終了予定のサービスの一覧（high）
- https://docs.aws.amazon.com/amazonglacier/latest/dev/vault-operations.html ：旧来の Amazon Glacier（high）
- https://docs.aws.amazon.com/AmazonS3/latest/userguide/default-s3-c-encryption-setting-faq.html ：S3 の SSE-C を新しいバケットで既定でブロック（2026-04。high）
- https://aws.amazon.com/blogs/storage/advanced-notice-amazon-s3-to-disable-the-use-of-sse-c-encryption-by-default-for-all-new-buckets-and-select-existing-buckets-in-april-2026 ：同じ変更の事前告知（AWS Storage Blog。high）
- https://www.infoq.com/news/2024/07/aws-kill-qldb ：QLDB の終了（high）
- https://infoq.com/news/2025/12/aws-codecommit-ga ：CodeCommit の一般提供への復帰（high）
- https://docs.aws.amazon.com/opsworks/latest/userguide/gettingstarted-cookbooks-next-steps.html ：OpsWorks の終了（high）
- https://dev.classmethod.jp/en/articles/aws-service-lifecycle-summary-20260630/ ：2026-07-30 の新規受付停止（非公式・medium）

日本語の表記
- https://docs.aws.amazon.com/ja_jp/wellarchitected/latest/framework/wellarchitected-framework.pdf ：Well-Architected の柱（high）
- https://docs.aws.amazon.com/ja_jp/whitepapers/latest/overview-aws-cloud-adoption-framework/people-perspective.html ：CAF のパースペクティブ（high）
- https://docs.aws.amazon.com/ja_jp/prescriptive-guidance/latest/large-migration-guide/large-migration-guide.pdf ：移行の 7R（medium）
- https://docs.aws.amazon.com/ja_jp/wellarchitected/latest/framework/rel_planning_for_recovery_disaster_recovery.html ：災害対策の 4 つの戦略（high）
- https://aws.amazon.com/jp/about-aws/global-infrastructure/regions_az/ ：リージョンと AZ（high）
- https://docs.aws.amazon.com/ja_jp/Route53/latest/DeveloperGuide/routing-policy-simple.html ：Route 53 のルーティング（medium）
- https://docs.aws.amazon.com/ja_jp/AmazonS3/latest/userguide/glacier-storage-classes.html ：S3 Glacier のストレージクラス（medium）
- https://docs.aws.amazon.com/ja_jp/pricing-calculator/latest/userguide/what-is-pricing-calculator.html ：AWS 料金見積りツール（high）
- https://docs.aws.amazon.com/ja_jp/awssupport/latest/user/trusted-advisor-check-reference.html ：Trusted Advisor のカテゴリ（high）
- https://docs.aws.amazon.com/ja_jp/vpc/latest/userguide/vpc-ug.pdf ：VPC の用語（medium）
- https://docs.aws.amazon.com/ja_jp/AWSEC2/latest/UserGuide/dedicated-hosts-overview.html ：専有ホスト（high）
- https://docs.aws.amazon.com/ja_jp/amazondynamodb/latest/developerguide/globaltables_HowItWorks.html ：DynamoDB グローバルテーブル（medium）
- https://docs.aws.amazon.com/ja_jp/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dg.pdf ：SQS の用語（medium）
- https://docs.aws.amazon.com/ja_jp/ebs/latest/userguide/ebs-ug.pdf ：EBS のボリュームタイプ（medium）
- https://aws.amazon.com/jp/blogs/news/new-and-enhanced-aws-support-plans-add-ai-capabilities-to-expert-guidance/ ：新しいサポートプランの日本語表記（high）

非公式（誤情報の記録と補助）
- https://note.com/ren_webstep/n/ne77c73c243d4 ：「SAA-C03 は 2026-09 の改定の対象外」（medium）
- https://www.citadelcloudmanagement.com/blog/saa-c04-vs-saa-c03-what-changed-and-how-to-prepare ：SAA-C04 を現行とする誤情報（low。記録だけ）
- https://tutorsbot.com/blog/aws-certification-2026-changes-september-30-deadline ：「2026-09-30 で旧版終了」とする誤情報（low。記録だけ）

## 補足（図の仕様の検査で確かめたこと・2026-10-19）

図の仕様（`src/figures/specs.ts`）を書くときに、検査役が WebSearch で確かめた点。問題・レッスンでもこの内容に合わせる。

- **サポートプラン（新プラン）の初回応答の目標**：重大なケースで Business Support+ は 30 分、Enterprise Support は 15 分、Unified Operations は 5 分（AWS News Blog「New and enhanced AWS Support plans」）。Unified Operations の 5 分は、AWS Incident Detection and Response を通した重大なケースに限る（公式の脚注）。どのプランも「目標」で、保証ではない
- **Trusted Advisor でベーシック（無料）のプランが使えるチェック**：サービスの制限（クォータ）のすべてと、セキュリティ・耐障害性の一部（耐障害性は AWS STS のグローバルエンドポイントの利用のチェック）。すべてのチェックを使えるのは Business Support+ 以上（公式の check reference）
- **Amazon AppStream 2.0 は 2025-11-06 に Amazon WorkSpaces Applications へ改名**（製品ページは「formerly AppStream 2.0」）。表記は「Amazon WorkSpaces Applications（旧称 Amazon AppStream 2.0）」
- **permission set の日本語**：公式の日本語版でも「アクセス許可セット」「アクセス権限セット」「権限セット」が混在する。アプリでは「アクセス許可セット」に統一し、英語名 permission set を添える
- **AWS SCT**：提供終了の公式告知は見つからなかった。AWS は管理型の DMS Schema Conversion も案内しているが、試験ガイド（CLF 3.4）が SCT を挙げているので SCT で教え、「DMS Schema Conversion でも変換できる」と添える
- **S3 のバケット名**：2026-03 に「アカウントリージョナル名前空間」が出たが、通常のバケット名が全体で一意である決まりは変わらない
- **S3 Glacier Flexible Retrieval**：大量取り出し（Bulk）は 2021-12 から無料。取り出しの料金は取り出し方で変わる
- **NAT ゲートウェイ**：ゾーン単位のほかに、リージョン単位の NAT ゲートウェイ（自動でマルチ AZ に広がる）がある（公式文書「Regional NAT gateways for automatic multi-AZ expansion」）。料金と発表日は未確認
- **検査役の知識で書いた数値（公式の出典は未取得。問題の正答には使わない）**：S3 レプリケーションタイムコントロール（RTC）は新しいオブジェクトの 99.99% を 15 分以内（SLA つき）、Aurora のストレージは 6 つのコピーのうち 2 つを失っても書け 3 つを失っても読める、分散プレイスメントグループは 1 つの AZ で 1 グループあたり動いているインスタンス 7 台まで、マルチパートアップロードの目安は 100 MB 以上、S3 Standard-IA・Glacier Flexible Retrieval・Deep Archive の最低保存期間は 30・90・180 日

## 補足（単元 u20 の検査で確かめたこと・2026-10-19）

- **AWS X-Ray SDK と X-Ray デーモン**：2026-02-25 に保守モード（重大なセキュリティの修正だけ）に入り、2027-02-25 にサポートが終わる。AWS は OpenTelemetry（AWS Distro for OpenTelemetry〈ADOT〉など）への移行を勧めている。X-Ray のサービスとコンソールは続く。レッスン・問題では、計測のライブラリを「OpenTelemetry（ADOT）」と書き、X-Ray SDK は「以前の方法」として添えるだけにする（https://docs.aws.amazon.com/xray/latest/devguide/xray-daemon-eos.html 、https://aws.amazon.com/blogs/mt/announcing-aws-x-ray-sdks-daemon-end-of-support-and-opentelemetry-migration ・high）
- **API Gateway の X-Ray のトレース**：設定で有効にできるのは REST API のステージで、HTTP API には無い（https://docs.aws.amazon.com/xray/latest/devguide/xray-services-apigateway.html 、https://docs.aws.amazon.com/apigateway/latest/developerguide/apigateway-xray.html ・high）
- **Amazon WorkSpaces Secure Browser**：2024-05 に Amazon WorkSpaces Web から改称（https://aws.amazon.com/jp/about-aws/whats-new/2024/05/amazon-workspaces-web-amazon-workspaces-secure-browser/ ・high）。表記は「Amazon WorkSpaces Secure Browser（旧称 Amazon WorkSpaces Web）」
- **Amazon WorkSpaces Applications（旧称 AppStream 2.0）**：主な使い方はアプリの配信だが、デスクトップの表示で配信するモードもある。「アプリだけ」と言い切らず「主にアプリを配信」と書く（検査役の指摘・high）
- **Amazon SNS の FIFO トピック**：メッセージを保管して、あとで再送できる（アーカイブと再生）。受け取る側が取りに来る（プルする）仕組みは無いので、SQS との見分け方は「取りに来るか、押し出すか」で教える（検査役の指摘・high）
- **S3 のイベント通知の送り先**：SNS のトピック・SQS のキュー・Lambda 関数・EventBridge（バケットで送信を有効にする）。Step Functions のステートマシンは直接選べないので、EventBridge のルールのターゲットにする（確かめ役の知識・high）

## 補足（u38 ストレージとデータベースのコスト最適化の検査で確かめたこと・2026-10-19）

- **S3 ライフサイクルルールの既定の最小オブジェクトサイズ**：2024-09 から、ライフサイクルルールは既定で 128 KB 未満のオブジェクトをどのストレージクラスへも移さない（オブジェクトサイズのフィルターで変えられる）。https://aws.amazon.com/about-aws/whats-new/2024/09/amazon-s3-default-minimum-object-size-lifecycle-transition-rules （high。検査役の指摘）
- **ライフサイクルルールで S3 Standard-IA・S3 One Zone-IA へ移せる日数**：作成から 30 日以上たってから。https://docs.aws.amazon.com/AmazonS3/latest/userguide/lifecycle-transition-general-considerations.html （medium。作成者の知識。公式の文言は未取得）
- **Database Savings Plans**：2025-12 に開始。1 年・前払いなしで、1 時間あたりの利用額を約束する。Aurora・RDS・DynamoDB などに、サーバーレスも含めて割引が効く。同じ利用にリザーブドインスタンス・リザーブドキャパシティと重ねて使えない。SAA-C03 はこの仕組みより前の試験なので、試験では RDS ならリザーブドインスタンス、DynamoDB ならリザーブドキャパシティで答える。https://aws.amazon.com/about-aws/whats-new/2025/12/database-savings-plans-savings ・ https://aws.amazon.com/blogs/aws/introducing-database-savings-plans-for-aws-databases/ （high。検査役が WebSearch で確認）
- **RDS のリザーブドインスタンスのサイズの柔軟性**：MySQL・PostgreSQL・MariaDB・Db2・Oracle（BYOL）では、同じインスタンスクラスの種類（例：db.r6g）の中ならサイズを変えても割引が効く（使用量を正規化して換算）。SQL Server と、ライセンス込みの Oracle には無い。https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_WorkingWithReservedDBInstances.html ・ https://aws.amazon.com/about-aws/whats-new/2017/10/amazon-rds-reserved-instances-offer-instance-size-flexibility （high。WebSearch で確認）
- **Aurora Serverless v2 の 0 ACU と自動の一時停止**：2024-11 から。対応するエンジンのバージョンで最小の容量を 0 ACU にすると、利用者の接続が無い間は一時停止し、その間はインスタンスの容量の料金はかからず、ストレージの料金だけになる。再開には 15 秒ほどかかる。https://aws.amazon.com/about-aws/whats-new/2024/11/amazon-aurora-serverless-v2-scaling-zero-capacity ・ https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/aurora-serverless-v2-auto-pause.html （high。WebSearch で確認）
- **DynamoDB のオンデマンドがすぐに対応できる幅**：それまでのピークの 2 倍まで。30 分以内にそれを超えて増えるとスロットリングが起きることがある。https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/on-demand-capacity-mode.html （medium。検査役・作成者の知識。公式の文言は未取得）
- **AMI とスナップショット**：AMI の登録そのものに料金はかからないが、もとになった EBS スナップショットには料金がかかり続ける。登録されている AMI が使っているスナップショットは、先に AMI の登録を解除しないと削除できない。https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/deregister-ami.html （medium。作成者の知識。公式の文言は未取得）
- **Amazon S3 Files**（検査役の指摘：2026-04-07 に、S3 の汎用バケットを NFS でマウントする機能が出た）：作成者は公式の出典を確かめていない（確度 unknown）。試験範囲外なので問題・レッスンでは扱わず、「S3 へ移しただけでは NFS・SMB のファイル共有として使えない」という書き方にとどめた
- **Amazon FSx File Gateway は 2024-10-28 に新規受付を停止**（File Gateway のドキュメント履歴）。S3 ファイルゲートウェイ・ボリュームゲートウェイ・テープゲートウェイは続いている（ボリュームゲートウェイは正答に使ってよい）。AL2 版のゲートウェイ（S3 File Gateway 1.x・Tape Gateway 2.x・Volume Gateway 2.x）は 2026-06-30 までに AL2023 版へ移行が必要という告知があった（出典：https://docs.aws.amazon.com/filegateway/latest/filefsxw/DocumentHistory.html ・ https://docs.aws.amazon.com/filegateway/latest/files3/al2-to-al2023-migration.html ）

## 補足（単元 u28 アプリケーションの保護の検査で確かめたこと・2026-10-19）

- **Shield Advanced の自動アプリケーションレイヤー DDoS 緩和の終了**：AWS Security Blog「AWS Shield Advanced is embracing the AWS WAF Anti-DDoS managed rule group: What changes and how to prepare」（2026-07-27）。2026-07-27〜08-07 にカウントのモードで Anti-DDoS マネージドルールグループを対象のウェブ ACL に追加、2026-10 から自動で切り替え、旧機能は 2027-01 に終了（当初の告知は 2027-01-01。検査役は 2026-09-14 の改訂で、自動の移行が 2026-10-24〜25 ごろから、終了が 2027-01-29 と報告。作成者は改訂後の本文を取得できなかった）。移行しないリソースは L7 の自動緩和を失う。https://aws.amazon.com/blogs/security/aws-shield-advanced-is-embracing-the-aws-waf-anti-ddos-managed-rule-group-what-changes-and-how-to-prepare/ ・ https://docs.aws.amazon.com/waf/latest/developerguide/ddos-automatic-app-layer-response.html ・ https://www.helpnetsecurity.com/2026/07/28/aws-waf-anti-ddos-rule-group/ （high。WebSearch で確認）
- **SRT の利用に要るサポートプラン**：Shield Advanced への加入に加えて、Business Support+ 以上（旧プランでは Business・Enterprise）のサポートプランが要る（検査役の指摘。Shield のドキュメント・料金ページと、DDoS のホワイトペーパーの新しい名前による。high）
- **CloudFront の VPC オリジン**：2024-11 から、プライベートサブネットの ALB・NLB・EC2 インスタンスを CloudFront のオリジンにできる（検査役の指摘・作成者の知識。high）。レッスンでは ALB の近道をふさぐ新しい方法として添え、プレフィックスリスト＋カスタムヘッダーの問題の選択肢には入れない
- **表記**：WAF の地理一致のルールは AWS の日本語の資料に合わせて「地理的一致ルール（geo match）」、Secrets Manager のローテーションの方式は「交代ユーザー（alternating users）」、GuardDuty の S3 Protection は「S3 保護（S3 Protection）」と書く（検査役の指摘。medium）

## 補足（単元 u31 高可用性とスケーリングの検査で確かめたこと・2026-10-19）

検査役の指摘と作成者の知識による（作成者は WebSearch の上限に達したため、この単元では新たに検索していない）。問題・レッスンはこの内容に合わせた。

- **Service Quotas の自動管理**：上限に近づいたときの通知と、引き上げの自動の申請ができる（承認は保証されない）。日付は 7 章の表（medium）。レッスンでは「ふつうは自分で申請する。自動管理を有効にすると通知や自動の申請もできる」と書き、日付は書かない
- **ElastiCache (Memcached)**：ノードを自分で選んで作る（独自設計の）クラスターは、ノードの間でデータを複製しない。ElastiCache Serverless は Memcached でも複数の AZ に複製する（検査役が AWS 公式ドキュメントで確認。high）。「Memcached は複製しない」と言い切らず、「ノードを自分で置く Memcached は」と範囲を書く
- **ElastiCache (Redis OSS) の接続先**：クラスターモードが無効な構成では、プライマリエンドポイントがフェイルオーバーのあとも、いまのプライマリのノードを指す。読み取りを分けるならリーダーエンドポイント（作成者の知識・high）
- **NAT ゲートウェイ**：「作った AZ の中で冗長・AZ が止まると使えない」はゾーン単位の NAT ゲートウェイの性質として書く。リージョン単位の NAT ゲートウェイがあることは、図の仕様の補足（上）のとおり
- **クロスゾーン負荷分散**：ALB はロードバランサーの単位では常に有効で、ターゲットグループの単位で無効にもできる。NLB と GWLB は既定で無効（検査役の指摘・high）
- **ALB の振る舞い**：ターゲットグループのすべてのターゲットが異常になると、判定にかかわらず全部のターゲットに送る（フェイルオープン）。登録解除の遅延は、処理中のリクエストが無ければ待たずに終わる（作成者の知識・high）
- **Auto Scaling**：既定のインスタンスウォームアップは、起動したばかりのインスタンスの指標を、決めた時間がたつまでグループの平均に入れない。AZRebalance は少ない AZ に先に起動してから多い AZ のものを終了する。スケールイン保護は、ヘルスチェックによる置き換えや手作業の終了は防がない。終了時のライフサイクルフックは、ライフサイクルアクションを完了させるか、待ち時間を過ぎると終了が進む（作成者の知識・high）
- **予測スケーリングのモード**：「予測のみ（Forecast only）」は予測を作るだけで台数を変えない。「予測してスケール（Forecast and scale）」で台数を変える（作成者の知識・high）
- **Aurora のフェイルオーバーの優先順位**：tier-0〜tier-15 で、数字が小さいほど先に昇格する。同じ優先順位どうしなら大きいインスタンスが選ばれる（作成者の知識・high）
- **Amazon EFS**：One Zone は 1 つの AZ にだけ保存し、ほかの AZ からもマウントできるが、その AZ が止まると使えない。リージョン別は複数の AZ に保存し、AZ ごとにマウントターゲットを置ける。EBS のマルチアタッチは同じ AZ のインスタンスだけ（作成者の知識・high）
- **Route 53**：フェイルオーバーのプライマリにヘルスチェックを関連付けず、エイリアスの「ターゲットのヘルスを評価」も「いいえ」だと、プライマリはいつも正常とみなされる。CloudWatch アラームにもとづくヘルスチェックには「データが不足しているときの状態」の設定があり、アラームには欠落データの扱い（breaching など）の設定がある（作成者の知識・high）

## 補足（ステージ 3 確認テストの指摘の修正で確かめたこと・2026-10-19）

- **AWS Lambda の再帰ループ検出と Amazon S3**：2024-10-09 から、S3 → Lambda → 同じバケットの連鎖も検出して止める。既定で有効（`Terminate`）で、検出すると呼び出しを止めて AWS Health Dashboard に通知する。意図して再帰させる設計のときだけ `PutFunctionRecursionConfig` で `Allow` に変える。2026-08 にすべての商用リージョンへ広がった。https://aws.amazon.com/about-aws/whats-new/2024/10/aws-lambda-detects-stops-recursive-loops-lambda-s3/ ・ https://docs.aws.amazon.com/lambda/latest/api/API_PutFunctionRecursionConfig.html ・ https://aws.amazon.com/about-aws/whats-new/2026/08/lambda-recursion-regions （high。WebSearch で確認）。「止まるまでの呼び出しには料金がかかる」ので、問題では検出に頼らず入力と出力を分ける設計を正答にする。連鎖が止まるまでの回数は公式の文言を取得していないので書かない
- **AWS Fargate のエフェメラルストレージ**：プラットフォーム 1.4.0 以降で既定 20 GiB、タスク定義の `ephemeralStorage` で最大 200 GiB まで。https://docs.aws.amazon.com/AmazonECS/latest/developerguide/fargate-task-storage.html （high。WebSearch で確認）。Fargate のタスクには Amazon EBS ボリュームも付けられるが、ネットワーク越しのブロックストレージで、ホスト直付けのインスタンスストアではない（作成者の知識・high）
- **Amazon EC2 Auto Scaling のヘルスチェックと停止したインスタンス**：インスタンスの状態が running 以外（stopping・stopped・shutting-down・terminated）になると、猶予期間を待たずにすぐ異常と判定して置き換える。ステータスチェックの impaired には待ち時間があり、insufficient-data では異常にしない。https://docs.aws.amazon.com/autoscaling/ec2/userguide/health-checks-overview.html （high。WebSearch で確認）。EC2 の終了保護（DisableApiTermination）は Auto Scaling による終了を防がず、スケールイン保護もヘルスチェックによる置き換えは防がない（作成者の知識・high）
- **インスタンスタイプの vCPU・メモリ**：t3.large＝2 vCPU・8 GiB、m7i.large＝2 vCPU・8 GiB、c7i.large＝2 vCPU・4 GiB、r7i.large＝2 vCPU・16 GiB（作成者の知識・high。EC2 のインスタンスタイプのページ）
- **AWS Backup と S3**：S3 のバケットも対象にできるが、バケットのバージョニングを有効にしておくことが前提（作成者の知識・high）

## 補足（ステージ 2 確認テストの指摘の修正で確かめたこと・2026-10-19）

修正役の知識による（このセッションからは docs.aws.amazon.com に届かず、URL は開いて確かめていない。確度は medium）。問題はこの内容に合わせた。

- **Organizations のルートアクセス管理（centralized root access、2024-11）**：管理アカウント（または委任管理者）から、メンバーアカウントのルートユーザーの認証情報（パスワード・MFA・アクセスキー）を一元的に取り除ける。管理アカウント自身のルートユーザーの認証情報は取り除けず残る。u07 の演習は「AWS Organizations は使っていない」と前提を書き、s2 の確認テスト（q-s2-004）は「管理アカウントのルートユーザー」に限定して、正答（MFA を設定する）が揺るがないようにした。https://docs.aws.amazon.com/IAM/latest/UserGuide/id_root-user-access-management.html
- **IAM Roles Anywhere（2022-07 GA）**：社内のプライベート CA などが発行した X.509 証明書をもとに、AWS の外のサーバーやアプリに IAM ロールの一時的な認証情報を渡す仕組み。IdP とのフェデレーションが無くても使える。q-s2-005 では「証明書の仕組みを持たず、入れる予定もない」と除外して、IAM ユーザーのアクセスキーを「最後の手段」として正答にした。https://docs.aws.amazon.com/rolesanywhere/latest/userguide/introduction.html
- **流出したアクセスキーへの AWS の対応**：公開リポジトリなどに IAM ユーザーのアクセスキーが流出したと AWS が検知すると、隔離用の AWS 管理ポリシー（AWSCompromisedKeyQuarantineV2）をそのユーザーに付けて通知することがある。無効化・取り替え・影響の調査はお客様の責任で、AWS の連絡を待つものではない（q-s2-011 の誤答の解説）。https://docs.aws.amazon.com/aws-managed-policy/latest/reference/AWSCompromisedKeyQuarantineV2.html
- **IAM ロールの発行済みの一時的な認証情報**：期限が来るまで有効で、ロールをインスタンスから外しても失効しない。IAM の「セッションの取り消し」は、`aws:TokenIssueTime` が取り消した時刻より前の認証情報の操作をすべて拒否するインラインポリシーをロールに付ける（q-s2-011 の正答）。https://docs.aws.amazon.com/IAM/latest/UserGuide/id_roles_use_revoke-sessions.html
- **Security Hub CSPM の基準と Config のルール**：CSPM の基準（AWS 基礎セキュリティのベストプラクティス・CIS AWS Foundations Benchmark・PCI DSS など）は AWS が用意したコントロールの集まりで、社内独自の決まりをコントロールとして書き足すことはできない。社内の決まりは AWS Config のマネージドルール（対象をタグで絞れる）かカスタムルールで評価する。Trusted Advisor は AWS のベストプラクティスとの差を知らせ、特定の基準のスコアは出さない（q-s2-010）
- **組織の単位で自動で効く設定**：CloudTrail の組織の証跡・Firewall Manager のポリシー・AWS Config の組織の適合パックは、新しく加わったメンバーアカウントにも自動で配られる。IAM のパスワードポリシー・IAM ユーザーの MFA デバイス・各アカウントの証跡はアカウントごとの設定（q-s2-015）。https://docs.aws.amazon.com/config/latest/developerguide/conformance-pack-organization-apis.html
- **AWS Application Migration Service は 2026-06-08 に AWS Transform MGN へ改名**（機能・API は変わらない。確度 high。出典：https://aws.amazon.com/jp/about-aws/whats-new/2026/06/aws-transform-mgn-rebrand/ ）。表記は「AWS Transform MGN（旧称 AWS Application Migration Service）」

## 補足（ステージ 6 確認テストの指摘の修正で確かめたこと・2026-10-19）

修正役の知識による（このセッションからも docs.aws.amazon.com に届かず、URL は開いて確かめていない。確度は特記のないものは high、注記のあるものは medium）。問題はこの内容に合わせた。

- **別のアカウントの KMS キーと Auto Scaling の許可（grant）**：別のアカウントのカスタマーマネージドキーで暗号化した AMI・スナップショットから Auto Scaling グループが起動するには、キーポリシーで使う側のアカウントに暗号化の操作と `kms:CreateGrant` を許可したうえで、使う側のアカウントのプリンシパルが、サービスにリンクされたロール `AWSServiceRoleForAutoScaling` を許可先（grantee）にした許可（grant）を作る。サービスにリンクされたロールの許可ポリシーは自分で編集できないので、使う側の IAM ポリシーの許可を足す代わりに許可（grant）を使う。足りないとインスタンスは起動の直後に終了し、状態遷移の理由は `Client.InternalError: Client error on launch`（q-s6-005）。https://docs.aws.amazon.com/autoscaling/ec2/userguide/key-policy-requirements-EBS-encryption.html ・ https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/troubleshooting-launch.html
- **AMI の OU への共有と暗号化**：AMI は Organizations の組織・OU を指定して共有できる（2021-11）。スナップショットが AWS マネージドキー（aws/ebs）で暗号化された AMI は共有できず、カスタマーマネージドキーのキーポリシーで使う側（`aws:PrincipalOrgPaths`・`aws:PrincipalOrgID` の条件が使える）に許可する。https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/share-amis-with-organizations-and-OUs.html
- **IAM Identity Center のアクセスコントロール属性（attributes for access control）**：ID ソース（Identity Center のディレクトリ・外部 IdP の SAML アサーション）の属性を、サインインしたセッションのタグ（`aws:PrincipalTag/<キー>`）として渡す設定。許可セットのポリシーで ABAC を使うときの前提（q-s6-007）。日本語の表記は「アクセスコントロール属性」と書き、英語を添えた（JP ドキュメントの見出しは未確認・medium）。u25・u26 のレッスンにはこの用語カードが無い（作成者への申し送り）。https://docs.aws.amazon.com/singlesignon/latest/userguide/attributesforaccesscontrol.html
- **IMDSv2 の強制**：`ec2:RunInstances` の条件キー `ec2:MetadataHttpTokens` が `required` でない起動を SCP の Deny で拒否する（`ec2:ModifyInstanceMetadataOptions` も同様）。インスタンスメタデータのアカウントレベル（リージョンごと）の既定値（2024-03）は、起動時に指定が無いときの初期値で、起動時の明示的な指定が優先する（q-s6-013）。Control Tower のプロアクティブコントロールは CloudFormation で作るリソースにしか効かない。https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/configuring-IMDS-new-instances.html
- **GuardDuty のメンバーの関連付け**：招待で関連付けたメンバーは自分で関連付けを外せる（`DisassociateFromAdministratorAccount`）が、委任管理者が Organizations 経由で管理するメンバーは自分では外せず、外せるのは委任管理者だけ（q-s6-010 の③）。https://docs.aws.amazon.com/guardduty/latest/ug/guardduty_organizations.html
- **AWS Network Firewall の TLS 検査**：TLS 検査の設定（TLS inspection configuration、2023-03）で、ACM の証明書を使って TLS を復号して検査できる。「HTTPS の中身は見えない」とは書かない（q-s6-008）。https://docs.aws.amazon.com/network-firewall/latest/developerguide/tls-inspection.html
- **KMS の VPC エンドポイントの条件と kms:ViaService**：S3 の SSE-KMS や EBS のように AWS のサービスが代わりに KMS を呼ぶリクエストは VPC エンドポイントを通らないので、`aws:SourceVpce` の Deny には `kms:ViaService` の例外を作る（q-s6-003）。https://docs.aws.amazon.com/kms/latest/developerguide/kms-vpc-endpoint.html
- **Lambda の環境変数と aws/lambda**：AWS マネージドキー aws/lambda のキーポリシーは、アカウントのプリンシパルに Lambda 経由（`kms:ViaService`）の使用を許しているので、実行ロールに何も足さずに復号できる。カスタマーマネージドキーでは実行ロールの `kms:Decrypt` が要る（q-s6-014）。https://docs.aws.amazon.com/lambda/latest/dg/configuration-envvars-encryption.html
- **ACM の DNS 検証と CNAME レコード**：検証用の CNAME レコードを消すと ACM は自動更新できず、更新に操作が必要なことをイベント（Health・EventBridge）で知らせる。レコードを戻せば更新できる（q-s6-012）。https://docs.aws.amazon.com/acm/latest/userguide/dns-validation.html

## 補足（ステージ 7 確認テストの検査で確かめたこと・2026-10-19）

検査役の指摘を受けて、確認テスト s7 の決め手にした事実を公式で確かめた（作成者は docs.aws.amazon.com に直接は届かず、WebSearch が返す公式ページの本文で確認。確度は high＝公式の文言を確認、medium＝作成者の知識で公式の文言は未取得）。問題はこの内容に合わせた。

- **Route 53 エイリアスの「ターゲットのヘルスを評価」（ALB・NLB）**：ターゲットのあるターゲットグループのそれぞれに正常なターゲットが 1 台以上あれば、ロードバランサーは正常。どれか 1 つのターゲットグループが異常なターゲットだけになると異常とみなし、ほかのレコードを答える。Route 53 のガイドでは「ターゲットの無いターゲットグループは異常」と書く一方、ELB 側の記述は「全部のターゲットグループが空のときだけ失敗」で差がある（問題では空のターゲットグループを扱わない）。https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/resource-record-sets-values-alias.html （high）
- **Route 53 フェイルオーバーの判定**：プライマリが異常ならセカンダリを答える。セカンダリにヘルスチェックを関連付けない（エイリアスなら「ターゲットのヘルスを評価」も「いいえ」）と、セカンダリは常に正常とみなされ、中身が異常でも答えられる。両方とも異常なときはプライマリを答える。https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/health-checks-how-route-53-chooses-records.html ・ https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/dns-failover-types.html （high）
- **ALB のフェイルオープン**：有効な全 AZ のすべてのターゲットが異常になると、判定にかかわらず全ターゲットに送る（u31 の補足に書いた作成者の知識を公式で確認）。ターゲットグループの属性で、正常なターゲットの最小数（既定 1）を下回ったときのこの振る舞いを調整できる。https://docs.aws.amazon.com/elasticloadbalancing/latest/application/target-group-health-checks.html （high）
- **RDS Proxy の制約**：プロキシはデータベースと同じ VPC に置く（パブリックアクセス不可）。別の VPC 向けのプロキシのエンドポイントも、プロキシと同じリージョンの VPC に限る。RDS のレプリケーション構成では、プロキシを関連付けられるのはライターの DB インスタンスだけ（リードレプリカは不可）。したがって別のリージョンのインスタンスを登録先にはできない。https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/rds-proxy.html ・ https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/rds-proxy-endpoints.html （high）
- **RDS のエンドポイント名**：「DB インスタンス識別子.（リージョンとアカウントの組で決まる固定の文字列）.リージョン名.rds.amazonaws.com」（例 db1.abcdefghijkl.us-east-1.rds.amazonaws.com）。識別子を変えると名前も変わり、同じ識別子で作り直せば同じ名前になるが、名前の引き継ぎは同じアカウント・同じリージョンの中だけ。別のリージョンに同じ識別子で作っても同じ名前にはならない。https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Overview.DBInstance.html ・ https://aws.amazon.com/blogs/database/how-to-rename-and-retain-the-endpoint-name-for-amazon-rds/ （high）
- **EventBridge の配信とリプレイ**：配信は少なくとも 1 回（同じイベントが 2 回以上届くことがある）。アーカイブからのリプレイは、受け取る側が同じイベントを複数回処理できる（冪等である）ことを前提にし、順番の保証も無い。グローバルエンドポイントのベストプラクティスも、複製・リプレイに備えて消費側を冪等に作るよう書いている。https://aws.amazon.com/blogs/aws/new-archive-and-replay-events-with-amazon-eventbridge/ ・ https://docs.aws.amazon.com/eventbridge/latest/userguide/eb-ge-best-practices.html ・ https://docs.aws.amazon.com/eventbridge/latest/userguide/eb-troubleshooting.html （high。トラブルシューティングのページの本文は未取得で、ブログとベストプラクティスで確認）
- **AWS Backup の EFS の復元**：ファイルシステム全体のほかに、ファイル・ディレクトリを指定した項目レベルの復元ができる（パスはルートからの相対・大文字小文字を区別・ワイルドカード不可。コンソールは 5 項目まで）。復元先は元のファイルシステムか新しいファイルシステムで、復元した項目はルート直下の aws-backup-restore_（日時）ディレクトリに入るので、自分で元の場所へ移す。https://docs.aws.amazon.com/aws-backup/latest/devguide/restoring-efs.html （high）
- **S3 レプリケーションの失敗を知る**：ルールで S3 レプリケーションメトリクスを有効にすると、CloudWatch に OperationsPendingReplication・BytesPendingReplication・ReplicationLatency・OperationsFailedReplication が出る（S3 RTC が無くても有効にできる）。失敗したオブジェクトと理由（failureReason）は、S3 イベント通知の s3:Replication:OperationFailedReplication で受け取る（メトリクスの有効化が条件。RTC は不要）。しきい値のイベント（OperationMissedThreshold・OperationReplicatedAfterThreshold）だけ RTC が要る。https://docs.aws.amazon.com/AmazonS3/latest/userguide/replication-metrics-events.html ・ https://docs.aws.amazon.com/AmazonS3/latest/userguide/repl-metrics.html （high）
- **DynamoDB の PITR の復元とグローバルテーブル**：復元は新しいテーブルに行う。復元したテーブルはグローバルテーブルに属さない独立したテーブルになるので、元がグローバルテーブルならレプリカを追加し直す。Auto Scaling のポリシー・IAM ポリシー・CloudWatch のアラーム・タグ・ストリーム・TTL・PITR の設定は手で設定し直す。https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/PointInTimeRecovery_Howitworks.html ・ https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-pitr-recovery-table-restore.html （high）
- **SQS はリージョンの中のサービス**：FAQ「別のリージョンのキューのあいだでメッセージを共有できるか」→ できない。キューはリージョンごとに独立している。SNS はリージョンをまたいで SQS キューや Lambda 関数へ配信できる（送る側が SNS に発行して両リージョンのキューに届ける設計は可能）。https://aws.amazon.com/sqs/faqs/ ・ https://docs.aws.amazon.com/sns/latest/dg/sns-cross-region-delivery.html （high）
- **EC2 Auto Scaling のウォームプール**：起動（初期化）にとても時間がかかるアプリのため、初期化を済ませたインスタンスを停止・実行中・休止状態で待たせておき、スケールアウトのときにそこから加える。停止で待たせれば費用は EBS ボリュームと Elastic IP のぶんだけ（実行中で待たせるのは費用の面ですすめられない）。プールが空のときは通常どおり新しく起動する。https://docs.aws.amazon.com/autoscaling/ec2/userguide/ec2-auto-scaling-warm-pools.html （high）
- **EBS と AZ**：EBS ボリュームは作った AZ の中にだけあり、同じ AZ のインスタンスにしか付けられない。EBS スナップショットはリージョンの中に保存され、同じリージョンのどの AZ にもボリュームとして作れる。マルチアタッチは同じ AZ のインスタンスのあいだだけ（u31 の補足のとおり）。EC2 の自動復旧は同じ AZ の別のハードウェアで同じインスタンス（ID・IP・ボリュームはそのまま）を動かし直す。Amazon Data Lifecycle Manager のスナップショットのポリシーは最短 1 時間ごと。https://docs.aws.amazon.com/ebs/latest/userguide/ebs-volumes.html ・ https://docs.aws.amazon.com/ebs/latest/userguide/ebs-snapshots.html ・ https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-instance-recover.html ・ https://docs.aws.amazon.com/ebs/latest/userguide/snapshot-lifecycle.html （medium。作成者の知識。公式の文言は未取得）

## 補足（単元 u34 の修正で根拠にした事実・2026-10-19）

- EFA（Elastic Fabric Adapter）の OS バイパスの通信は、2024-07 から同じ AZ の中ならサブネットをまたげる（以前は同じサブネットの中だけ）。セキュリティグループで同じグループどうしのすべての通信を許可する（出典：https://aws.amazon.com/about-aws/whats-new/2024/07/elastic-fabric-adapter-cross-subnet-communication/ ・ https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/create-efa.html ）
- AWS Outposts の容量は注文したハードウェアの分だけ。ピークは前もって容量を足すか、親のリージョンへあふれさせる（出典：https://aws.amazon.com/blogs/compute/burst-to-region-overflow-aws-outposts-workloads-to-amazon-ec2/ ）
- Amazon ECS のタスク配置の制約では、インスタンスの属性 ecs.cpu-architecture で x86_64・arm64 を選べる（出典：https://docs.aws.amazon.com/AmazonECS/latest/developerguide/task-placement-constraints.html ）
- CloudFront のレスポンスヘッダーポリシー（2021-11）で固定のヘッダーを関数なしに足せる。Lambda@Edge のオリジンの応答で足したヘッダーはオブジェクトと一緒にキャッシュされる（出典：https://aws.amazon.com/about-aws/whats-new/2021/11/amazon-cloudfront-supports-cors-security-custom-http-response-headers/ ・ https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/lambda-edge-how-it-works-tutorial.html ）。CloudFront Functions はビューワーのイベントだけで動き、ネットワークに接続できない

## 補足（ステージ 8 確認テストの指摘の修正で確かめたこと・2026-10-19）

修正役が WebSearch で確かめた（docs.aws.amazon.com には直接届かず、検索が返した公式ページの抜粋で確認。確度は high＝公式の抜粋で確認、medium＝公式の写し・第三者の出典だけ）。確認テスト s8 の正答と解説はこの内容に合わせた。

- **Lambda の非同期呼び出しのスロットリング**：スロットリング（429）とシステムエラー（5xx）は、最大 6 時間まで再試行する。イベントの最大の経過時間は 60 秒〜6 時間で設定でき、既定は 6 時間（q-s8-005）。再試行の間隔の上限（5 分）は抜粋で確かめられなかったので、問題には書かない。https://docs.aws.amazon.com/lambda/latest/dg/invocation-async-configuring.html ・ https://aws.amazon.com/blogs/compute/introducing-new-asynchronous-invocation-metrics-for-aws-lambda/ （high）
- **Lambda の同期の呼び出しのスロットリング**：同期の呼び出しでは Lambda は再試行せず、呼び出し元に 429（TooManyRequestsException）を返す。API Gateway の Lambda 統合が利用者に返す状態コードは、出典によって 500 と 429 で食い違うので、問題では「エラーが返る」とだけ書く（q-s8-014。medium）
- **DynamoDB のパーティションごとの上限**：1 つのパーティションは毎秒 3,000 の読み込みと 1,000 の書き込みまで。アダプティブキャパシティがあっても、パーティションの上限は超えられない。1 つのパーティションキーの値への集中は、キーに番号を付けて書き込みを分ける（write sharding）（q-s8-004）。https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-partition-key-design.html ・ https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/throttling-key-range-limit-exceeded-mitigation.html （medium。数値は中国リージョンの写しの抜粋で確認）
- **Amazon S3 のプレフィックスごとのリクエストの数**：パーティション分割されたプレフィックスごとに、少なくとも毎秒 3,500 件の PUT・COPY・POST・DELETE と 5,500 件の GET・HEAD。プレフィックスの数に上限は無い。新しいリクエストの量に合わせている間は一時的に 503 が返る（q-s8-004）。https://docs.aws.amazon.com/AmazonS3/latest/userguide/optimizing-performance.html （high）
- **FSx for Lustre のデプロイタイプと AZ**：SSD・HDD のストレージクラスの永続のファイルシステムは、ファイルシステムのある 1 つの AZ の中でデータを複製する。Intelligent-Tiering のストレージクラスは複数の AZ に複製する。スクラッチは複製しない（q-s8-009 は「SSD のストレージクラス」と書いて範囲を限った）。https://docs.aws.amazon.com/fsx/latest/LustreGuide/using-fsx-lustre.html （high）
- **DynamoDB と OpenSearch Service のゼロ ETL 統合**：OpenSearch Ingestion のプラグインで、DynamoDB の S3 へのエクスポートで最初のスナップショットを取り、そのあとは DynamoDB Streams で変更をほぼリアルタイムに取り込む。PITR とストリームの有効化が前提で、テーブルのキャパシティは使わない（2023-11 発表、q-s8-010）。https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/OpenSearchIngestionForDynamoDB.html ・ https://aws.amazon.com/about-aws/whats-new/2023/11/amazon-dynamodb-zero-etl-integration-amazon-opensearch-service （high）
- **Kinesis Data Streams の保持期間**：既定は 24 時間、最長 8,760 時間（365 日）。延ばしても、延ばす前に期限が切れたデータは読めない（24 時間から 168 時間に延ばしても、24 時間より前のデータは戻らない）（q-s8-015）。https://docs.aws.amazon.com/streams/latest/dev/kinesis-extended-retention.html ・ https://docs.aws.amazon.com/kinesis/latest/APIReference/API_IncreaseStreamRetentionPeriod.html （high）
- **DynamoDB のスケジュールによるスケーリング**：Application Auto Scaling の PutScheduledAction で、テーブルの書き込みキャパシティ（スケーラブルディメンション dynamodb:table:WriteCapacityUnits）の最小値・最大値を、決まった日時（at・rate・cron の式）に変えられる（q-s8-011）。https://docs.aws.amazon.com/autoscaling/application/APIReference/API_PutScheduledAction.html （high）
- **FSx for Windows File Server の SSD と HDD**：HDD はホームディレクトリ・ユーザーや部署のファイル共有・コンテンツ管理のため、SSD はデータベース・メディアの処理・データ分析のような最も遅延に厳しい処理のため。HDD から SSD へはあとから変えられる（q-s8-002）。https://docs.aws.amazon.com/fsx/latest/WindowsGuide/optimize-fsx-costs.html （high）
- **AWS DataSync のタスクの設定**：BytesPerSecond で帯域の上限を決められる。TransferMode の既定（CHANGED）では、最初の転送のあとは、転送元と転送先で違うデータとメタデータだけを送る。FSx for Windows File Server へは、所有者・DACL・SACL（NTFS の権限）も運べる（SACL には追加の権限が要る）（q-s8-002）。https://docs.aws.amazon.com/datasync/latest/userguide/API_Options.html ・ https://docs.aws.amazon.com/datasync/latest/userguide/configure-metadata.html ・ https://docs.aws.amazon.com/datasync/latest/userguide/create-fsx-location.html （high）
