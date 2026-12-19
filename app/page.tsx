import { listSidebarTrips } from "@/lib/db/queries";
import { TravelWorkspace } from "@/components/kiro/travel-workspace";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const initialTrips = listSidebarTrips(80);
  return <TravelWorkspace initialTrips={initialTrips} />;
}
