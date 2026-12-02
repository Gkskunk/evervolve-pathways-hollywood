import { isFrontendPreview } from "@/lib/frontendPreview";
import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { ArrowLeft, ArrowRight, Loader2, AlertTriangle, Check } from "lucide-react";

const NEEDS_OPTIONS = [
  { value: "shelter_tonight", label: "A safe place to sleep tonight", emoji: "🏠" },
  { value: "food_now", label: "Food right now", emoji: "🍽️" },
  { value: "shower", label: "A shower", emoji: "🚿" },
  { value: "clothing", label: "Clean clothes", emoji: "👕" },
  { value: "ID_documents", label: "Help getting my ID", emoji: "🪪" },
  { value: "phone_charging", label: "Phone charging", emoji: "🔌" },
  { value: "medical", label: "Medical help", emoji: "🏥" },
  { value: "mental_health", label: "Someone to talk to", emoji: "💚" },
  { value: "substance_use_support", label: "Help with substance use", emoji: "🤝" },
  { value: "safety_from_violence", label: "I don't feel safe", emoji: "🛡️" },
  { value: "pet_care", label: "Help with my pet", emoji: "🐾" },
  { value: "partner_housing_together", label: "Housing for me and my partner", emoji: "👫" },
];

const BARRIER_OPTIONS = [
  { value: "no_ID", label: "I don't have an ID" },
  { value: "probation_or_parole", label: "I'm on probation or parole" },
  { value: "domestic_violence", label: "I'm escaping a dangerous situation" },
  { value: "pet", label: "I have a pet with me" },
  { value: "couple", label: "I'm with a partner" },
  { value: "medical_condition", label: "I have a medical condition" },
  { value: "substance_use", label: "I'm dealing with substance use" },
  { value: "mental_health", label: "I need mental health support" },
  { value: "youth_under_25", label: "I'm under 25 years old" },
  { value: "veteran", label: "I'm a veteran" },
  { value: "lgbtq", label: "I'm LGBTQ+" },
];

const TOTAL_STEPS = 5;

