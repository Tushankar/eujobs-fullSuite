import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { X } from 'lucide-react'
import { cx } from '@/utils/cx.js'
import { Field, Icon } from '@/components/ui'
import fieldStyles from '@/components/ui/Field.module.css'
import styles from './JobAlertModal.module.css'

/** `value` → the finished words (pills) and the word still being typed. A trailing space means the last word is done. */
function split(value) {
  const words = value.split(/\s+/).filter(Boolean)
  return /\s$/.test(value) || !value ? { words, draft: '' } : { words: words.slice(0, -1), draft: words.at(-1) ?? '' }
}

/** Joins the pills and the typed word back into the stored keywords. */
const join = (words, draft) => (words.length ? `${words.join(' ')} ` : '') + draft

/**
 * Keywords as removable pills (2026-12-07). The value stays one string of words, as the server stores it: a space,
 * comma or Enter finishes a word, Backspace in the empty box takes the last pill back. A finished value ends with a
 * space, so pass existing keywords with one (`toKeywordsValue`).
 */
export default function KeywordsField({ label, hint, error, value, onChange, name, placeholder }) {
  const { t } = useTranslation()
  const id = useId()
  const { words, draft } = split(value)

  function type(text) {
    onChange(join(words, text.replace(/,/g, ' ').replace(/^\s+/, '')))
  }

  function onKeyDown(event) {
    if (event.key === 'Enter') {
      // Enter finishes the word instead of sending the form.
      event.preventDefault()
      if (draft) onChange(`${join(words, draft)} `)
    } else if (event.key === 'Backspace' && !draft && words.length) {
      event.preventDefault()
      onChange(join(words.slice(0, -1), words.at(-1)))
    }
  }

  return (
    <Field id={id} label={label} hint={hint} error={error}>
      {({ describedBy, invalid }) => (
        <div className={cx(fieldStyles.control, styles.keywords, invalid && fieldStyles.invalid)} data-keywords-field>
          {words.map((word, index) => (
            <span key={`${word}-${index}`} className={styles.keyword}>
              {word}
              <button
                type="button"
                className={styles.keywordRemove}
                aria-label={t('jobAlerts:form.removeKeyword', { word })}
                onClick={() => onChange(join(words.filter((_, position) => position !== index), draft))}
              >
                <Icon as={X} size={12} />
              </button>
            </span>
          ))}
          <input
            id={id}
            name={name}
            className={cx(fieldStyles.input, styles.keywordInput)}
            value={draft}
            placeholder={words.length ? t('jobAlerts:form.keywordsAdd') : placeholder}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            autoComplete="off"
            onChange={(event) => type(event.target.value)}
            onKeyDown={onKeyDown}
          />
        </div>
      )}
    </Field>
  )
}

/** Stored keywords as this field's value: every word already a pill. */
export const toKeywordsValue = (keywords) => (keywords?.trim() ? `${keywords.trim()} ` : '')
