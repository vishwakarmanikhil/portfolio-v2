import project from '@/components/projects/enquilo.json';
import { renderOgImage, ogSize, ogContentType } from '@/lib/og';

export const size = ogSize;
export const contentType = ogContentType;
export const alt = 'Enquilo – lead management software by Nikhil Vishwakarma';

export default function Image() {
    return renderOgImage({
        eyebrow: 'Product',
        title: 'Enquilo: lead management for businesses that get enquiries online',
        description: project.metaDescription,
    });
}
