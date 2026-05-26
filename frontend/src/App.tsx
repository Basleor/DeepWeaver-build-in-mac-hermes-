import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ToastProvider } from "@/components/Toast";
import { Layout } from "@/components/Layout";
import { Home } from "@/pages/Home";
import { AnchorList } from "@/pages/Anchors/AnchorList";
import { AnchorCreate } from "@/pages/Anchors/AnchorCreate";
import { AnchorEdit } from "@/pages/Anchors/AnchorEdit";
import { Frameworks } from "@/pages/Frameworks";
import { EmotionMine } from "@/pages/EmotionMine";
import { WritingWorkspace } from "@/pages/WritingWorkspace";
import { StyleReportPage } from "@/pages/StyleReport";
import { CognitiveMap } from "@/pages/CognitiveMap";

export function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="workspace" element={<WritingWorkspace />} />
            <Route path="anchors" element={<AnchorList />} />
            <Route path="anchors/new" element={<AnchorCreate />} />
            <Route path="anchors/:id/edit" element={<AnchorEdit />} />
            <Route path="map" element={<CognitiveMap />} />
            <Route path="frameworks" element={<Frameworks />} />
            <Route path="emotion" element={<EmotionMine />} />
            <Route path="style" element={<StyleReportPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}
