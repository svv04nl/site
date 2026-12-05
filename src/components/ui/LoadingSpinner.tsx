/** The spinner a list shows while its first data loads. */
export default function LoadingSpinner() {
  return (
    <div className="schedule-loading" aria-label="Laden…">
      <span className="schedule-spinner" />
    </div>
  )
}
