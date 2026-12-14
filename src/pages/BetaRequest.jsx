import { useState } from "react"
import { RequestBeta } from "../services/RequestBeta"


export default function BetaRequest() {
    const [gmail, setGmail] = useState("")
    const [username, setUsername] = useState("")
    const [success, setSuccess] = useState(false)



    function handleSubmit(e) {
        e.preventDefault()
        //Add the gmail, and username to a database
        RequestBeta(gmail, username)
        //Succsess
        setSuccess(true)
    }

    if (success) {
        return (
            <div>
                <h1>Beta Request</h1>
                <p>Thank you for your interest in the beta. I will email you once I add you to beta.</p>
            </div>
        )
    }


    return (
        <div>
            <h1>Beta Request</h1>
            <p>Cutrntly the Beta is till open but limited to 100 participants. Please provide your gmail, and disired username and I wiall add yo ut the beta.</p>

            <label htmlFor="gmail">Gmail</label>
            <input type="email" id="gmail" onChange={(e) => setGmail(e.target.value)} />
            <label htmlFor="username">Username</label>
            <input type="text" id="username" onChange={(e) => setUsername(e.target.value)} />
            <button onClick={handleSubmit}>Submit</button>
        </div>
    )
}