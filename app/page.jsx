/**
 * app/page.jsx
 *
 * Root page — redirects to /login.
 * The middleware handles auth; authenticated users are redirected
 * to /dashboard automatically.
 */

import { redirect } from 'next/navigation';

export default function RootPage() {
  redirect('/login');
}
