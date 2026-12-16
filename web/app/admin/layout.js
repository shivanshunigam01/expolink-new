import { Panel } from '@/components/panel';
export const metadata = { title: 'Admin', robots: { index: false } };
const links = [
  ['/admin', 'Overview'],
  ['/admin/vendors', 'Vendors', 'Marketplace'], ['/admin/orders', 'Orders', 'Marketplace'], ['/admin/users', 'Users', 'Marketplace'],
  ['/admin/expos', 'Expos', 'Events'], ['/admin/tickets', 'Tickets', 'Events'], ['/admin/gate', 'Gate check-in', 'Events'],
  ['/admin/money', 'Money', 'Business'], ['/admin/messages', 'Messages', 'Business'], ['/admin/settings', 'Settings', 'Business'],
];
export default function Layout({ children }) { return <Panel role="admin" links={links}>{children}</Panel>; }
