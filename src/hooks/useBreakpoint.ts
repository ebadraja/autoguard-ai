import { useEffect, useState } from 'react'

export type ViewMode = 'desktop' | 'lcd' | 'mobile'

const read = () => ({ width: window.innerWidth, height: window.innerHeight })

export function modeFor({ width, height }: { width: number; height: number }): ViewMode {
  if (width < 768 || height > width) return 'mobile'
  return width >= 1440 ? 'desktop' : 'lcd'
}

/** The view that suits this window, along with its size. */
export function useBreakpoint() {
  const [size, setSize] = useState(read)
  useEffect(() => {
    const onResize = () => setSize(read())
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  return { ...size, mode: modeFor(size) }
}
