import { suggestions } from "@/components/pages-ko";

export const dynamic = "force-static";

/** 검색창이 입력 중에 읽는 작은 목록. 소개글까지 담은 search-index.json(2.6MB)은 검색 결과 화면에서만 받는다. */
export const GET = () => Response.json(suggestions);
