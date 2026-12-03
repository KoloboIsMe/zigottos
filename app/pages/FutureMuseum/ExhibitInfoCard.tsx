import type { ExhibitMetadata } from "./exhibitsData";
import { UI_TEXT } from "./uiText";
import { useDialogFocus } from "./useDialogFocus";

interface ExhibitInfoCardProps {
  exhibit: ExhibitMetadata;
  /** Closes the card (Escape, backdrop click or the close button) */
  onClose: () => void;
  /** Main action at the bottom of the card (resume exploring or go back to the list) */
  primaryAction: { label: string; onClick: () => void };
}

/**
 * Accessible exhibit information card (modal dialog) shown on top of the 3D scene.
 * Neon color is reserved for the title, dates and rules; paragraphs use the off-white text color.
 */
export function ExhibitInfoCard({ exhibit, onClose, primaryAction }: ExhibitInfoCardProps) {
  const dialogRef = useDialogFocus<HTMLElement>();
  const titleId = `exhibit-card-title-${exhibit.id}`;
  const descriptionId = `exhibit-card-tagline-${exhibit.id}`;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 px-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <article
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
        className="fm-panel max-h-[90vh] w-full max-w-xl overflow-y-auto p-6 shadow-[0_0_48px_rgba(0,0,0,0.95)] select-text sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="fm-rule flex items-start justify-between gap-4 border-b pb-4">
          <div>
            <p className="fm-neon fm-mono text-xs tracking-[0.2em] uppercase">
              {exhibit.roomName} · <span>{exhibit.horizon}</span>
            </p>
            <h2
              id={titleId}
              className="fm-neon mt-1.5 text-xl font-light tracking-[0.12em] uppercase sm:text-2xl"
            >
              {exhibit.title}
            </h2>
            <p className="fm-text-muted mt-1 text-sm tracking-[0.06em]">{exhibit.category}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="fm-button shrink-0 px-3 py-1.5 text-xs tracking-[0.16em] uppercase"
          >
            {UI_TEXT.cardClose}
          </button>
        </header>

        <div className="mt-5 space-y-4">
          <p id={descriptionId} className="fm-text text-base font-medium">
            {exhibit.tagline}
          </p>
          <div className="fm-text space-y-3 text-sm leading-relaxed">
            {exhibit.description.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>
        </div>

        <section aria-label={UI_TEXT.cardSpecsLabel} className="mt-6 border-t border-white/10 pt-4">
          <dl className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {exhibit.specs.map((spec) => (
              <div key={spec.label} className="border border-white/10 px-3 py-2">
                <dt className="fm-text-muted text-xs tracking-[0.14em] uppercase">{spec.label}</dt>
                <dd className="fm-text fm-mono mt-0.5 text-sm">{spec.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="mt-6 flex items-center justify-end">
          <button
            type="button"
            data-autofocus
            onClick={primaryAction.onClick}
            className="fm-button px-5 py-2 text-xs tracking-[0.2em] uppercase"
          >
            {primaryAction.label}
          </button>
        </div>
      </article>
    </div>
  );
}
