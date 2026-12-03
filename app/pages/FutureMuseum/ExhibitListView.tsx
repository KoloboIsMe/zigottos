import { useMemo } from "react";
import type { ExhibitMetadata } from "./exhibitsData";
import { UI_TEXT } from "./uiText";
import { useDialogFocus } from "./useDialogFocus";

interface ExhibitListViewProps {
  exhibits: readonly ExhibitMetadata[];
  onSelect: (exhibit: ExhibitMetadata) => void;
  onClose: () => void;
  /** Exhibit whose button receives focus on open (e.g. when coming back from its card) */
  initialFocusId?: string | null;
}

interface RoomGroup {
  id: string;
  roomName: string;
  horizon: string;
  exhibits: ExhibitMetadata[];
}

/** Groups exhibits by room while keeping the catalog order */
function groupByRoom(exhibits: readonly ExhibitMetadata[]): RoomGroup[] {
  const groups = new Map<string, RoomGroup>();
  for (const exhibit of exhibits) {
    const group = groups.get(exhibit.roomName) ?? {
      id: exhibit.roomSignId,
      roomName: exhibit.roomName,
      horizon: exhibit.horizon,
      exhibits: [],
    };
    group.exhibits.push(exhibit);
    groups.set(exhibit.roomName, group);
  }
  return Array.from(groups.values());
}

/**
 * Text-only, keyboard and screen-reader friendly view of every exhibit.
 * Each entry is a native button that opens the same info card as the 3D scene.
 */
export function ExhibitListView({
  exhibits,
  onSelect,
  onClose,
  initialFocusId,
}: ExhibitListViewProps) {
  const dialogRef = useDialogFocus<HTMLElement>();
  const groups = useMemo(() => groupByRoom(exhibits), [exhibits]);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/80 px-4 backdrop-blur-xs">
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="exhibit-list-title"
        aria-describedby="exhibit-list-intro"
        tabIndex={-1}
        className="fm-panel max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6 select-text sm:p-7"
      >
        <header className="fm-rule flex items-start justify-between gap-4 border-b pb-4">
          <div>
            <h2
              id="exhibit-list-title"
              className="fm-neon text-xl font-light tracking-[0.12em] uppercase"
            >
              {UI_TEXT.listTitle}
            </h2>
            <p id="exhibit-list-intro" className="fm-text-muted mt-1 text-sm">
              {UI_TEXT.listIntro}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="fm-button shrink-0 px-3 py-1.5 text-xs tracking-[0.16em] uppercase"
          >
            {UI_TEXT.listClose}
          </button>
        </header>

        {groups.map((group) => {
          const headingId = `exhibit-list-room-${group.id}`;
          return (
            <section key={group.roomName} aria-labelledby={headingId} className="mt-6">
              <h3 id={headingId} className="fm-neon text-base tracking-[0.1em] uppercase">
                {group.roomName}{" "}
                <span className="fm-mono fm-text-muted text-sm normal-case">({group.horizon})</span>
              </h3>
              <ul className="mt-3 space-y-2">
                {group.exhibits.map((exhibit) => (
                  <li key={exhibit.id}>
                    <button
                      type="button"
                      data-autofocus={exhibit.id === initialFocusId ? true : undefined}
                      onClick={() => onSelect(exhibit)}
                      className="fm-button w-full px-4 py-3 text-left"
                    >
                      <span className="fm-text block text-base font-medium">{exhibit.title}</span>
                      <span className="fm-text-muted block text-sm">
                        {exhibit.category} — {exhibit.tagline}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </section>
    </div>
  );
}
