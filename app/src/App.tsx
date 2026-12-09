import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Jolooch } from './huudas/Jolooch';
import { Samb } from './huudas/Samb';

/**
 * Жолоочийн хуудас ҮРГЭЛЖ ачаалагдсан байна (зөвхөн нуугдана) — аялал
 * явж байхад самбар руу шилжсэн ч камер, илрүүлэлт зогсохгүй.
 */
function Hudas() {
  const { pathname } = useLocation();
  const sambruu = pathname.startsWith('/samb');
  return (
    <>
      <Jolooch harah={!sambruu} />
      {sambruu && (
        <Routes>
          <Route path="/samb" element={<Samb />} />
        </Routes>
      )}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Hudas />
    </BrowserRouter>
  );
}
