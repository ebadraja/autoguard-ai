import { useState } from 'react'
import { savePdf, type ReportData } from '../core/reports'

export function usePdfDownload() {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  const download = async (data: ReportData) => {
    setBusy(true)
    setFailed(false)
    try {
      await savePdf(data)
    } catch (error) {
      console.error('PDF failed:', error)
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }
  return { busy, failed, download }
}
