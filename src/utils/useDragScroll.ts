import React, { useRef } from 'react';

export function useDragScroll<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const stateRef = useRef({
    isDown: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });

  const handlers = {
    onMouseDown: (e: React.MouseEvent<T>) => {
      const el = ref.current;
      if (!el || e.button !== 0) return;
      stateRef.current = {
        isDown: true,
        startX: e.pageX,
        scrollLeft: el.scrollLeft,
        moved: false,
      };
    },
    onMouseMove: (e: React.MouseEvent<T>) => {
      const st = stateRef.current;
      const el = ref.current;
      if (!st.isDown || !el) return;
      const dx = e.pageX - st.startX;
      if (Math.abs(dx) > 4) {
        st.moved = true;
      }
      if (st.moved) {
        e.preventDefault();
        el.scrollLeft = st.scrollLeft - dx;
      }
    },
    onMouseUp: () => {
      stateRef.current.isDown = false;
    },
    onMouseLeave: () => {
      stateRef.current.isDown = false;
    },
    onClickCapture: (e: React.MouseEvent<T>) => {
      if (stateRef.current.moved) {
        e.preventDefault();
        e.stopPropagation();
        stateRef.current.moved = false;
      }
    },
    onWheel: (e: React.WheelEvent<T>) => {
      const el = ref.current;
      if (!el) return;
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        el.scrollLeft += e.deltaY;
      }
    },
  };

  return { ref, handlers };
}
