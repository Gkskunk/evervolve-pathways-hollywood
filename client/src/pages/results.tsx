pyenv: cannot rehash: /Users/gregkerr/.pyenv/shims isn't writable
import { isFrontendPreview } from "@/lib/frontendPreview";
import { PreviewUnavailable } from "@/components/FrontendPreview";
import { frontendPreviewQueryOptions } from "@/lib/frontendPreview";
import { useState } from "react";
import { useRoute, Link } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Phone, MapPin, Clock, ArrowLeft, ChevronDown, ChevronUp,
  Copy, Share2, Check, AlertTriangle, ExternalLink, Loader2,
  FileText, Navigation, Clipboard, Users
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

// Resource card component
function ResourceCard({ resource, index }: { resource: any; index: number }) {
  const [expanded, setExpanded] = useState(false);

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(resource.address)}`;

  return (
    <div className="bg-card rounded-xl p-4 border border-border" data-testid={`card-resource-${index}`}>
      <div className="flex items-start justify-between gap-2 mb-2">
        <div>
          <h3 className="font-bold text-foreground text-base leading-tight">{resource.name}</h3>
          <div className="flex flex-wrap gap-1 mt-1">
            {resource.type?.slice(0, 3).map((t: string) => (
              <span key={t} className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-medium">
                {t.replace(/_/g, " ")}
              </span>
            ))}
          </div>
        </div>
        <span className="text-xs text-white bg-primary rounded-full w-6 h-6 flex items-center justify-center font-bold flex-shrink-0">
          {index + 1}
        </span>
      </div>

      <p className="text-[10px] text-muted-foreground mt-2">Source checked {resource.checkedAt || "not yet verified"} · availability changes</p>
      {resource.sourceUrl && <a href={resource.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-primary underline">Official provider source ↗</a>}
      <div className="space-y-1.5 mt-3">
        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-start gap-2 text-sm text-muted-foreground hover:text-primary transition-colors"
          data-testid={`link-map-${index}`}
        >
          <MapPin className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span className="underline-offset-2 hover:underline">{resource.address}</span>
        </a>
        <a
          href={resource.phone === "988" ? "tel:988?oai_link_source=model_response_hotline" : `tel:${resource.phone}`}
          className="flex items-center gap-2 text-sm font-semibold text-accent hover:text-accent/80 transition-colors"
          data-testid={`link-phone-${index}`}
        >
          <Phone className="w-4 h-4 flex-shrink-0" />
          <span>{resource.phone}</span>
        </a>
        {resource.hours && (
          <div className="flex items-start gap-2 text-sm text-muted-foreground">
            <Clock className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{resource.hours}</span>
          </div>
        )}
      </div>

      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-1 mt-3 text-xs text-primary font-medium hover:text-primary/80 transition-colors"
        data-testid={`button-expand-${index}`}
      >
        {expanded ? "Show less" : "What to do when you arrive"}
        {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
      </button>

      {expanded && (
        <div className="mt-3 p-3 rounded-lg bg-background text-sm space-y-2">
          <p className="text-foreground">
            <span className="font-semibold">Say this:</span> "Hi, I need help. My name is [your name].
            {resource.type.includes("emergency_shelter") || resource.type.includes("shelter_navigation")
              ? " I need a safe place to stay."
              : resource.type.includes("meals")
              ? " I'd like to get a meal."
              : " I was told you might be able to help me."}
            "
          </p>
          {resource.notes && (
            <p className="text-muted-foreground text-xs">{resource.notes}</p>
          )}
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs text-primary font-medium hover:underline"
          >
            <Navigation className="w-3 h-3" />
            Get directions
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      )}
    </div>
  );
}

// Filter chips
const FILTER_OPTIONS = [
  { key: "all", label: "All" },
  { key: "shelter", label: "Shelter" },
  { key: "food", label: "Food" },
  { key: "id", label: "ID Help" },
  { key: "mental_health", label: "Mental Health" },
  { key: "youth", label: "Youth" },
];

function filterResources(resources: any[], filter: string) {
  if (filter === "all") return resources;
  const typeMap: Record<string, string[]> = {
    shelter: ["emergency_shelter", "shelter_navigation", "bridge_housing", "youth_shelter", "transitional_housing"],
    food: ["meals"],
    id: ["ID_assistance", "government_ID"],
    mental_health: ["mental_health", "mental_health_crisis", "suicide_prevention"],
    youth: ["youth_shelter"],
  };
  const types = typeMap[filter] || [];
  return resources.filter((r: any) => r.type?.some((t: string) => types.includes(t)));
}

// Checklist item
function PlanStep({ step, index, checked, onToggle }: { step: any; index: number; checked: boolean; onToggle: (checked: boolean) => void }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className={`p-3 rounded-lg border transition-all ${checked ? "bg-primary/5 border-primary/20" : "bg-card border-border"}`}>
      <div className="flex items-start gap-3">
        <button
          onClick={() => onToggle(!checked)}
          role="checkbox" aria-checked={checked} aria-label={`Complete step: ${step.action}`}
          className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 mt-0.5 transition-colors ${
            checked ? "bg-primary border-primary" : "border-muted-foreground/40"
          }`}
          data-testid={`checkbox-step-${index}`}
        >
          {checked && <Check className="w-3 h-3 text-white" />}
        </button>
        <div className="flex-1 min-w-0">
          <p className={`text-sm font-medium ${checked ? "line-through text-muted-foreground" : "text-foreground"}`}>
            {step.action}
          </p>
          <button
            onClick={() => setExpanded(!expanded)}
            className="text-xs text-primary mt-1 hover:underline"
          >
            {expanded ? "Hide details" : "Show details"}
          </button>
          {expanded && (
            <div className="mt-2 space-y-1 text-xs text-muted-foreground">
              {step.location && (
                <p className="flex items-start gap-1">
                  <MapPin className="w-3 h-3 flex-shrink-0 mt-0.5" />
                  {step.location}
                </p>
              )}
              {step.phone && (
                <a href={step.phone === "988" ? "tel:988?oai_link_source=model_response_hotline" : `tel:${step.phone}`} className="flex items-center gap-1 text-accent font-medium">
                  <Phone className="w-3 h-3 flex-shrink-0" />
                  {step.phone}
                </a>
              )}
              {step.whatToSay && (
                <p className="italic text-foreground/70 bg-background p-2 rounded">"{step.whatToSay}"</p>
              )}
              {step.fallback && (
                <p className="text-orange-600 dark:text-orange-400">Backup: {step.fallback}</p>
              )}
              {step.quickWin && (
                <span className="inline-block px-2 py-0.5 rounded-full bg-accent/10 text-accent text-[10px] font-semibold">
                  Quick win — do by phone
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// 14-day plan section
function StabilitySection({ section }: { section: any }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between p-4 text-left hover:bg-muted/30 transition-colors"
      >
        <div>
          <h4 className="font-bold text-foreground text-sm">{section.title}</h4>
          <p className="text-xs text-muted-foreground mt-0.5">{section.goal}</p>
        </div>
        {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
      </button>
      {expanded && (
        <div className="px-4 pb-4 space-y-3">
          {section.steps?.map((step: any, i: number) => (
            <div key={i} className="p-3 rounded-lg bg-background text-sm space-y-1">
              <p className="font-medium text-foreground">{step.action}</p>
              {step.location && (
                <p className="text-xs text-muted-foreground flex items-start gap-1">
                  <MapPin className="w-3 h-3 flex-shrink-0 mt-0.5" /> {step.location}
                </p>
              )}
              {step.phone && (
                <a href={step.phone === "988" ? "tel:988?oai_link_source=model_response_hotline" : `tel:${step.phone}`} className="text-xs text-accent font-medium flex items-center gap-1">
                  <Phone className="w-3 h-3" /> {step.phone}
                </a>
              )}
              {step.goal && (
                <p className="text-xs text-primary font-medium">Goal: {step.goal}</p>
              )}
              {step.whoCanHelp && (
                <p className="text-xs text-muted-foreground">Who can help: {step.whoCanHelp}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Results() {
  const [, params] = useRoute("/results/:id");
  const sessionId = params?.id;
  const queryClient = useQueryClient();
  const [activeFilter, setActiveFilter] = useState("all");
  const { toast } = useToast();

  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/session", sessionId],
    queryFn: async () => {
      const res = await apiRequest("GET", `./api/session/${sessionId}`);
      return res.json();
    },
    enabled: !!sessionId,
    ...frontendPreviewQueryOptions,
  });

  if (isFrontendPreview) return <PreviewUnavailable title="Generated plans unavailable"><Link href="/" className="mt-4 inline-block underline">Back to home</Link></PreviewUnavailable>;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="w-10 h-10 text-accent animate-spin mx-auto" />
          <p className="text-muted-foreground">Loading your plan...</p>
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="text-center space-y-4">
          <AlertTriangle className="w-10 h-10 text-red-500 mx-auto" />
          <h2 className="font-bold text-foreground">Couldn't load your plan</h2>
          <p className="text-sm text-muted-foreground">This plan may belong to a different browser or may have been deleted. Check your saved plans or create a new one.</p>
          <Link href="/intake">
            <Button className="bg-accent hover:bg-accent/90">Start Over</Button>
          </Link>
        </div>
      </div>
    );
  }

  async function saveStep(index: number, checked: boolean) {
    try {
      const response = await apiRequest("PATCH", `/api/session/${sessionId}/progress`, { key: String(index), checked });
      const result = await response.json();
      queryClient.setQueryData(["/api/session", sessionId], (current: any) => ({ ...current, progress: result.progress }));
    } catch { toast({ title: "Progress could not be saved. Please try again.", variant: "destructive" }); }
  }
  function downloadPlan() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = "my-hollywood-plan.json"; a.click(); URL.revokeObjectURL(url);
  }
  const plan = data.plan;
  const session = data.session;

  // Parse stored JSON
  const resources = plan?.resources ? JSON.parse(plan.resources) : [];
  const plan48h = plan?.plan48h ? JSON.parse(plan.plan48h) : null;
  const plan14d = plan?.plan14d ? JSON.parse(plan.plan14d) : null;
  const phoneCard = plan?.phoneCard ? JSON.parse(plan.phoneCard) : null;
  const outreachSummary = plan?.outreachSummary ? JSON.parse(plan.outreachSummary) : null;
  const userScript = plan?.userScript || "";

  const filteredResources = filterResources(resources, activeFilter);

  const handleCopyScript = () => {
    navigator.clipboard?.writeText(userScript).then(() => {
      toast({ title: "Copied to clipboard" });
    }).catch(() => {
      toast({ title: "Couldn't copy — try selecting the text manually", variant: "destructive" });
    });
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Safety Banner */}
      <div className="bg-red-700 text-white px-4 py-2 text-center text-xs font-medium">
        <AlertTriangle className="inline-block w-3 h-3 mr-1 -mt-0.5" />
        Danger? <a href="tel:911" className="underline font-bold">911</a> ·
        Crisis? <a href="tel:988?oai_link_source=model_response_hotline" className="underline font-bold">988</a>
      </div>

      {/* Header */}
      <div className="px-4 py-4 max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-4">
          <Link href="/">
            <button className="p-2 -ml-2 rounded-lg hover:bg-muted transition-colors" data-testid="button-home">
              <ArrowLeft className="w-5 h-5 text-muted-foreground" />
            </button>
          </Link>
          <div className="text-center">
            <h1 className="text-sm font-bold text-primary">Your Plan</h1>
            <p className="text-[10px] text-muted-foreground">
              {session?.alias ? `for ${session.alias}` : ""}
            </p>
          </div>
          <div className="w-9" />
        </div>

        <div className="flex flex-wrap gap-2 mb-4"><Link href="/saved"><Button variant="outline" size="sm">Your saved plans</Button></Link><Button size="sm" variant="outline" onClick={downloadPlan}>Download private copy</Button><Button size="sm" variant="outline" onClick={() => window.print()}>Print plan</Button></div>
        <p className="text-xs text-muted-foreground mb-4">This is a rules-based resource plan, not a live availability or placement service. Contact providers before travel. Only this browser can open the saved plan.</p>
        {/* Main Tabs */}
        <Tabs defaultValue="resources" className="w-full">
          <TabsList className="grid w-full grid-cols-4 mb-4 h-auto p-1">
            <TabsTrigger value="resources" className="text-xs py-2 flex flex-col items-center gap-0.5" data-testid="tab-resources">
              <Navigation className="w-3.5 h-3.5" />
              <span>Resources</span>
            </TabsTrigger>
            <TabsTrigger value="plan" className="text-xs py-2 flex flex-col items-center gap-0.5" data-testid="tab-plan">
              <FileText className="w-3.5 h-3.5" />
              <span>Plan</span>
            </TabsTrigger>
            <TabsTrigger value="script" className="text-xs py-2 flex flex-col items-center gap-0.5" data-testid="tab-script">
              <Clipboard className="w-3.5 h-3.5" />
              <span>Script</span>
            </TabsTrigger>
            <TabsTrigger value="outreach" className="text-xs py-2 flex flex-col items-center gap-0.5" data-testid="tab-outreach">
              <Users className="w-3.5 h-3.5" />
              <span>Outreach</span>
            </TabsTrigger>
          </TabsList>

          {/* Resources Tab */}
          <TabsContent value="resources">
            <div className="flex gap-2 overflow-x-auto pb-2 mb-4 -mx-1 px-1">
              {FILTER_OPTIONS.map(opt => (
                <button
                  key={opt.key}
                  onClick={() => setActiveFilter(opt.key)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                    activeFilter === opt.key
                      ? "bg-primary text-white"
                      : "bg-muted text-muted-foreground hover:bg-muted/80"
                  }`}
                  data-testid={`filter-${opt.key}`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {filteredResources.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-sm text-muted-foreground">No resources match this filter. Try "All" to see everything.</p>
                </div>
              ) : (
                filteredResources.map((resource: any, i: number) => (
                  <ResourceCard key={resource.id || i} resource={resource} index={i} />
                ))
              )}
            </div>
          </TabsContent>

          {/* Plan Tab */}
          <TabsContent value="plan">
            <Tabs defaultValue="48h" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-4">
                <TabsTrigger value="48h" data-testid="tab-48h">48-Hour Plan</TabsTrigger>
                <TabsTrigger value="14d" data-testid="tab-14d">14-Day Plan</TabsTrigger>
              </TabsList>

              <TabsContent value="48h">
                {plan48h?.sections?.map((section: any, si: number) => (
                  <div key={si} className="mb-6">
                    <h3 className="text-sm font-bold text-primary mb-2 uppercase tracking-wide">
                      {section.title}
                    </h3>
                    <div className="space-y-2">
                      {section.steps?.map((step: any, stepI: number) => (
                        <PlanStep key={stepI} step={step} index={si * 100 + stepI} checked={!!data.progress?.[String(si * 100 + stepI)]} onToggle={checked => { void saveStep(si * 100 + stepI, checked); }} />
                      ))}
                      {(!section.steps || section.steps.length === 0) && (
                        <p className="text-xs text-muted-foreground italic p-3">
                          No specific steps for this time — focus on the steps above.
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </TabsContent>

              <TabsContent value="14d">
                <div className="space-y-3">
                  {plan14d?.sections?.map((section: any, i: number) => (
                    <StabilitySection key={i} section={section} />
                  ))}
                </div>
              </TabsContent>
            </Tabs>
          </TabsContent>

          {/* Script Tab */}
          <TabsContent value="script">
            <div className="space-y-6">
              {/* Phone Display Card */}
              {phoneCard && (
                <div className="bg-primary text-white rounded-2xl p-6 text-center" data-testid="phone-card">
                  <p className="text-xs uppercase tracking-wide opacity-70 mb-2">Show this to staff</p>
                  <h2 className="text-2xl sm:text-3xl font-bold mb-1">{phoneCard.name}</h2>
                  <p className="text-lg opacity-90 mb-4">Needs: {phoneCard.topNeed}</p>
                  <div className="bg-white/15 rounded-xl p-4">
                    <p className="font-bold text-lg">{phoneCard.resourceName}</p>
                    <p className="text-sm opacity-80">{phoneCard.resourceAddress}</p>
                    <a href={phoneCard.resourcePhone === "988" ? "tel:988?oai_link_source=model_response_hotline" : `tel:${phoneCard.resourcePhone}`} className="text-lg font-bold mt-1 inline-block">
                      {phoneCard.resourcePhone}
                    </a>
                  </div>
                </div>
              )}

              {/* Full Script */}
              <div>
                <h3 className="font-bold text-foreground mb-2 flex items-center gap-2">
                  <Clipboard className="w-4 h-4" />
                  What to say
                </h3>
                <div className="bg-card rounded-xl p-4 border border-border">
                  <p className="text-base text-foreground leading-relaxed italic">
                    "{userScript}"
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCopyScript}
                    className="mt-3"
                    data-testid="button-copy-script"
                  >
                    <Copy className="w-3 h-3 mr-1.5" />
                    Copy
                  </Button>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* Outreach Worker Tab */}
          <TabsContent value="outreach">
            {outreachSummary && (
              <div className="space-y-4">
                <div className="bg-card rounded-xl p-4 border border-border space-y-3">
                  <h3 className="font-bold text-foreground text-sm">Person Summary</h3>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <p className="text-xs text-muted-foreground">Alias</p>
                      <p className="font-medium text-foreground">{outreachSummary.alias}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Zone</p>
                      <p className="font-medium text-foreground">{outreachSummary.locationZone?.replace(/_/g, " ")}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Urgency</p>
                      <p className={`font-bold ${
                        outreachSummary.urgency === "immediate" ? "text-red-600" :
                        outreachSummary.urgency === "today" ? "text-orange-600" : "text-foreground"
                      }`}>
                        {outreachSummary.urgency?.toUpperCase()}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Generated</p>
                      <p className="font-medium text-foreground text-xs">
                        {outreachSummary.generatedAt ? new Date(outreachSummary.generatedAt).toLocaleDateString() : "Now"}
                      </p>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Top Needs</p>
                    <div className="flex flex-wrap gap-1">
                      {outreachSummary.topNeeds?.map((need: string) => (
                        <span key={need} className="px-2 py-0.5 rounded-full bg-accent/10 text-accent text-[10px] font-medium">
                          {need.replace(/_/g, " ")}
                        </span>
                      ))}
                    </div>
                  </div>

                  {outreachSummary.flags?.length > 0 && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Flags / Barriers</p>
                      <div className="flex flex-wrap gap-1">
                        {outreachSummary.flags?.map((flag: string) => (
                          <span key={flag} className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-medium">
                            {flag.replace(/_/g, " ")}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="font-bold text-foreground text-sm mb-2">Recommended Resources</h3>
                  <div className="space-y-2">
                    {outreachSummary.recommendedResources?.map((r: any, i: number) => (
                      <div key={i} className="p-3 rounded-lg bg-card border border-border text-sm">
                        <p className="font-semibold text-foreground">{r.name}</p>
                        <p className="text-xs text-muted-foreground">{r.address}</p>
                        <a href={r.phone === "988" ? "tel:988?oai_link_source=model_response_hotline" : `tel:${r.phone}`} className="text-xs text-accent font-medium">{r.phone}</a>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Footer */}
      <footer className="border-t border-border px-4 py-4 mt-8 text-center">
        <p className="text-[10px] text-muted-foreground">
          Evervolve Pathways: Hollywood by Evervolve AI · Always verify with service providers
        </p>
      </footer>
    </div>
  );
}
