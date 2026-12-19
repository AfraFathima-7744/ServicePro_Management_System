import { Component } from "react";
import Button from "../ui/Button";

class AdminErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("Admin page crashed:", error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div className="mx-auto mt-10 max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-lg font-bold text-slate-900">Something went wrong on this page</h1>
        <p className="mt-2 text-sm text-slate-500">
          The rest of the portal is fine. Try reloading, or open another section from the menu.
        </p>
        {import.meta.env.DEV && (
          <pre className="mt-4 overflow-x-auto rounded-lg bg-slate-100 p-3 text-left text-xs text-red-700">
            {String(this.state.error?.message || this.state.error)}
          </pre>
        )}
        <Button className="mt-5" onClick={() => window.location.reload()}>
          Reload page
        </Button>
      </div>
    );
  }
}

export default AdminErrorBoundary;