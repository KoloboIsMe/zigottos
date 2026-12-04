import type { Era } from "../museums";
import { FishShape } from "./FishShape";
import { FutureDetails } from "./FutureDetails";
import { PastDetails } from "./PastDetails";
import { PresentDetails } from "./PresentDetails";

const details: Record<Era, () => React.JSX.Element> = {
  past: PastDetails,
  present: PresentDetails,
  future: FutureDetails,
};

export function FishArt({ era, name }: { era: Era; name: string }) {
  const Details = details[era];
  const [first, second] = name.split(" ");

  return (
    <svg className="fish-art" viewBox="0 0 320 200" aria-hidden="true" focusable="false">
      <FishShape era={era}>
        <Details />
      </FishShape>
      <text className="fish-name" textAnchor="middle">
        <tspan x="152" y="96">{first}</tspan>
        <tspan x="152" y="126">{second}</tspan>
      </text>
    </svg>
  );
}
