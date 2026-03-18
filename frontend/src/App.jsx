import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import NuevoGasto from './pages/NuevoGasto'
import ListaGastos from './pages/ListaGastos'
import Balances from './pages/Balances'
import Estadisticas from './pages/Estadisticas'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="nuevo-gasto" element={<NuevoGasto />} />
        <Route path="gastos" element={<ListaGastos />} />
        <Route path="balances" element={<Balances />} />
        <Route path="estadisticas" element={<Estadisticas />} />
      </Route>
    </Routes>
  )
}

export default App
