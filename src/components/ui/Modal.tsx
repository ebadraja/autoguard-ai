import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { ICON_BUTTON } from '../layout/styles'

interface ModalProps {
  title: string
  onClose: () => void
  children: ReactNode
}

/** Native dialog: the browser traps focus, closes on Escape and returns focus afterwards. */
export function Modal({ title, onClose, children }: ModalProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === dialog.current) onClose()
      }}
      className="modal m-auto max-h-[85vh] w-[520px] max-w-[calc(100vw-32px)] overflow-y-auto rounded-lg border border-border bg-surface p-0 text-body text-text shadow-xl lcd:text-[16px] mobile:w-[358px]"
    >
      <div className="p-6 pt-4 mobile:p-4 mobile:pt-3">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 id={titleId} className="text-h2">
            {title}
          </h2>
          <button type="button" aria-label="Close" title="Close" onClick={onClose} className={`${ICON_BUTTON} -mr-2`}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
