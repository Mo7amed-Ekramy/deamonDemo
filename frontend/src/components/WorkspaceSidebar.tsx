import { useEffect, useRef, useState } from "react";
import {
  ChevronRight,
  Folder,
  FolderOpen,
  MessageSquare,
  PanelLeftClose,
  Plus,
} from "lucide-react";
import type { Project } from "../data/workspace";
import { useWorkspace } from "../state/WorkspaceProvider";
import { Logo, ThemeToggle } from "./ui";

export function WorkspaceSidebar({
  project,
  view,
  chatId,
  newProject,
  newChat,
  selectChat,
  collapse,
}: {
  project: Project;
  view: "chat" | "map" | "preview" | "approvals" | "results";
  chatId: string;
  newProject: () => void;
  newChat: (project: Project) => void;
  selectChat: (id: string, projectId: string) => void;
  collapse: () => void;
}) {
  const { data } = useWorkspace();
  // Business-first: folders are the owner's own brands, with no
  // account-type switcher. The profile name comes from the
  // workspace when one is set, otherwise from the current brand.
  const workspaceName = (data as { displayName?: unknown }).displayName;
  const displayName =
    typeof workspaceName === "string" &&
    workspaceName.trim() &&
    workspaceName.trim() !== "North Studio"
      ? workspaceName.trim()
      : project.name;
  const avatarInitial =
    displayName.match(/[\p{L}\p{N}]/u)?.[0]?.toUpperCase() ?? "D";
  const [folder, setFolder] = useState({
    projectId: project.id,
    openId: project.id,
  });
  const openId = folder.projectId === project.id ? folder.openId : project.id;
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (view === "chat")
      list.current
        ?.querySelector('[aria-current="page"]')
        ?.scrollIntoView({ block: "nearest" });
  }, [chatId, project.id, view]);
  return (
    <aside
      id="workspace-sidebar"
      className="dc-nav workspace-navigation"
      aria-label="Workspace navigation"
    >
      <div className="sidebar-brand">
        <Logo className="dc-logo" />
        <button
          className="sidebar-collapse"
          onClick={collapse}
          aria-label="Hide brand sidebar"
          aria-expanded="true"
          aria-controls="workspace-sidebar"
          title="Collapse sidebar"
        >
          <PanelLeftClose />
        </button>
      </div>
      <section className="sidebar-project-section" aria-label="Your brands">
        <div className="sidebar-section-label">
          <span>
            YOUR BRANDS ·{" "}
            <span dir="rtl" lang="ar">
              برانداتك
            </span>
          </span>
          <button
            className="sidebar-add-project"
            onClick={newProject}
            aria-label="New brand"
            title="Add a new brand"
          >
            <Plus />
          </button>
        </div>
        <div className="sidebar-folders" ref={list}>
          {data.projects.map((item) => {
            const expanded = openId === item.id;
            const active = project.id === item.id;
            const folderId = `sidebar-folder-${item.id}`;
            const FolderIcon = expanded ? FolderOpen : Folder;
            return (
              <div className="sidebar-folder" key={item.id}>
                <div className="sidebar-folder-row" data-active={active}>
                  <button
                    className="sidebar-folder-toggle"
                    aria-expanded={expanded}
                    aria-controls={folderId}
                    title={`${item.name} — brand folder`}
                    onClick={() =>
                      setFolder({
                        projectId: project.id,
                        openId: expanded ? "" : item.id,
                      })
                    }
                  >
                    <ChevronRight
                      className="sidebar-folder-chevron"
                      aria-hidden="true"
                    />
                    <FolderIcon aria-hidden="true" />
                    <span>{item.name}</span>
                  </button>
                  <button
                    className="sidebar-folder-add"
                    aria-label={`New chat in ${item.name}`}
                    title={`New chat in ${item.name}`}
                    onClick={() => {
                      setFolder({ projectId: item.id, openId: item.id });
                      newChat(item);
                    }}
                  >
                    <Plus aria-hidden="true" />
                  </button>
                </div>
                <div id={folderId} hidden={!expanded}>
                  <nav className="dc-chat-list" aria-label="Brand conversations">
                    {item.chats.map((c) => {
                      const current = active && view === "chat" && c.id === chatId;
                      return (
                        <button
                          key={c.id}
                          className="dc-chat-item"
                          aria-current={current ? "page" : undefined}
                          title={c.title}
                          onClick={() => {
                            setFolder({ projectId: item.id, openId: item.id });
                            selectChat(c.id, item.id);
                          }}
                        >
                          <MessageSquare aria-hidden="true" />
                          <span>{c.title}</span>
                          {current && (
                            <span className="sidebar-active-dot" aria-hidden="true" />
                          )}
                        </button>
                      );
                    })}
                  </nav>
                </div>
              </div>
            );
          })}
        </div>
      </section>
      <div className="sidebar-profile">
        <span className="sidebar-avatar" aria-hidden="true">
          {avatarInitial}
        </span>
        <div className="sidebar-profile-info">
          <strong title={displayName}>{displayName}</strong>
          <small>
            Business workspace ·{" "}
            <span dir="rtl" lang="ar">
              مساحة شغل البيزنس
            </span>
          </small>
        </div>
        <ThemeToggle />
      </div>
    </aside>
  );
}
