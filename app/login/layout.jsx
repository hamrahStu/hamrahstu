/**
 * app/login/layout.jsx
 *
 * Layout for the login route — minimal, centered.
 */

export const metadata = {
  title: 'Sign In — Hamrah Scholarship Search',
  description: 'Sign in to access the university scholarship search system.',
};

export default function LoginLayout({ children }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      {children}
    </div>
  );
}
