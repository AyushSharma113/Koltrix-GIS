"use client";

import { Bell, ChevronDown, Command, Search } from "lucide-react";

export function TopNav() {
  return (
    <header className="topbar">
      <a className="brand" href="#workspace" aria-label="Koltrix GIS home">
        <span className="brand-mark"><Command size={19} strokeWidth={2.5} /></span>
      </a>

      <button aria-label="Search wards" className="icon-button search-shortcut topbar-search" type="button" onClick={() => document.querySelector<HTMLInputElement>('[aria-label="Ward number"]')?.focus()}>
        <Search size={16} /><span>Search wards and places...</span><kbd>⌘ K</kbd>
      </button>

      <div className="topbar-actions">
        <button aria-label="Notifications" className="icon-button notification-button" type="button"><Bell size={17} /><i /></button>
        <button className="profile-button" type="button" aria-label="Open account menu">
          <span className="avatar">K</span><span className="profile-copy"><strong>Workspace</strong><small>Kolkata, India</small></span><ChevronDown size={14} />
        </button>
      </div>
    </header>
  );
}
