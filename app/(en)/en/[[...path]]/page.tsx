import { pageRoute } from "@/components/page";
import { englishPages } from "@/components/pages-en";

const route = pageRoute(englishPages);

export const dynamicParams = false;
export const generateStaticParams = route.params;
export const generateMetadata = route.metadata;
export default route.render;
