import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <div className="py-16 text-center">
      <p className="text-lg font-bold lg:text-2xl">ページが見つかりません</p>
      <Link to="/" className="mt-4 inline-block text-teal-700 underline hover:text-teal-800 lg:text-lg dark:text-teal-300 dark:hover:text-teal-200">
        ホームへ戻る
      </Link>
    </div>
  )
}
