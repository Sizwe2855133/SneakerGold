import { useEffect } from "react";
import { useLocation } from "react-router-dom";
const API=import.meta.env.VITE_API_URL
import { PacmanLoader } from "react-spinners"


export const VerifyPayment= () => {
  const location=useLocation();

  const params=new URLSearchParams(location.search);

  const reference=params.get("reference");

  useEffect(()=>{
        fetch(`${API}/verify-payment`,{
            method:"POST",
            headers:{"content-type":"application/json"},
            body:JSON.stringify({reference})
        }).then(res=>res.json()).then(data=>{
            if(data.status){
                alert("Payment Successful");
            }else{
                alert("Something went wrong while we were verifying your payment...")
            }
            window.location.href='/'
        }).catch(error=>{
            if(error){
                alert("Something went wrong");
                window.location.href='/'
            }
        })
  },[])

  return (
     <PacmanLoader color="#36d7b7" size={40} />
  )
}
