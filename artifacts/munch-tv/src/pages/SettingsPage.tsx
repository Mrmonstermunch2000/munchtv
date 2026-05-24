import { useState } from "react";
import { useGetProfile, useSaveIptvCredentials } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useQueryClient } from "@tanstack/react-query";
import { getGetProfileQueryKey } from "@workspace/api-client-react";
import { Tv, LogOut, CheckCircle, XCircle } from "lucide-react";

export default function SettingsPage() {
  const { user, signOut } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: profile, isLoading } = useGetProfile();

  const [credType, setCredType] = useState<"xtream" | "m3u">("xtream");
  const [serverUrl, setServerUrl] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [m3uUrl, setM3uUrl] = useState("");

  const saveMutation = useSaveIptvCredentials({
    mutation: {
      onSuccess: () => {
        toast({ title: "IPTV credentials saved!", description: "Your streams are ready." });
        queryClient.invalidateQueries({ queryKey: getGetProfileQueryKey() });
      },
      onError: () => {
        toast({ title: "Failed to save credentials", variant: "destructive" });
      },
    },
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (credType === "xtream") {
      saveMutation.mutate({
        data: { type: "xtream", serverUrl, username, password },
      });
    } else {
      saveMutation.mutate({
        data: { type: "m3u", m3uUrl },
      });
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-8 px-4 space-y-6">
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <Tv className="w-6 h-6 text-primary" /> Settings
      </h1>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-base">Account</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">{user?.email}</p>
              <p className="text-xs text-muted-foreground">Signed in via Supabase</p>
            </div>
            <Button variant="outline" size="sm" onClick={signOut} className="gap-1">
              <LogOut className="w-3.5 h-3.5" /> Sign out
            </Button>
          </div>
          {!isLoading && profile && (
            <div className="flex items-center gap-2 pt-1">
              {profile.hasIptvCredentials ? (
                <>
                  <CheckCircle className="w-4 h-4 text-green-500" />
                  <span className="text-sm text-green-500">IPTV credentials configured</span>
                  <Badge variant="secondary" className="text-xs">{profile.iptvType}</Badge>
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 text-destructive" />
                  <span className="text-sm text-destructive">No IPTV credentials — add them below</span>
                </>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-base">IPTV Credentials</CardTitle>
          <CardDescription>
            Enter your Xtream Codes details or M3U URL from your IPTV provider.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={credType} onValueChange={(v) => setCredType(v as "xtream" | "m3u")}>
            <TabsList className="mb-4">
              <TabsTrigger value="xtream">Xtream Codes</TabsTrigger>
              <TabsTrigger value="m3u">M3U URL</TabsTrigger>
            </TabsList>
            <form onSubmit={handleSave}>
              <TabsContent value="xtream" className="space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="serverUrl">Server URL</Label>
                  <Input
                    id="serverUrl"
                    placeholder="http://yourprovider.com:8080"
                    value={serverUrl}
                    onChange={(e) => setServerUrl(e.target.value)}
                    required={credType === "xtream"}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="username">Username</Label>
                  <Input
                    id="username"
                    placeholder="your_username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required={credType === "xtream"}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="your_password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required={credType === "xtream"}
                  />
                </div>
              </TabsContent>
              <TabsContent value="m3u" className="space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="m3uUrl">M3U URL</Label>
                  <Input
                    id="m3uUrl"
                    placeholder="http://yourprovider.com/get.php?username=...&password=...&type=m3u"
                    value={m3uUrl}
                    onChange={(e) => setM3uUrl(e.target.value)}
                    required={credType === "m3u"}
                  />
                </div>
              </TabsContent>
              <Button
                type="submit"
                className="mt-4 w-full"
                disabled={saveMutation.isPending}
              >
                {saveMutation.isPending ? "Saving..." : "Save credentials"}
              </Button>
            </form>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
