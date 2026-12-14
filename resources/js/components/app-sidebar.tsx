import { Link, usePage } from '@inertiajs/react';
import {
    Cake,
    CalendarClock,
    ClipboardList,
    FolderTree,
    Home,
    LayoutGrid,
    MessageSquare,
    ShoppingBag,
    SlidersHorizontal,
    Store,
    Users,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { dashboard, home } from '@/routes';
import admin from '@/routes/admin';
import catalog from '@/routes/catalog';
import orders from '@/routes/orders';
import owner from '@/routes/owner';
import type { NavItem } from '@/types';

export function AppSidebar() {
    const { auth } = usePage().props;
    const role = auth.user?.role;

    const navGroups: { label: string; items: NavItem[] }[] =
        role === 'owner'
            ? [
                  {
                      label: 'Bisnis & Akses',
                      items: [
                          {
                              title: 'Dashboard Owner',
                              href: owner.dashboard(),
                              icon: LayoutGrid,
                          },
                          {
                              title: 'Katalog Kue',
                              href: owner.catalog.index(),
                              icon: Store,
                          },
                          {
                              title: 'Kelola Admin',
                              href: owner.admins.index(),
                              icon: Users,
                          },
                      ],
                  },
              ]
            : role === 'admin'
              ? [
                    {
                        label: 'Operasional',
                        items: [
                            {
                                title: 'Dashboard Admin',
                                href: admin.dashboard(),
                                icon: LayoutGrid,
                            },
                            {
                                title: 'Kelola Pesanan',
                                href: admin.orders.index(),
                                icon: ClipboardList,
                            },
                            {
                                title: 'Kapasitas & Slot',
                                href: admin.capacities.index(),
                                icon: CalendarClock,
                            },
                            {
                                title: 'Notifikasi WhatsApp',
                                href: admin.notifications.index(),
                                icon: MessageSquare,
                            },
                        ],
                    },
                    {
                        label: 'Katalog',
                        items: [
                            {
                                title: 'Katalog Kue',
                                href: admin.cakes.index(),
                                icon: Cake,
                            },
                            {
                                title: 'Kategori Kue',
                                href: admin.categories.index(),
                                icon: FolderTree,
                            },
                            {
                                title: 'Opsi Kue',
                                href: admin.options.index(),
                                icon: SlidersHorizontal,
                            },
                        ],
                    },
                ]
              : [
                    {
                        label: 'Menu Utama',
                        items: [
                            {
                                title: 'Beranda',
                                href: home(),
                                icon: Home,
                            },
                            {
                                title: 'Katalog Kue',
                                href: catalog.index(),
                                icon: Store,
                            },
                            {
                                title: 'Pesanan Saya',
                                href: orders.index(),
                                icon: ShoppingBag,
                            },
                        ],
                    },
                ];

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                {navGroups.map((group) => (
                    <NavMain
                        key={group.label}
                        label={group.label}
                        items={group.items}
                    />
                ))}
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
