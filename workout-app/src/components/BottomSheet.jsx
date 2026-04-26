import { useEffect } from 'react'

export default function BottomSheet({ isOpen, onClose, title, children }) {
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [isOpen])

  if (!isOpen) return null

  return (
    <>
      <div className="fixed inset-0 bg-black/60 z-40" onClick={onClose} />
      <div className="fixed bottom-0 left-0 right-0 z-50 bg-ash rounded-t-2xl safe-bottom max-h-[85vh] flex flex-col">
        <div className="relative flex items-center justify-between px-5 pt-5 pb-3 border-b border-smoke flex-shrink-0">
          <div className="absolute left-1/2 top-2 -translate-x-1/2 w-10 h-1 bg-smoke rounded-full" />
          <span className="font-mono text-sm tracking-widest text-bone">{title}</span>
          <button onClick={onClose} className="text-steel font-mono text-base active:scale-95 leading-none">✕</button>
        </div>
        <div className="overflow-y-auto flex-1 px-5 py-4">
          {children}
        </div>
      </div>
    </>
  )
}