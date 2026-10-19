import { useState } from 'react'
import { getLevel, setLevel as save } from './storage'
import type { Level } from './types'

/** 選択中の学習レベル（localStorage に保存） */
export function useLevel(): [Level, (l: Level) => void] {
  const [level, setLevel] = useState<Level>(getLevel)
  return [
    level,
    (l) => {
      save(l)
      setLevel(l)
    },
  ]
}
