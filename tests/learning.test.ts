import { describe, expect, it } from "vitest";
import { ALL_LESSONS, COURSE, LESSON_IDS, nextLesson } from "@/lib/learning/course";
import { parseSpotifyLink, SPOTIFY_PRESETS } from "@/lib/learning/spotify";
import { channelIdFromInput, CURATED_CHANNELS, parseChannelFeed } from "@/lib/learning/videos";
import { columnIndex, columnLetter, columnStats, displayValue, evaluateSheet, parseNumber, SHEET_TEMPLATES } from "@/lib/sheets/formula";

describe("notes spreadsheet engine", () => {
  it("maps columns and reads Brazilian numbers", () => {
    expect(columnIndex("A")).toBe(0);
    expect(columnIndex("AA")).toBe(26);
    expect(columnLetter(27)).toBe("AB");
    expect(parseNumber("1.234,56")).toBe(1234.56);
    expect(parseNumber("12,5")).toBe(12.5);
    expect(parseNumber("R$ 10")).toBe(10);
    expect(parseNumber("-3")).toBe(-3);
    expect(parseNumber("abc")).toBeNull();
  });

  it("evaluates formulas, ranges and functions", () => {
    const v = evaluateSheet([
      ["10", "2", "=A1*B1"],
      ["5,5", "texto", "=SOMA(A1:A2)"],
      ["=MEDIA(A1:A2)", "=MAX(A1;A2;30)", "=ARRED(10/3;2)"],
      ["=(A1+A2)/2-1", "=CONT(A1:B2)", "=SUM(A1,A2)"],
    ]);
    expect(v[0][2]).toBe(20);
    expect(v[1][2]).toBe(15.5);
    expect(v[2][0]).toBe(7.75);
    expect(v[2][1]).toBe(30);
    expect(v[2][2]).toBe(3.33);
    expect(v[3][0]).toBe(6.75);
    expect(v[3][1]).toBe(3); // text cells are not counted
    expect(v[3][2]).toBe(15.5);
    expect(displayValue("=A1*B1", v[0][2])).toBe("20");
  });

  it("returns error values instead of throwing", () => {
    const v = evaluateSheet([
      ["=1/0", "=B1", "=FOO(1)"],
      ["=A1+1", "=texto", "=A9"],
      ["abc", "=A3*2", "=1+"],
    ]);
    expect(v[0][0]).toBe("#DIV/0!");
    expect(v[0][1]).toBe("#CICLO");
    expect(v[0][2]).toBe("#NOME?");
    expect(v[1][0]).toBe("#DIV/0!"); // errors propagate
    expect(v[1][1]).toBe("#NOME?");
    expect(v[1][2]).toBe("#REF!");
    expect(v[2][1]).toBe("#VALOR!");
    expect(v[2][2]).toBe("#ERRO");
  });

  it("sums numeric columns for the footer", () => {
    const v = evaluateSheet([["10"], ["x"], ["=A1*2"]]);
    expect(columnStats(v, 0)).toEqual({ sum: 30, avg: 15, count: 2 });
    expect(columnStats([["a"]], 0)).toBeNull();
  });

  it("templates are rectangular", () => {
    for (const t of SHEET_TEMPLATES) {
      const d = t.data();
      expect(d.rows.every((r) => r.length === d.columns.length), t.id).toBe(true);
    }
  });
});

describe("course", () => {
  it("has unique lessons with valid quizzes and practice links", () => {
    expect(LESSON_IDS.size).toBe(ALL_LESSONS.length);
    expect(COURSE.length).toBe(6);
    for (const l of ALL_LESSONS) {
      expect(l.quiz.length, l.id).toBeGreaterThan(0);
      for (const q of l.quiz) expect(q.answer >= 0 && q.answer < q.options.length, `${l.id}: ${q.q}`).toBe(true);
      for (const p of l.practice) expect(p.href.startsWith("/"), l.id).toBe(true);
    }
  });

  it("points to the first unfinished lesson", () => {
    expect(nextLesson({})?.id).toBe(ALL_LESSONS[0].id);
    expect(nextLesson({ [ALL_LESSONS[0].id]: { completedAt: "x", score: 2 } })?.id).toBe(ALL_LESSONS[1].id);
  });
});

describe("youtube and spotify", () => {
  it("reads a channel feed", () => {
    const xml = `<feed><yt:channelId>UCxm0tptjIc76-i26EKQ9NpA</yt:channelId><author><name>InfoMoney</name></author>
      <entry><yt:videoId>abcdefghijk</yt:videoId><yt:channelId>UCxm0tptjIc76-i26EKQ9NpA</yt:channelId><title>Ibovespa &amp; dólar ao vivo</title>
      <link rel="alternate" href="https://www.youtube.com/watch?v=abcdefghijk"/><published>2026-11-30T12:00:00+00:00</published></entry>
      <entry><yt:videoId>short123456</yt:videoId><title>Corte</title><link rel="alternate" href="https://www.youtube.com/shorts/short123456"/><published>2026-11-30T11:00:00+00:00</published></entry>
      <entry><yt:videoId>bad</yt:videoId><title>x</title><published>2026-11-30T11:00:00+00:00</published></entry></feed>`;
    const v = parseChannelFeed(xml, "?");
    expect(v).toHaveLength(2);
    expect(v[0]).toMatchObject({ id: "abcdefghijk", title: "Ibovespa & dólar ao vivo", channelName: "InfoMoney", short: false, live: "unknown" });
    expect(v[1].short).toBe(true);
  });

  it("recognizes channel ids and Spotify links", () => {
    expect(channelIdFromInput("https://www.youtube.com/channel/UCntXeFBe7WME5MEw4LE-tCg/videos")).toBe("UCntXeFBe7WME5MEw4LE-tCg");
    expect(channelIdFromInput("@stormer")).toBeNull();
    expect(new Set(CURATED_CHANNELS.map((c) => c.id)).size).toBe(CURATED_CHANNELS.length);
    expect(parseSpotifyLink("https://open.spotify.com/intl-pt/playlist/37i9dQZF1DWZeKCadgRdKQ?si=abc")).toBe("playlist/37i9dQZF1DWZeKCadgRdKQ");
    expect(parseSpotifyLink("spotify:album:4aawyAB9vmqN3uQ7FjRGTy")).toBe("album/4aawyAB9vmqN3uQ7FjRGTy");
    expect(parseSpotifyLink("https://evil.com/playlist/37i9dQZF1DWZeKCadgRdKQ")).toBeNull();
    expect(SPOTIFY_PRESETS.every((p) => parseSpotifyLink(`https://open.spotify.com/${p.uri}`) === p.uri)).toBe(true);
  });
});
