import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Home, Phone } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="text-center space-y-4 max-w-sm">
        <h1 className="text-4xl font-bold text-primary">404</h1>
        <h2 className="text-lg font-semibold text-foreground">Page not found</h2>
        <p className="text-sm text-muted-foreground">
          If you need help right now, call 211 for shelter, food, and services in LA County.
        </p>
        <div className="flex flex-col gap-2 pt-2">
          <Link href="/">
            <Button className="w-full bg-accent hover:bg-accent/90 text-white" data-testid="button-go-home">
              <Home className="w-4 h-4 mr-2" />
              Go Home
            </Button>
          </Link>
          <a href="tel:211">
            <Button variant="outline" className="w-full" data-testid="button-call-211">
              <Phone className="w-4 h-4 mr-2" />
              Call 211
            </Button>
          </a>
        </div>
      </div>
    </div>
  );
}
