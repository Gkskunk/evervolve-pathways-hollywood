pyenv: cannot rehash: /Users/gregkerr/.pyenv/shims isn't writable
import { Switch, Route, Router } from "wouter";
import { useHashLocation } from "wouter/use-hash-location";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import Landing from "./pages/landing";
import Intake from "./pages/intake";
import Results from "./pages/results";
import Dashboard from "./pages/dashboard";
import SavedPlans from "./pages/saved";
import NotFound from "./pages/not-found";
import { FrontendPreviewBanner } from "@/components/FrontendPreview";

function AppRouter() {
  return (
    <Router hook={useHashLocation}>
      <Switch>
        <Route path="/" component={Landing} />
        <Route path="/intake" component={Intake} />
        <Route path="/results/:id" component={Results} />
        <Route path="/dashboard" component={Dashboard} />
        <Route path="/saved" component={SavedPlans} />
        <Route component={NotFound} />
      </Switch>
    </Router>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <div className="sticky top-0 z-50"><FrontendPreviewBanner /></div>
      <AppRouter />
      <footer className="px-4 py-4 text-center text-sm text-muted-foreground">
        <a href="/agent-access.html" className="underline">Agent access</a>
      </footer>
      <Toaster />
    </QueryClientProvider>
  );
}

export default App;
