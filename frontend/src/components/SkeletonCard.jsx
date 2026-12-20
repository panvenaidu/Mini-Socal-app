export default function SkeletonCard({ withImage = false }) {
  return (
    <article className="post skeleton-row" aria-hidden="true">
      <div className="post-gutter">
        <div className="skel skel-avatar" />
      </div>
      <div className="post-content">
        <div className="skel-byline">
          <div className="skel skel-line" style={{ width: '116px' }} />
          <div className="skel skel-line" style={{ width: '36px' }} />
        </div>
        <div className="skel-copy">
          <div className="skel skel-line" style={{ width: '92%' }} />
          <div className="skel skel-line" style={{ width: '64%' }} />
        </div>
        {withImage && <div className="skel skel-media" />}
        <div className="skel-actions">
          <div className="skel skel-pill" />
          <div className="skel skel-pill" />
          <div className="skel skel-pill" />
        </div>
      </div>
    </article>
  );
}