export default function Intake() {
  const [, navigate] = useLocation();
  const [step, setStep] = useState(1);
  const [alias, setAlias] = useState("");
  const [location, setLocation] = useState("");
  const [selectedNeeds, setSelectedNeeds] = useState<string[]>([]);
  const [selectedBarriers, setSelectedBarriers] = useState<string[]>([]);

  const [requestId] = useState(() => crypto.randomUUID());
  const queryClient = useQueryClient();
  const submitMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "./api/intake", {
        requestId,
        alias,
        location,
        immediateNeeds: selectedNeeds,
        barriers: selectedBarriers,
      });
      return res.json();
    },
    onSuccess: (data) => {
      void queryClient.invalidateQueries({queryKey:["/api/my-plans"]});
      navigate(`/results/${data.sessionId}`);
    },
  });

  const toggleNeed = (value: string) => {
    setSelectedNeeds(prev =>
      prev.includes(value) ? prev.filter(v => v !== value) : [...prev, value]
    );
  };

  const toggleBarrier = (value: string) => {
    setSelectedBarriers(prev =>
      prev.includes(value) ? prev.filter(v => v !== value) : [...prev, value]
    );
  };

  const canAdvance = () => {
    if (step === 1) return alias.trim().length > 0;
    if (step === 2) return location.trim().length > 0;
    if (step === 3) return selectedNeeds.length > 0;
    if (step === 4) return true; // barriers are optional
    return false;
  };

  const handleNext = () => {
    if (isFrontendPreview) return;
    if (step === 4) {
      setStep(5);
      submitMutation.mutate();
      return;
    }
    setStep(prev => Math.min(prev + 1, TOTAL_STEPS));
  };

  const handleBack = () => {
    if (step === 1) {
      navigate("/");
      return;
    }
    setStep(prev => Math.max(prev - 1, 1));
  };

  const progress = (step / TOTAL_STEPS) * 100;

  const encouragements = [
    "",
    "You're taking a great step.",
    "Almost there — you're doing great.",
    "We're finding the best help for you.",
    "One more step — you got this.",
    "Building your plan...",
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <p className="bg-primary/5 px-4 py-3 text-xs text-center text-primary">Use a demonstration nickname and a neighborhood. This browser can reopen a saved plan for 30 days. Anyone using the same browser profile can open its saved plans.</p>
      {/* Safety Banner */}
      <div className="bg-red-700 text-white px-4 py-2 text-center text-xs font-medium">
        <AlertTriangle className="inline-block w-3 h-3 mr-1 -mt-0.5" />
        Danger? Call <a href="tel:911" className="underline font-bold">911</a> ·
        Crisis? Call <a href="tel:988?oai_link_source=model_response_hotline" className="underline font-bold">988</a>
      </div>

      {/* Progress */}
      <div className="px-4 pt-4 max-w-lg mx-auto w-full">
        <div className="flex items-center justify-between mb-2">
          <button onClick={handleBack} className="p-2 -ml-2 rounded-lg hover:bg-muted transition-colors" data-testid="button-back">
            <ArrowLeft className="w-5 h-5 text-muted-foreground" />
          </button>
          <span className="text-xs text-muted-foreground">
            Step {Math.min(step, 4)} of 4
          </span>
        </div>
        <Progress value={progress} className="h-2 mb-2" />
        <p className="text-xs text-accent font-medium text-center min-h-[1.25rem]">
          {encouragements[step]}
        </p>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col justify-center px-4 max-w-lg mx-auto w-full pb-8">
        {step === 1 && (
          <div className="space-y-6" data-testid="step-name">
            <div>
              <h2 className="text-xl font-bold text-foreground mb-2">
                What's your first name or a nickname?
              </h2>
              <p className="text-sm text-muted-foreground">
                {isFrontendPreview ? "Intake is unavailable in this preview. No information can be submitted." : "We just need something to call you. A nickname is fine."}
              </p>
            </div>
            <Input disabled={isFrontendPreview}
              type="text"
              placeholder="Your name or nickname"
              value={alias}
              onChange={(e) => setAlias(e.target.value)}
              className="text-lg py-6 rounded-xl"
              autoFocus
              data-testid="input-alias"
              onKeyDown={(e) => e.key === "Enter" && canAdvance() && handleNext()}
            />
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6" data-testid="step-location">
            <div>
              <h2 className="text-xl font-bold text-foreground mb-2">
                Where are you right now?
              </h2>
              <p className="text-sm text-muted-foreground">
                Cross streets or a nearby landmark in Hollywood. This helps us find places close to you.
              </p>
            </div>
            <Input disabled={isFrontendPreview}
              type="text"
              placeholder="e.g. Hollywood & Vine, near the Metro station"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="text-lg py-6 rounded-xl"
              autoFocus
              data-testid="input-location"
              onKeyDown={(e) => e.key === "Enter" && canAdvance() && handleNext()}
            />
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4" data-testid="step-needs">
            <div>
              <h2 className="text-xl font-bold text-foreground mb-2">
                What do you need most right now?
              </h2>
              <p className="text-sm text-muted-foreground">
                Pick as many as you need. We'll prioritize the most urgent ones.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-2 max-h-[50vh] overflow-y-auto pr-1">
              {NEEDS_OPTIONS.map(({ value, label, emoji }) => (
                <button
                  key={value}
                  onClick={() => toggleNeed(value)}
                  className={`flex items-center gap-3 p-3.5 rounded-xl text-left transition-all border ${
                    selectedNeeds.includes(value)
                      ? "border-accent bg-accent/10 text-foreground"
                      : "border-border bg-card hover:bg-muted/50 text-foreground"
                  }`}
                  data-testid={`need-${value}`}
                >
                  <span className="text-lg flex-shrink-0">{emoji}</span>
                  <span className="text-sm font-medium flex-1">{label}</span>
                  {selectedNeeds.includes(value) && (
                    <Check className="w-4 h-4 text-accent flex-shrink-0" />
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4" data-testid="step-barriers">
            <div>
              <h2 className="text-xl font-bold text-foreground mb-2">
                Are any of these true for you?
              </h2>
              <p className="text-sm text-muted-foreground">
                This is optional — but it helps us find the right help for your situation. You can skip this.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-2 max-h-[50vh] overflow-y-auto pr-1">
              {BARRIER_OPTIONS.map(({ value, label }) => (
                <button
                  key={value}
                  onClick={() => toggleBarrier(value)}
                  className={`flex items-center gap-3 p-3.5 rounded-xl text-left transition-all border ${
                    selectedBarriers.includes(value)
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border bg-card hover:bg-muted/50 text-foreground"
                  }`}
                  data-testid={`barrier-${value}`}
                >
                  <span className="text-sm font-medium flex-1">{label}</span>
                  {selectedBarriers.includes(value) && (
                    <Check className="w-4 h-4 text-primary flex-shrink-0" />
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="text-center space-y-6 py-12" data-testid="step-loading">
            {submitMutation.isPending && (
              <>
                <Loader2 className="w-12 h-12 text-accent animate-spin mx-auto" />
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-2">
                    Building your plan...
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Finding the best resources near you in Hollywood.
                  </p>
                </div>
              </>
            )}
            {submitMutation.isError && (
              <>
                <AlertTriangle className="w-12 h-12 text-red-500 mx-auto" />
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-2">
                    Something went wrong
                  </h2>
                  <p className="text-sm text-muted-foreground mb-4">
                    Please try again. If this keeps happening, call 211 for immediate help.
                  </p>
                  <Button disabled={isFrontendPreview} onClick={() => submitMutation.mutate()} className="bg-accent hover:bg-accent/90" data-testid="button-retry">
                    Try Again
                  </Button>
                </div>
              </>
            )}
          </div>
        )}

        {/* Navigation */}
        {step < 5 && (
          <div className="mt-8 flex gap-3">
            {step === 4 && (
              <Button
                variant="ghost"
                onClick={handleNext}
                className="flex-1 py-6 rounded-xl text-muted-foreground"
                disabled={isFrontendPreview}
                data-testid="button-skip"
              >
                Skip
              </Button>
            )}
            <Button
              onClick={handleNext}
              disabled={isFrontendPreview || !canAdvance()}
              className="flex-1 bg-accent hover:bg-accent/90 text-white py-6 rounded-xl text-base font-semibold disabled:opacity-40"
              data-testid="button-next"
            >
              {step === 4 ? "Get My Plan" : "Continue"}
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
