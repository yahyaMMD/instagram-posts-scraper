import { StorageViewer } from '@/components/storage-viewer';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Storage Viewer - NewsFlow',
  description: 'View stored localStorage data',
};

export default function StoragePage() {
  return <StorageViewer />;
}
