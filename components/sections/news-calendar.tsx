"use client";

import { useState } from "react";
import { newsReleases } from "@/content/site";

const CLOCK_AT_START = "Mon 3 Mar, 09:00";

export function NewsCalendar() {
  /** Releases the replay clock has gone past. */
  const [released, setReleased] = useState(3);
  const atStart = released === 0;
  const atEnd = released === newsReleases.length;

  return (
    <div className="frame" data-reveal="">
      <div className="toolbar">
        <b className="num" role="status">
          Replay clock: {atStart ? CLOCK_AT_START : newsReleases[released - 1].time}
        </b>
        <button type="button" className="key" disabled={atStart} onClick={() => setReleased(released - 1)}>
          Back
        </button>
        <button type="button" className="key" disabled={atEnd} onClick={() => setReleased(released + 1)}>
          Next release
        </button>
      </div>
      <table className="calendar num">
        <thead>
          <tr>
            <th>Server time</th>
            <th>Release</th>
            <th>Forecast</th>
            <th>Previous</th>
            <th>Actual</th>
          </tr>
        </thead>
        <tbody>
          {newsReleases.map(({ time, name, forecast, previous, actual, highImpact }, i) => (
            <tr key={name} className={i === released - 1 ? "latest" : undefined}>
              <td>{time}</td>
              <td>
                <span className={highImpact ? "dot high" : "dot"} />
                {name}
              </td>
              <td data-label="Forecast">{forecast}</td>
              <td data-label="Previous">{previous}</td>
              <td data-label="Actual" className={i < released ? undefined : "unreleased"}>
                {i < released ? actual : "Hidden"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
