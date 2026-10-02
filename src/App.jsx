import { Route, Routes } from "react-router-dom"
import Header from "./components/Header"
import ListOfAnketsPage from "./pages/ListOfAnketsPage"
import AnketPage from "./pages/AnketPage"

function App() {
  return (
    <>
      <Header />
      <Routes>
          <Route path="/" element={<ListOfAnketsPage />} />
          <Route path="anket/:id" element={<AnketPage />} />
      </Routes>
    </>
  )
}

export default App
