import type { CSSProperties } from "react";
import { Link } from "react-router";
import { FishArt } from "./fish/FishArt";
import type { Museum } from "./museums";
import type { Depart } from "./useDeparture";
import { useBobTempo } from "./useBobTempo";

type Props = { museum: Museum; index: number; onDepart: Depart };

export function FishLink({ museum, index, onDepart }: Props) {
  const { bobRef, slowDown, resume } = useBobTempo();

  return (
    <Link
      to={museum.to}
      className={`fish fish-${museum.era}`}
      style={{ "--i": index } as CSSProperties}
      aria-label={museum.name}
      draggable={false}
      onPointerEnter={(e) => e.pointerType === "mouse" && slowDown()}
      onPointerLeave={(e) => e.pointerType === "mouse" && resume()}
      onFocus={(e) => e.currentTarget.matches(":focus-visible") && slowDown()}
      onBlur={resume}
      onClick={(e) => onDepart(e, museum.to)}
    >
      {/* Un élément par transformation, pour qu'elles se cumulent sans s'écraser. */}
      <span className="fish-depart">
        <span className="fish-bob" ref={bobRef}>
          <span className="fish-zoom">
            <FishArt era={museum.era} name={museum.name} />
          </span>
        </span>
      </span>
    </Link>
  );
}
