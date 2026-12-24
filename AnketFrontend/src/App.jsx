import { lazy, Suspense } from "react"
import { Navigate, Route, Routes } from "react-router-dom"
import Header from "./components/Header"
import Registration from "./components/Registration"
import { useAuth } from "./AuthContext"

const ListOfAnketsPage = lazy(() => import("./pages/ListOfAnketsPage"))
const AnketPage = lazy(() => import("./pages/AnketPage"))
const AnketCreatePage = lazy(() => import("./pages/AnketCreatePage"))
const AccountPage = lazy(() => import("./pages/AccountPage"))
const AnketFillPage = lazy(() => import("./pages/AnketFillPage"))

function App() {
  const { authModal, closeAuth } = useAuth();

  return (
    <>
      <Header />
      <main>
          <Suspense fallback={<div className="page-body"><div className="empty-state">Загрузка...</div></div>}>
              <Routes>
                  <Route path="/" element={<Navigate to="/ankets" replace />} />
                  <Route path="/ankets" element={<ListOfAnketsPage />} />
                  <Route path="/anket/create" element={<AnketCreatePage/>} />
                  <Route path="/anket/:id/fill" element={<AnketFillPage />} />
                  <Route path="/anket/:id" element={<AnketPage />} />
                  <Route path="/account" element={<AccountPage />} />
                  <Route path="/account/:id" element={<AccountPage />} />
                  <Route path="*" element={<Navigate to="/ankets" replace />} />
              </Routes>
          </Suspense>
      </main>
      <Registration
          isOpen={authModal.open}
          initialMode={authModal.mode}
          onClose={closeAuth}
      />
    </>
  )
}

export default App
