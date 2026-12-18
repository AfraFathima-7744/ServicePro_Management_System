import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getServices } from "../../services/serviceCatalogService";
import {
  categoryFallbackImages,
  getCategoryName,
  resolveServiceImage,
} from "../../utils/format";
import electricalImg from "../../assets/images/electrical.jpg";
import Navbar from "../../components/common/Navbar";
import Footer from "../../components/common/Footer";
import {
  Search,
  Clock,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";

const Services = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const selectedCategory = searchParams.get("category") || "All";

  const setSelectedCategory = (category) => {
    if (!category || category === "All") {
      setSearchParams({});
    } else {
      setSearchParams({ category });
    }
  };

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getServices();
      const list = data.services || (Array.isArray(data) ? data : []);
      setServices(list);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load services.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    getServices()
      .then((data) => {
        if (!active) return;
        const list = data.services || (Array.isArray(data) ? data : []);
        setServices(list);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.message || "Failed to load services.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Filter only active services
  const activeServices = services.filter(
    (service) =>
      service.isActive !== false &&
      service.status !== "Inactive" &&
      service.status !== "inactive"
  );

  // Derive categories dynamically from active services so admin-added categories appear automatically
  const categories = [
    "All",
    ...Array.from(
      new Set(
        activeServices
          .map((service) => getCategoryName(service.category))
          .filter(Boolean)
      )
    ),
  ];

  const filteredServices = activeServices.filter((service) => {
    const catName = getCategoryName(service.category);
    const matchesCategory =
      selectedCategory === "All" || catName === selectedCategory;
    const searchLower = searchQuery.toLowerCase();
    const matchesSearch =
      (service.name || "").toLowerCase().includes(searchLower) ||
      (service.description || "").toLowerCase().includes(searchLower) ||
      (service.shortDescription || "").toLowerCase().includes(searchLower) ||
      (catName || "").toLowerCase().includes(searchLower);
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-[#0b0f19] font-sans transition-colors duration-200">
      <Navbar />

      <main className="flex-1">
        {/* Hero Banner Section */}
        <div className="relative overflow-hidden bg-gradient-to-b from-blue-900 via-slate-900 to-slate-950 px-4 py-20 text-white sm:px-6 lg:px-8">
          {/* Vector Ambient Glows */}
          <div className="pointer-events-none absolute inset-0 -z-0">
            <div className="absolute top-0 right-1/3 h-96 w-96 rounded-full bg-blue-600/20 blur-3xl" />
            <div className="absolute -bottom-20 left-1/4 h-80 w-80 rounded-full bg-cyan-500/15 blur-3xl" />
          </div>

          <div className="relative z-10 mx-auto max-w-4xl text-center">
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl text-white">
              Professional Services, Standardized Pricing
            </h1>

            <p className="mx-auto mt-4 max-w-2xl text-base text-slate-300 leading-relaxed">
              Find the perfect match for your property maintenance needs. Every
              service includes certified technician dispatch, transparent quotation,
              and our 100% satisfaction guarantee.
            </p>

            {/* Search Input Bar */}
            <div className="mx-auto mt-8 max-w-xl">
              <div className="relative flex items-center">
                <Search
                  size={20}
                  className="absolute left-4 text-slate-400 pointer-events-none"
                />
                <input
                  type="text"
                  placeholder="Search by service name, category, or problem..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-2xl border border-slate-700 bg-slate-800/90 py-4 pr-4 pl-12 text-sm text-white placeholder-slate-400 shadow-xl backdrop-blur-md focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
                    selectedCategory === cat
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/30"
                      : "bg-slate-800/70 text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Catalog Body */}
        <div className="w-full px-6 sm:px-10 lg:px-12 xl:px-16 2xl:px-20 py-16">
          {/* Loading Skeleton */}
          {loading && (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4 xl:gap-8">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="h-48 w-full animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
                  <div className="mt-4 h-5 w-3/4 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="mt-2 h-4 w-1/2 animate-pulse rounded bg-slate-100 dark:bg-slate-800/50" />
                  <div className="mt-6 h-10 w-full animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
                </div>
              ))}
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="mx-auto max-w-md rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
              <p className="font-semibold">Unable to load services</p>
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{error}</p>
              <button
                type="button"
                onClick={load}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-red-700 active:scale-95 cursor-pointer"
              >
                Try Again
              </button>
            </div>
          )}

          {/* Empty State */}
          {!loading && !error && filteredServices.length === 0 && (
            <div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                <Search size={32} />
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
                {activeServices.length === 0
                  ? "No services currently available"
                  : "No matching services found"}
              </h3>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                {activeServices.length === 0
                  ? "Our service catalog is currently being updated. Please check back shortly."
                  : "Try searching with different keywords or clear your category filters."}
              </p>
              {activeServices.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedCategory("All");
                  }}
                  className="mt-6 inline-flex rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-blue-700 active:scale-95 cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
            </div>
          )}

          {/* Services Cards Grid */}
          {!loading && !error && filteredServices.length > 0 && (
            <div>
              <div className="mb-6 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-medium">
                <span>
                  Showing {filteredServices.length} verified service
                  {filteredServices.length === 1 ? "" : "s"}
                </span>
                <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold">
                  <ShieldCheck size={14} />
                  Upfront Fixed Rates in LKR
                </span>
              </div>

              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4 xl:gap-8">
                {filteredServices.map((service) => {
                  const imgSrc = resolveServiceImage(service);

                  return (
                    <div
                      key={service._id}
                      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-slate-200/70 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 dark:hover:shadow-slate-950/80"
                    >
                      {/* Image Frame */}
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-950">
                        <img
                          src={imgSrc}
                          alt={service.name}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src =
                              categoryFallbackImages[getCategoryName(service.category)] ||
                              electricalImg;
                          }}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent opacity-80" />

                        {/* Category Tag */}
                        <span className="absolute top-3 left-3 rounded-lg bg-white/95 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-slate-800 shadow-sm backdrop-blur-md dark:bg-slate-900/95 dark:text-slate-200">
                          {getCategoryName(service.category)}
                        </span>

                        {/* Price Overlay */}
                        {(Number(service.price) > 0 || Number(service.basePrice) > 0) && (
                          <span className="absolute bottom-3 right-3 rounded-lg bg-slate-900/85 px-2.5 py-1 text-xs font-bold text-white backdrop-blur-sm">
                            From LKR {Number(service.price || service.basePrice).toLocaleString()}
                          </span>
                        )}
                      </div>

                      {/* Content Box */}
                      <div className="flex flex-1 flex-col p-5">
                        <h2 className="text-base font-bold text-slate-900 dark:text-white transition-colors group-hover:text-blue-600 dark:group-hover:text-blue-400 line-clamp-2">
                          {service.name}
                        </h2>

                        <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400 line-clamp-2 flex-1">
                          {service.shortDescription || service.description}
                        </p>

                        <div className="mt-4 flex items-center gap-2 border-t border-slate-100 dark:border-slate-800 pt-3 text-xs text-slate-500 dark:text-slate-400">
                          <Clock size={13} className="text-blue-500 dark:text-blue-400" />
                          <span>{service.duration || "1 - 2 Hours"}</span>
                          <span className="ml-auto text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                            <CheckCircle2 size={12} />
                            Certified
                          </span>
                        </div>

                        {/* Action Link */}
                        <div className="mt-4 pt-2">
                          <Link
                            to={`/services/${service._id}`}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700"
                          >
                            <span>View Details & Pricing</span>
                            <ArrowRight size={14} />
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Services;
