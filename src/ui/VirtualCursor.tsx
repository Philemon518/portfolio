import { useEffect, useRef } from 'react'
import { usePointerStore } from '../stores/pointerStore'
import { useHandUiStore } from '../stores/handUiStore'

export function VirtualCursor() {
  const handMode = useHandUiStore((state) => state.handMode)
  const cursor = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const node = cursor.current
    if (!node || !handMode) return
    const paint = ({ clientX, clientY, visible }: ReturnType<typeof usePointerStore.getState>) => {
      node.style.transform = `translate3d(${clientX - 9}px, ${clientY - 9}px, 0)`
      node.style.visibility = visible ? 'visible' : 'hidden'
      document.body.classList.toggle('hand-pointer-active', visible)
    }
    paint(usePointerStore.getState())
    const unsubscribe = usePointerStore.subscribe(paint)
    return () => {
      unsubscribe()
      document.body.classList.remove('hand-pointer-active')
    }
  }, [handMode])

  return handMode ? <div ref={cursor} aria-hidden="true" className="precise-hand-cursor" /> : null
}
