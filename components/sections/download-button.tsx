"use client";

import { useState } from "react";
import type { ReactNode } from "react";

interface DownloadButtonProps {
  /** While it is empty, the button says the download isn't available yet. */
  url: string;
  /** Goes between the button and its message. */
  children: ReactNode;
}

export function DownloadButton({ url, children }: DownloadButtonProps) {
  const [note, setNote] = useState("");
  return (
    <>
      <span className="glow-ring glow" data-reveal="">
        {url ? (
          <a className="btn btn-primary" href={url}>
            Get it for MT5
          </a>
        ) : (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setNote("The download isn't available yet. Please check back soon.")}
          >
            Get it for MT5
          </button>
        )}
      </span>
      {children}
      <div className="closing-note" role="status" data-reveal="">
        {note}
      </div>
    </>
  );
}
