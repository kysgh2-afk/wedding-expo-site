const paths = ["/", "/seoul", "/gyeonggi", "/metropolitan", "/popular", "/content"];
const runs = new Map(paths.map(path => [path, []]));
for (let round = 0; round < 3; round++) {
  await Promise.all(paths.map(async path => {
    const start = performance.now();
    const response = await fetch("https://weddinglast.com" + path, {
      cache: "no-store", signal: AbortSignal.timeout(25000),
    });
    const firstByteMs = Math.round(performance.now() - start);
    const html = await response.text();
    if (!response.ok || !html.includes("사이트 주요 메뉴")) throw new Error("Page failed: " + path);
    runs.get(path).push({ firstByteMs, totalMs: Math.round(performance.now() - start) });
  }));
}
const median = values => [...values].sort((a, b) => a - b)[1];
console.log(JSON.stringify([...runs].map(([path, values]) => ({
  path, firstByteMs: median(values.map(x => x.firstByteMs)),
  totalMs: median(values.map(x => x.totalMs)), samples: values,
})), null, 2));
