import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import { Check } from "lucide-react";

const plans = [
  {
    name: "Free",
    prices: { gbp: "£0", usd: "$0", eur: "€0", cad: "CA$0" },
    save: "Starter",
    popular: false,
  },
  {
    name: "Premium Monthly",
    prices: { gbp: "£4.99", usd: "$5.99", eur: "€5.49", cad: "CA$7.99" },
    save: null,
    popular: true,
  },
  {
    name: "Premium Annual",
    prices: { gbp: "£39.99", usd: "$49.99", eur: "€44.99", cad: "CA$64.99" },
    save: "Best value",
    popular: false,
  },
];

const features = [
  "Bring your own IPTV provider",
  "Xtream Codes and M3U account setup",
  "Live TV, movies, series, and categories",
  "HLS.js playback for compatible streams",
  "TV, Firestick, mobile, and desktop layout",
  "Multiple IPTV accounts on Premium",
  "Favourites sync and recently watched on Premium",
  "Parental controls, no ads, and premium themes",
];

type Currency = "gbp" | "usd" | "eur" | "cad";

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="flex flex-col items-center mb-4">
          <img src="/munch-tv-logo.png" alt="Munch TV" className="h-14 w-auto mb-4" />
        </div>
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-3">Simple, Honest Pricing</h1>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">
            Munch TV is a generic IPTV player. You bring your own legal IPTV provider login; Premium unlocks app features only.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
          {plans.map((plan) => (
            <Card
              key={plan.name}
              className={`relative border flex flex-col ${
                plan.popular
                  ? "border-primary shadow-lg shadow-primary/20"
                  : "border-border"
              } bg-card`}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-0 right-0 flex justify-center">
                  <Badge className="bg-primary text-primary-foreground px-4 py-1 text-xs font-semibold">
                    MOST POPULAR
                  </Badge>
                </div>
              )}
              {plan.save && !plan.popular && (
                <div className="absolute -top-3 left-0 right-0 flex justify-center">
                  <Badge variant="secondary" className="px-3 py-1 text-xs font-semibold">
                    {plan.save}
                  </Badge>
                </div>
              )}
              <CardHeader className="pt-6 pb-2">
                <CardTitle className="text-lg text-center">{plan.name}</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col items-center gap-3 flex-1">
                <div className="text-center">
                  <div className="text-3xl font-bold text-primary">{plan.prices.gbp}</div>
                  <div className="text-sm text-muted-foreground mt-1 space-y-0.5">
                    <div>{plan.prices.usd}</div>
                    <div>{plan.prices.eur}</div>
                    <div>{plan.prices.cad}</div>
                  </div>
                </div>
                {plan.save && plan.popular && (
                  <Badge variant="secondary" className="text-xs">{plan.save}</Badge>
                )}
                <Link href="/signup" className="w-full mt-auto">
                  <Button
                    className={`w-full ${plan.popular ? "bg-primary hover:bg-primary/90" : ""}`}
                    variant={plan.popular ? "default" : "outline"}
                  >
                    {plan.name === "Free" ? "Start Free" : "Choose Plan"}
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="border-border bg-card mb-12">
          <CardContent className="p-6">
            <h2 className="text-xl font-semibold mb-4 text-center">Everything included</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {features.map((f) => (
                <div key={f} className="flex items-center gap-2 text-sm">
                  <Check className="w-4 h-4 text-primary flex-shrink-0" />
                  <span>{f}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card mb-8">
          <CardContent className="p-6 text-center">
            <h2 className="text-xl font-semibold mb-2">How to pay</h2>
            <p className="text-muted-foreground mb-4">
              Payments are for Munch TV app features only. Munch TV does not sell IPTV channels, playlists, movies, series, or provider credentials.
            </p>
            <Link href="/signup">
              <Button size="lg">Create account</Button>
            </Link>
          </CardContent>
        </Card>

        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link href="/login" className="text-primary hover:underline">Sign in to your account</Link>
        </p>
      </div>
    </div>
  );
}
