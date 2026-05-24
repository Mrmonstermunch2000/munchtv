import { useGetProfile } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tv, Film, MonitorPlay, Settings, AlertTriangle } from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/contexts/AuthContext";

export default function DashboardPage() {
  const { user } = useAuth();
  const { data: profile, isLoading } = useGetProfile();

  const sections = [
    { label: "Live TV", icon: Tv, href: "/live", description: "Watch channels from your IPTV provider", color: "text-primary" },
    { label: "Movies", icon: Film, href: "/movies", description: "Browse movies from your connected provider", color: "text-secondary" },
    { label: "Series", icon: MonitorPlay, href: "/series", description: "Browse series from your connected provider", color: "text-purple-400" },
  ];

  return (
    <div className="max-w-4xl mx-auto py-10 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">
          Welcome back{user?.email ? `, ${user.email.split("@")[0]}` : ""}!
        </h1>
        <p className="text-muted-foreground mt-1">Connect your own IPTV provider and watch across your devices.</p>
      </div>

      {!isLoading && profile && !profile.hasIptvCredentials && (
        <div className="mb-6 flex items-start gap-3 p-4 rounded-lg border border-yellow-500/30 bg-yellow-500/10">
          <AlertTriangle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-yellow-400">IPTV credentials not set up</p>
            <p className="text-sm text-muted-foreground mt-0.5">
              Add your Xtream Codes or M3U URL in Settings to start streaming.
            </p>
            <Link href="/settings">
              <Button size="sm" variant="outline" className="mt-2 border-yellow-500/50 text-yellow-400 hover:bg-yellow-500/10">
                <Settings className="w-3.5 h-3.5 mr-1.5" /> Go to Settings
              </Button>
            </Link>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {sections.map((s) => (
          <Link key={s.href} href={s.href}>
            <Card className="border-border bg-card hover:border-primary/40 hover:bg-card/80 transition-all cursor-pointer group">
              <CardContent className="p-6 flex flex-col items-center text-center gap-3">
                <div className={`p-4 rounded-full bg-muted group-hover:scale-110 transition-transform ${s.color}`}>
                  <s.icon className="w-8 h-8" />
                </div>
                <div>
                  <p className="font-semibold text-lg">{s.label}</p>
                  <p className="text-xs text-muted-foreground mt-1">{s.description}</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="mt-10 p-4 rounded-lg border border-border bg-card/50 text-center">
        <p className="text-sm text-muted-foreground">
          Munch TV is a player app. It does not sell or include channels, playlists, movies, series, or IPTV credentials.
        </p>
      </div>
    </div>
  );
}
