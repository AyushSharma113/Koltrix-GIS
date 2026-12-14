"use client";

import { Bell, ChevronDown, Command, Search } from "lucide-react";
import { useMapStore, type WorkspaceId } from "@/store/useMapStore";

const workspaces: { id: WorkspaceId; label: string; index: string }[] = [
  { id: "demographics", label: "People & housing", index: "01" },
  { id: "development", label: "Development", index: "02" },
  { id: "facilities", label: "Facilities", index: "03" },
  { id: "routing", label: "Routing", index: "04" },
];

export function TopNav() {
  const activeWorkspace = useMapStore((state) => state.activeWorkspace);
  const setWorkspace = useMapStore((state) => state.setWorkspace);

  return (
    <header className="topbar">
      <a className="brand" href="#workspace" aria-label="Koltrix GIS home">
        <span className="brand-mark"><Command size={19} strokeWidth={2.5} /></span>
        <span className="brand-name">KOLTRIX<span>GIS</span></span>
      </a>

      <nav className="workspace-nav" aria-label="Workspaces">
        {workspaces.map((workspace) => (
          <button
            className={`workspace-tab ${activeWorkspace === workspace.id ? "is-active" : ""}`}
            key={workspace.id}
            onClick={() => setWorkspace(workspace.id)}
            type="button"
          >
            <span className="tab-index">{workspace.index}</span>
            {workspace.label}
          </button>
        ))}
      </nav>

      <div className="topbar-actions">
        <button aria-label="Search wards" className="icon-button search-shortcut" type="button" onClick={() => document.querySelector<HTMLInputElement>('[aria-label="Ward number"]')?.focus()}>
          <Search size={16} /><span>Search wards</span><kbd>⌘ K</kbd>
        </button>
        <button aria-label="Notifications" className="icon-button notification-button" type="button"><Bell size={17} /><i /></button>
        <button className="profile-button" type="button" aria-label="Open account menu">
          <span className="avatar">K</span><span className="profile-copy"><strong>Workspace</strong><small>Kolkata, India</small></span><ChevronDown size={14} />
        </button>
      </div>
    </header>
  );
}
