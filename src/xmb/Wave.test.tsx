import { render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { Wave } from "./Wave";

function reduceMotion(on: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: on && query.includes("reduce"),
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }));
}
afterEach(() => vi.unstubAllGlobals());

it("moves unless motion is off or the device asks for less motion", () => {
  reduceMotion(false);
  const { container, rerender } = render(<Wave settings={{ colour: "blue", motion: true }} />);
  expect(container.firstElementChild).toHaveClass("wave-moving");
  rerender(<Wave settings={{ colour: "blue", motion: false }} />);
  expect(container.firstElementChild).toHaveClass("wave-still");
});

it("is still on a device that asks for reduced motion", () => {
  reduceMotion(true);
  const { container } = render(<Wave settings={{ colour: "blue", motion: true }} />);
  expect(container.firstElementChild).toHaveClass("wave-still");
});
