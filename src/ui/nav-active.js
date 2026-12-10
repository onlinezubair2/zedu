// src/ui/nav-active.js
// Route-family active-state matching for the global navigation (UI presentation
// only). Detail/sub-route paths activate their parent destination; callers pass
// location.pathname (query strings already removed). This never changes routes.

export function isActiveHref(navHref, pathname) {
  switch (navHref) {
    case '/':
      return pathname === '/';
    case '/register':
      return pathname === '/register' || pathname.startsWith('/register/');
    case '/exams':
      return pathname === '/exams' || pathname.startsWith('/exams/');
    case '/sheets':
      return pathname === '/sheets' || pathname.startsWith('/sheets/');
    case '/scan':
      return pathname === '/scan' || pathname.startsWith('/scan/');
    case '/results':
      return pathname === '/results' || pathname.startsWith('/results/');
    case '/teacher/profile':
      return pathname === '/teacher' || pathname.startsWith('/teacher/');
    case '/settings':
      return pathname === '/settings' || pathname.startsWith('/settings/');
    default:
      return pathname === navHref;
  }
}

export default { isActiveHref };
