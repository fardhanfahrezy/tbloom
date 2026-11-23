import { createInertiaApp } from '@inertiajs/react';
import * as Sentry from '@sentry/react';
import { MotionConfig } from 'motion/react';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initializeTheme } from '@/hooks/use-appearance';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import SettingsLayout from '@/layouts/settings/layout';

const sentryDsn = import.meta.env.VITE_SENTRY_DSN;

if (typeof sentryDsn === 'string' && sentryDsn.trim() !== '') {
    Sentry.init({
        dsn: sentryDsn,
        environment: import.meta.env.MODE,
    });
}

const appName = import.meta.env.VITE_APP_NAME || 'TBloom Cake';

void createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    layout: (name) => {
        switch (true) {
            case name === 'welcome':
            case name.startsWith('katalog/'):
            case name.startsWith('cakes/'):
            case name.startsWith('orders/'):
            case name.startsWith('errors/'):
                return null;
            case name.startsWith('auth/'):
                return AuthLayout;
            case name.startsWith('settings/'):
                return [AppLayout, SettingsLayout];
            default:
                return AppLayout;
        }
    },
    strictMode: true,
    withApp(app) {
        return (
            <MotionConfig reducedMotion="user">
                <TooltipProvider delayDuration={0}>
                    {app}
                    <Toaster />
                </TooltipProvider>
            </MotionConfig>
        );
    },
    progress: {
        color: '#512323',
    },
});

// This will set light / dark mode on load...
initializeTheme();
