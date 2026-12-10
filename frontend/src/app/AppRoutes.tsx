import { Navigate, Route, Routes } from "react-router-dom";

import { AppShell } from "./AppShell";
import { TodayPage } from "../features/today/TodayPage";
import { MapPage } from "../features/map/MapPage";
import { CirclePage } from "../features/circle/CirclePage";
import { LifePage } from "../features/life/LifePage";
import { ProfilePage } from "../features/profile/ProfilePage";

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Navigate to="/today" replace />} />
        <Route path="/today" element={<TodayPage />} />
        <Route path="/circle" element={<CirclePage />} />
        <Route path="/life" element={<LifePage />} />
        <Route path="/map" element={<MapPage />} />
        <Route path="/me" element={<ProfilePage />} />
        <Route path="*" element={<Navigate to="/today" replace />} />
      </Route>
    </Routes>
  );
}
