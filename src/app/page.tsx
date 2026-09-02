import Dashboard from "@/components/Dashboard";
import { tregConfigured } from "@/lib/treg";

export default function Home() {
  return <Dashboard tregEnabled={tregConfigured()} />;
}
