import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Clock, Check } from "lucide-react";
import { getServices } from "../../services/serviceCatalogService";
import {
  categoryFallbackImages,
  getCategoryName,
  resolveServiceImage,
} from "../../utils/format";
import electricalImg from "../../assets/images/electrical.jpg";

const ServicesPreview = () => {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const data = await getServices();
        const list = data.services || (Array.isArray(data) ? data : []);
        const active = list.filter((s) => s.isActive !== false);

        const enriched = active.slice(0, 4).map((s) => ({
          ...s,
          highlights:
            Array.isArray(s.features) && s.features.length > 0
              ? s.features.slice(0, 2)
              : [
                  "Verified Expert Dispatch",
                  "Satisfaction Guaranteed",
                ],
        }));
        setServices(enriched);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load services.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <section className="relative bg-white px-6 pt-14 pb-12 sm:pt-16 sm:pb-14 xl:pt-20 xl:pb-16 sm:px-10 lg:px-12 xl:px-16 2xl:px-20 dark:bg-slate-900 transition-colors duration-200">
      {/* Background Decor */}
      <div className="pointer-events-none absolute inset-0 -z-10 bg-radial from-blue-50/40 via-transparent to-transparent dark:from-blue-950/20" />

      <div className="w-full">
        {/* Section Header */}
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl xl:text-5xl dark:text-white">
            Premium Solutions for Every Corner of Your Home
          </h2>

          <p className="mt-4 text-base xl:text-lg leading-relaxed text-slate-600 dark:text-slate-300">
            Choose from specialized service departments run by experienced,
            background-checked technicians equipped with modern diagnostic tools.
          </p>
        </div>

        {/* Loading Skeleton */}
        {loading && (
          <div className="mt-14 xl:mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-4 xl:gap-8 2xl:gap-10">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="aspect-[4/3] xl:aspect-[16/10] w-full animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
                <div className="mt-4 h-5 w-3/4 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                <div className="mt-2 h-4 w-1/2 animate-pulse rounded bg-slate-100 dark:bg-slate-800/50" />
                <div className="mt-6 h-10 w-full animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="mt-14 mx-auto max-w-md rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
            <p className="font-semibold">Unable to load featured services</p>
            <p className="mt-1 text-xs text-red-600 dark:text-red-400">{error}</p>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && services.length === 0 && (
          <div className="mt-14 mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            <p className="font-semibold text-slate-900 dark:text-white">Services coming soon</p>
            <p className="mt-1 text-xs">Our catalog is being updated with verified technicians.</p>
          </div>
        )}

        {/* 4-Card Service Grid - Expansive on Desktop */}
        {!loading && !error && services.length > 0 && (
          <div className="mt-14 xl:mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-4 xl:gap-8 2xl:gap-10">
            {services.map((service) => {
              const imgSrc = resolveServiceImage(service);
              const categoryName = getCategoryName(service?.category);

              return (
                <div
                  key={service._id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-slate-200/70 dark:border-slate-800 dark:bg-slate-950/70 dark:hover:shadow-slate-950/80 dark:hover:border-slate-700"
                >
                  {/* Image Container with Category Badge */}
                  <div className="relative aspect-[4/3] xl:aspect-[16/10] w-full overflow-hidden bg-slate-100 dark:bg-slate-900">
                    <img
                      src={imgSrc}
                      alt={service.name}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src =
                          categoryFallbackImages[categoryName] ||
                          electricalImg;
                      }}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent opacity-80" />

                    {/* Category Pill Tag */}
                    <span className="absolute top-3 left-3 rounded-lg bg-white/95 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-slate-800 shadow-sm backdrop-blur-md dark:bg-slate-900/95 dark:text-slate-200">
                      {categoryName}
                    </span>

                    {/* Price Tag Overlay */}
                    {service.price != null && Number(service.price) > 0 && (
                      <span className="absolute bottom-3 right-3 rounded-lg bg-slate-900/80 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                        From LKR {Number(service.price).toLocaleString()}
                      </span>
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="text-base font-bold text-slate-900 transition-colors group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-400 line-clamp-1">
                      {service.name}
                    </h3>

                    <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400 line-clamp-2">
                      {service.shortDescription || service.description}
                    </p>

                    {/* Duration & Highlights */}
                    <div className="mt-4 space-y-1.5 border-t border-slate-100 dark:border-slate-800 pt-3">
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <Clock size={13} className="text-blue-500 dark:text-blue-400" />
                        <span>{service.duration || "1 - 2 Hours"}</span>
                      </div>

                      {service.highlights &&
                        service.highlights.slice(0, 2).map((item, i) => (
                          <div
                            key={i}
                            className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300"
                          >
                            <Check size={13} className="text-emerald-500 shrink-0" />
                            <span className="truncate">{item}</span>
                          </div>
                        ))}
                    </div>

                    {/* Bottom Link Button */}
                    <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800">
                      <Link
                        to={`/services/${service._id}`}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-50 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:bg-blue-600 hover:text-white dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-blue-600 dark:hover:text-white"
                      >
                        <span>View Service Details</span>
                        <ArrowRight size={14} />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* View All Button */}
        <div className="mt-10 text-center">
          <Link
            to="/services"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-slate-800 shadow-sm transition hover:border-blue-500 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-blue-400 dark:hover:text-blue-400"
          >
            <span>Explore All Services & Transparent Pricing</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default ServicesPreview;
