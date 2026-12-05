import { Route, Routes } from "react-router-dom";
import AppLayout from "../layouts/AppLayout";
import DraftsPage from "../pages/DraftsPage";
import HistoryPage from "../pages/HistoryPage";
import NotFoundPage from "../pages/NotFoundPage";
import WorkspacePage from "../pages/WorkspacePage";

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<WorkspacePage />} />
        <Route path="/drafts" element={<DraftsPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
