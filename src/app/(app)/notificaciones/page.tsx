import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { Badge, Card, CardBody, EmptyState, PageHeader } from "@/components/ui";
import { formatDateTime } from "@/lib/format";

export const metadata = { title: "Notificaciones" };

export default async function NotificationsPage() {
  const user = await requireUser();

  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 60,
  });

  // Al abrir la bandeja se marcan como leídas.
  await prisma.notification.updateMany({
    where: { userId: user.id, readAt: null },
    data: { readAt: new Date() },
  });

  return (
    <>
      <PageHeader title="Notificaciones" />
      {notifications.length === 0 ? (
        <EmptyState title="Sin notificaciones" />
      ) : (
        <Card>
          <CardBody className="p-0">
            <ul className="divide-y divide-steel-100">
              {notifications.map((n) => {
                const body = (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-medium text-steel-900">{n.title}</p>
                      <span className="text-xs text-steel-500">{formatDateTime(n.createdAt)}</span>
                    </div>
                    {n.body && <p className="mt-1 text-sm text-steel-600">{n.body}</p>}
                    {!n.readAt && (
                      <Badge tone="amber" className="mt-2">
                        Nueva
                      </Badge>
                    )}
                  </>
                );
                return (
                  <li key={n.id}>
                    {n.link ? (
                      <Link href={n.link} className="block px-5 py-4 hover:bg-steel-50">
                        {body}
                      </Link>
                    ) : (
                      <div className="px-5 py-4">{body}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </CardBody>
        </Card>
      )}
    </>
  );
}
