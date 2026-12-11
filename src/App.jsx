import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { ToastProvider } from "./contexts/ToastContext";
import { Shell } from "./components/layout/Shell";
import { Monograma } from "./components/ui";
import Login from "./pages/Login";
import TrocarSenha from "./pages/TrocarSenha";

const Painel = lazy(() => import("./pages/Painel"));
const Contratos = lazy(() => import("./pages/Contratos"));
const NovoContrato = lazy(() => import("./pages/NovoContrato"));
const Contrato = lazy(() => import("./pages/Contrato"));
const Usuarios = lazy(() => import("./pages/Usuarios"));
const Formulario = lazy(() => import("./pages/Formulario"));
const Conta = lazy(() => import("./pages/Conta"));

const Abertura = () => (
  <div className="flex min-h-dvh items-center justify-center bg-tinta-900">
    <Monograma className="size-14 animate-pulse" />
  </div>
);

const Carregando = () => (
  <div className="space-y-4 pt-2">
    <div className="esqueleto h-10 w-72" />
    <div className="esqueleto h-4 w-96 max-w-full" />
    <div className="grid gap-4 pt-4 sm:grid-cols-3">
      <div className="esqueleto h-28" /><div className="esqueleto h-28" /><div className="esqueleto h-28" />
    </div>
  </div>
);

const SoEscritorio = ({ children }) => {
  const { ehEscritorio } = useAuth();
  return ehEscritorio ? children : <Navigate to="/" replace />;
};

const Rotas = () => {
  const { usuario, carregando } = useAuth();
  if (carregando) return <Abertura />;
  if (!usuario) return <Login />;
  if (usuario.precisaTrocarSenha) return <TrocarSenha />;
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route index element={<Suspense fallback={<Carregando />}><Painel /></Suspense>} />
        <Route path="contratos" element={<Suspense fallback={<Carregando />}><Contratos /></Suspense>} />
        <Route path="contratos/pasta/:pastaId" element={<Suspense fallback={<Carregando />}><Contratos /></Suspense>} />
        <Route path="contratos/:id" element={<Suspense fallback={<Carregando />}><Contrato /></Suspense>} />
        <Route path="novo" element={<Suspense fallback={<Carregando />}><NovoContrato /></Suspense>} />
        <Route path="equipe" element={<SoEscritorio><Suspense fallback={<Carregando />}><Usuarios /></Suspense></SoEscritorio>} />
        <Route path="formulario" element={<SoEscritorio><Suspense fallback={<Carregando />}><Formulario /></Suspense></SoEscritorio>} />
        <Route path="conta" element={<Suspense fallback={<Carregando />}><Conta /></Suspense>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
};

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Rotas />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
