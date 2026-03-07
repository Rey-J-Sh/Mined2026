import React from "react";

export default function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/85 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-sm font-bold text-white">
            SC
          </div>
          <div>
            <div className="text-sm font-semibold leading-5">
              SmartContainer Risk Engine
            </div>
            <div className="text-xs text-slate-500">
              Container risk analytics dashboard
            </div>
          </div>
        </div>
        <div className="text-xs text-slate-500">Gateway UI</div>
      </div>
    </header>
  );
}

