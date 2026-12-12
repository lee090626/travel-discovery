"use client";

import { useEffect, useRef, useState } from "react";

type Result = "idle" | "copied" | "failed";

const MESSAGE: Record<Result, string> = {
  idle: "",
  copied: "링크를 복사했어요. 원하는 곳에 붙여 넣으세요.",
  failed: "링크를 복사하지 못했어요. 아래 주소를 길게 눌러 복사해 주세요.",
};

// 모바일은 OS 공유 시트(카카오톡 포함)를 열고, 지원하지 않으면 링크를 복사한다.
// 복사는 눈에 보이는 변화가 없으므로, 성공과 실패를 버튼 아래 문장으로 알린다.
export function ShareButton({ title, text }: { title: string; text?: string }) {
  const [result, setResult] = useState<Result>("idle");
  const [url, setUrl] = useState("");
  // 연달아 누르면 앞 타이머가 새 안내를 일찍 지우지 않도록 하나만 둔다.
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function share() {
    clearTimeout(timer.current);
    // 앞에서 남은 안내가 이번 결과와 섞이지 않게 비우고 시작한다.
    setResult("idle");
    const url = window.location.href;
    setUrl(url);
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (error) {
        // 사용자가 공유 창을 닫은 경우만 멈춘다. 그 밖의 실패는 복사로 이어 가서 한 번 누른 것으로 끝나게 한다.
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setResult("copied");
      timer.current = setTimeout(() => setResult("idle"), 4000);
    } catch {
      setResult("failed");
    }
  }

  return (
    <div className="share">
      <button type="button" className="share-button" onClick={share}>
        {result === "copied" ? "복사했어요" : "친구에게 공유하기"}
      </button>
      <p className="share-status" role="status">{MESSAGE[result]}</p>
      {/* 인앱 브라우저처럼 주소창이 없는 곳에서도 직접 복사할 수 있게 주소를 보여 준다. */}
      {result === "failed" ? <p className="share-url">{url}</p> : null}
    </div>
  );
}
