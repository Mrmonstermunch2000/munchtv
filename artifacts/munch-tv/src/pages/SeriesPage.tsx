import { useState } from "react";
import { useGetSeriesCategories, useGetIptvSeries } from "@workspace/api-client-react";
import type { IptvCategory, IptvSeriesItem } from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, MonitorPlay, Star } from "lucide-react";

export default function SeriesPage() {
  const [selectedCategory, setSelectedCategory] = useState<string | undefined>(undefined);
  const [search, setSearch] = useState("");

  const { data: categories, isLoading: catsLoading } = useGetSeriesCategories();
  const { data: series, isLoading: seriesLoading } = useGetIptvSeries(
    selectedCategory ? { category_id: selectedCategory } : undefined
  );

  const filtered = (series ?? []).filter((s: IptvSeriesItem) =>
    s.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex h-[calc(100vh-4rem)] overflow-hidden">
      <aside className="w-56 flex-shrink-0 border-r border-border overflow-y-auto bg-card/50">
        <div className="p-3 border-b border-border">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Genres</p>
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
              All Series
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
        <div className="p-3 border-b border-border flex items-center gap-2">
          <Search className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          <Input
            placeholder="Search series..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-8 border-none bg-transparent focus-visible:ring-0 p-0"
          />
        </div>

        <div className="flex-1 overflow-y-auto">
          {seriesLoading ? (
            <div className="p-3 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {Array.from({ length: 15 }).map((_, i) => <Skeleton key={i} className="aspect-[2/3] w-full rounded-lg" />)}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-3">
              <MonitorPlay className="w-12 h-12 opacity-30" />
              <p className="text-sm">
                {series === undefined ? "Select a category to browse series" : "No series found"}
              </p>
            </div>
          ) : (
            <div className="p-3 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {filtered.map((item: IptvSeriesItem) => (
                <div
                  key={item.series_id}
                  className="group relative rounded-lg overflow-hidden border border-border bg-card cursor-pointer hover:border-primary/50 transition-all"
                >
                  <div className="aspect-[2/3] bg-muted relative overflow-hidden">
                    {item.cover ? (
                      <img
                        src={item.cover}
                        alt={item.name}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = "none";
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <MonitorPlay className="w-8 h-8 text-muted-foreground opacity-40" />
                      </div>
                    )}
                    {item.rating && item.rating !== "" && (
                      <div className="absolute top-1.5 right-1.5 bg-black/70 rounded px-1.5 py-0.5 flex items-center gap-0.5">
                        <Star className="w-2.5 h-2.5 text-yellow-400 fill-yellow-400" />
                        <span className="text-xs text-white">{Number(item.rating).toFixed(1)}</span>
                      </div>
                    )}
                    {item.genre && (
                      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-2">
                        <span className="text-xs text-white/70">{item.genre}</span>
                      </div>
                    )}
                  </div>
                  <div className="p-2">
                    <p className="text-xs font-medium line-clamp-2">{item.name}</p>
                    {item.plot && (
                      <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{item.plot}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
