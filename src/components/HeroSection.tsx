import { db } from "@/lib/db";
import { getCitiesWithVendors } from "@/lib/queries/cities";

export default async function HeroSection() {
  const [cities, categories] = await Promise.all([
    getCitiesWithVendors(),
    db.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  const grouped: Record<string, typeof cities> = {};
  for (const city of cities) (grouped[city.state] ??= []).push(city);
  const states = Object.entries(grouped).sort(([a], [b]) => a.localeCompare(b));

  return (
    <section className="relative overflow-hidden">
      {/* Full-bleed photo */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1519741497674-611481863552?w=2400&q=80')",
        }}
      />
      {/* Editorial darkening */}
      <div className="absolute inset-0 bg-gradient-to-b from-ink/70 via-ink/55 to-ink/85" />
      {/* Top vignette */}
      <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-ink/40 to-transparent" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-32 md:py-44">
        <div className="text-center">
          {/* Eyebrow */}
          <div className="hero-animate hero-delay-1 flex items-center justify-center gap-3 mb-8">
            <span className="block w-12 h-px bg-champagne" />
            <p className="text-[0.7rem] font-semibold uppercase tracking-[0.32em] text-champagne">
              Early access · Wedding directory
            </p>
            <span className="block w-12 h-px bg-champagne" />
          </div>

          {/* Heading — serif */}
          <h1 className="hero-animate hero-delay-2 font-serif-display text-5xl sm:text-6xl md:text-7xl lg:text-[5.5rem] text-cream leading-[1.05]">
            Shaadi Ki Har Zaroorat,
            <br />
            <span className="italic text-champagne">Ek Hi Jagah.</span>
          </h1>

          {/* Subtitle */}
          <p className="hero-animate hero-delay-3 mt-8 text-base md:text-lg text-cream/80 max-w-xl mx-auto leading-relaxed font-light tracking-wide">
            A wedding vendor directory with budget and checklist tools, for
            Chandigarh, Patiala, Saharanpur, Amritsar and other cities. We are
            in early access: listings are still being added, and some are
            marked as samples.
          </p>

          {/* Search bar */}
          <div className="hero-animate hero-delay-4 mt-10 max-w-3xl mx-auto">
            <form
              action="/vendors"
              method="get"
              className="bg-white rounded-2xl shadow-2xl p-2.5 flex flex-col sm:flex-row gap-2"
            >
              {/* Keyword: pressing Enter here submits the form */}
              <input
                type="search"
                name="q"
                aria-label="Search vendors"
                placeholder="Search vendors, e.g. photographer"
                autoComplete="off"
                className="flex-1 min-w-0 px-4 py-3 text-sm text-slate-700 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-shaadi-rose/50"
              />

              {/* City */}
              <select
                name="city"
                aria-label="City"
                defaultValue=""
                className="flex-1 px-4 py-3 text-sm text-slate-700 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-shaadi-rose/50 appearance-none bg-[url('data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2212%22%20height%3D%2212%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%2394a3b8%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M6%209l6%206%206-6%22%2F%3E%3C%2Fsvg%3E')] bg-[length:12px] bg-[right_12px_center] bg-no-repeat pr-8"
              >
                <option value="">Select City</option>
                {states.map(([state, stateCities]) => (
                  <optgroup key={state} label={state}>
                    {stateCities.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>

              {/* Category — no emojis */}
              <select
                name="category"
                aria-label="Category"
                defaultValue=""
                className="flex-1 px-4 py-3 text-sm text-slate-700 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-shaadi-rose/50 appearance-none bg-[url('data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2212%22%20height%3D%2212%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%2394a3b8%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M6%209l6%206%206-6%22%2F%3E%3C%2Fsvg%3E')] bg-[length:12px] bg-[right_12px_center] bg-no-repeat pr-8"
              >
                <option value="">Select Category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>

              {/* Search button */}
              <button type="submit" className="btn-arrow px-8 py-3 text-[0.78rem] font-semibold tracking-[0.18em] uppercase text-cream rounded-xl bg-ink hover:bg-bordeaux transition-all whitespace-nowrap flex items-center justify-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                Search
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
