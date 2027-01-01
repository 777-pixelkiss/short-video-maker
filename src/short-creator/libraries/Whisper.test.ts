import { describe, expect, it, vi } from "vitest";
import type { Config } from "../../config";
import { Whisper } from "./Whisper";

const transcribe = vi.hoisted(() => vi.fn());
vi.mock("@remotion/install-whisper-cpp", () => ({ transcribe }));
vi.mock("../../logger", () => ({ logger: { debug: vi.fn() } }));

function segment(from: number, to: number, ...parts: string[]) {
  return {
    text: parts.join(""),
    offsets: { from, to },
    tokens: parts.map((text) => ({ text })),
  };
}

describe("Whisper.CreateCaption", () => {
  const whisper = new Whisper({ whisperInstallPath: "." } as Config);

  it("appends only the current word piece or punctuation", async () => {
    transcribe.mockResolvedValueOnce({
      transcription: [segment(0, 900, " Play", "ing", " now", "!")],
    });
    expect(await whisper.CreateCaption("sample.wav")).toEqual([
      { text: " Playing", startMs: 0, endMs: 900 },
      { text: " now!", startMs: 0, endMs: 900 },
    ]);
  });

  it("extends the previous word across segments without repeating the next word", async () => {
    transcribe.mockResolvedValueOnce({
      transcription: [
        segment(0, 300, " Sun"),
        segment(300, 700, "rise", " today"),
      ],
    });
    expect(await whisper.CreateCaption("sample.wav")).toEqual([
      { text: " Sunrise", startMs: 0, endMs: 700 },
      { text: " today", startMs: 300, endMs: 700 },
    ]);
  });
});
