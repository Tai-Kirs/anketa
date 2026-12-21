import { Route, Routes } from "react-router-dom"
import Header from "./components/Header"
import ListOfAnketsPage from "./pages/ListOfAnketsPage"
import AnketPage from "./pages/AnketPage"
import AnketCreatePage from "./pages/AnketCreatePage"
import AccountPage from "./pages/AccountPage"

function App() {
  return (
    <>
      <Header />
      <Routes>
          <Route path="/ankets" element={<ListOfAnketsPage />} />
          <Route path="/anket/create" element={<AnketCreatePage/>} />
          <Route path="/anket/:id" element={<AnketPage />} />
          <Route path="/account/:id" element={<AccountPage />} />
      </Routes>
    </>
  )
}

export default App
