import type { RouteObject } from 'react-router-dom'
import Layout from './components/Layout'
import RouteError from './components/RouteError'
import HomePage from './pages/HomePage'
import RoadmapPage from './pages/RoadmapPage'
import LessonPage from './pages/LessonPage'
import QuizPage from './pages/QuizPage'
import NotFoundPage from './pages/NotFoundPage'
import FiguresPage from './pages/FiguresPage'
import MockPage from './pages/MockPage'
import RecordsPage from './pages/RecordsPage'
import GlossaryPage from './pages/GlossaryPage'
import ReviewPage from './pages/ReviewPage'

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    // 画面の表示に失敗したときは日本語の案内を出す。内側の errorElement でヘッダーと下のナビを残し、外側は Layout 自体が落ちたとき用
    errorElement: <RouteError />,
    children: [
      {
        errorElement: <RouteError />,
        children: [
          { path: '/', element: <HomePage /> },
          { path: '/roadmap', element: <RoadmapPage /> },
          { path: '/lesson/:id', element: <LessonPage /> },
          { path: '/quiz/:kind/:id?', element: <QuizPage /> },
          { path: '/figures/:name?', element: <FiguresPage /> },
          { path: '/mock/:view?/:id?', element: <MockPage /> },
          { path: '/records', element: <RecordsPage /> },
          { path: '/glossary', element: <GlossaryPage /> },
          { path: '/review', element: <ReviewPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]
