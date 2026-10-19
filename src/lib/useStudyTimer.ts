import { useEffect } from 'react'
import { addStudySeconds } from './storage'

const TICK = 15 // 秒
const IDLE = 120 // 秒。これより長く操作が無ければ数えない

/**
 * 学習時間を数える：画面が表示されていて、直近2分以内に操作（タップ・キー・スクロール）があるあいだ、15秒ごとに加算する
 */
export function useStudyTimer() {
  useEffect(() => {
    let last = Date.now()
    const mark = () => {
      last = Date.now()
    }
    const events = ['pointerdown', 'keydown', 'scroll', 'touchstart'] as const
    events.forEach((e) => window.addEventListener(e, mark, { passive: true }))
    const t = setInterval(() => {
      if (document.visibilityState === 'visible' && Date.now() - last < IDLE * 1000) addStudySeconds(TICK)
    }, TICK * 1000)
    return () => {
      clearInterval(t)
      events.forEach((e) => window.removeEventListener(e, mark))
    }
  }, [])
}
