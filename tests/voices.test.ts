import { describe, expect, it } from "vitest";
import { availableVoices, buildSsml, parseVoiceId, pcmToWav } from "../src/lib/voices";

describe("voices", () => {
  it("buildSsml escapes text, sets voice, rate and sentence pauses", () => {
    const s = buildSsml("করিম <ভাই> & রহিমা। ধন্যবাদ।", "bn-BD-NabanitaNeural", 0.9);
    expect(s).toContain('<voice name="bn-BD-NabanitaNeural">');
    expect(s).toContain('xml:lang="bn-BD"');
    expect(s).toContain('rate="-10%"');
    expect(s).toContain("&lt;ভাই&gt; &amp;");
    expect(s).toContain('।<break time="250ms"/>');
  });
  it("parses provider voice ids and rejects unknown ones", () => {
    expect(parseVoiceId("gemini:Kore")).toEqual({ provider: "gemini", name: "Kore" });
    expect(parseVoiceId("bn-BD-PradeepNeural")).toEqual({ provider: "azure", name: "bn-BD-PradeepNeural" });
    expect(parseVoiceId("gemini:Evil")).toBeNull();
  });
  it("lists only configured providers", () => {
    expect(availableVoices({ gemini: true, azure: false }).every((v) => v.id.startsWith("gemini:"))).toBe(true);
    expect(availableVoices({ gemini: false, azure: false })).toHaveLength(0);
  });
  it("wraps PCM in a valid WAV header", () => {
    const wav = pcmToWav(new Uint8Array(480), 24000);
    expect(wav.length).toBe(524);
    expect(String.fromCharCode(...wav.slice(0, 4))).toBe("RIFF");
    expect(new DataView(wav.buffer).getUint32(24, true)).toBe(24000);
  });
});
