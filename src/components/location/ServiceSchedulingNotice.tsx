import type { Location } from "@/types/location";
import { getServiceScheduling } from "@/lib/service-scheduling";

export default function ServiceSchedulingNotice({
  location, service, locale = "en", showAction = true, showServiceName = false,
}: { location: Location; service: string; locale?: string; showAction?: boolean; showServiceName?: boolean }) {
  const action = getServiceScheduling(location, service, locale);
  if (action.mode === "online") return null;
  return (
    <div className="my-4 space-y-2 text-sm" data-service-scheduling={action.mode}>
      {showServiceName && <p className="font-semibold">{location.services.find(entry => entry.slug === service)?.name}</p>}
      {action.notice && <p className="font-semibold">{action.notice}</p>}
      {showAction && <a href={action.href} className="block font-semibold underline underline-offset-4">{action.label}</a>}
      <a href={action.href} className="block underline underline-offset-4">{action.phone}</a>
    </div>
  );
}
