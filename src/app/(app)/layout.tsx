import { requireUser, canManage } from "@/lib/auth";
import { clientScope } from "@/lib/scope";
import { db } from "@/lib/db";
import { TopNav } from "@/components/top-nav";
import { CommandBar } from "@/components/command-bar";
import { ROLE_LABEL } from "@/lib/constants";
import { logout } from "../(auth)/actions";
import { relativeTime } from "@/lib/dates";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const scope = await clientScope(user);
  const [projects, pendingApprovals, pendingDocs, clients, notes, unread] = await Promise.all([
    db.project.findMany({ where: { orgId: user.orgId, archived: false }, select: { key: true, name: true }, orderBy: { name: "asc" } }),
    db.availabilityEntry.count({ where: { orgId: user.orgId, status: "PENDING" } }),
    db.documentRequest.count({ where: { orgId: user.orgId, status: "PENDING" } }),
    db.client.findMany({ where: { orgId: user.orgId, active: true, ...(scope ? { id: { in: scope } } : {}) }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 8 }),
    db.notification.count({ where: { userId: user.id, readAt: null } }),
  ]);

  return (
    <div className="app-shell app-canvas flex h-screen flex-col overflow-hidden">
      <CommandBar clients={clients} canManage={canManage(user)} />
      <main className="flex-1 overflow-y-auto">
        <TopNav
          projects={projects}
          pendingDocs={pendingDocs}
          pendingApprovals={pendingApprovals}
          canManage={canManage(user)}
          user={{ name: user.name, role: ROLE_LABEL[user.role] ?? user.role, designation: user.designation }}
          logout={logout}
          notifications={notes.map((n) => ({ id: n.id, title: n.title, body: n.body, when: relativeTime(n.createdAt), read: !!n.readAt }))}
          unread={unread}
        />
        <div className="relative mx-auto max-w-[1440px] px-4 py-5 md:px-8 md:py-8">{children}</div>
      </main>
    </div>
  );
}
