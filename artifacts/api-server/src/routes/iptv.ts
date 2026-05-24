import { Router } from "express";
import { db } from "@workspace/db";
import { iptvCredentialsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, type AuthenticatedRequest } from "../middlewares/auth.js";

const router = Router();

const IPTV_HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
};

type M3uItem = {
  stream_id: number;
  name: string;
  stream_icon: string;
  category_id: string;
  category_name: string;
  url: string;
};

async function getUserIptvCreds(userId: number) {
  const [creds] = await db
    .select()
    .from(iptvCredentialsTable)
    .where(eq(iptvCredentialsTable.userId, userId))
    .limit(1);
  return creds;
}

async function fetchXtream(serverUrl: string, username: string, password: string, action: string, extraParams = "") {
  const baseUrl = serverUrl.replace(/\/+$/, "");
  const url = `${baseUrl}/player_api.php?username=${encodeURIComponent(username)}&password=${encodeURIComponent(password)}&action=${action}${extraParams}`;
  const res = await fetch(url, { headers: IPTV_HEADERS });
  if (!res.ok) throw new Error(`IPTV server error: ${res.status}`);
  return res.json();
}

async function fetchM3uPlaylist(m3uUrl: string) {
  const res = await fetch(m3uUrl, { headers: IPTV_HEADERS });
  if (!res.ok) throw new Error(`M3U server error: ${res.status}`);
  return res.text();
}

function stableId(value: string) {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function parseM3uAttributes(line: string) {
  const attrs: Record<string, string> = {};
  const attrPattern = /([\w-]+)="([^"]*)"/g;
  let match: RegExpExecArray | null;

  while ((match = attrPattern.exec(line)) !== null) {
    attrs[match[1]] = match[2];
  }

  return attrs;
}

function parseM3uPlaylist(playlist: string): M3uItem[] {
  const lines = playlist
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const items: M3uItem[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (!line.startsWith("#EXTINF")) continue;

    const attrs = parseM3uAttributes(line);
    const commaIndex = line.lastIndexOf(",");
    const name = (commaIndex >= 0 ? line.slice(commaIndex + 1) : attrs["tvg-name"] || "Untitled").trim();
    const url = lines[index + 1] && !lines[index + 1].startsWith("#") ? lines[index + 1] : "";
    if (!url) continue;

    const categoryName = attrs["group-title"] || "Ungrouped";
    const categoryId = String(stableId(categoryName));

    items.push({
      stream_id: stableId(`${name}:${url}`),
      name,
      stream_icon: attrs["tvg-logo"] || "",
      category_id: categoryId,
      category_name: categoryName,
      url,
    });
  }

  return items;
}

async function getM3uItems(m3uUrl: string) {
  return parseM3uPlaylist(await fetchM3uPlaylist(m3uUrl));
}

function getM3uCategories(items: M3uItem[]) {
  const categories = new Map<string, string>();

  for (const item of items) {
    if (!categories.has(item.category_id)) {
      categories.set(item.category_id, item.category_name);
    }
  }

  return Array.from(categories.entries()).map(([categoryId, categoryName]) => ({
    category_id: categoryId,
    category_name: categoryName,
    parent_id: 0,
  }));
}

// GET /api/iptv/categories
router.get("/iptv/categories", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const creds = await getUserIptvCreds(req.userId!);
    if (creds?.iptvType === "m3u") {
      if (!creds.m3uUrl) {
        res.status(400).json({ error: "M3U playlist URL not configured" });
        return;
      }

      res.json(getM3uCategories(await getM3uItems(creds.m3uUrl)));
      return;
    }

    if (!creds || !creds.serverUrl || !creds.username || !creds.password) {
      res.status(400).json({ error: "IPTV credentials not configured" });
      return;
    }
    const data = await fetchXtream(creds.serverUrl, creds.username, creds.password, "get_live_categories");
    res.json(data);
  } catch (err) {
    req.log.error({ err }, "IPTV categories error");
    res.status(500).json({ error: "Failed to fetch categories" });
  }
});

