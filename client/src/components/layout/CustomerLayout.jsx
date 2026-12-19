import { useState, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import CustomerSidebar from "../customer/CustomerSidebar";
import CustomerHeader from "../customer/CustomerHeader";

const CustomerLayout = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  // Close mobile drawer when route changes
  const [prevPathname, setPrevPathname] = useState(location.pathname);
  if (prevPathname !== location.pathname) {
    setPrevPathname(location.pathname);
    if (mobileMenuOpen) {
      setMobileMenuOpen(false);
    }
  }

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Close mobile menu if window resizes to desktop breakpoint (>= 1024px)
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Lock body scroll when mobile drawer is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [mobileMenuOpen]);

  return (
    <div className="flex min-h-screen bg-slate-50/70 dark:bg-[#0b0f19] font-sans antialiased text-slate-800 dark:text-slate-100 transition-colors duration-200 print:block print:min-h-0 print:bg-white">
      {/* Sidebar handles both desktop static sidebar and mobile toggle drawer */}
      <CustomerSidebar
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col print:block">
        <CustomerHeader
          onToggleMenu={() => setMobileMenuOpen((prev) => !prev)}
          isMenuOpen={mobileMenuOpen}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 w-full print:p-0 print:m-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default CustomerLayout;