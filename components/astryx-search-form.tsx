"use client";

import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { type SearchDraft, draftToRestore, load, save } from "@/components/persist";
import styles from "./astryx-search-form.module.css";

const DRAFT_KEY = "search-draft";

export function SearchForm({
  initialValue = "",
  variant = "default",
  placeholder = "예: 부산, 바다, 한옥마을",
  submitLabel = "검색",
  restoreDraft = true,
}: {
  initialValue?: string;
  variant?: "default" | "hero";
  placeholder?: string;
  submitLabel?: string;
  restoreDraft?: boolean;
}) {
  const [value, setValue] = useState(initialValue);
  // 빈 칸으로 검색을 누르면 빈 검색 페이지로 넘기지 않고, 그 자리에서 무엇을 입력할지 알려 준다.
  const [emptyTried, setEmptyTried] = useState(false);

  // 서버 HTML과 첫 화면이 같아야 하므로, 저장된 초안은 화면이 뜬 뒤에 되살린다.
  useEffect(() => {
    if (!restoreDraft) return;
    const draft = draftToRestore(load<SearchDraft>(DRAFT_KEY), initialValue);
    if (draft !== undefined) setValue(draft);
  }, [initialValue, restoreDraft]);

  // 글자마다 바로 저장해, 탭을 닫거나 브라우저가 죽어도 쓰던 문장이 남게 한다.
  function update(nextValue: string) {
    const text = nextValue.slice(0, 80);
    setValue(text);
    if (text.trim()) setEmptyTried(false);
    save(DRAFT_KEY, text === initialValue ? undefined : { from: initialValue, text, savedAt: Date.now() } satisfies SearchDraft);
  }

  return (
    <search>
    <form className={`${styles.form} ${variant === "hero" ? styles.hero : styles.compact}`} action="/search" onSubmit={(event) => {
      // 자동 완성처럼 상태를 거치지 않고 채워진 값도 있으니, 실제로 보낼 값을 읽는다.
      if (!String(new FormData(event.currentTarget).get("q") ?? "").trim()) {
        event.preventDefault();
        // 두 번째로 눌러도 다시 읽히도록 알림을 한 번 비웠다가 채운다.
        setEmptyTried(false);
        requestAnimationFrame(() => setEmptyTried(true));
        event.currentTarget.querySelector("input")?.focus();
        return;
      }
      save(DRAFT_KEY, undefined);
    }}>
      <TextInput
        containerClassName={styles.input}
        controlClassName={styles.control}
        type="search"
        label="여행지 검색"
        isLabelHidden
        value={value}
        onChange={update}
        htmlName="q"
        placeholder={placeholder}
        startIcon={<Icon name="search" size={18} />}
        size="lg"
        autoComplete="off"
        enterKeyHint="search"
      />
      <Button
        className={styles.button}
        label={submitLabel}
        type="submit"
        variant="primary"
        size="lg"
      />
    </form>
    {/* 알림 영역은 늘 그려 두어야 문구가 바뀔 때 화면 읽기 프로그램이 읽는다. */}
    <p className={styles.notice} role="status">{emptyTried ? "찾을 곳을 입력해 주세요. 예: 부산, 바다, 한옥마을" : null}</p>
    </search>
  );
}
