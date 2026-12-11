// Íconos en línea (SVG), sin dependencias.
type P = { className?: string }
const base = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, viewBox: '0 0 24 24', 'aria-hidden': true }
export const PlusIcon = ({ className = 'size-5' }: P) => (<svg {...base} className={className}><path d="M12 5v14M5 12h14" /></svg>)
export const MinusIcon = ({ className = 'size-5' }: P) => (<svg {...base} className={className}><path d="M5 12h14" /></svg>)
export const BagIcon = ({ className = 'size-5' }: P) => (<svg {...base} className={className}><path d="M6 7h12l1 13H5L6 7Z" /><path d="M9 7a3 3 0 0 1 6 0" /></svg>)
export const CloseIcon = ({ className = 'size-5' }: P) => (<svg {...base} className={className}><path d="M6 6l12 12M18 6 6 18" /></svg>)
export const ClockIcon = ({ className = 'size-4' }: P) => (<svg {...base} className={className}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>)
export const WhatsAppIcon = ({ className = 'size-5' }: P) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.4-.3Z" /></svg>
)
export const SparkIcon = ({ className = 'size-4' }: P) => (<svg {...base} className={className}><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" /></svg>)
export const TrashIcon = ({ className = 'size-4' }: P) => (<svg {...base} className={className}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>)
export const EditIcon = ({ className = 'size-4' }: P) => (<svg {...base} className={className}><path d="M4 20h4L19 9l-4-4L4 16v4Z" /></svg>)
export const DownloadIcon = ({ className = 'size-4' }: P) => (<svg {...base} className={className}><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg>)
export const PrintIcon = ({ className = 'size-4' }: P) => (<svg {...base} className={className}><path d="M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z" /></svg>)
export const LinkIcon = ({ className = 'size-4' }: P) => (<svg {...base} className={className}><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></svg>)
export const SunIcon = ({ className = 'size-4' }: P) => (<svg {...base} className={className}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>)
