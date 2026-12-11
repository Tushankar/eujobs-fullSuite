import { useState } from 'react'
import { Trans } from 'react-i18next'
import { BRAND } from '@/app/brand.js'

/** M-197: "© {current year} EU Jobs". */
export default function Copyright() {
  const [year] = useState(() => new Date().getFullYear())
  return (
    <>
      © {year} {BRAND.name}
    </>
  )
}

/** Footer credit linking externally to the agency website (`kyptronix.us`). */
export function DeveloperCredit({ className, linkClassName }) {
  return (
    <span className={className}>
      <Trans
        i18nKey="common:credit.designedBy"
        components={{
          site: <a href="https://kyptronix.us" target="_blank" rel="noopener noreferrer external" className={linkClassName} />,
        }}
      />
    </span>
  )
}