// GET /api/iptv/streams?category_id=xxx
router.get("/iptv/streams", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const creds = await getUserIptvCreds(req.userId!);
    const categoryId = req.query["category_id"] as string | undefined;

    if (creds?.iptvType === "m3u") {
      if (!creds.m3uUrl) {
        res.status(400).json({ error: "M3U playlist URL not configured" });
        return;
      }

      const items = (await getM3uItems(creds.m3uUrl)).filter((item) => !categoryId || item.category_id === categoryId);
      res.json(items.map((item) => ({
        stream_id: item.stream_id,
        name: item.name,
        stream_icon: item.stream_icon,
        epg_channel_id: "",
        category_id: item.category_id,
        category_name: item.category_name,
      })));
      return;
    }

    if (!creds || !creds.serverUrl || !creds.username || !creds.password) {
      res.status(400).json({ error: "IPTV credentials not configured" });
      return;
    }
    const extra = categoryId ? `&category_id=${categoryId}` : "";
    const data = await fetchXtream(creds.serverUrl, creds.username, creds.password, "get_live_streams", extra);
    // Sanitize — don't expose raw server credentials in stream URLs
    const sanitized = (Array.isArray(data) ? data : []).map((s: Record<string, unknown>) => ({
      stream_id: s["stream_id"],
      name: s["name"],
      stream_icon: s["stream_icon"],
      epg_channel_id: s["epg_channel_id"],
      category_id: s["category_id"],
      category_name: null,
    }));
    res.json(sanitized);
  } catch (err) {
    req.log.error({ err }, "IPTV streams error");
    res.status(500).json({ error: "Failed to fetch streams" });
  }
});

// GET /api/iptv/stream/:streamId
router.get("/iptv/stream/:streamId", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const creds = await getUserIptvCreds(req.userId!);
    const { streamId } = req.params as { streamId: string };

    if (creds?.iptvType === "m3u") {
      if (!creds.m3uUrl) {
        res.status(400).json({ error: "M3U playlist URL not configured" });
        return;
      }

      const stream = (await getM3uItems(creds.m3uUrl)).find((item) => String(item.stream_id) === streamId);
      if (!stream) {
        res.status(404).json({ error: "Stream not found" });
        return;
      }

      res.json({ url: stream.url, stream_id: streamId });
      return;
    }

    if (!creds || !creds.serverUrl || !creds.username || !creds.password) {
      res.status(400).json({ error: "IPTV credentials not configured" });
      return;
    }
    const baseUrl = creds.serverUrl.replace(/\/+$/, "");
    const url = `${baseUrl}/live/${creds.username}/${creds.password}/${streamId}.m3u8`;
    res.json({ url, stream_id: streamId });
  } catch (err) {
    req.log.error({ err }, "IPTV stream URL error");
    res.status(500).json({ error: "Failed to get stream URL" });
  }
});

// GET /api/iptv/movies/categories
router.get("/iptv/movies/categories", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const creds = await getUserIptvCreds(req.userId!);
    if (creds?.iptvType === "m3u") {
      if (!creds.m3uUrl) {
        res.status(400).json({ error: "M3U playlist URL not configured" });
        return;
      }

      res.json(getM3uCategories(await getM3uItems(creds.m3uUrl)));
      return;
    }

    if (!creds || !creds.serverUrl || !creds.username || !creds.password) {
      res.status(400).json({ error: "IPTV credentials not configured" });
      return;
    }
    const data = await fetchXtream(creds.serverUrl, creds.username, creds.password, "get_vod_categories");
    res.json(data);
  } catch (err) {
    req.log.error({ err }, "IPTV movie categories error");
    res.status(500).json({ error: "Failed to fetch movie categories" });
  }
});

