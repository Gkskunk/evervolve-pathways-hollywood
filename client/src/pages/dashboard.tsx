pyenv: cannot rehash: /Users/gregkerr/.pyenv/shims isn't writable
import { isFrontendPreview } from "@/lib/frontendPreview";
import { frontendPreviewQueryOptions } from "@/lib/frontendPreview";
import { useState } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import {
  ArrowLeft, Phone, MapPin, Clock, Search, Filter, Users,
  ChevronDown, ChevronUp, ExternalLink, AlertTriangle, Heart
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const TYPE_FILTERS = [
  { key: "all", label: "All Resources" },
  { key: "emergency_shelter,shelter_navigation,bridge_housing,youth_shelter", label: "Shelter" },
  { key: "meals", label: "Food" },
  { key: "drop-in,resource_hub", label: "Drop-in" },
  { key: "case_management", label: "Case Management" },
  { key: "mental_health,mental_health_crisis,suicide_prevention", label: "Mental Health" },
  { key: "ID_assistance,government_ID", label: "ID Help" },
  { key: "youth_shelter", label: "Youth" },
  { key: "street_outreach,crisis_intervention", label: "Outreach" },
];

function DashboardResourceCard({ resource }: { resource: any }) {
  const [expanded, setExpanded] = useState(false);
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(resource.address)}`;

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden" data-testid={`dashboard-resource-${resource.id}`}>
      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="font-bold text-foreground text-sm leading-tight">{resource.name}</h3>
          {resource.priority_flags?.length > 0 && (
            <div className="flex gap-1">
              {resource.priority_flags.map((f: string) => (
                <span key={f} className="px-1.5 py-0.5 rounded bg-accent/15 text-accent text-[9px] font-bold uppercase">
                  {f}
                </span>
              ))}
            </div>
          )}
        </div>

        <p className="text-[10px] text-muted-foreground mb-2">{resource.verified === false ? "Imported listing — details unverified" : `Source checked ${resource.checkedAt}`}</p>
        {resource.sourceUrl && <a href={resource.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-xs underline text-primary">Provider source ↗</a>}
        <div className="flex flex-wrap gap-1 mb-3">
          {resource.type?.map((t: string) => (
            <span key={t} className="px-2 py-0.5 rounded-full bg-primary/8 text-primary text-[10px] font-medium">
              {t.replace(/_/g, " ")}
            </span>
          ))}
        </div>

        <div className="space-y-1.5">
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-start gap-2 text-xs text-muted-foreground hover:text-primary transition-colors"
          >
            <MapPin className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
            <span className="hover:underline">{resource.address}</span>
            <ExternalLink className="w-3 h-3 flex-shrink-0 mt-0.5 opacity-50" />
          </a>
          <a
            href={resource.phone === "988" ? "tel:988?oai_link_source=model_response_hotline" : `tel:${resource.phone}`}
            className="flex items-center gap-2 text-xs font-semibold text-accent"
          >
            <Phone className="w-3.5 h-3.5 flex-shrink-0" />
            {resource.phone}
            {resource.hotline && <span className="text-muted-foreground font-normal">/ {resource.hotline}</span>}
          </a>
          {resource.hours && (
            <div className="flex items-start gap-2 text-xs text-muted-foreground">
              <Clock className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
              {resource.hours}
            </div>
          )}
        </div>

        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-1 mt-3 text-xs text-primary font-medium hover:underline"
        >
          {expanded ? "Less" : "More details"}
          {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>
      </div>

      {expanded && (
        <div className="px-4 pb-4 space-y-2 text-xs">
          {resource.eligibility && (
            <div>
              <span className="font-semibold text-foreground">Eligibility: </span>
              <span className="text-muted-foreground">{resource.eligibility}</span>
            </div>
          )}
          {resource.services_offered?.length > 0 && (
            <div>
              <span className="font-semibold text-foreground">Services: </span>
              <span className="text-muted-foreground">{resource.services_offered.join(", ")}</span>
            </div>
          )}
          {resource.notes && (
            <div>
              <span className="font-semibold text-foreground">Notes: </span>
              <span className="text-muted-foreground">{resource.notes}</span>
            </div>
          )}
          {resource.service_area && (
            <div>
              <span className="font-semibold text-foreground">Area: </span>
              <span className="text-muted-foreground">{resource.service_area}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function Dashboard() {
  const [includeUnverified, setIncludeUnverified] = useState(false);
  const [activeFilter, setActiveFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const { data: resources = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/resources"],
    queryFn: async () => {
      const res = await apiRequest("GET", "./api/resources");
      return res.json();
    },
    ...frontendPreviewQueryOptions,
  });

  // Filter resources
  let displayed = resources.filter(r => includeUnverified || r.verified !== false);
  if (activeFilter !== "all") {
    const types = activeFilter.split(",");
    displayed = displayed.filter((r: any) => r.type?.some((t: string) => types.includes(t)));
  }
  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    displayed = displayed.filter((r: any) =>
      r.name.toLowerCase().includes(q) ||
      r.address.toLowerCase().includes(q) ||
      r.type?.some((t: string) => t.toLowerCase().includes(q)) ||
      r.notes?.toLowerCase().includes(q)
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border px-4 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/">
              <button className="p-2 -ml-2 rounded-lg hover:bg-muted transition-colors" data-testid="button-back-home">
                <ArrowLeft className="w-5 h-5 text-muted-foreground" />
              </button>
            </Link>
            <div>
              <h1 className="text-base font-bold text-foreground flex items-center gap-2">
                <Users className="w-4 h-4 text-primary" />
                Outreach Worker Dashboard
              </h1>
              <p className="text-xs text-muted-foreground">
                Hollywood resource directory — {isFrontendPreview ? "unavailable in preview" : `${resources.length} resources`}
              </p>
            </div>
          </div>
          <Link href="/intake">
            <Button size="sm" className="bg-accent hover:bg-accent/90 text-white" data-testid="button-new-intake">
              New Intake
            </Button>
          </Link>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Quick call cards */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <a href="tel:211" className="flex items-center gap-3 p-3 rounded-xl bg-primary text-white" data-testid="quick-call-211">
            <Phone className="w-5 h-5 flex-shrink-0" />
            <div>
              <div className="font-bold text-sm">211</div>
              <div className="text-[10px] opacity-80">LA County 24/7</div>
            </div>
          </a>
          <a href="tel:988?oai_link_source=model_response_hotline" className="flex items-center gap-3 p-3 rounded-xl bg-red-700 text-white" data-testid="quick-call-988">
            <Heart className="w-5 h-5 flex-shrink-0" />
            <div>
              <div className="font-bold text-sm">988</div>
              <div className="text-[10px] opacity-80">Crisis 24/7</div>
            </div>
          </a>
        </div>

        <div className="bg-primary/5 border border-primary/15 rounded-xl p-4 mb-5 text-sm"><strong>Provider sources, not live availability.</strong><p className="text-xs mt-1 text-muted-foreground">Source-checked listings are shown by default. Contact providers to confirm hours, eligibility and capacity. Imported listings remain available for review.</p><label className="flex items-center gap-2 text-xs mt-3"><input type="checkbox" checked={includeUnverified} onChange={e => setIncludeUnverified(e.target.checked)} />Include imported listings awaiting verification</label></div>
        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search resources..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 rounded-xl"
            data-testid="input-search"
          />
        </div>

        {/* Filter chips */}
        <div className="flex gap-2 overflow-x-auto pb-3 mb-4 -mx-1 px-1">
          {TYPE_FILTERS.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setActiveFilter(key)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors flex items-center gap-1 ${
                activeFilter === key
                  ? "bg-primary text-white"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
              data-testid={`dashboard-filter-${key}`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Results count */}
        <p className="text-xs text-muted-foreground mb-3">
          {isFrontendPreview ? "Resource data unavailable in preview" : `Showing ${displayed.length} of ${resources.length} resources`}
        </p>

        {/* Resource list */}
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-card rounded-xl border border-border p-4 animate-pulse">
                <div className="h-4 w-48 bg-muted rounded mb-2" />
                <div className="h-3 w-64 bg-muted rounded mb-1" />
                <div className="h-3 w-32 bg-muted rounded" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {displayed.map((resource: any) => (
              <DashboardResourceCard key={resource.id} resource={resource} />
            ))}
            {displayed.length === 0 && (
              <div className="col-span-full text-center py-12">
                <Search className="w-8 h-8 text-muted-foreground mx-auto mb-2 opacity-50" />
                <p className="text-sm text-muted-foreground">{isFrontendPreview ? "Resource data requires the application server." : "No resources match your search."}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="border-t border-border px-4 py-4 mt-8 text-center">
        <p className="text-[10px] text-muted-foreground">
          Evervolve Pathways: Hollywood by Evervolve AI · {isFrontendPreview ? "Frontend preview · no resource data loaded" : "Data sourced from verified Hollywood-area services"}
        </p>
      </footer>
    </div>
  );
}
