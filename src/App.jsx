import {Routes,Route} from "react-router-dom"
import { Home } from "./Components/Home"
import AdminLogin from "./Components/adminLogin"
import Admin from "./Components/admin";
import { Verify } from "./Components/Verify";
import { Order } from "./Components/Order";
import { VerifyPayment } from "./Components/VerifyPayment";
import { Orders } from "./Components/Orders";

export const App=()=>{
  return (
    <Routes>
      <Route path="/" element={<Home/>} />
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/admin" element={<Admin />} />
      <Route path="/verify" element={<Verify/>}/>
      <Route path='/order/:order_id' element={<Order/>}/>
      <Route path='/payment-success' element={<VerifyPayment/>}/>
      <Route path="/orders" element={<Orders/>}/>
    </Routes>
  )
}