// GET /api/iptv/movies?category_id=xxx
router.get("/iptv/movies", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const creds = await getUserIptvCreds(req.userId!);
    const categoryId = req.query["category_id"] as string | undefined;

    if (creds?.iptvType === "m3u") {
      if (!creds.m3uUrl) {
        res.status(400).json({ error: "M3U playlist URL not configured" });
        return;
      }

      const items = (await getM3uItems(creds.m3uUrl)).filter((item) => !categoryId || item.category_id === categoryId);
      res.json(items.map((item, index) => ({
        num: index + 1,
        name: item.name,
        stream_type: "m3u",
        stream_id: item.stream_id,
        stream_icon: item.stream_icon,
        rating: "",
        category_id: item.category_id,
      })));
      return;
    }

    if (!creds || !creds.serverUrl || !creds.username || !creds.password) {
      res.status(400).json({ error: "IPTV credentials not configured" });
      return;
    }
    const extra = categoryId ? `&category_id=${categoryId}` : "";
    const data = await fetchXtream(creds.serverUrl, creds.username, creds.password, "get_vod_streams", extra);
    const sanitized = (Array.isArray(data) ? data : []).map((m: Record<string, unknown>) => ({
      num: m["num"],
      name: m["name"],
      stream_type: m["stream_type"],
      stream_id: m["stream_id"],
      stream_icon: m["stream_icon"],
      rating: m["rating"] ?? "",
      category_id: m["category_id"],
    }));
    res.json(sanitized);
  } catch (err) {
    req.log.error({ err }, "IPTV movies error");
    res.status(500).json({ error: "Failed to fetch movies" });
  }
});

// GET /api/iptv/series/categories
router.get("/iptv/series/categories", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const creds = await getUserIptvCreds(req.userId!);
    if (creds?.iptvType === "m3u") {
      if (!creds.m3uUrl) {
        res.status(400).json({ error: "M3U playlist URL not configured" });
        return;
      }

      res.json(getM3uCategories(await getM3uItems(creds.m3uUrl)));
      return;
    }

    if (!creds || !creds.serverUrl || !creds.username || !creds.password) {
      res.status(400).json({ error: "IPTV credentials not configured" });
      return;
    }
    const data = await fetchXtream(creds.serverUrl, creds.username, creds.password, "get_series_categories");
    res.json(data);
  } catch (err) {
    req.log.error({ err }, "IPTV series categories error");
    res.status(500).json({ error: "Failed to fetch series categories" });
  }
});

// GET /api/iptv/series?category_id=xxx
router.get("/iptv/series", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const creds = await getUserIptvCreds(req.userId!);
    const categoryId = req.query["category_id"] as string | undefined;

    if (creds?.iptvType === "m3u") {
      if (!creds.m3uUrl) {
        res.status(400).json({ error: "M3U playlist URL not configured" });
        return;
      }

      const items = (await getM3uItems(creds.m3uUrl)).filter((item) => !categoryId || item.category_id === categoryId);
      res.json(items.map((item) => ({
        series_id: item.stream_id,
        name: item.name,
        cover: item.stream_icon,
        plot: "",
        genre: "",
        rating: "",
        category_id: item.category_id,
      })));
      return;
    }

    if (!creds || !creds.serverUrl || !creds.username || !creds.password) {
      res.status(400).json({ error: "IPTV credentials not configured" });
      return;
    }
    const extra = categoryId ? `&category_id=${categoryId}` : "";
    const data = await fetchXtream(creds.serverUrl, creds.username, creds.password, "get_series", extra);
    const sanitized = (Array.isArray(data) ? data : []).map((s: Record<string, unknown>) => ({
      series_id: s["series_id"],
      name: s["name"],
      cover: s["cover"] ?? "",
      plot: s["plot"] ?? "",
      genre: s["genre"] ?? "",
      rating: s["rating"] ?? "",
      category_id: s["category_id"],
    }));
    res.json(sanitized);
  } catch (err) {
    req.log.error({ err }, "IPTV series error");
    res.status(500).json({ error: "Failed to fetch series" });
  }
});

export default router;
