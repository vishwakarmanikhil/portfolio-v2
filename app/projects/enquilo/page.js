import project from '@/components/projects/enquilo.json';
import ProductPage, { productMetadata } from '@/components/projects/ProductPage';
import EnquiloPreview from '@/components/projects/EnquiloPreview';

export const metadata = productMetadata(project, { image: null }); // app/projects/enquilo/opengraph-image.js

export default function EnquiloProject() {
    return <ProductPage project={project} preview={<EnquiloPreview />} />;
}
