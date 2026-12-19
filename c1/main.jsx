import { createRoot } from "react-dom/client";
import { App } from "./App";
import "@/site/typography.css";
import "./styles/base.css";
import "./home/room.css";
import "./research/research.css";
import "./styles/menu.css";
import "./styles/studio.css";
import "./resources/resources.css";

import { LanguageProvider } from "./i18n/Language";
import "./i18n/layout.css";
createRoot(document.getElementById("lab")).render(
  <LanguageProvider>
    <App />
  </LanguageProvider>,
);
