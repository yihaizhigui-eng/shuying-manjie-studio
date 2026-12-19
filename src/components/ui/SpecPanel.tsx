"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { countsFor, specLabel, VIDEO_DURATIONS } from "@/lib/generation/spec";
import type { ApiFormat, AspectRatio, ImageClarity, VideoResolution } from "@/lib/providers/types";

export type SpecValue = {
  follow: boolean;
  aspect: AspectRatio;
  clarity?: ImageClarity;
  resolution?: VideoResolution;
  duration?: number;
  count?: number;
};

export function SpecPanel({
  kind,
  format,
  value,
  aspects,
  clarities,
  resolutions,
  onChange,
}: {
  kind: "image" | "video";
  format?: ApiFormat;
  value: SpecValue;
  aspects: AspectRatio[];
  clarities?: ImageClarity[];
  resolutions?: VideoResolution[];
  onChange: (value: SpecValue) => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onDown = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, []);
  const counts = countsFor(format);
  return (
    <div ref={root} className="relative">
      <button type="button" className="rounded-full px-2 py-1 text-[12px] text-white/70 transition-colors hover:text-white" onClick={() => setOpen((v) => !v)}>
        {specLabel({
          aspect: value.aspect,
          follow: value.follow,
          clarity: value.clarity,
          resolution: value.resolution,
          duration: value.duration,
          kind,
        })}
      </button>
      {open ? (
        <div className="mj-menu absolute bottom-9 left-0 z-30 w-[280px] space-y-3 p-3">
          <Row label="画幅">
            <Chip active={value.follow} onClick={() => onChange({ ...value, follow: true })}>跟随</Chip>
            {aspects.map((aspect) => (
              <Chip key={aspect} active={!value.follow && value.aspect === aspect} onClick={() => onChange({ ...value, follow: false, aspect })}>
                {aspect}
              </Chip>
            ))}
          </Row>
          {kind === "image" ? (
            <Row label="清晰度">
              {(clarities || ["1k"]).map((item) => (
                <Chip key={item} active={(value.clarity || "1k") === item} onClick={() => onChange({ ...value, clarity: item })}>
                  {item.toUpperCase()}
                </Chip>
              ))}
            </Row>
          ) : (
            <Row label="分辨率">
              {(resolutions || ["720p", "1080p"]).map((item) => (
                <Chip key={item} active={(value.resolution || "720p") === item} onClick={() => onChange({ ...value, resolution: item })}>
                  {item.toUpperCase()}
                </Chip>
              ))}
            </Row>
          )}
          {kind === "video" ? (
            <Row label="时长">
              {VIDEO_DURATIONS.map((item) => (
                <Chip key={item} active={(value.duration || 5) === item} onClick={() => onChange({ ...value, duration: item })}>
                  {item}s
                </Chip>
              ))}
            </Row>
          ) : counts.length > 1 ? (
            <Row label="张数">
              {counts.map((item) => (
                <Chip key={item} active={(value.count || 1) === item} onClick={() => onChange({ ...value, count: item })}>
                  {item}张
                </Chip>
              ))}
            </Row>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <div className="mb-1 text-[11px] text-white/40">{label}</div>
      <div className="flex flex-wrap gap-1">{children}</div>
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`h-7 rounded-full px-2 text-[11px] transition-colors ${active ? "bg-white/15 text-white" : "text-white/50 hover:text-white"}`}
    >
      {children}
    </button>
  );
}
