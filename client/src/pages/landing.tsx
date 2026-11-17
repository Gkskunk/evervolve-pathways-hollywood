pyenv: cannot rehash: /Users/gregkerr/.pyenv/shims isn't writable
import { Link } from "wouter";
import { Phone, Shield, Heart, MapPin, ArrowRight, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Safety Banner */}
      <div className="bg-red-700 text-white px-4 py-2.5 text-center text-sm font-medium">
        <AlertTriangle className="inline-block w-4 h-4 mr-1.5 -mt-0.5" />
        If you are in immediate danger, call <a href="tel:911" className="underline font-bold">911</a>.
        Mental health crisis: call or text <a href="tel:988?oai_link_source=model_response_hotline" className="underline font-bold">988</a>.
      </div>

      {/* Header */}
      <header className="px-4 py-4 flex flex-wrap gap-2 items-center justify-between max-w-5xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-label="Evervolve Pathways logo">
              <path d="M12 2L3 7v10l9 5 9-5V7l-9-5z" stroke="currentColor" strokeWidth="2" className="text-white" />
              <path d="M12 8v8M8 12h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="text-white" />
            </svg>
          </div>
          <div>
            <div className="text-sm font-bold text-primary leading-tight">Evervolve Pathways</div>
            <div className="text-[10px] text-muted-foreground leading-tight tracking-wide uppercase">Hollywood</div>
          </div>
        </div>
        <Link href="/dashboard">
          <Button variant="outline" size="sm" data-testid="link-dashboard">
            Outreach Workers
          </Button>
        </Link>
        <Link href="/saved"><Button variant="ghost" size="sm">Saved plans</Button></Link>
      </header>

      {/* Hero */}
      <main className="px-4 pt-8 pb-16 max-w-3xl mx-auto text-center">
        <div className="mb-4">
          <span className="inline-block px-3 py-1 rounded-full bg-accent/10 text-accent text-xs font-semibold tracking-wide uppercase">
            Free help in Hollywood
          </span>
        </div>
        <h1 className="text-3xl sm:text-4xl md:text-[2.75rem] font-bold text-foreground leading-tight mb-4 tracking-tight font-serif">
          Get Off The Streets.<br />
          <span className="text-primary">We Have a Plan.</span>
        </h1>
        <p className="text-lg text-muted-foreground mb-8 max-w-lg mx-auto leading-relaxed">
          Tell us what you need. We'll find the best help near you in Hollywood
          and prepare a practical resource checklist. Confirm availability directly with each provider.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center mb-12">
          <Link href="/intake">
            <Button
              size="lg"
              className="bg-accent hover:bg-accent/90 text-white text-lg px-8 py-6 rounded-xl w-full sm:w-auto shadow-md"
              data-testid="button-get-plan"
            >
              Get My Plan Now
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
          </Link>
          <Link href="/dashboard">
            <Button
              size="lg"
              variant="outline"
              className="text-lg px-8 py-6 rounded-xl w-full sm:w-auto border-primary/20 text-primary hover:bg-primary/5"
              data-testid="button-outreach-tools"
            >
              Outreach Worker Tools
            </Button>
          </Link>
        </div>

        <p className="text-xs text-muted-foreground mb-8">Rules-based planning · No live shelter capacity · Saved plans are private to this browser</p>
        {/* What we help with */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl mx-auto mb-16">
          {[
            { icon: Shield, label: "Shelter Tonight", color: "text-primary" },
            { icon: Heart, label: "Food & Meals", color: "text-accent" },
            { icon: MapPin, label: "ID & Documents", color: "text-primary" },
            { icon: Phone, label: "Crisis Support", color: "text-accent" },
          ].map(({ icon: Icon, label, color }) => (
            <div key={label} className="flex flex-col items-center gap-2 p-4 rounded-xl bg-card">
              <Icon className={`w-6 h-6 ${color}`} />
              <span className="text-sm font-medium text-foreground">{label}</span>
            </div>
          ))}
        </div>

        {/* How it works */}
        <section className="text-left max-w-2xl mx-auto">
          <h2 className="text-xl font-bold text-foreground mb-6 text-center">How it works</h2>
          <div className="space-y-4">
            {[
              { step: "1", title: "Tell us about you", desc: "Your name, where you are, and what you need most right now." },
              { step: "2", title: "We find the best help", desc: "Real places near you in Hollywood with addresses, phone numbers, and hours." },
              { step: "3", title: "Get your plan", desc: "A step-by-step plan for the next 48 hours and 14 days. Plus a script for what to say when you arrive." },
            ].map(({ step, title, desc }) => (
              <div key={step} className="flex gap-4 items-start">
                <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center text-sm font-bold flex-shrink-0">
                  {step}
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">{title}</h3>
                  <p className="text-sm text-muted-foreground">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Quick Access */}
        <section className="mt-16 bg-primary/5 rounded-2xl p-6 max-w-2xl mx-auto text-left">
          <h2 className="text-lg font-bold text-foreground mb-3">Need help right now?</h2>
          <div className="space-y-2">
            <a href="tel:211" className="flex items-center gap-3 p-3 rounded-lg bg-background hover:bg-card transition-colors" data-testid="link-call-211">
              <Phone className="w-5 h-5 text-accent flex-shrink-0" />
              <div>
                <div className="font-semibold text-foreground">Call 211</div>
                <div className="text-xs text-muted-foreground">24/7 shelter, food, and services in LA County</div>
              </div>
            </a>
            <a href="tel:988?oai_link_source=model_response_hotline" className="flex items-center gap-3 p-3 rounded-lg bg-background hover:bg-card transition-colors" data-testid="link-call-988">
              <Heart className="w-5 h-5 text-red-600 flex-shrink-0" />
              <div>
                <div className="font-semibold text-foreground">Call or text 988</div>
                <div className="text-xs text-muted-foreground">Mental health crisis — 24/7, free, confidential</div>
              </div>
            </a>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border px-4 py-6 text-center">
        <p className="text-xs text-muted-foreground">
          Evervolve Pathways: Hollywood by{" "}
          <a href="https://evervolve.ai" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
            Evervolve AI
          </a>
        </p>
        <p className="text-[10px] text-muted-foreground mt-1">
          This tool provides information only. Always verify details directly with service providers.
        </p>
      </footer>
    </div>
  );
}
