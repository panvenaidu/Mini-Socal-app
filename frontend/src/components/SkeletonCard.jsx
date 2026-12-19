export default function SkeletonCard({ withImage = false }) {
  return (
    <article className="card post skeleton" aria-hidden="true">
      <div className="post-head">
        <div className="skeleton-avatar pulse" />
        <div className="skeleton-lines">
          <div className="skeleton-line pulse" style={{ width: '38%' }} />
          <div className="skeleton-line pulse" style={{ width: '22%' }} />
        </div>
      </div>
      <div className="skeleton-body">
        <div className="skeleton-line pulse" style={{ width: '92%' }} />
        <div className="skeleton-line pulse" style={{ width: '64%' }} />
      </div>
      {withImage && <div className="skeleton-image pulse" />}
      <div className="skeleton-actions">
        <div className="skeleton-line pulse" style={{ width: '72px' }} />
        <div className="skeleton-line pulse" style={{ width: '96px' }} />
      </div>
    </article>
  );
}
