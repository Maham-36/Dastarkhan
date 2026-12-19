import React from "react";
import seal from "./dastarkhan-seal.svg";
import lettering from "./dastarkhan-wordmark.svg";

// Keep the seal and hand-drawn lettering in proportion at every header width.
export default function DastarkhanLogo() {
  return (
    <span className="dastarkhanLogo">
      <img src={seal} width="100" height="100" alt="" />
      <img src={lettering} width="602" height="96" alt="Dastarkhan" />
    </span>
  );
}
