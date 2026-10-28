"use client";

import { useState, type SubmitEvent } from "react";
import { useRouter } from 'next/navigation';


export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const router = useRouter ();

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage("");

    console.log(email)

setIsLoading(true);

  };

   
    return(
        <div>
            <form onSubmit={handleSubmit} >
                <input type="email" 
                name="email" 
                id="email" 
                placeholder="E-mail" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                />

                <input type="password" 
                name="password" 
                id="password" 
                placeholder="Mot de passe" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                />
                
                <button type="submit">OK</button>
            </form>
        </div>
    )
}