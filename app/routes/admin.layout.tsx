import { NavLink, Outlet, redirect } from 'react-router';
import type { Route } from './+types/admin.layout';
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from '~/components/ui/sidebar';
import { Separator } from '~/components/ui/separator';
import { UtensilsCrossed, Armchair, ClipboardList } from 'lucide-react';
import { auth } from '~/lib/auth.server';

export async function loader({ request }: Route.LoaderArgs) {
  const session = await auth.api.getSession({ headers: request.headers });

  if (!session) {
    throw redirect('/');
  }

  return { user: session.user };
}

export default function AdminLayout({ loaderData }: Route.ComponentProps) {
  const { user } = loaderData;

  const navItems = [
    { to: '/admin/menu', label: '메뉴 관리', icon: <UtensilsCrossed className="h-4 w-4" /> },
    { to: '/admin/tables', label: '테이블 관리', icon: <Armchair className="h-4 w-4" /> },
    { to: '/admin/orders', label: '주문 관리', icon: <ClipboardList className="h-4 w-4" /> },
  ];

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader className="p-4">
          <h2 className="font-heading text-lg font-bold">주문 관리 시스템</h2>
          {user.name && (
            <p className="text-sm text-muted-foreground">{user.name}</p>
          )}
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            {navItems.map((item) => (
              <SidebarMenuItem key={item.to}>
                <SidebarMenuButton asChild>
                  <NavLink
                    to={item.to}
                    className={({ isActive }) =>
                      isActive ? 'font-semibold bg-accent' : ''
                    }
                  >
                    <span>{item.icon}</span>
                    <span>{item.label}</span>
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarContent>
      </Sidebar>
      <SidebarInset>
        <header className="flex h-14 items-center gap-2 border-b px-4">
          <SidebarTrigger />
          <Separator orientation="vertical" className="h-6" />
          <h1 className="text-lg font-semibold">관리자</h1>
        </header>
        <main className="flex-1 p-4">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
