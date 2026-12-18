import { Panel } from '@/components/panel';
export const metadata = { title: 'Vendor' };
export default function Layout({ children }) { return <Panel role="vendor" links={[['/vendor', 'Overview'], ['/vendor/verify', 'Verify'], ['/vendor/orders', 'Orders'], ['/vendor/products', 'Products'], ['/vendor/profile', 'Shop'], ['/vendor/account', 'Account']]}>{children}</Panel>; }
