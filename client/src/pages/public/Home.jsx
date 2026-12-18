import { Link } from "react-router-dom";
import Navbar from "../../components/common/Navbar";
import Footer from "../../components/common/Footer";
import HeroSection from "../../components/home/HeroSection";
import ServicesPreview from "../../components/home/ServicesPreview";
import HowItWorks from "../../components/home/HowItWorks";
import Testimonials from "../../components/home/Testimonials";
import { ArrowRight } from "lucide-react";

const Home = () => {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0b0f19] flex flex-col font-sans transition-colors duration-200">
      <Navbar />

      <main className="flex-1">
        <HeroSection />
        <ServicesPreview />
        <HowItWorks />
        <Testimonials />

        {/* High-Impact Bottom Call to Action Section */}
        <section className="relative overflow-hidden bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 py-14 sm:py-16 xl:py-20 text-white">
          <div className="pointer-events-none absolute inset-0 -z-0">
            {/* Vector Circle Pattern */}
            <svg
              className="absolute -right-20 -bottom-20 h-[30rem] w-[30rem] text-white/5"
              viewBox="0 0 400 400"
              fill="none"
            >
              <circle cx="200" cy="200" r="180" stroke="currentColor" strokeWidth="2" />
              <circle cx="200" cy="200" r="120" stroke="currentColor" strokeWidth="2" strokeDasharray="8 8" />
              <circle cx="200" cy="200" r="60" stroke="currentColor" strokeWidth="2" />
            </svg>
          </div>

          <div className="relative z-10 w-full px-6 sm:px-10 lg:px-12 xl:px-16 2xl:px-20 text-center">
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-5xl xl:text-6xl text-white">
              Ready for Hassle-Free Property Care?
            </h2>

            <p className="mx-auto mt-4 max-w-4xl text-base xl:text-lg text-blue-100 leading-relaxed">
              Join thousands of Sri Lankan homeowners who trust ServicePro for
              certified technical maintenance, fair quotations, and verified results.
            </p>

            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link
                to="/services"
                className="group inline-flex items-center gap-2 rounded-xl bg-white px-8 py-4 text-base font-bold text-blue-700 shadow-xl transition-all duration-300 hover:bg-blue-50 hover:shadow-2xl hover:-translate-y-0.5 active:translate-y-0"
              >
                <span>Browse All Services</span>
                <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
              </Link>

              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-8 py-4 text-base font-semibold text-white backdrop-blur-md transition-all hover:bg-white/20 hover:border-white/50"
              >
                <span>Create Customer Account</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Home;