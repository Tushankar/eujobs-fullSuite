import { useTranslation } from 'react-i18next'
import { Button, Checkbox, Modal } from '@/components/ui'
import styles from './CourseFiltersModal.module.css'

/**
 * Filters of the Learning catalogue (owner 2026-12-07): level, topic (the course category) and "Suggested for me
 * only". Opened from the Filters button in the search bar; a sheet from the bottom on phones (Modal). Filters apply
 * live, like Find jobs; the footer shows how many courses match. `filters` = { level, stream, suggested }, '' = off.
 */
export default function CourseFiltersModal({ open, onClose, levels, topics, filters, onChange, onClear, resultCount }) {
  const { t } = useTranslation('learning')
  const choice = (name, value, label) => (
    <button key={value} type="button" className={styles.choice} aria-pressed={filters[name] === value} onClick={() => onChange(name, value)}>
      {label}
    </button>
  )

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('filters.title')}
      width={480}
      footer={
        <>
          <Button variant="secondary" onClick={onClear}>
            {t('filters.clear')}
          </Button>
          <Button onClick={onClose}>{t('filters.apply', { count: resultCount })}</Button>
        </>
      }
    >
      <div className={styles.groups} data-course-filter-groups>
        <fieldset className={styles.group}>
          <legend className={styles.legend}>{t('catalogue.levelLabel')}</legend>
          <div className={styles.choices}>
            {choice('level', '', t('catalogue.allLevels'))}
            {levels.map((level) => choice('level', level, t(`enums:courseLevel.${level}`)))}
          </div>
        </fieldset>
        <fieldset className={styles.group}>
          <legend className={styles.legend}>{t('filters.topic')}</legend>
          <div className={styles.choices}>
            {choice('stream', '', t('filters.allTopics'))}
            {topics.map((topic) => choice('stream', topic, topic))}
          </div>
        </fieldset>
        <fieldset className={styles.group}>
          <legend className={styles.legend}>{t('filters.show')}</legend>
          <Checkbox checked={Boolean(filters.suggested)} onChange={() => onChange('suggested', filters.suggested ? '' : '1')}>
            {t('filters.suggestedOnly')}
          </Checkbox>
        </fieldset>
      </div>
    </Modal>
  )
}
