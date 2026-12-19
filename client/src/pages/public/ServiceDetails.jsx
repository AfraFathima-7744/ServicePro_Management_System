import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getServiceById } from "../../services/serviceCatalogService";
import { getMyRequests } from "../../services/requestService";
import { useAuth } from "../../hooks/useAuth";
import { getCategoryName, resolveServiceImage } from "../../utils/format";
import { buildActiveServiceRequestMap } from "../../utils/requestFormHelpers";
import { getStatusLabel } from "../../utils/requestStatus";
import Navbar from "../../components/common/Navbar";
import Footer from "../../components/common/Footer";
import {
  Clock,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  ArrowRight,
  ChevronRight,
  Sparkles,
  Award,
  Zap,
  HelpCircle,
  Wrench,
  ChevronDown,
} from "lucide-react";

const ServiceDetails = () => {
  const { serviceId } = useParams();
  const { user } = useAuth();
  const [service, setService] = useState(null);
  const [activeRequestForService, setActiveRequestForService] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openFaqIndex, setOpenFaqIndex] = useState(null);

  const toggleFaq = (idx) => {
    setOpenFaqIndex((prev) => (prev === idx ? null : idx));
  };

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const [data, myReqData] = await Promise.all([
          getServiceById(serviceId),
          user?.role === "customer"
            ? getMyRequests().catch(() => ({ requests: [] }))
            : Promise.resolve({ requests: [] }),
        ]);
        setService(data.service);
        const activeMap = buildActiveServiceRequestMap(myReqData?.requests || []);
        setActiveRequestForService(activeMap.get(serviceId) || null);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load service details.");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [serviceId, user?.role]);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-[#0b0f19] font-sans">
        <Navbar />
        <div className="flex flex-1 items-center justify-center p-12">
          <div className="text-center">
            <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
            <p className="mt-4 text-sm font-semibold text-slate-600 dark:text-slate-400">
              Loading service details...
            </p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !service) {
    return (
      <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-[#0b0f19] font-sans">
        <Navbar />
        <div className="flex flex-1 items-center justify-center p-12">
          <div className="max-w-md text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400">
              <ShieldCheck size={32} />
            </div>
            <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
              Service Not Found
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{error || "Unable to locate requested service."}</p>
            <Link
              to="/services"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white hover:bg-blue-700"
            >
              <span>Back to Services Catalog</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  const requestLink = user
    ? `/customer/requests/new?serviceId=${service._id}`
    : `/login?redirect=/services/${service._id}`;

  const categoryName = getCategoryName(service?.category);

  // Retrieve service image directly from database with robust protocol & path resolution
  const imgSrc = resolveServiceImage(service);

  // Retrieve features directly from database
  const currentFeatures =
    service.features && service.features.length > 0
      ? service.features
      : [
          "Professional multi-point diagnostic inspection",
          "Certified technician execution and high-grade materials",
          "Comprehensive post-job safety check and clean workspace restoration",
          "Quality assurance and customer satisfaction guarantee",
        ];

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-[#0b0f19] font-sans transition-colors duration-200">
      <Navbar />

      <main className="flex-1">
        {/* Breadcrumb Header */}
        <div className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="w-full px-6 sm:px-10 lg:px-12 xl:px-16 2xl:px-20 py-4">
            <nav className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <Link to="/" className="hover:text-blue-600 dark:hover:text-blue-400">
                Home
              </Link>
              <ChevronRight size={14} className="text-slate-400 dark:text-slate-600" />
              <Link to="/services" className="hover:text-blue-600 dark:hover:text-blue-400">
                Services
              </Link>
              <ChevronRight size={14} className="text-slate-400 dark:text-slate-600" />
              <span className="text-slate-800 dark:text-slate-200 truncate">{service.name}</span>
            </nav>
          </div>
        </div>

        {/* Main Details Body */}
        <div className="w-full px-6 sm:px-10 lg:px-12 xl:px-16 2xl:px-20 py-12">
          <div className="grid gap-10 lg:grid-cols-12 xl:gap-14">
            {/* Left Column: Real Imagery & Detailed Scope (7 cols) */}
            <div className="lg:col-span-7">
              {/* Image Frame with Floating Badge */}
              <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-800 dark:bg-slate-900">
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-slate-100 dark:bg-slate-950">
                  <img
                    src={imgSrc}
                    alt={service.name}
                    className="h-full w-full object-cover transition duration-500 hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent opacity-80" />

                  {/* Category Pill Tag */}
                  <span className="absolute top-4 left-4 rounded-xl bg-white/95 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-slate-900 shadow-md backdrop-blur-md dark:bg-slate-900/95 dark:text-slate-100">
                    {categoryName} Department
                  </span>

                  {/* Certified Pro Tag */}
                  <div className="absolute bottom-4 left-4 flex items-center gap-2 rounded-xl bg-slate-900/80 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-md">
                    <ShieldCheck size={16} className="text-emerald-400" />
                    <span>Master Level Certified Workmanship</span>
                  </div>
                </div>
              </div>

              {/* Service Description */}
              <div className="mt-10">
                <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
                  {service.name}
                </h1>

                <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-300">
                  {service.description}
                </p>
              </div>

              {/* What's Included */}
              <div className="mt-10 rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                  <Sparkles size={20} className="text-blue-600 dark:text-cyan-400" />
                  <span>What's Included in this Service</span>
                </h3>

                <ul className="mt-6 space-y-3.5">
                  {currentFeatures.map((point, index) => (
                    <li key={index} className="flex items-start gap-3">
                      <CheckCircle2
                        size={18}
                        className="text-emerald-500 shrink-0 mt-0.5"
                      />
                      <span className="text-sm font-medium text-slate-700 dark:text-slate-300 leading-snug">
                        {point}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Service Exclusions if available */}
              {service.excluded && service.excluded.length > 0 && (
                <div className="mt-8 rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                    <XCircle size={20} className="text-rose-500" />
                    <span>What's Not Included (Scope Limits)</span>
                  </h3>
                  <ul className="mt-6 space-y-3">
                    {service.excluded.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-3">
                        <XCircle size={17} className="text-rose-400 shrink-0 mt-0.5" />
                        <span className="text-sm text-slate-600 dark:text-slate-400">
                          {item}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Professional Tools & Safety Standards */}
              {((service.toolsRequired && service.toolsRequired.length > 0) ||
                (service.safetyPrecautions && service.safetyPrecautions.length > 0)) && (
                <div className="mt-8 rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                    <Wrench size={20} className="text-indigo-600 dark:text-indigo-400" />
                    <span>Professional Equipment & Safety Standards</span>
                  </h3>

                  {service.toolsRequired && service.toolsRequired.length > 0 && (
                    <div className="mt-5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                        Technician Tools & Equipment
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {service.toolsRequired.map((tool, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          >
                            <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                            {tool}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {service.safetyPrecautions && service.safetyPrecautions.length > 0 && (
                    <div className="mt-5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                        Safety & Environmental Precautions
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {service.safetyPrecautions.map((safe, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 border border-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/30"
                          >
                            <ShieldCheck size={13} className="text-emerald-500" />
                            {safe}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Frequently Asked Questions */}
              {service.faqs && service.faqs.length > 0 && (
                <div className="mt-8 rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                    <HelpCircle size={20} className="text-amber-500" />
                    <span>Frequently Asked Questions</span>
                  </h3>
                  <div className="mt-6 space-y-3">
                    {service.faqs.map((faq, idx) => {
                      const isOpen = openFaqIndex === idx;
                      return (
                        <div
                          key={idx}
                          className="rounded-xl border border-slate-100 bg-slate-50/50 overflow-hidden dark:border-slate-800 dark:bg-slate-800/40"
                        >
                          <button
                            type="button"
                            onClick={() => toggleFaq(idx)}
                            className="flex w-full items-center justify-between p-4 text-left font-semibold text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400 transition-colors"
                          >
                            <span className="text-sm font-semibold">{faq.question}</span>
                            <ChevronDown
                              size={16}
                              className={`text-slate-400 transition-transform duration-200 shrink-0 ml-2 ${
                                isOpen ? "rotate-180 text-blue-600" : ""
                              }`}
                            />
                          </button>
                          {isOpen && (
                            <div className="px-4 pb-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-slate-800/60 pt-3">
                              {faq.answer}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Pricing & Request Sticky Card (5 cols) */}
            <div className="lg:col-span-5">
              <div className="sticky top-28 rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-xl shadow-slate-200/50 dark:border-slate-800 dark:bg-slate-900 dark:shadow-slate-950/80">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-5">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Standard Rate
                    </span>
                    <p className="mt-1 text-3xl font-black text-slate-900 dark:text-white font-heading">
                      LKR {Number(service.price || 0).toLocaleString()}
                    </p>
                  </div>

                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/40">
                    Transparent Estimate
                  </span>
                </div>

                {/* Duration & Scheduling Info */}
                <div className="mt-6 space-y-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500 dark:text-slate-400 flex items-center gap-2">
                      <Clock size={16} className="text-blue-500 dark:text-blue-400" />
                      Estimated Duration
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {service.duration || "1 - 2 Hours"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500 dark:text-slate-400 flex items-center gap-2">
                      <Award size={16} className="text-amber-500" />
                      Satisfaction Policy
                    </span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      100% Free Re-visit
                    </span>
                  </div>

                  {service.warranty && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-500 dark:text-slate-400 flex items-center gap-2">
                        <ShieldCheck size={16} className="text-emerald-500" />
                        Warranty / SLA
                      </span>
                      <span className="font-bold text-slate-800 dark:text-slate-200 text-right text-xs max-w-[200px]">
                        {service.warranty}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500 dark:text-slate-400 flex items-center gap-2">
                      <Zap size={16} className="text-cyan-500 dark:text-cyan-400" />
                      Dispatch SLA
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      Same-Day Available
                    </span>
                  </div>
                </div>

                {/* Request Button */}
                <div className="mt-8">
                  {activeRequestForService ? (
                    <div className="space-y-3">
                      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-800/50 dark:bg-amber-950/40 dark:text-amber-200">
                        <p className="font-bold">
                          Active Request In Progress (
                          {activeRequestForService.requestId ||
                            activeRequestForService._id?.slice(-8)}
                          )
                        </p>
                        <p className="mt-1 leading-relaxed">
                          Status: {getStatusLabel(activeRequestForService.status)}. You can submit a new request for this service once your current request is completed.
                        </p>
                      </div>
                      <Link
                        to={`/customer/requests/${activeRequestForService._id}`}
                        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 py-4 text-sm font-bold text-white shadow-md transition hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700"
                      >
                        <span>View Existing Request</span>
                        <ArrowRight size={17} />
                      </Link>
                    </div>
                  ) : (
                    <>
                      <Link
                        to={requestLink}
                        className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 py-4 text-base font-bold text-white shadow-lg shadow-blue-600/30 transition-all duration-300 hover:shadow-xl hover:shadow-blue-600/40 hover:-translate-y-0.5 active:translate-y-0"
                      >
                        <span>Request This Service Now</span>
                        <ArrowRight
                          size={18}
                          className="transition-transform group-hover:translate-x-1"
                        />
                      </Link>

                      {!user && (
                        <p className="mt-2.5 text-center text-xs text-slate-400 dark:text-slate-500">
                          You will be asked to sign in or create an account to track your request.
                        </p>
                      )}
                    </>
                  )}
                </div>

                {/* Assurance Box */}
                <div className="mt-8 rounded-2xl bg-slate-50 p-4 border border-slate-100 text-xs text-slate-500 leading-relaxed space-y-2 dark:bg-slate-800/60 dark:border-slate-700/60 dark:text-slate-400">
                  <p className="font-semibold text-slate-800 dark:text-slate-200">
                    Why Book Through ServicePro?
                  </p>
                  <p>
                    ✓ No hidden fees. Final quotation is reviewed and approved by you before any work starts.
                  </p>
                  <p>
                    ✓ Digital invoice issued upon your physical sign-off.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default ServiceDetails;
