// Tells the server that a page crashed in this browser, for the admin's
// Errors page. Errors that came from the server already have a digest and
// are saved there, so only browser-side crashes are sent.
export function reportClientError(error: Error & { digest?: string }) {
  if (error.digest) return;
  try {
    fetch("/api/errors", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
      body: JSON.stringify({ message: error.message, stack: error.stack, path: window.location.pathname }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // nothing more to do
  }
}
