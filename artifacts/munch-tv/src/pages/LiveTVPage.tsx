import { useState, useRef, useEffect } from "react";
import { useGetIptvCategories, useGetIptvStreams, useGetIptvStreamUrl } from "@workspace/api-client-react";
import type { IptvCategory, IptvStream } from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Clock, Search, Star, Tv, Play } from "lucide-react";
import Hls from "hls.js";

type StoredStream = Pick<IptvStream, "stream_id" | "name"> & Partial<Pick<IptvStream, "stream_icon" | "category_id">>;

const FAVOURITES_KEY = "munch-tv:favourite-live-streams";
const RECENT_KEY = "munch-tv:recent-live-streams";

function readStoredStreams(key: string): StoredStream[] {
  try {
    return JSON.parse(localStorage.getItem(key) || "[]");
  } catch {
    return [];
  }
}

function writeStoredStreams(key: string, streams: StoredStream[]) {
  localStorage.setItem(key, JSON.stringify(streams.slice(0, 24)));
}

export default function LiveTVPage() {
  const [selectedCategory, setSelectedCategory] = useState<string | undefined>(undefined);
  const [selectedStreamId, setSelectedStreamId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [favourites, setFavourites] = useState<StoredStream[]>([]);
  const [recent, setRecent] = useState<StoredStream[]>([]);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);

  const { data: categories, isLoading: catsLoading } = useGetIptvCategories();
  const { data: streams, isLoading: streamsLoading } = useGetIptvStreams(
    selectedCategory ? { category_id: selectedCategory } : undefined
  );
  const { data: streamUrl } = useGetIptvStreamUrl(
    selectedStreamId ? String(selectedStreamId) : "",
    { query: { enabled: !!selectedStreamId, queryKey: [`/api/iptv/stream/${selectedStreamId}`] } }
  );

  useEffect(() => {
    setFavourites(readStoredStreams(FAVOURITES_KEY));
    setRecent(readStoredStreams(RECENT_KEY));
  }, []);

  useEffect(() => {
    if (!streamUrl?.url || !videoRef.current) return;
    if (hlsRef.current) {
      hlsRef.current.destroy();
    }
    if (Hls.isSupported()) {
      const hls = new Hls();
      hls.loadSource(streamUrl.url);
      hls.attachMedia(videoRef.current);
      hls.on(Hls.Events.MANIFEST_PARSED, () => videoRef.current?.play().catch(() => {}));
      hlsRef.current = hls;
    } else if (videoRef.current.canPlayType("application/vnd.apple.mpegurl")) {
      videoRef.current.src = streamUrl.url;
      videoRef.current.play().catch(() => {});
    }
    return () => { hlsRef.current?.destroy(); };
  }, [streamUrl?.url]);

  const filteredStreams = (streams ?? []).filter((s: IptvStream) =>
    s.name.toLowerCase().includes(search.toLowerCase())
  );

  const selectedStream = (streams ?? []).find((stream: IptvStream) => stream.stream_id === selectedStreamId);
  const favouriteIds = new Set(favourites.map((stream) => stream.stream_id));

  const playStream = (stream: StoredStream) => {
    setSelectedStreamId(stream.stream_id);
    setRecent((current) => {
      const next = [stream, ...current.filter((item) => item.stream_id !== stream.stream_id)];
      writeStoredStreams(RECENT_KEY, next);
      return next.slice(0, 24);
    });
  };

  const toggleFavourite = (stream: StoredStream) => {
    setFavourites((current) => {
      const exists = current.some((item) => item.stream_id === stream.stream_id);
      const next = exists
        ? current.filter((item) => item.stream_id !== stream.stream_id)
        : [stream, ...current];

      writeStoredStreams(FAVOURITES_KEY, next);
      return next.slice(0, 24);
    });
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] overflow-hidden">
      <aside className="w-56 flex-shrink-0 border-r border-border overflow-y-auto bg-card/50">
        <div className="p-3 border-b border-border">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Categories</p>
        </div>
        {catsLoading ? (
          <div className="p-3 space-y-2">
            {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-8 w-full" />)}
          </div>
        ) : (
          <div className="p-2 space-y-0.5">
            <button
              onClick={() => setSelectedCategory(undefined)}
              className={`w-full text-left px-3 py-2 text-sm rounded-md transition-colors ${
                !selectedCategory ? "bg-primary text-primary-foreground" : "hover:bg-muted text-foreground"
              }`}
            >
              All Channels
            </button>
            {(categories ?? []).map((cat: IptvCategory) => (
              <button
                key={cat.category_id}
                onClick={() => setSelectedCategory(cat.category_id)}
                className={`w-full text-left px-3 py-2 text-sm rounded-md transition-colors truncate ${
                  selectedCategory === cat.category_id
                    ? "bg-primary text-primary-foreground"
                    : "hover:bg-muted text-foreground"
                }`}
              >
                {cat.category_name}
              </button>
            ))}
          </div>
        )}
      </aside>

      <div className="flex-1 flex flex-col overflow-hidden">
        {selectedStreamId && streamUrl ? (
          <div className="relative bg-black" style={{ aspectRatio: "16/9", maxHeight: "45vh" }}>
            <video
              ref={videoRef}
              className="w-full h-full"
              controls
              autoPlay
            />
            <button
              onClick={() => setSelectedStreamId(null)}
              className="absolute top-2 right-2 bg-black/60 hover:bg-black/80 text-white px-3 py-1 rounded text-sm"
            >
              Close
            </button>
            {selectedStream ? (
              <button
                onClick={() => toggleFavourite(selectedStream)}
                className="absolute top-2 left-2 bg-black/60 hover:bg-black/80 text-white px-3 py-1 rounded text-sm inline-flex items-center gap-1"
              >
                <Star className={`w-4 h-4 ${favouriteIds.has(selectedStream.stream_id) ? "fill-yellow-400 text-yellow-400" : ""}`} />
                Favourite
              </button>
            ) : null}
          </div>
        ) : null}

        <div className="p-3 border-b border-border space-y-3">
          <div className="flex items-center gap-2">
            <Search className="w-4 h-4 text-muted-foreground flex-shrink-0" />
            <Input
              placeholder="Search channels..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-8 border-none bg-transparent focus-visible:ring-0 p-0"
            />
          </div>
          {(favourites.length > 0 || recent.length > 0) && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {favourites.slice(0, 8).map((stream) => (
                <button
                  key={`fav-${stream.stream_id}`}
                  onClick={() => playStream(stream)}
                  className="shrink-0 inline-flex items-center gap-1 rounded-md border border-yellow-500/40 bg-yellow-500/10 px-3 py-2 text-xs text-yellow-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
                  {stream.name}
                </button>
              ))}
              {recent.slice(0, 8).map((stream) => (
                <button
                  key={`recent-${stream.stream_id}`}
                  onClick={() => playStream(stream)}
                  className="shrink-0 inline-flex items-center gap-1 rounded-md border border-border bg-card px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                  {stream.name}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto">
          {streamsLoading ? (
            <div className="p-3 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {Array.from({ length: 12 }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-lg" />)}
            </div>
          ) : filteredStreams.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-3">
              <Tv className="w-12 h-12 opacity-30" />
              <p className="text-sm">
                {streams === undefined ? "Select a category to load channels" : "No channels found"}
              </p>
            </div>
          ) : (
            <div className="p-3 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {filteredStreams.map((stream: IptvStream) => (
                <button
                  key={stream.stream_id}
                  onClick={() => playStream(stream)}
                  className={`group relative flex flex-col items-center gap-2 p-3 rounded-lg border transition-all text-left ${
                    selectedStreamId === stream.stream_id
                      ? "border-primary bg-primary/10"
                      : "border-border bg-card hover:border-primary/50 hover:bg-card/80"
                  }`}
                >
                  {stream.stream_icon ? (
                    <img
                      src={stream.stream_icon}
                      alt={stream.name}
                      className="h-10 w-auto max-w-full object-contain"
                      onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                    />
                  ) : (
                    <Tv className="w-8 h-8 text-muted-foreground" />
                  )}
                  <span className="text-xs font-medium text-center line-clamp-2">{stream.name}</span>
                  <span
                    onClick={(event) => {
                      event.stopPropagation();
                      toggleFavourite(stream);
                    }}
                    className="absolute top-2 right-2 rounded-full bg-black/50 p-1 text-white transition-colors hover:bg-black/80"
                    role="button"
                    tabIndex={0}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        event.stopPropagation();
                        toggleFavourite(stream);
                      }
                    }}
                  >
                    <Star className={`h-4 w-4 ${favouriteIds.has(stream.stream_id) ? "fill-yellow-400 text-yellow-400" : ""}`} />
                  </span>
                  <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 rounded-lg transition-opacity">
                    <Play className="w-6 h-6 text-white" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
