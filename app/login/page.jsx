/**
 * app/login/page.jsx
 *
 * Login page — Server Component shell wrapping the LoginForm Client Component.
 * Brand colours come from the HD Education logo: red #d62839, navy #072c50.
 */

import Image from 'next/image';
import { BrandArt, SwooshGlint } from '../../components/auth/BrandArt.jsx';
import { LoginForm } from '../../components/auth/LoginForm.jsx';

export const metadata = {
  title: 'Sign In — HD Knowledge Base',
};

export default function LoginPage() {
  return (
    <main className="min-h-screen grid lg:grid-cols-[1.05fr_1fr] bg-ambient-mesh">
      {/* Brand panel (large screens) */}
      <aside className="relative hidden overflow-hidden bg-[radial-gradient(120%_90%_at_0%_0%,#e23445_0%,#c11f31_45%,#6d1430_78%,#072c50_100%)] p-12 xl:p-16 text-white lg:flex lg:flex-col lg:items-start">
        {/* One large watermark of the mark, bleeding off the corner */}
        <Image
          src="/brand/mark-white.png"
          alt=""
          width={480}
          height={310}
          loading="eager"
          className="pointer-events-none absolute -right-[18%] -bottom-[4%] h-auto w-[95%] max-w-none opacity-[0.045]"
        />
        {/* Faint dot grid, fading out towards the edges */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.22)_1px,transparent_1px)] bg-[length:26px_26px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_72%)]"
        />
        {/* Thin arcs echoing the swoosh in the logo */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1/4 w-full"
          viewBox="0 0 100 40"
          preserveAspectRatio="none"
          fill="none"
          stroke="white"
        >
          <path d="M0 39C20 22 55 9 100 4" strokeOpacity="0.45" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          <path d="M0 40C25 27 58 17 100 13" strokeOpacity="0.15" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          <SwooshGlint d="M0 39C20 22 55 9 100 4" />
        </svg>

        <Image
          src="/brand/logo-horizontal-white.png"
          alt="HD Education — Hamrah Daneshju"
          width={720}
          height={127}
          loading="eager"
          className="relative h-auto w-60"
        />

        <div className="relative flex w-full flex-1 items-center justify-center">
          <BrandArt />
        </div>

      </aside>

      {/* Sign-in side */}
      <section className="flex flex-col items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <div className="relative overflow-hidden rounded-3xl border border-white/80 bg-white/80 backdrop-blur-2xl p-8 sm:p-10 shadow-[0_24px_60px_-20px_rgba(7,44,80,0.18)] ring-1 ring-[#072c50]/5 space-y-7">
            <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#d62839] from-65% to-[#072c50] to-65%" />

            <div className="text-center space-y-4">
              <Image
                src="/brand/logo-vertical.png"
                alt="HD Education — Hamrah Daneshju"
                width={640}
                height={460}
                loading="eager"
                className="mx-auto h-auto w-40"
              />
              <div className="space-y-1.5">
                <h1 className="text-xl sm:text-2xl font-extrabold text-[#072c50] tracking-tight">
                  HD Knowledge Base
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 font-medium">
                  Sign in to browse available scholarships and programs.
                </p>
              </div>
            </div>

            <LoginForm />
          </div>

          <p className="mt-6 text-center text-[11px] font-semibold text-slate-400">
            &copy; Hamrah Daneshju (HD)
          </p>
        </div>
      </section>
    </main>
  );
}
