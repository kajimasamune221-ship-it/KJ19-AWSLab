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

/** ロードマップの段階（上から順に進む。1〜4 で CLF、5〜8 で SAA の範囲） */
export const STAGES: Stage[] = [
  { no: 1, title: 'クラウドの基本', desc: 'クラウドとは何か、AWS の世界地図（リージョン・AZ）、良い設計の考え方。' },
  { no: 2, title: 'セキュリティの基本', desc: '誰が何を守るか（責任共有モデル）、IAM、守るためのサービス。' },
  { no: 3, title: '主なサービス', desc: 'サーバー・ストレージ・データベース・ネットワーク・運用のサービスを一通り。' },
  { no: 4, title: '料金とサポート', desc: '料金の決まり方、コストの見える化、サポートプラン。ここまでで CLF の範囲。' },
  { no: 5, title: 'セキュアな設計', desc: 'IAM の応用、VPC の設計、暗号化とデータ保護。' },
  { no: 6, title: '止まらない設計', desc: '疎結合、高可用性とスケーリング、バックアップと災害対策。' },
  { no: 7, title: '速い設計', desc: 'ストレージ・データベース・コンピューティング・データ分析の選び方。' },
  { no: 8, title: '安い設計', desc: '購入オプション・ストレージクラス・データ転送などのコスト最適化。ここまでで SAA の範囲。' },
]

const BOTH: Level[] = ['CLF', 'SAA']
const SAA: Level[] = ['SAA']

/** 単元（ロードマップの1マス）。id の番号順が学ぶ順番 */
export const UNITS: Unit[] = [
  { id: 'u01', stage: 1, title: 'クラウドとは', levels: BOTH, domains: ['CLF-1'], prerequisites: [], summary: 'オンプレミスとの違い、クラウドの利点、IaaS・PaaS・SaaS。' },
  { id: 'u02', stage: 1, title: 'AWS のグローバルインフラ', levels: BOTH, domains: ['CLF-3'], prerequisites: ['u01'], summary: 'リージョン・アベイラビリティーゾーン・エッジロケーション。' },
  { id: 'u03', stage: 1, title: 'Well-Architected と移行', levels: BOTH, domains: ['CLF-1'], prerequisites: ['u01'], summary: '6つの柱、クラウド導入フレームワーク、移行戦略。' },
  { id: 'u04', stage: 2, title: '責任共有モデル', levels: BOTH, domains: ['CLF-2'], prerequisites: ['u01'], summary: 'AWS とお客様の責任の分担、コンプライアンス。' },
  { id: 'u05', stage: 2, title: 'IAM の基本', levels: BOTH, domains: ['CLF-2', 'SAA-1'], prerequisites: ['u04'], summary: 'ルートユーザー、ユーザー・グループ・ロール・ポリシー、MFA。' },
  { id: 'u06', stage: 2, title: 'セキュリティのサービス', levels: BOTH, domains: ['CLF-2', 'SAA-1'], prerequisites: ['u05'], summary: 'Shield・WAF・GuardDuty・Inspector・KMS など、守る道具の地図。' },
  { id: 'u07', stage: 3, title: 'コンピューティング', levels: BOTH, domains: ['CLF-3'], prerequisites: ['u02'], summary: 'EC2・Lambda・コンテナ・Elastic Beanstalk。' },
  { id: 'u08', stage: 3, title: 'ストレージ', levels: BOTH, domains: ['CLF-3'], prerequisites: ['u02'], summary: 'S3・EBS・EFS・FSx・Storage Gateway。' },
  { id: 'u09', stage: 3, title: 'データベース', levels: BOTH, domains: ['CLF-3'], prerequisites: ['u07'], summary: 'RDS・Aurora・DynamoDB・ElastiCache・Redshift。' },
  { id: 'u10', stage: 3, title: 'ネットワークと配信', levels: BOTH, domains: ['CLF-3'], prerequisites: ['u02'], summary: 'VPC・Route 53・CloudFront・Direct Connect・VPN。' },
  { id: 'u11', stage: 3, title: '運用・連携・分析・AI', levels: BOTH, domains: ['CLF-3'], prerequisites: ['u07'], summary: 'CloudWatch・CloudTrail・CloudFormation・SQS・SNS・分析と AI のサービス。' },
  { id: 'u12', stage: 4, title: '料金とサポート', levels: BOTH, domains: ['CLF-4', 'SAA-4'], prerequisites: ['u07', 'u08'], summary: '料金の決まり方、購入オプション、Budgets・Cost Explorer、Organizations、サポートプラン。' },
  { id: 'u13', stage: 5, title: 'IAM とアカウントの設計', levels: SAA, domains: ['SAA-1'], prerequisites: ['u05'], summary: 'ポリシーの評価、ロールの引き受け、Organizations と SCP、IAM Identity Center、Cognito。' },
  { id: 'u14', stage: 5, title: 'VPC の設計', levels: SAA, domains: ['SAA-1', 'SAA-2'], prerequisites: ['u10'], summary: 'サブネット・ルートテーブル・NAT・セキュリティグループと NACL・VPC エンドポイント・接続。' },
  { id: 'u15', stage: 5, title: '暗号化とデータ保護', levels: SAA, domains: ['SAA-1'], prerequisites: ['u06', 'u08'], summary: 'KMS・暗号化の方式・ACM・Secrets Manager・S3 のアクセス制御。' },
  { id: 'u16', stage: 6, title: '疎結合とイベント駆動', levels: SAA, domains: ['SAA-2'], prerequisites: ['u11'], summary: 'SQS・SNS・EventBridge・Step Functions・API Gateway。' },
  { id: 'u17', stage: 6, title: '高可用性とスケーリング', levels: SAA, domains: ['SAA-2', 'SAA-3'], prerequisites: ['u07', 'u14'], summary: 'ELB・Auto Scaling・マルチ AZ・Route 53 のルーティング。' },
  { id: 'u18', stage: 6, title: 'バックアップと災害対策', levels: SAA, domains: ['SAA-2'], prerequisites: ['u17'], summary: 'RTO と RPO、4つの災害対策の方式、AWS Backup、リージョン間の複製。' },
  { id: 'u19', stage: 7, title: 'ストレージの選び方', levels: SAA, domains: ['SAA-3'], prerequisites: ['u08'], summary: 'EBS の種類、S3 の性能、EFS・FSx、データの移行（DataSync・Snow）。' },
  { id: 'u20', stage: 7, title: 'データベースの選び方', levels: SAA, domains: ['SAA-3', 'SAA-2'], prerequisites: ['u09'], summary: 'リードレプリカとマルチ AZ、Aurora、DynamoDB と DAX、キャッシュ。' },
  { id: 'u21', stage: 7, title: 'コンピューティングとエッジ', levels: SAA, domains: ['SAA-3'], prerequisites: ['u17'], summary: 'インスタンスの選び方、Lambda・コンテナ、CloudFront・Global Accelerator。' },
  { id: 'u22', stage: 7, title: 'データの取り込みと分析', levels: SAA, domains: ['SAA-3'], prerequisites: ['u11'], summary: 'Kinesis・Athena・Glue・EMR・Lake Formation・QuickSight。' },
  { id: 'u23', stage: 8, title: 'コストの最適化', levels: SAA, domains: ['SAA-4'], prerequisites: ['u12', 'u19'], summary: '購入オプションの組み合わせ、S3 のライフサイクル、データ転送・NAT の費用。' },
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
