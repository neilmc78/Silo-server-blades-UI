import "./styles/blades.css";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { LookRoot } from "./LookRoot";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LookRoot />
  </StrictMode>,
);
