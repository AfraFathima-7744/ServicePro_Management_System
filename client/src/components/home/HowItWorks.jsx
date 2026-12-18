
const steps = [
  {
    step: "01",
    title: "Browse & Select",
    description:
      "Explore transparent catalog pricing across electrical, plumbing, HVAC, and sanitization services.",
    icon: (
      <svg
        className="h-8 w-8 text-blue-600"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="11" cy="11" r="8" />
        <path d="m21 21-4.3-4.3" />
        <path d="M11 8v6M8 11h6" />
      </svg>
    ),
    badge: "Step 1",
  },
  {
    step: "02",
    title: "Submit Requirements",
    description:
      "Specify your preferred date, address, and service notes to generate a tailored job ticket.",
    icon: (
      <svg
        className="h-8 w-8 text-indigo-600"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
        <polyline points="10 9 9 9 8 9" />
      </svg>
    ),
    badge: "Step 2",
  },
  {
    step: "03",
    title: "Accept Quotation",
    description:
      "Review the detailed cost breakdown. One click instantly locks in your price and confirms dispatch.",
    icon: (
      <svg
        className="h-8 w-8 text-cyan-600"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    ),
    badge: "Step 3",
  },
  {
    step: "04",
    title: "Work Done & Sign-Off",
    description:
      "Track your technician in real time. Inspect the completed work, sign off digitally, and leave feedback.",
    icon: (
      <svg
        className="h-8 w-8 text-emerald-600"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="12" cy="12" r="10" />
        <path d="m9 12 2 2 4-4" />
        <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
      </svg>
    ),
    badge: "Step 4",
  },
];

const HowItWorks = () => {
  return (
    <section className="relative overflow-hidden bg-slate-900 py-12 sm:py-16 xl:py-20 text-white">
      {/* Background Vector Grids & Glows */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute top-0 right-1/4 h-[30rem] w-[30rem] xl:h-[40rem] xl:w-[40rem] rounded-full bg-blue-600/10 blur-3xl" />
        <div className="absolute bottom-0 left-1/4 h-[30rem] w-[30rem] xl:h-[40rem] xl:w-[40rem] rounded-full bg-cyan-600/10 blur-3xl" />

        {/* Vector Matrix Dots */}
        <svg
          className="absolute inset-0 h-full w-full opacity-10"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern
              id="grid-pattern"
              width="32"
              height="32"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="2" cy="2" r="1" fill="#ffffff" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid-pattern)" />
        </svg>
      </div>

      <div className="w-full px-6 sm:px-10 lg:px-12 xl:px-16 2xl:px-20">
        {/* Section Header */}
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl xl:text-5xl text-white">
            How ServicePro Works
          </h2>

          <p className="mt-3 text-base xl:text-lg text-slate-400">
            A frictionless digital process connecting you to verified technicians
            with complete accountability at every milestone.
          </p>
        </div>

        {/* 4 Steps Cards with Connecting Vector Track */}
        <div className="relative mt-10 sm:mt-12 xl:mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4 xl:gap-8 2xl:gap-10">
          {/* Subtle Horizontal Vector Connector Line on Large Screens */}
          <div className="pointer-events-none absolute top-1/3 left-12 right-12 -z-0 hidden h-0.5 bg-gradient-to-r from-blue-500/40 via-cyan-500/40 to-emerald-500/40 lg:block" />

          {steps.map((item) => (
            <div
              key={item.step}
              className="relative z-10 flex flex-col rounded-2xl border border-slate-800 bg-slate-800/60 p-6 backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-slate-700 hover:bg-slate-800/90"
            >
              {/* Step Header */}
              <div className="flex items-center justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 border border-slate-700 shadow-inner">
                  {item.icon}
                </span>

                <span className="text-3xl font-black text-slate-700 font-heading">
                  {item.step}
                </span>
              </div>

              {/* Title & Description */}
              <h3 className="mt-6 text-lg font-bold text-white">
                {item.title}
              </h3>

              <p className="mt-2 text-sm leading-relaxed text-slate-400 flex-1">
                {item.description}
              </p>

              {/* Step Tag */}
              <div className="mt-6 pt-4 border-t border-slate-700/60 flex items-center justify-between text-xs font-semibold text-slate-400">
                <span className="text-blue-400 font-mono">{item.badge}</span>
                <span className="text-slate-500">100% Guaranteed</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;