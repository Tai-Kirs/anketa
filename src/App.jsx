import { Route, Routes } from "react-router-dom"
import Header from "./components/Header"
import ListOfAnketsPage from "./pages/ListOfAnketsPage"

function App() {
  return (
    <>
      <Header />
      <Routes>
          <Route path='/' element={<ListOfAnketsPage />} />
      </Routes>
    </>
  )
}

export default App
