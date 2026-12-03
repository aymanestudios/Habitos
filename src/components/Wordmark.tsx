import { APP_NAME, APP_SLOGAN } from '@/lib/constants'

type Props = { className?: string; slogan?: boolean; sloganClassName?: string }

// Logotipo tipográfico de Xenow: "Xeno" + "w" (de "now", ahora) en turquesa. Se lee como "Xenow" para
// lectores de pantalla y buscadores (aria-label). Colores oficiales, sin imágenes.
export function Wordmark({ className = 'text-3xl', slogan = false, sloganClassName = 'mt-1 text-muted' }: Props) {
  return (
    <span className="inline-flex flex-col items-center">
      <span aria-label={APP_NAME} role="img" className={`font-black leading-none tracking-tight ${className}`}>
        <span aria-hidden="true">
          Xeno<span style={{ color: 'var(--brand-edge)' }}>w</span>
        </span>
      </span>
      {slogan && <span className={sloganClassName}>{APP_SLOGAN}</span>}
    </span>
  )
}
