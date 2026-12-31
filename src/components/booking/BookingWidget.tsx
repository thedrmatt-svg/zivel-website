type BookingWidgetProps = {
  className?: string;
  title?: string;
  label?: string;
  buttonClassName?: string;
} & (
  | { bookingUrl: string; locationId?: never }
  | { bookingUrl?: undefined; locationId?: number | null }
);

export default function BookingWidget({
  bookingUrl,
  locationId,
  className,
  label,
  buttonClassName,
}: BookingWidgetProps) {
  const validId = typeof locationId === "number" && Number.isFinite(locationId) && locationId > 0 && locationId !== 11417;
  const resolvedBookingUrl = bookingUrl && !/[?&]set_location=11417(?:&|$)/.test(bookingUrl)
    ? bookingUrl
    : validId ? `https://zivel.myperformanceiq.com/book-appointment?set_location=${locationId}` : "/locations";
  const external = /^https?:\/\//.test(resolvedBookingUrl);
  return (
    <section className={className}>
      <div className="flex justify-center my-12">
        <a
          href={resolvedBookingUrl}
          target={external ? "_blank" : undefined}
          rel={external ? "noopener noreferrer" : undefined}
          className={buttonClassName ?? "inline-block bg-[#FFD700] hover:bg-[#E6C200] text-black font-semibold text-xl px-12 py-5 rounded-full transition-all duration-300 shadow-lg hover:shadow-xl active:scale-95"}
        >
          {label ?? (resolvedBookingUrl === "/locations" ? "Find a Location" : "Book Now")}
        </a>
      </div>
    </section>
  );
}
