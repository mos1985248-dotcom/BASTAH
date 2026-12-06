// Public presentation only; never used to calculate shipping eligibility.
export function deliveryCoverage({ city, arabic, english }: { city?: string; arabic?: string; english?: string } = {}) {
  const place = city?.trim();
  return {
    ar: arabic?.trim() || (place ? `التوصيل متاح حاليًا في ${place}` : "التوصيل حسب التغطية داخل السعودية"),
    en: english?.trim() || (place && !/\p{Script=Arabic}/u.test(place) ? `Delivery currently available in ${place}` : "Delivery depends on your location in Saudi Arabia"),
  };
}

export const COVERAGE_TEXT = deliveryCoverage({
  city: process.env.NEXT_PUBLIC_LAUNCH_CITY,
  arabic: process.env.NEXT_PUBLIC_COVERAGE_TEXT_AR,
  english: process.env.NEXT_PUBLIC_COVERAGE_TEXT_EN,
});
