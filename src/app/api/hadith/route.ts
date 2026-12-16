import { NextResponse } from "next/server";
import { getIndex, searchHadith, toDto } from "@/lib/hadith-server";
import { CURATED } from "@/lib/curated-hadith";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const u = new URL(req.url).searchParams;
  const idx = getIndex();

  if (u.get("meta")) {
    return NextResponse.json({ topicCounts: idx.topicCounts, colCounts: idx.colCounts, total: idx.items.length });
  }
  if (u.get("daily")) {
    const day = Math.floor(Date.now() / 86400000);
    const i = day % CURATED.length;
    return NextResponse.json({ item: toDto(idx.byId.get(`curated:${i + 1}`)!) });
  }
  const id = u.get("id");
  if (id) {
    const it = idx.byId.get(id);
    if (!it) return NextResponse.json({ error: "not found" }, { status: 404 });
    const related = it.topics.length
      ? searchHadith({ topic: it.topics[0], sort: "short", size: 6 }).items.filter((x) => x.id !== id).slice(0, 4)
      : [];
    return NextResponse.json({ item: toDto(it), related });
  }
  const ids = u.get("ids");
  if (ids) {
    const list = ids
      .split(",")
      .slice(0, 60)
      .map((x) => idx.byId.get(x))
      .filter(Boolean)
      .map((x) => toDto(x!));
    return NextResponse.json({ items: list });
  }
  const res = searchHadith({
    q: u.get("q") || "",
    topic: u.get("topic") || "",
    col: u.get("col") || "",
    sort: u.get("sort") || "",
    page: Number(u.get("page")) || 1,
    size: 20,
  });
  return NextResponse.json(res);
}
