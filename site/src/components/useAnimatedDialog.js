import { useCallback, useLayoutEffect, useRef, useState } from "react";
import "./Modal.css";

export const MODAL_EXIT_MS = 180;
export function useAnimatedDialog(onClose) {
  const ref = useRef(null),
    onCloseRef = useRef(onClose),
    closing = useRef(false),
    timer = useRef(null),
    afterClose = useRef(null),
    backdropPress = useRef(false);
  const [state, setState] = useState("open");
  useLayoutEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  const finish = useCallback(() => {
    if (!closing.current) return;
    closing.current = false;
    clearTimeout(timer.current);
    const after = afterClose.current;
    afterClose.current = null;
    ref.current?.close();
    onCloseRef.current?.();
    after?.();
  }, []);
  const dismiss = useCallback(
    (after) => {
      if (closing.current) return;
      closing.current = true;
      afterClose.current = typeof after === "function" ? after : null;
      setState("closing");
      // animationend is the normal path. The timer covers reduced motion,
      // interrupted animations, and browsers that skip an animation event.
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      timer.current = setTimeout(finish, reduced ? 0 : MODAL_EXIT_MS + 70);
    },
    [finish],
  );
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    const content = dialog.querySelector(".fit-content");
    const measure = () => {
      if (content)
        dialog.style.setProperty(
          "--modal-content-height",
          `${content.offsetHeight}px`,
        );
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (content) observer.observe(content);
    return () => {
      observer.disconnect();
      closing.current = false;
      clearTimeout(timer.current);
      afterClose.current = null;
      dialog.close();
    };
  }, []);
  const outside = (event) => {
    if (event.target !== ref.current) return false;
    const rect = ref.current.getBoundingClientRect();
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    );
  };
  return {
    dismiss,
    dialogProps: {
      ref,
      "data-state": state,
      style: { "--modal-exit-duration": `${MODAL_EXIT_MS}ms` },
      onCancel: (event) => {
        event.preventDefault();
        dismiss();
      },
      onKeyDown: (event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          dismiss();
        }
      },
      onAnimationEnd: (event) => {
        if (
          event.target === ref.current &&
          event.animationName === "modal-leave"
        )
          finish();
      },
      onPointerDown: (event) => {
        backdropPress.current = outside(event);
      },
      onPointerUp: (event) => {
        if (backdropPress.current && outside(event)) dismiss();
        backdropPress.current = false;
      },
    },
  };
}
