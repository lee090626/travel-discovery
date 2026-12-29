/** 배포 주소. https가 아니면 없는 것으로 본다. next.config.ts도 쓰므로 다른 모듈을 부르지 않는다. */
export function getSiteOrigin() {
  const value = process.env.SITE_URL?.trim() || "";
  const url = URL.canParse(value) ? new URL(value) : undefined;
  return url && (url.protocol === "https:" || (url.protocol === "http:" && url.hostname === "localhost")) ? url.origin : null;
}
