import { pageRoute } from "@/components/page";
import { koreanPages } from "@/components/pages-ko";

const route = pageRoute(koreanPages);

export const dynamicParams = false;
export const generateStaticParams = route.params;
export const generateMetadata = route.metadata;
export default route.render;
