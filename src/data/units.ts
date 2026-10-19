import type { Level, Stage, Unit } from '../lib/types'

/**
 * 試験の版（AWS 認定の試験ガイド）。改訂されたらここを更新し、docs/research.md の差分確認をする
 */
export const EXAM_GUIDES: Record<Level, { code: string; name: string; minutes: number; count: number; passScore: number }> = {
  CLF: { code: 'CLF-C02', name: 'AWS Certified Cloud Practitioner', minutes: 90, count: 65, passScore: 700 },
  SAA: { code: 'SAA-C03', name: 'AWS Certified Solutions Architect – Associate', minutes: 130, count: 65, passScore: 720 },
}

export interface Domain {
  id: string // "CLF-1"
  level: Level
  title: string
  /** 短い呼び名（レーダーの軸など） */
  short: string
  /** 採点対象の問題に占める割合（％） */
  weight: number
}

/**
 * 試験ガイドの出題分野（ドメイン）と割合。名前は docs.aws.amazon.com/ja_jp の日本語版試験ガイドの表記
 * （SAA の分野2・3 は旧訳「弾力性に優れた」「高性能な」とも書かれる）
 */
export const DOMAINS: Domain[] = [
  { id: 'CLF-1', level: 'CLF', title: 'クラウドのコンセプト', short: 'クラウドのコンセプト', weight: 24 },
  { id: 'CLF-2', level: 'CLF', title: 'セキュリティとコンプライアンス', short: 'セキュリティ・コンプライアンス', weight: 30 },
  { id: 'CLF-3', level: 'CLF', title: 'クラウドテクノロジーとサービス', short: 'テクノロジー・サービス', weight: 34 },
  { id: 'CLF-4', level: 'CLF', title: '請求、料金、およびサポート', short: '請求・料金・サポート', weight: 12 },
  { id: 'SAA-1', level: 'SAA', title: 'セキュアなアーキテクチャの設計', short: 'セキュア', weight: 30 },
  { id: 'SAA-2', level: 'SAA', title: 'レジリエントなアーキテクチャの設計', short: 'レジリエント', weight: 26 },
  { id: 'SAA-3', level: 'SAA', title: '高パフォーマンスなアーキテクチャの設計', short: '高パフォーマンス', weight: 24 },
  { id: 'SAA-4', level: 'SAA', title: 'コストを最適化したアーキテクチャの設計', short: 'コスト最適化', weight: 20 },
]

export function domainsOf(level: Level): Domain[] {
  return DOMAINS.filter((d) => d.level === level)
}

export function getDomain(id: string): Domain | undefined {
  return DOMAINS.find((d) => d.id === id)
}

/** ロードマップの段階（上から順に進む。1〜5 で CLF、6〜9 で SAA の範囲。単元の構成の根拠は docs/research.md） */
export const STAGES: Stage[] = [
  { no: 1, title: 'クラウドの基本', desc: 'クラウドとは何か、お金の考え方、AWS の世界地図（リージョン・AZ）、良い設計の 6 つの柱、移行の進め方。' },
  { no: 2, title: 'セキュリティの基本', desc: 'だれが何を守るか（責任共有モデル）、IAM、サインインのしくみ、守るためのサービス、暗号化とログ。' },
  { no: 3, title: 'コンピューティングとストレージ', desc: 'EC2・コンテナ・サーバーレス、ロードバランサーと Auto Scaling、S3・EBS・EFS。' },
  { no: 4, title: 'データベース・ネットワーク・運用', desc: 'データベースの種類、VPC、DNS と配信と社内との接続、AWS の操作と監視。' },
  { no: 5, title: '連携・分析・料金・サポート', desc: 'アプリの連携、分析と AI、料金と購入オプション、コスト管理、サポートプラン。ここまでで CLF の範囲。' },
  { no: 6, title: 'セキュアな設計', desc: 'IAM ポリシーの設計、マルチアカウント、VPC の守り、アプリの保護、暗号化とデータの保護。' },
  { no: 7, title: '止まらない設計', desc: '疎結合とイベント駆動、高可用性とスケーリング、バックアップと災害対策。' },
  { no: 8, title: '速い設計', desc: 'ストレージ・コンピューティング・データベース・ネットワーク・データ分析の性能を引き出す選び方。' },
  { no: 9, title: '安い設計', desc: 'ストレージ・データベース・コンピューティング・ネットワークのコスト最適化。ここまでで SAA の範囲。' },
]

