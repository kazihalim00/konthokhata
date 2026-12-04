import { describe, expect, it } from "vitest";
import { buildSsml } from "../src/lib/voices";

describe("buildSsml", () => {
  it("escapes text, sets voice, rate and sentence pauses", () => {
    const s = buildSsml("করিম <ভাই> & রহিমা। ধন্যবাদ।", "bn-BD-NabanitaNeural", 0.9);
    expect(s).toContain('<voice name="bn-BD-NabanitaNeural">');
    expect(s).toContain('xml:lang="bn-BD"');
    expect(s).toContain('rate="-10%"');
    expect(s).toContain("&lt;ভাই&gt; &amp;");
    expect(s).toContain('।<break time="250ms"/>');
  });
});
