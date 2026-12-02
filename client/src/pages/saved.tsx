import { Link } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

type SavedPlan = { id: number; alias: string; created_at: string };
export default function SavedPlans() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: plans = [], isLoading, isError } = useQuery<SavedPlan[]>({ queryKey: ["/api/my-plans"] });
  async function remove(id: number) {
    if (!window.confirm("Remove this saved plan from this browser’s list?")) return;
    try { await apiRequest("DELETE", `/api/session/${id}`); await queryClient.invalidateQueries({ queryKey: ["/api/my-plans"] }); }
    catch { toast({ title: "The plan could not be deleted. Please try again.", variant: "destructive" }); }
  }
  return <main className="max-w-3xl mx-auto px-4 py-8 min-h-screen">
    <Link href="/" className="text-primary text-sm">← Home</Link>
    <h1 className="text-3xl font-bold mt-6 mb-3">Your saved plans</h1>
    <p className="text-muted-foreground text-sm mb-6">This browser uses a private cookie to reopen its plans for 30 days. Clearing the cookie removes access.</p>
    {isLoading ? <p>Loading your plans…</p> : isError ? <p role="alert">Saved plans could not be loaded. Please try again.</p> : plans.length ? <div className="space-y-3">{plans.map(plan => <article key={plan.id} className="bg-card border rounded-xl p-5 flex items-center justify-between gap-4 flex-wrap">
      <div><h2 className="font-semibold">Plan for {plan.alias}</h2><p className="text-xs text-muted-foreground">{Number.isNaN(Date.parse(plan.created_at)) ? plan.created_at : new Date(plan.created_at).toLocaleString()}</p></div>
      <div className="flex gap-2"><Link href={`/results/${plan.id}`}><Button>Open plan</Button></Link><Button variant="outline" onClick={() => remove(plan.id)}>Remove</Button></div>
    </article>)}</div> : <div className="border border-dashed rounded-xl p-8 text-center"><h2 className="font-semibold">No saved plans in this browser yet.</h2><Link href="/intake"><Button className="mt-4">Create a plan</Button></Link></div>}
  </main>;
}
