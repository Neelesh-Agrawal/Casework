// "N ideas are back for review" when any are due. Shown on the home page, Your desk and after the daily case.
import { dueReviews } from '../engine/store';
import { onLinkClick } from './router';

export default function ReviewNudge({ store, compact = false }) {
  const n = dueReviews(store).length;
  if (!n) return null;
  return (
    <a href="/review" className={`review-nudge ${compact ? 'review-nudge--compact' : ''}`} onClick={e => onLinkClick(e, '/review')}>
      <span>
        <b>{n === 1 ? '1 idea is back for review' : `${n} ideas are back for review`}</b>
        <span className="muted">Cases you missed a few days ago. About a minute each.</span>
      </span>
      <span className="btn btn-primary btn-sm">Review</span>
    </a>
  );
}
