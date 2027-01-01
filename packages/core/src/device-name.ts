/** "Chrome on Windows" from a browser's user agent, for sign-in emails. Parts it can't tell are null. */
export function deviceName(userAgent: string): { browser: string | null; system: string | null } {
  const first = (list: [RegExp, string][]) => list.find(([re]) => re.test(userAgent))?.[1] ?? null;
  return {
    // Order matters: most browsers also claim to be Chrome and Safari.
    browser: first([
      [/Edg(e|A|iOS)?\//, "Edge"],
      [/OPR\/|Opera|OPiOS/, "Opera"],
      [/SamsungBrowser\//, "Samsung Internet"],
      [/Firefox\/|FxiOS\//, "Firefox"],
      [/Chrome\/|CriOS\//, "Chrome"],
      [/Safari\//, "Safari"],
    ]),
    system: first([
      [/iPhone/, "iPhone"],
      [/iPad/, "iPad"],
      [/Android/, "Android"],
      [/Windows/, "Windows"],
      [/CrOS/, "ChromeOS"],
      [/Macintosh|Mac OS X/, "Mac"],
      [/Linux/, "Linux"],
    ]),
  };
}
