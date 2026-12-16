"use client";

import { useEffect } from "react";

/** En pantallas angostas, desplaza la grilla para que hoy quede a la vista. */
export function ScrollToToday({ containerId }: { containerId: string }) {
  useEffect(() => {
    const box = document.getElementById(containerId);
    const cell = box?.querySelector<HTMLElement>("[data-today]");
    if (!box || !cell || box.scrollWidth <= box.clientWidth) return;
    const sticky = box.querySelector<HTMLElement>(".sticky")?.offsetWidth ?? 0;
    // Deja un día anterior visible para dar contexto.
    const left = cell.getBoundingClientRect().left - box.getBoundingClientRect().left + box.scrollLeft;
    box.scrollLeft = Math.max(0, left - sticky - cell.offsetWidth);
  }, [containerId]);
  return null;
}
