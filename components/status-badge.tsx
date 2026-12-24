import { Badge } from "@/components/ui/badge";

const styles: Record<string, string> = {
  waiting: "border-amber-200 bg-amber-100 text-amber-800",
  called: "border-blue-200 bg-blue-100 text-blue-800",
  in_consult: "border-green-200 bg-green-100 text-green-800",
  done: "border-slate-200 bg-slate-100 text-slate-700",
  no_show: "border-red-200 bg-red-100 text-red-800",
  cancelled: "border-slate-200 bg-slate-100 text-slate-500",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge variant="outline" className={styles[status] ?? ""}>
      {status.replace("_", " ")}
    </Badge>
  );
}