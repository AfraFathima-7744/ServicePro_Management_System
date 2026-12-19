import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Logo from "./Logo";
import { getServiceCategories } from "../../services/serviceCatalogService";
import { getContactDetails } from "../../services/contactService";
import {
  Mail,
  Phone,
  MapPin,
  Clock,
  Globe,
  MessageCircle,
  ArrowUpRight,
} from "lucide-react";

const Footer = () => {
  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [contact, setContact] = useState(null);
  const [loadingContact, setLoadingContact] = useState(true);

  useEffect(() => {
    let active = true;
    getServiceCategories()
      .then((data) => {
        if (!active) return;
        setCategories(Array.isArray(data?.categories) ? data.categories : []);
      })
      .catch(() => {
        if (active) setCategories([]);
      })
      .finally(() => {
        if (active) setLoadingCategories(false);
      });

    getContactDetails()
      .then((data) => {
        if (!active) return;
        setContact(data?.contact || null);
      })
      .catch(() => {
        if (active) setContact(null);
      })
      .finally(() => {
        if (active) setLoadingContact(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const displayEmail = contact?.supportEmail || contact?.email || "";
  const phoneDisplay = contact?.phone
    ? contact.hotlineNote
      ? `${contact.phone} (${contact.hotlineNote})`
      : contact.phone
    : "";
  const websiteHref = contact?.website
    ? /^https?:\/\//i.test(contact.website)
      ? contact.website
      : `https://${contact.website}`
    : "";

  const scrollToTop = () => {
    window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
  };

  return (
    <footer className="border-t border-slate-800 bg-slate-950 text-white">
      {/* Upper Footer Grid */}
      <div className="w-full px-6 py-16 xl:py-24 sm:px-10 lg:px-12 xl:px-16 2xl:px-20">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-8 xl:gap-14">
          {/* Brand Info & Mission (Col 1-3) */}
          <div className="lg:col-span-3">
            <Link
              to="/"
              onClick={scrollToTop}
              className="inline-flex items-center transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98]"
              title="ServicePro - Verified Experts"
            >
              <Logo size="lg" forceTheme="dark" className="h-9 sm:h-10" />
            </Link>

            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">
              {contact?.tagline ||
                "Sri Lanka's leading technology-enabled home & commercial service platform. Delivering verified expertise, upfront transparent pricing, and seamless digital booking."}
            </p>

            {/* <div className="mt-6 flex items-center gap-3 text-xs text-slate-400">
              <span className="flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1 border border-slate-800">
                <ShieldCheck size={14} className="text-blue-400" />
                <span>ISO 9001 Certified Standards</span>
              </span>
            </div> */}
          </div>

          {/* Quick Links (Col 5-6) */}
          <div className="lg:col-span-2">
            <h4 className="text-sm font-bold uppercase tracking-wider text-slate-200">
              Quick Links
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link
                  to="/"
                  onClick={scrollToTop}
                  className="transition hover:text-blue-400"
                >
                  Home
                </Link>
              </li>
              <li>
                <Link
                  to="/services"
                  onClick={scrollToTop}
                  className="transition hover:text-blue-400"
                >
                  Services Catalog
                </Link>
              </li>
              <li>
                <Link
                  to="/login"
                  onClick={scrollToTop}
                  className="transition hover:text-blue-400"
                >
                  Customer Sign In
                </Link>
              </li>
              <li>
                <Link
                  to="/register"
                  onClick={scrollToTop}
                  className="transition hover:text-blue-400"
                >
                  Register Account
                </Link>
              </li>
              <li>
                <Link
                  to="/customer/requests"
                  onClick={scrollToTop}
                  className="transition hover:text-blue-400"
                >
                  Track Requests
                </Link>
              </li>
            </ul>
          </div>

          {/* Service Categories (Col 6-9) */}
          <div className="lg:col-span-4">
            <h4 className="text-sm font-bold uppercase tracking-wider text-slate-200">
              Categories
            </h4>
            {loadingCategories ? (
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div
                    key={n}
                    className="h-4 w-28 animate-pulse rounded bg-slate-800/80"
                  />
                ))}
              </div>
            ) : categories.length > 0 ? (
              <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm text-slate-400">
                {categories.map((cat) => (
                  <li key={cat._id || cat.name}>
                    <Link
                      to={`/services?category=${encodeURIComponent(cat.name)}`}
                      onClick={scrollToTop}
                      className="flex items-center justify-between gap-2 transition hover:text-blue-400 group"
                    >
                      <span className="truncate">{cat.name}</span>
                      <ArrowUpRight
                        size={14}
                        className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
                <li>
                  <Link
                    to="/services"
                    onClick={scrollToTop}
                    className="flex items-center justify-between transition hover:text-blue-400 group"
                  >
                    <span>Browse All Services</span>
                    <ArrowUpRight
                      size={14}
                      className="opacity-0 group-hover:opacity-100 transition-opacity"
                    />
                  </Link>
                </li>
              </ul>
            )}
          </div>

          {/* Contact Details (Col 10-12) */}
          <div className="lg:col-span-3">
            <h4 className="text-sm font-bold uppercase tracking-wider text-slate-200">
              Contact & Support
            </h4>
            {loadingContact ? (
              <div className="mt-4 space-y-3">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-4 w-44 animate-pulse rounded bg-slate-800/80"
                  />
                ))}
              </div>
            ) : contact &&
              (contact.address ||
                phoneDisplay ||
                displayEmail ||
                contact.workingHours ||
                contact.whatsapp ||
                websiteHref) ? (
              <ul className="mt-4 space-y-3 text-sm text-slate-400">
                {contact.address && (
                  <li className="flex items-start gap-3">
                    <MapPin size={16} className="text-blue-400 shrink-0 mt-0.5" />
                    <span>{contact.address}</span>
                  </li>
                )}
                {phoneDisplay && (
                  <li className="flex items-center gap-3">
                    <Phone size={16} className="text-blue-400 shrink-0" />
                    <a
                      href={`tel:${contact.phone.replace(/\s+/g, "")}`}
                      className="transition hover:text-blue-400"
                    >
                      {phoneDisplay}
                    </a>
                  </li>
                )}
                {displayEmail && (
                  <li className="flex items-center gap-3">
                    <Mail size={16} className="text-blue-400 shrink-0" />
                    <a
                      href={`mailto:${displayEmail}`}
                      className="transition hover:text-blue-400 break-all"
                    >
                      {displayEmail}
                    </a>
                  </li>
                )}
                {contact.whatsapp && (
                  <li className="flex items-center gap-3">
                    <MessageCircle size={16} className="text-blue-400 shrink-0" />
                    <span>WhatsApp: {contact.whatsapp}</span>
                  </li>
                )}
                {contact.workingHours && (
                  <li className="flex items-center gap-3">
                    <Clock size={16} className="text-blue-400 shrink-0" />
                    <span>{contact.workingHours}</span>
                  </li>
                )}
                {websiteHref && (
                  <li className="flex items-center gap-3">
                    <Globe size={16} className="text-blue-400 shrink-0" />
                    <a
                      href={websiteHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="transition hover:text-blue-400 truncate"
                    >
                      {contact.website}
                    </a>
                  </li>
                )}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-slate-500">
                Contact details will be updated shortly.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Sub-Footer */}
      <div className="border-t border-slate-900 bg-black/40 py-6">
        <div className="flex w-full flex-col items-center justify-between gap-4 px-6 sm:flex-row sm:px-10 lg:px-12 xl:px-16 2xl:px-20 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} ServicePro Management System. All rights reserved.</p>

          <div className="flex items-center gap-6">
            <span>Verified Service Network</span>
            <span>30-Day Quality Guarantee</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;