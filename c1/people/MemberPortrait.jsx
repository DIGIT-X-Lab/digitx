import { publicAsset } from "../assets";
import "./portraits.css";

export function MemberPortrait({ r, expanded = false }) {
  return (
    <div
      className={`member-portrait ${expanded ? "profile" : "portrait"}`}
      data-member={r.id}
    >
      <img
        src={publicAsset(r.portrait.light)}
        alt={expanded ? r.portrait.alt : ""}
        loading={expanded ? "eager" : "lazy"}
        decoding="async"
      />
    </div>
  );
}