const BOTH: Level[] = ['CLF', 'SAA']
const SAA: Level[] = ['SAA']

/** 単元（ロードマップの1マス）。id の番号順が学ぶ順。domains は試験ガイドのタスクとの対応（docs/research.md） */
export const UNITS: Unit[] = [
  { id: 'u01', stage: 1, title: 'クラウドとは', levels: BOTH, domains: ['CLF-1', 'CLF-3', 'SAA-2'], prerequisites: [], summary: 'オンプレミスとの違い、クラウドの 6 つの利点、IaaS・PaaS・SaaS、スケールアウトとスケールアップ。' },
  { id: 'u02', stage: 1, title: 'クラウドの経済性', levels: BOTH, domains: ['CLF-1', 'SAA-4'], prerequisites: ['u01'], summary: '固定費と変動費、TCO、規模の経済、ライセンス、ライトサイジングとマネージドサービス。' },
  { id: 'u03', stage: 1, title: 'AWS のグローバルインフラ', levels: BOTH, domains: ['CLF-3', 'CLF-1', 'SAA-2', 'SAA-1'], prerequisites: ['u01'], summary: 'リージョン・アベイラビリティーゾーン・エッジロケーション、Local Zones・Outposts、リージョンの選び方。' },
  { id: 'u04', stage: 1, title: 'AWS Well-Architected フレームワーク', levels: BOTH, domains: ['CLF-1', 'SAA-2', 'SAA-4'], prerequisites: ['u01'], summary: '6 つの柱（運用上の優秀性・セキュリティ・信頼性・パフォーマンス効率・コスト最適化・持続可能性）と設計原則。' },
  { id: 'u05', stage: 1, title: 'クラウド導入と移行', levels: BOTH, domains: ['CLF-1', 'CLF-3', 'SAA-3', 'SAA-4'], prerequisites: ['u02', 'u04'], summary: 'クラウド導入フレームワーク（CAF）、移行の 7 つの R、データベースの移行（DMS・SCT）。' },
  { id: 'u06', stage: 2, title: '責任共有モデル', levels: BOTH, domains: ['CLF-2', 'SAA-1'], prerequisites: ['u01'], summary: 'AWS の責任（クラウドのセキュリティ）とお客様の責任（クラウド内のセキュリティ）の分け方。' },
  { id: 'u07', stage: 2, title: 'IAM の基本', levels: BOTH, domains: ['CLF-2', 'SAA-1'], prerequisites: ['u06'], summary: 'ルートユーザー、ユーザー・グループ・ロール・ポリシー、最小権限、MFA、アクセスキー。' },
  { id: 'u08', stage: 2, title: '認証情報・シングルサインオン・フェデレーション', levels: BOTH, domains: ['CLF-2', 'SAA-1'], prerequisites: ['u07'], summary: 'IAM Identity Center、ID フェデレーション、STS の一時的な認証情報、Secrets Manager・Parameter Store。' },
  { id: 'u09', stage: 2, title: '守るためのセキュリティサービス', levels: BOTH, domains: ['CLF-2', 'SAA-1'], prerequisites: ['u07'], summary: 'Shield・WAF・GuardDuty・Inspector・Macie・Security Hub・Detective。脅威から道具を選ぶ。' },
  { id: 'u10', stage: 2, title: '暗号化・ログ・コンプライアンス', levels: BOTH, domains: ['CLF-2', 'SAA-1'], prerequisites: ['u09'], summary: '保管時と転送中の暗号化、KMS・CloudHSM・ACM、CloudTrail・Config・Artifact。' },
  { id: 'u11', stage: 3, title: 'Amazon EC2 の基本', levels: BOTH, domains: ['CLF-3', 'SAA-3'], prerequisites: ['u03'], summary: 'インスタンス・AMI・インスタンスタイプの選び方、キーペア、ユーザーデータ。' },
  { id: 'u12', stage: 3, title: 'コンテナとサーバーレス', levels: BOTH, domains: ['CLF-3', 'SAA-2'], prerequisites: ['u11'], summary: 'コンテナ（ECR・ECS・EKS・Fargate）とサーバーレス（Lambda）、Elastic Beanstalk・Lightsail。' },
  { id: 'u13', stage: 3, title: 'ロードバランサーと Auto Scaling の入門', levels: BOTH, domains: ['CLF-3', 'CLF-1', 'SAA-2'], prerequisites: ['u11'], summary: 'Elastic Load Balancing（ALB・NLB・GWLB）と EC2 Auto Scaling の基本。' },
  { id: 'u14', stage: 3, title: 'Amazon S3 の基本', levels: BOTH, domains: ['CLF-3', 'SAA-3', 'SAA-4'], prerequisites: ['u03'], summary: 'バケットとオブジェクト、耐久性、ストレージクラス、ライフサイクル、バージョニング。' },
  { id: 'u15', stage: 3, title: 'ブロック・ファイルストレージとバックアップ', levels: BOTH, domains: ['CLF-3', 'SAA-3'], prerequisites: ['u11', 'u14'], summary: 'EBS・インスタンスストア・EFS・FSx・Storage Gateway・AWS Backup。' },
  { id: 'u16', stage: 4, title: 'データベースのサービス', levels: BOTH, domains: ['CLF-3', 'SAA-3'], prerequisites: ['u11'], summary: 'RDS・Aurora・DynamoDB・ElastiCache・Redshift ほか、目的別データベースの選び方。' },
  { id: 'u17', stage: 4, title: 'VPC の基本', levels: BOTH, domains: ['CLF-3', 'CLF-2', 'SAA-1'], prerequisites: ['u03', 'u09'], summary: 'CIDR・サブネット・ルートテーブル・インターネットゲートウェイ・NAT ゲートウェイ・セキュリティグループと NACL。' },
  { id: 'u18', stage: 4, title: 'DNS・コンテンツ配信・ハイブリッド接続', levels: BOTH, domains: ['CLF-3', 'SAA-3'], prerequisites: ['u17'], summary: 'Route 53・CloudFront・Global Accelerator、Site-to-Site VPN・Client VPN・Direct Connect。' },
  { id: 'u19', stage: 4, title: 'AWS の操作と運用管理', levels: BOTH, domains: ['CLF-3', 'CLF-2', 'SAA-2'], prerequisites: ['u11'], summary: 'コンソール・CLI・SDK、CloudFormation（IaC）、CloudWatch、Systems Manager。' },
  { id: 'u20', stage: 5, title: 'アプリ連携・開発者ツール・その他のサービス', levels: BOTH, domains: ['CLF-3', 'SAA-2'], prerequisites: ['u12'], summary: 'SQS・SNS・EventBridge・Step Functions・API Gateway、開発者ツール、その他のサービス。' },
  { id: 'u21', stage: 5, title: 'データ分析と AI/ML のサービス', levels: BOTH, domains: ['CLF-3', 'SAA-3', 'SAA-2'], prerequisites: ['u14', 'u16'], summary: 'Athena・Glue・Kinesis・EMR・Quick Sight、SageMaker AI・Bedrock・目的別の AI サービス。' },
  { id: 'u22', stage: 5, title: '料金のしくみと購入オプション', levels: BOTH, domains: ['CLF-4', 'SAA-4'], prerequisites: ['u11', 'u14'], summary: '料金の 3 原則、オンデマンド・Savings Plans・リザーブドインスタンス・スポット・専有、データ転送の料金。' },
  { id: 'u23', stage: 5, title: 'コスト管理と請求', levels: BOTH, domains: ['CLF-4', 'SAA-4'], prerequisites: ['u22'], summary: '料金見積りツール・Budgets・Cost Explorer・CUR、Organizations の一括請求、コスト配分タグ。' },
  { id: 'u24', stage: 5, title: 'サポートと技術リソース', levels: BOTH, domains: ['CLF-4', 'SAA-2', 'SAA-4'], prerequisites: ['u23'], summary: 'サポートプラン（新プランと旧プラン）、Trusted Advisor、Health Dashboard、re:Post・パートナー。' },
  { id: 'u25', stage: 6, title: 'IAM ポリシーと権限の設計', levels: SAA, domains: ['SAA-1'], prerequisites: ['u07', 'u08'], summary: 'ポリシーの評価、アイデンティティベースとリソースベース、信頼ポリシー、アクセス許可の境界、条件。' },
  { id: 'u26', stage: 6, title: 'マルチアカウントと ID 連携', levels: SAA, domains: ['SAA-1'], prerequisites: ['u25'], summary: 'Organizations と SCP、Control Tower、IAM Identity Center の許可セット、ディレクトリ、Cognito。' },
  { id: 'u27', stage: 6, title: 'VPC のセキュアな設計', levels: SAA, domains: ['SAA-1'], prerequisites: ['u17', 'u18'], summary: '3 層の VPC、VPC エンドポイントと PrivateLink、フローログ、Network Firewall、踏み台なしの接続。' },
  { id: 'u28', stage: 6, title: 'アプリケーションの保護', levels: SAA, domains: ['SAA-1'], prerequisites: ['u09', 'u27'], summary: 'WAF のルール、Shield Advanced、Firewall Manager、CloudFront の OAC、TLS、脅威の検出と対応。' },
  { id: 'u29', stage: 6, title: 'データの暗号化と保護', levels: SAA, domains: ['SAA-1'], prerequisites: ['u10', 'u14'], summary: 'KMS キーの種類とキーポリシー、エンベロープ暗号化、S3 の暗号化の方式、データの保護。' },
  { id: 'u30', stage: 7, title: '疎結合とイベント駆動', levels: SAA, domains: ['SAA-2'], prerequisites: ['u12', 'u20'], summary: 'SQS（標準・FIFO・デッドレターキュー）、SNS のファンアウト、EventBridge、Step Functions、API Gateway。' },
  { id: 'u31', stage: 7, title: '高可用性とスケーリング', levels: SAA, domains: ['SAA-2'], prerequisites: ['u13', 'u16', 'u27'], summary: '単一障害点の排除、ステートレスな設計、ELB と Auto Scaling の応用、マルチ AZ、RDS Proxy、クォータ。' },
  { id: 'u32', stage: 7, title: 'バックアップと災害対策', levels: SAA, domains: ['SAA-2', 'SAA-1'], prerequisites: ['u31', 'u15'], summary: 'RTO と RPO、4 つの災害対策の戦略、AWS Backup、リージョン間の複製。' },
  { id: 'u33', stage: 8, title: '高性能なストレージ', levels: SAA, domains: ['SAA-3'], prerequisites: ['u14', 'u15'], summary: 'EBS のボリュームタイプ・IOPS・スループット、EFS と FSx の選び方、S3 の高速な転送。' },
  { id: 'u34', stage: 8, title: '高性能なコンピューティング', levels: SAA, domains: ['SAA-3'], prerequisites: ['u12', 'u31'], summary: 'Graviton、プレイスメントグループ、Lambda の同時実行、AWS Batch・EMR、スケーリングの指標。' },
  { id: 'u35', stage: 8, title: '高性能なデータベースとキャッシュ', levels: SAA, domains: ['SAA-3'], prerequisites: ['u16', 'u31'], summary: 'リードレプリカ、Aurora、DynamoDB のキャパシティとインデックス、DAX・ElastiCache とキャッシュの戦略。' },
  { id: 'u36', stage: 8, title: 'ネットワークの性能とエッジ', levels: SAA, domains: ['SAA-3'], prerequisites: ['u18', 'u27'], summary: 'CloudFront の応用、Global Accelerator、Route 53 のルーティングポリシー、IP アドレスの設計。' },
  { id: 'u37', stage: 8, title: 'データの取り込みと分析', levels: SAA, domains: ['SAA-3'], prerequisites: ['u21', 'u33'], summary: 'Kinesis・Data Firehose・MSK、データレイク（S3・Glue・Lake Formation）、Athena・EMR・Redshift。' },
  { id: 'u38', stage: 9, title: 'ストレージとデータベースのコスト最適化', levels: SAA, domains: ['SAA-4'], prerequisites: ['u14', 'u22', 'u35'], summary: 'S3 のライフサイクルとストレージクラスの選び方、gp3、EFS の低頻度アクセス、DynamoDB のキャパシティ。' },
  { id: 'u39', stage: 9, title: 'コンピューティングのコスト最適化', levels: SAA, domains: ['SAA-4'], prerequisites: ['u22', 'u34'], summary: '購入オプションの組み合わせ、スポットと中断、ライトサイジング、Compute Optimizer、Graviton。' },
  { id: 'u40', stage: 9, title: 'ネットワークのコスト最適化', levels: SAA, domains: ['SAA-4'], prerequisites: ['u27', 'u36'], summary: 'データ転送の料金、NAT ゲートウェイとエンドポイント、CloudFront・Direct Connect で費用を抑える。' },
]

export function getUnit(id: string): Unit | undefined {
  return UNITS.find((u) => u.id === id)
}

export function unitsOf(stage: number): Unit[] {
  return UNITS.filter((u) => u.stage === stage)
}

export function getStage(no: number): Stage | undefined {
  return STAGES.find((s) => s.no === no)
}
